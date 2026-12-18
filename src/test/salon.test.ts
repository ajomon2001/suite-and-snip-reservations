import { describe, expect, it } from "vitest";
import {
  bookingInput,
  combineLocalDateAndTime,
  filterAndSortServices,
  formatDuration,
  formatPrice,
  formatSlotLabel,
  getServiceCategories,
  overlaps,
  serviceInput,
  serviceUpdateInput,
  splitBookingsByTime,
  validateFuture,
  type Service,
} from "@/lib/salon";

const sampleServices: Service[] = [
  {
    id: 1,
    name: "Haircut",
    duration_minutes: 30,
    price: 20,
    description: "A considered cut, tailored to your features.",
    category: "Cut & Style",
    image_key: "cut",
    active: true,
  },
  {
    id: 2,
    name: "Color & Highlights",
    duration_minutes: 120,
    price: 95,
    description: "Dimensional color and luminous highlights.",
    category: "Color",
    image_key: "color",
    active: true,
  },
  {
    id: 3,
    name: "Hair & Scalp Ritual",
    duration_minutes: 60,
    price: 55,
    description: "A restorative treatment for healthy hair.",
    category: "Treatments",
    image_key: "treatment",
    active: true,
  },
];

describe("Imported reservation rules", () => {
  it("accepts only future appointment times", () => {
    expect(validateFuture("2026-12-18T10:00:00Z", Date.parse("2026-12-17T10:00:00Z"))).toBe(true);
    expect(validateFuture("2026-12-17T10:00:00Z", Date.parse("2026-12-17T10:00:00Z"))).toBe(false);
    expect(validateFuture("2026-12-16T10:00:00Z", Date.parse("2026-12-17T10:00:00Z"))).toBe(false);
  });

  it("rejects overlapping times and permits adjacent appointments", () => {
    const start = Date.parse("2026-12-18T10:00:00Z");
    expect(overlaps(start + 15 * 60000, 30, start, 30)).toBe(true);
    expect(overlaps(start - 15 * 60000, 30, start, 30)).toBe(true);
    expect(overlaps(start + 30 * 60000, 30, start, 30)).toBe(false);
  });

  it("requires a customer name and an existing-format service ID", () => {
    expect(
      bookingInput.safeParse({
        serviceId: 1,
        customerName: " ",
        startTime: "2026-12-18T10:00:00Z",
      }).success,
    ).toBe(false);
    expect(
      bookingInput.safeParse({
        serviceId: 0,
        customerName: "Alex",
        startTime: "2026-12-18T10:00:00Z",
      }).success,
    ).toBe(false);
  });

  it("preserves positive service durations and nonnegative prices", () => {
    expect(
      serviceInput.safeParse({ name: "Haircut", duration_minutes: 30, price: 20 }).success,
    ).toBe(true);
    expect(
      serviceInput.safeParse({ name: "Haircut", duration_minutes: 0, price: 20 }).success,
    ).toBe(false);
    expect(
      serviceInput.safeParse({ name: "Haircut", duration_minutes: 30, price: -1 }).success,
    ).toBe(false);
  });
});

describe("Enhanced salon helpers", () => {
  it("validates service update payloads with id and active flag", () => {
    expect(
      serviceUpdateInput.safeParse({
        id: 2,
        name: "Gloss & Tone",
        duration_minutes: 45,
        price: 65,
        active: false,
      }).success,
    ).toBe(true);
    expect(
      serviceUpdateInput.safeParse({
        id: 0,
        name: "Gloss & Tone",
        duration_minutes: 45,
        price: 65,
      }).success,
    ).toBe(false);
  });

  it("filters and sorts services by category, search query, price, and duration", () => {
    expect(getServiceCategories(sampleServices)).toEqual([
      "All services",
      "Cut & Style",
      "Color",
      "Treatments",
    ]);
    expect(filterAndSortServices(sampleServices, { category: "Color" })).toHaveLength(1);
    expect(filterAndSortServices(sampleServices, { query: "scalp" })[0]?.id).toBe(3);
    expect(filterAndSortServices(sampleServices, { sort: "price-desc" }).map((s) => s.id)).toEqual([
      2, 3, 1,
    ]);
    expect(
      filterAndSortServices(sampleServices, { sort: "duration-asc" }).map((s) => s.id),
    ).toEqual([1, 3, 2]);
  });

  it("splits upcoming and past bookings with upcoming sorted soonest-first", () => {
    const now = Date.parse("2026-12-18T12:00:00Z");
    const result = splitBookingsByTime(
      [
        { id: "later", start_time: "2026-12-20T10:00:00Z" },
        { id: "past", start_time: "2026-12-17T10:00:00Z" },
        { id: "sooner", start_time: "2026-12-19T09:00:00Z" },
      ],
      now,
    );
    expect(result.upcoming.map((b) => b.id)).toEqual(["sooner", "later"]);
    expect(result.past.map((b) => b.id)).toEqual(["past"]);
  });

  it("formats durations, prices, slot labels, and combines local date/time safely", () => {
    expect(formatPrice(55)).toBe("$55");
    expect(formatPrice(55.5)).toBe("$55.50");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(60)).toBe("1 hr");
    expect(formatDuration(90)).toBe("1 hr 30 min");
    expect(formatSlotLabel("09:30")).toBe("9:30 AM");
    expect(formatSlotLabel("14:00")).toBe("2:00 PM");
    expect(combineLocalDateAndTime("2026-12-20", "10:30")).toBeInstanceOf(Date);
    expect(combineLocalDateAndTime("", "10:30")).toBeNull();
  });
});
