import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Check, Clock3, Scissors, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { createBooking } from "@/lib/salon.functions";
import {
  SALON_TIME_SLOTS,
  combineLocalDateAndTime,
  formatDuration,
  formatPrice,
  formatSlotLabel,
  formatTimeRange,
  getQuickDateOptions,
  toLocalDateInputValue,
  type Service,
} from "@/lib/salon";
import { getServiceMedia } from "@/lib/salon-media";

import { useCustomer } from "./customer-context";
export { useCustomer } from "./customer-context";

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthForm() {
  const [mode, setMode] = useState<"login" | "register" | "reset">("login");
  const [message, setMessage] = useState("");

  const auth = useMutation({
    mutationFn: async (form: FormData) => {
      const email = String(form.get("email"));
      const password = String(form.get("password"));
      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin + "/account",
        });
        if (error) throw error;
        return "Check your email for a password reset link.";
      }
      if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/account" },
        });
        if (error) throw error;
        return data.session ? "" : "Check your email to confirm your account, then sign in.";
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return "";
    },
    onSuccess: (msg) => {
      setMessage(msg);
      if (msg) toast.info(msg);
    },
  });

  const oauth = useMutation({
    mutationFn: async (provider: "google" | "lovable") => {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
    },
  });

  return (
    <div className="auth-form">
      <div className="auth-social">
        <Button
          type="button"
          variant="outline"
          className="google-button"
          disabled={oauth.isPending}
          onClick={() => oauth.mutate("google")}
        >
          <GoogleMark />
          Continue with Google
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={oauth.isPending}
          onClick={() => oauth.mutate("lovable")}
        >
          <LovableMark className="size-[18px]" />
          Continue with Lovable
        </Button>
      </div>

      <div className="divider-label">
        <span>or continue with email</span>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setMessage("");
          auth.mutate(new FormData(event.currentTarget));
        }}
      >
        <label>
          Email address
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
          />
        </label>
        {mode !== "reset" && (
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              minLength={8}
              required
              placeholder="At least 8 characters"
            />
          </label>
        )}
        <Button className="w-full" disabled={auth.isPending} type="submit">
          {auth.isPending
            ? "Please wait…"
            : mode === "login"
              ? "Sign in"
              : mode === "register"
                ? "Create account"
                : "Send reset link"}
          <ArrowRight size={16} />
        </Button>
      </form>

      {(auth.error || oauth.error) && (
        <p role="alert" className="text-destructive">
          {(auth.error ?? oauth.error)?.message}
        </p>
      )}
      {message && <p role="status">{message}</p>}

      <div className="auth-switch">
        <button
          type="button"
          onClick={() => {
            setMode(mode === "register" ? "login" : "register");
            setMessage("");
            auth.reset();
          }}
        >
          {mode === "register" ? "Already have an account? Sign in" : "New here? Create an account"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("reset");
            setMessage("");
            auth.reset();
          }}
        >
          Forgot password?
        </button>
      </div>
    </div>
  );
}

interface ConfirmedBookingSummary {
  serviceName: string;
  customerName: string;
  startIso: string;
  durationMinutes: number;
  price: number;
}

