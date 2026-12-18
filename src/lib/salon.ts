import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";

export type Service = Tables<"services">;

export const SERVICE_CATEGORIES = ["Cut & Style", "Color", "Treatments"] as const;

export const IMAGE_KEY_OPTIONS = [
  { value: "cut", label: "Precision Cut" },
  { value: "style", label: "Signature Blowout" },
  { value: "color", label: "Color & Highlights" },
  { value: "beard", label: "Beard & Grooming" },
  { value: "treatment", label: "Scalp & Ritual" },
] as const;

export const SALON_TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
] as const;

export type ServiceSortOption = "featured" | "price-asc" | "price-desc" | "duration-asc";

export const bookingInput = z.object({
  serviceId: z.number().int().positive(),
  customerName: z.string().trim().min(1).max(100),
  startTime: z.string().datetime({ offset: true }),
  trap: z.string().max(200).default(""),
});

export const serviceInput = z.object({
  name: z.string().trim().min(1).max(100),
  duration_minutes: z.number().int().min(1).max(480),
  price: z.number().min(0).max(99999),
  description: z.string().trim().max(500).default(""),
  category: z.string().trim().min(1).max(50).default("Cut & Style"),
  image_key: z.string().trim().min(1).max(30).default("cut"),
});

export const serviceUpdateInput = serviceInput.extend({
  id: z.number().int().positive(),
  active: z.boolean().default(true),
});

export function validateFuture(start: string, now = Date.now()) {
  return new Date(start).getTime() > now;
}

export function overlaps(
  start: number,
  duration: number,
  existingStart: number,
  existingDuration: number,
) {
  return (
    start < existingStart + existingDuration * 60000 && start + duration * 60000 > existingStart
  );
}

export function formatPrice(price: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: price % 1 === 0 ? 0 : 2,
  }).format(price);
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
}

export function formatSlotLabel(time24: string) {
  const [hourStr, minuteStr] = time24.split(":");
  const hour = Number(hourStr);
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${hour12}:${minuteStr} ${period}`;
}

export function toLocalDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getQuickDateOptions(baseNow = new Date()) {
  return [1, 2, 3, 5].map((offsetDays) => {
    const target = new Date(baseNow);
    target.setDate(target.getDate() + offsetDays);
    const value = toLocalDateInputValue(target);
    const label =
      offsetDays === 1
        ? "Tomorrow"
        : target.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    return { value, label };
  });
}

export function combineLocalDateAndTime(dateStr: string, timeStr: string) {
  if (!dateStr || !timeStr) return null;
  const parsed = new Date(`${dateStr}T${timeStr}:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

export function formatTimeRange(startIso: string, durationMinutes: number) {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return "";
  const end = new Date(start.getTime() + durationMinutes * 60000);
  const fmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function getServiceCategories(services: Service[]) {
  const seen = new Set<string>(["All services"]);
  for (const service of services) {
    if (service.category) seen.add(service.category);
  }
  return Array.from(seen);
}

export function filterAndSortServices(
  services: Service[],
  options: {
    category?: string | undefined;
    query?: string | undefined;
    sort?: ServiceSortOption | undefined;
  },
) {
  const normalizedQuery = options.query?.trim().toLowerCase() ?? "";
  const filtered = services.filter((service) => {
    const matchesCategory =
      !options.category ||
      options.category === "All services" ||
      service.category === options.category;
    if (!matchesCategory) return false;
    if (!normalizedQuery) return true;
    return (
      service.name.toLowerCase().includes(normalizedQuery) ||
      service.description.toLowerCase().includes(normalizedQuery) ||
      service.category.toLowerCase().includes(normalizedQuery)
    );
  });

  const sort = options.sort ?? "featured";
  if (sort === "featured") return filtered;

  return [...filtered].sort((a, b) => {
    if (sort === "price-asc") return a.price - b.price;
    if (sort === "price-desc") return b.price - a.price;
    return a.duration_minutes - b.duration_minutes;
  });
}

export function splitBookingsByTime<T extends { start_time: string }>(
  bookings: T[],
  now = Date.now(),
) {
  const upcoming: T[] = [];
  const past: T[] = [];

  for (const booking of bookings) {
    if (new Date(booking.start_time).getTime() > now) {
      upcoming.push(booking);
    } else {
      past.push(booking);
    }
  }

  // Upcoming appointments read soonest-first so guests see their next visit immediately.
  upcoming.sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime());
  return { upcoming, past };
}
