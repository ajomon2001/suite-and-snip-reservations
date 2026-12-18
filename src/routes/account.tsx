import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Clock3,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useCustomer, AuthForm, Reservation } from "@/components/reservation";
import { SalonHeader, SalonFooter } from "@/components/salon-layout";
import {
  getAccount,
  cancelBooking,
  addService,
  updateService,
  deleteService,
} from "@/lib/salon.functions";
import { supabase } from "@/integrations/supabase/client";
import { servicesQuery, pageMeta } from "@/lib/salon-queries";
import {
  IMAGE_KEY_OPTIONS,
  SERVICE_CATEGORIES,
  formatDuration,
  formatPrice,
  formatTimeRange,
  serviceInput,
  serviceUpdateInput,
  splitBookingsByTime,
  type Service,
} from "@/lib/salon";
import { getServiceMedia } from "@/lib/salon-media";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/account")({
  head: () =>
    pageMeta(
      "My Appointments — BookIt Hair Studio",
      "Sign in to view and manage your BookIt Hair Studio appointments. Salon owners can manage their service menu and customer reservations.",
    ),
  component: Account,
});

type BookingTab = "upcoming" | "past" | "all";

function Account() {
  const { user, ready, recovery } = useCustomer();
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const [rebookServiceId, setRebookServiceId] = useState<number | null>(null);
  const [bookingTab, setBookingTab] = useState<BookingTab>("upcoming");
  const [bookingQuery, setBookingQuery] = useState("");
  const [notice, setNotice] = useState("");
  const [recoveryDismissed, setRecoveryDismissed] = useState(false);

  const [bookingToCancel, setBookingToCancel] = useState<{
    id: string;
    serviceName: string;
    customerName: string;
  } | null>(null);
  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const queryClient = useQueryClient();
  const load = useServerFn(getAccount);
  const cancel = useServerFn(cancelBooking);
  const add = useServerFn(addService);
  const update = useServerFn(updateService);
  const remove = useServerFn(deleteService);

  const account = useQuery({
    queryKey: ["account", user?.id, page],
    queryFn: () => load({ data: { page } }),
    enabled: !!user,
  });
  const services = useQuery(servicesQuery);

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["account"] });
    await queryClient.invalidateQueries({ queryKey: ["services"] });
  };

  const cancellation = useMutation({
    mutationFn: cancel,
    onSuccess: async () => {
      setBookingToCancel(null);
      setNotice("Appointment cancelled.");
      toast.success("Appointment cancelled.");
      await invalidate();
    },
    onError: (e) => {
      setBookingToCancel(null);
      setNotice(e.message);
      toast.error(e.message);
    },
  });

  const serviceAdd = useMutation({
    mutationFn: add,
    onSuccess: async () => {
      setNotice("Service added to studio menu.");
      toast.success("Service added to studio menu.");
      await invalidate();
    },
    onError: (e) => {
      setNotice(e.message);
      toast.error(e.message);
    },
  });

  const serviceUpdate = useMutation({
    mutationFn: update,
    onSuccess: async () => {
      setEditingService(null);
      setNotice("Service updated.");
      toast.success("Service updated.");
      await invalidate();
    },
    onError: (e) => {
      setNotice(e.message);
      toast.error(e.message);
    },
  });

  const serviceDelete = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      setServiceToDelete(null);
      setNotice("Service deleted.");
      toast.success("Service deleted.");
      await invalidate();
    },
    onError: (e) => {
      setServiceToDelete(null);
      setNotice(e.message);
      toast.error(e.message);
    },
  });

  const reset = useMutation({
    mutationFn: async (password: string) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    onSuccess: () => {
      setRecoveryDismissed(true);
      setNotice("Password updated.");
      toast.success("Password updated.");
    },
    onError: (e) => {
      setNotice(e.message);
      toast.error(e.message);
    },
  });

  const openReservationModal = (serviceId: number | null = null) => {
    setRebookServiceId(serviceId);
    setOpen(true);
  };

  const allBookings = useMemo(() => account.data?.bookings ?? [], [account.data?.bookings]);
  const { upcoming, past } = useMemo(() => splitBookingsByTime(allBookings), [allBookings]);

  const filteredBookings = useMemo(() => {
    const baseList =
      bookingTab === "upcoming" ? upcoming : bookingTab === "past" ? past : allBookings;
    const q = bookingQuery.trim().toLowerCase();
    if (!q) return baseList;
    return baseList.filter(
      (b) =>
        b.customer_name.toLowerCase().includes(q) ||
        (b.services?.name ?? "").toLowerCase().includes(q),
    );
  }, [allBookings, upcoming, past, bookingTab, bookingQuery]);

  const upcomingRevenue = useMemo(
    () => upcoming.reduce((sum, b) => sum + (b.services?.price ?? 0), 0),
    [upcoming],
  );

  const activeServiceCount = useMemo(
    () => (account.data?.services ?? []).filter((s) => s.active).length,
    [account.data?.services],
  );

  return (
    <>
      <SalonHeader onBook={() => openReservationModal(null)} />
      <main id="main-content" className="interior-page account-page">
        <span className="eyebrow">YOUR TIME, BEAUTIFULLY PLANNED</span>
        <h1>
          My <em>appointments.</em>
        </h1>

        {!ready ? (
          <p className="page-intro">Loading your account…</p>
        ) : !user ? (
          <section className="account-auth">
            <h2>Welcome back.</h2>
            <p>
              Sign in to manage your appointments, or create an account to book your first visit.
            </p>
            <AuthForm />
          </section>
        ) : (
          <>
            <div className="account-top">
              <div className="account-identity">
                <span>Signed in as</span>
                <strong>{user.email}</strong>
                {account.data?.isOwner && (
                  <Badge variant="secondary" className="owner-badge">
                    <ShieldCheck size={12} />
                    Salon Owner
                  </Badge>
                )}
              </div>
              <div className="account-top-actions">
                <Button type="button" onClick={() => openReservationModal(null)}>
                  <Plus size={15} />
                  New reservation
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={async () => {
                    await queryClient.cancelQueries();
                    queryClient.clear();
                    await supabase.auth.signOut();
                  }}
                >
                  <LogOut size={15} />
                  Sign out
                </Button>
              </div>
            </div>

            {recovery && !recoveryDismissed && (
              <form
                className="recovery-card"
                onSubmit={(e) => {
                  e.preventDefault();
                  reset.mutate(String(new FormData(e.currentTarget).get("password")));
                }}
              >
                <label>
                  New password
                  <input name="password" type="password" minLength={8} required />
                </label>
                <Button type="submit" disabled={reset.isPending}>
                  Update password
                </Button>
              </form>
            )}

            {notice && (
              <p role="status" className="account-notice">
                {notice}
              </p>
            )}

            {account.isPending ? (
              <p className="page-intro">Loading appointments…</p>
            ) : account.error ? (
              <p role="alert" className="text-destructive">
                {account.error.message}
              </p>
            ) : (
              <>
                <div className="account-kpi-grid">
                  <div className="account-kpi-card">
                    <span>Upcoming visits</span>
                    <strong>{upcoming.length}</strong>
                  </div>
                  <div className="account-kpi-card">
                    <span>Past visits</span>
                    <strong>{past.length}</strong>
                  </div>
                  {account.data.isOwner ? (
                    <>
                      <div className="account-kpi-card">
                        <span>Active menu items</span>
                        <strong>{activeServiceCount}</strong>
                      </div>
                      <div className="account-kpi-card">
                        <span>Upcoming value</span>
                        <strong>{formatPrice(upcomingRevenue)}</strong>
                      </div>
                    </>
                  ) : (
                    <div className="account-kpi-card account-kpi-wide">
                      <span>Next visit</span>
                      <strong>
                        {upcoming[0]
                          ? `${upcoming[0].services?.name ?? "Salon visit"} · ${new Date(
                              upcoming[0].start_time,
                            ).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                            })}`
                          : "None scheduled"}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="appointments-header">
                  <h2>{account.data.isOwner ? "All salon appointments" : "Your reservations"}</h2>

                  {allBookings.length > 0 && (
                    <div className="appointments-controls">
                      <div
                        className="category-tabs appointment-tabs"
                        role="group"
                        aria-label="Filter appointments"
                      >
                        {(
                          [
                            ["upcoming", `Upcoming (${upcoming.length})`],
                            ["past", `Past (${past.length})`],
                            ["all", `All (${allBookings.length})`],
                          ] as const
                        ).map(([key, label]) => (
                          <button
                            key={key}
                            type="button"
                            aria-pressed={bookingTab === key}
                            onClick={() => setBookingTab(key)}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <label className="search-input-wrap">
                        <Search size={15} aria-hidden="true" />
                        <input
                          type="search"
                          aria-label="Filter appointments"
                          placeholder="Search guest or service…"
                          value={bookingQuery}
                          onChange={(e) => setBookingQuery(e.target.value)}
                        />
                      </label>
                    </div>
                  )}
                </div>

                {!allBookings.length ? (
                  <div className="empty-appointments">
                    <CalendarDays size={34} />
                    <h3>Your next hair day is waiting.</h3>
                    <p>You don’t have any appointments yet.</p>
                    <button
                      type="button"
                      className="button primary-button"
                      onClick={() => openReservationModal(null)}
                    >
                      Book an appointment
                    </button>
                  </div>
                ) : !filteredBookings.length ? (
                  <div className="empty-appointments">
                    <Sparkles size={30} />
                    <h3>No {bookingTab === "all" ? "" : `${bookingTab} `}appointments found.</h3>
                    <p>
                      {bookingQuery
                        ? "Try clearing your search filter."
                        : "Ready for a fresh visit? Reserve your next slot in seconds."}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setBookingTab("all");
                        setBookingQuery("");
                      }}
                    >
                      Show all reservations
                    </Button>
                  </div>
                ) : (
                  <div className="appointment-list">
                    {filteredBookings.map((b) => {
                      const startDate = new Date(b.start_time);
                      const isUpcoming = startDate.getTime() > Date.now();
                      const duration = b.services?.duration_minutes ?? 30;
                      return (
                        <article key={b.id}>
                          <div className="appointment-date">
                            <strong>{startDate.getDate()}</strong>
                            <span>{startDate.toLocaleString("en-US", { month: "short" })}</span>
                          </div>

                          <div className="appointment-details">
                            <div className="appointment-title-row">
                              <h3>{b.services?.name ?? "Salon appointment"}</h3>
                              <Badge variant={isUpcoming ? "default" : "secondary"}>
                                {isUpcoming ? "Upcoming" : "Completed"}
                              </Badge>
                            </div>
                            <p>
                              {startDate.toLocaleDateString("en-US", {
                                weekday: "short",
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}{" "}
                              · {formatTimeRange(b.start_time, duration)}
                            </p>
                            <span className="appointment-meta-line">
                              For {b.customer_name} · {formatDuration(duration)}
                              {b.services?.price != null && ` · ${formatPrice(b.services.price)}`}
                            </span>
                          </div>

                          <div className="appointment-actions">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openReservationModal(b.service_id)}
                            >
                              <RefreshCw size={13} />
                              Rebook
                            </Button>
                            {isUpcoming && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={cancellation.isPending}
                                onClick={() =>
                                  setBookingToCancel({
                                    id: b.id,
                                    serviceName: b.services?.name ?? "Salon appointment",
                                    customerName: b.customer_name,
                                  })
                                }
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}

                {account.data.count > 20 && (
                  <div className="pagination">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={page === 0}
                      onClick={() => setPage(page - 1)}
                    >
                      Previous
                    </Button>
                    <span>Page {page + 1}</span>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={(page + 1) * 20 >= account.data.count}
                      onClick={() => setPage(page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}

                {account.data.isOwner && (
                  <section className="owner-panel">
                    <span className="eyebrow">OWNER WORKSPACE</span>
                    <h2>Manage studio menu</h2>

                    <form
                      className="owner-add-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const formElement = e.currentTarget;
                        const form = new FormData(formElement);
                        const result = serviceInput.safeParse({
                          name: form.get("name"),
                          duration_minutes: Number(form.get("duration")),
                          price: Number(form.get("price")),
                          description: form.get("description"),
                          category: form.get("category"),
                          image_key: form.get("image_key"),
                        });
                        if (!result.success) {
                          setNotice(
                            "Enter a service name, a positive duration (1–480 min), and a nonnegative price.",
                          );
                          return;
                        }
                        serviceAdd.mutate(
                          { data: result.data },
                          { onSuccess: () => formElement.reset() },
                        );
                      }}
                    >
                      <label>
                        Service name
                        <input
                          name="name"
                          required
                          maxLength={100}
                          placeholder="e.g. Gloss & Tone"
                        />
                      </label>
                      <label>
                        Duration (minutes)
                        <input
                          name="duration"
                          type="number"
                          min="1"
                          max="480"
                          required
                          defaultValue="45"
                        />
                      </label>
                      <label>
                        Price ($)
                        <input
                          name="price"
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          defaultValue="65"
                        />
                      </label>
                      <label>
                        Category
                        <select name="category" defaultValue="Cut & Style">
                          {SERVICE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Photo style
                        <select name="image_key" defaultValue="cut">
                          {IMAGE_KEY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Description
                        <input
                          name="description"
                          maxLength={500}
                          placeholder="Short editorial description"
                        />
                      </label>
                      <Button type="submit" disabled={serviceAdd.isPending}>
                        <Plus size={15} />
                        Add service
                      </Button>
                    </form>

                    <div className="owner-services">
                      {account.data.services.map((s) => {
                        const media = getServiceMedia(s.image_key);
                        return (
                          <div key={s.id} className="owner-service-row">
                            <img src={media.url} alt={media.alt} className="owner-service-thumb" />
                            <div className="owner-service-info">
                              <div className="owner-service-title">
                                <strong>{s.name}</strong>
                                <Badge variant={s.active ? "default" : "secondary"}>
                                  {s.active ? "Active" : "Paused"}
                                </Badge>
                              </div>
                              <span>
                                {s.category} · <Clock3 size={12} className="inline" />{" "}
                                {formatDuration(s.duration_minutes)} · {formatPrice(s.price)}
                              </span>
                            </div>

                            <div className="owner-service-actions">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={serviceUpdate.isPending}
                                onClick={() => setEditingService(s)}
                              >
                                <Pencil size={13} />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={serviceUpdate.isPending}
                                onClick={() =>
                                  serviceUpdate.mutate({
                                    data: {
                                      id: s.id,
                                      name: s.name,
                                      duration_minutes: s.duration_minutes,
                                      price: s.price,
                                      description: s.description,
                                      category: s.category,
                                      image_key: s.image_key,
                                      active: !s.active,
                                    },
                                  })
                                }
                              >
                                {s.active ? "Pause" : "Activate"}
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={serviceDelete.isPending}
                                onClick={() => setServiceToDelete(s)}
                              >
                                <Trash2 size={13} />
                                Delete
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        )}

        <Link to="/services" className="text-link">
          Explore the service menu
        </Link>
      </main>
      <SalonFooter />

      <Reservation
        open={open}
        onOpenChange={setOpen}
        services={services.data ?? []}
        initialId={rebookServiceId}
      />

      <AlertDialog
        open={Boolean(bookingToCancel)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setBookingToCancel(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this appointment?</AlertDialogTitle>
            <AlertDialogDescription>
              {bookingToCancel
                ? `This will cancel ${bookingToCancel.serviceName} for ${bookingToCancel.customerName} and release the time slot.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep appointment</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (bookingToCancel) {
                  cancellation.mutate({ data: { id: bookingToCancel.id } });
                }
              }}
            >
              Cancel appointment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(serviceToDelete)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setServiceToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {serviceToDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Services with existing appointments cannot be deleted—you can pause them instead to
              hide them from new bookings.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (serviceToDelete) {
                  serviceDelete.mutate({ data: { id: serviceToDelete.id } });
                }
              }}
            >
              Delete service
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={Boolean(editingService)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setEditingService(null);
        }}
      >
        <DialogContent className="reservation-dialog">
          <DialogHeader>
            <DialogTitle>Edit service</DialogTitle>
            <DialogDescription>
              Update service details, pricing, duration, or visibility on the public menu.
            </DialogDescription>
          </DialogHeader>
          {editingService && (
            <form
              className="reservation-form"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                const parsed = serviceUpdateInput.safeParse({
                  id: editingService.id,
                  name: form.get("name"),
                  duration_minutes: Number(form.get("duration")),
                  price: Number(form.get("price")),
                  description: form.get("description"),
                  category: form.get("category"),
                  image_key: form.get("image_key"),
                  active: form.get("active") === "on",
                });
                if (!parsed.success) {
                  setNotice("Please check the service fields and try again.");
                  return;
                }
                serviceUpdate.mutate({ data: parsed.data });
              }}
            >
              <label>
                Service name
                <input name="name" defaultValue={editingService.name} required maxLength={100} />
              </label>
              <label>
                Duration (minutes)
                <input
                  name="duration"
                  type="number"
                  min="1"
                  max="480"
                  required
                  defaultValue={editingService.duration_minutes}
                />
              </label>
              <label>
                Price ($)
                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  defaultValue={editingService.price}
                />
              </label>
              <label>
                Category
                <select name="category" defaultValue={editingService.category}>
                  {SERVICE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Photo style
                <select name="image_key" defaultValue={editingService.image_key}>
                  {IMAGE_KEY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Description
                <input
                  name="description"
                  maxLength={500}
                  defaultValue={editingService.description}
                />
              </label>
              <label className="owner-checkbox-row">
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={editingService.active}
                  className="owner-checkbox"
                />
                <span>Visible on public booking menu</span>
              </label>
              <Button type="submit" disabled={serviceUpdate.isPending}>
                {serviceUpdate.isPending ? "Saving…" : "Save changes"}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