export function Reservation({
  open,
  onOpenChange,
  services,
  initialId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  services: Service[];
  initialId: number | null;
}) {
  const { user } = useCustomer();
  const [selectedId, setSelectedId] = useState<number | null>(initialId);
  const [customerName, setCustomerName] = useState("");
  const [dateStr, setDateStr] = useState("");
  const [timeStr, setTimeStr] = useState("10:00");
  const [customTimeMode, setCustomTimeMode] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedBookingSummary | null>(null);
  const [error, setError] = useState("");
  const pendingSummaryRef = useRef<ConfirmedBookingSummary | null>(null);

  const queryClient = useQueryClient();
  const save = useServerFn(createBooking);

  const quickDates = useMemo(() => getQuickDateOptions(new Date()), []);
  const minDate = useMemo(() => toLocalDateInputValue(new Date()), []);

  const defaultGuestName = useMemo(() => {
    const metaName =
      typeof user?.user_metadata?.["full_name"] === "string" ? user.user_metadata["full_name"] : "";
    if (metaName.trim()) return metaName.trim();
    const emailPrefix = user?.email?.split("@")[0] ?? "";
    return emailPrefix.replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }, [user]);

  const booking = useMutation({
    mutationFn: save,
    onSuccess: async (result) => {
      if (!result.ok) {
        setError(result.message);
        return;
      }
      if (pendingSummaryRef.current) {
        setConfirmed(pendingSummaryRef.current);
      }
      toast.success("Your appointment is confirmed.");
      await queryClient.invalidateQueries({ queryKey: ["account"] });
    },
    onError: (err) => setError(err.message),
  });

  useEffect(() => {
    if (open) {
      setSelectedId(initialId ?? services[0]?.id ?? null);
      setCustomerName((prev) => prev || defaultGuestName);
      setDateStr(quickDates[0]?.value ?? minDate);
      setTimeStr("10:00");
      setCustomTimeMode(false);
      setConfirmed(null);
      setError("");
      booking.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialId]);

  const selected = services.find((service) => service.id === selectedId);
  const selectedMedia = selected ? getServiceMedia(selected.image_key) : null;
  const chosenDateObj = combineLocalDateAndTime(dateStr, timeStr);
  const isTodaySelected = dateStr === minDate;
  const nowTimestamp = Date.now();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="reservation-dialog">
        <div className="dialog-emblem">
          <Scissors size={22} />
        </div>
        <DialogTitle>
          {confirmed
            ? "See you at the salon."
            : user
              ? "Make time for yourself."
              : "Your next great hair day."}
        </DialogTitle>
        <DialogDescription>
          {confirmed
            ? "Your appointment is confirmed. You can view or manage it anytime in My appointments."
            : user
              ? "Select a service, date, and preferred time slot below."
              : "Sign in or create an account to reserve your appointment."}
        </DialogDescription>

        {confirmed ? (
          <div className="booking-success">
            <div className="booking-success-badge">
              <Check size={28} />
            </div>
            <div className="booking-success-card">
              <span className="eyebrow">CONFIRMED RESERVATION</span>
              <strong>{confirmed.serviceName}</strong>
              <p>
                {new Date(confirmed.startIso).toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
              <p>
                {formatTimeRange(confirmed.startIso, confirmed.durationMinutes)} ·{" "}
                {formatDuration(confirmed.durationMinutes)} · {formatPrice(confirmed.price)}
              </p>
              <span>Reserved for {confirmed.customerName}</span>
            </div>
            <div className="booking-success-actions">
              <Link
                to="/account"
                className="button primary-button"
                onClick={() => onOpenChange(false)}
              >
                View My appointments
                <ArrowRight size={15} />
              </Link>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : !user ? (
          <AuthForm />
        ) : (
          <form
            className="reservation-form"
            onSubmit={(event) => {
              event.preventDefault();
              setError("");
              if (!selectedId) return;
              const startDate = combineLocalDateAndTime(dateStr, timeStr);
              if (!startDate || startDate.getTime() <= Date.now()) {
                setError("Please choose a future date and time.");
                return;
              }
              const form = new FormData(event.currentTarget);
              const startIso = startDate.toISOString();
              pendingSummaryRef.current = {
                serviceName: selected?.name ?? "Salon appointment",
                customerName: customerName.trim(),
                startIso,
                durationMinutes: selected?.duration_minutes ?? 30,
                price: selected?.price ?? 0,
              };
              booking.mutate({
                data: {
                  serviceId: selectedId,
                  customerName: customerName.trim(),
                  startTime: startIso,
                  trap: String(form.get("trap") ?? ""),
                },
              });
            }}
          >
            <label>
              Your service
              <select
                value={selectedId ?? ""}
                onChange={(event) => setSelectedId(Number(event.target.value))}
                required
              >
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} — {formatPrice(service.price)} ({service.duration_minutes} min)
                  </option>
                ))}
              </select>
            </label>

            {selected && selectedMedia && (
              <div className="reservation-summary">
                <img
                  src={selectedMedia.url}
                  alt={selectedMedia.alt}
                  className="reservation-thumb"
                />
                <div className="reservation-summary-copy">
                  <strong>{selected.name}</strong>
                  <span>
                    <Clock3 size={13} />
                    {formatDuration(selected.duration_minutes)}
                    {chosenDateObj && (
                      <>
                        {" "}
                        · {formatTimeRange(chosenDateObj.toISOString(), selected.duration_minutes)}
                      </>
                    )}
                  </span>
                </div>
                <b>{formatPrice(selected.price)}</b>
              </div>
            )}

            <label>
              Guest name
              <input
                name="customerName"
                autoComplete="name"
                required
                maxLength={100}
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                placeholder="Full name"
              />
            </label>

            <div className="reservation-field-group">
              <div className="reservation-field-header">
                <span>Preferred date</span>
                <div className="quick-date-row">
                  {quickDates.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={dateStr === opt.value ? "slot-chip is-selected" : "slot-chip"}
                      onClick={() => setDateStr(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <input
                type="date"
                aria-label="Preferred date"
                name="bookingDate"
                required
                min={minDate}
                value={dateStr}
                onChange={(event) => setDateStr(event.target.value)}
              />
            </div>

            <div className="reservation-field-group">
              <div className="reservation-field-header">
                <span>Preferred time</span>
                <button
                  type="button"
                  className="text-toggle-link"
                  onClick={() => setCustomTimeMode((prev) => !prev)}
                >
                  {customTimeMode ? "Use quick slots" : "Custom time"}
                </button>
              </div>

              {customTimeMode ? (
                <input
                  type="time"
                  aria-label="Custom appointment time"
                  name="bookingTime"
                  required
                  value={timeStr}
                  onChange={(event) => setTimeStr(event.target.value)}
                />
              ) : (
                <div className="time-slot-grid" role="group" aria-label="Available studio hours">
                  {SALON_TIME_SLOTS.map((slot) => {
                    const slotDate = combineLocalDateAndTime(dateStr, slot);
                    const isPastSlot =
                      isTodaySelected && slotDate !== null && slotDate.getTime() <= nowTimestamp;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isPastSlot}
                        className={timeStr === slot ? "slot-chip is-selected" : "slot-chip"}
                        onClick={() => setTimeStr(slot)}
                      >
                        {formatSlotLabel(slot)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <label className="hidden" aria-hidden="true">
              Leave this empty
              <input name="trap" tabIndex={-1} autoComplete="off" />
            </label>

            {error && (
              <p role="alert" className="text-destructive text-xs">
                {error}
              </p>
            )}

            <Button
              type="submit"
              className="w-full"
              disabled={booking.isPending || !selected || !customerName.trim()}
            >
              {booking.isPending ? "Reserving…" : "Confirm appointment"}
              <CalendarDays size={17} />
            </Button>

            <p className="form-note">
              <Sparkles size={12} /> Times are verified on confirm to prevent overlapping visits.
            </p>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
