import { describe, expect, it } from 'vitest';
import { bookingInput, serviceInput, validateFuture, overlaps } from '@/lib/salon';
describe('Imported reservation rules', () => {
  it('accepts only future appointment times', () => {
    expect(validateFuture('2026-12-18T10:00:00Z', Date.parse('2026-12-17T10:00:00Z'))).toBe(true);
    expect(validateFuture('2026-12-17T10:00:00Z', Date.parse('2026-12-17T10:00:00Z'))).toBe(false);
    expect(validateFuture('2026-12-16T10:00:00Z', Date.parse('2026-12-17T10:00:00Z'))).toBe(false);
  });
  it('rejects overlapping times and permits adjacent appointments', () => {
    const start = Date.parse('2026-12-18T10:00:00Z');
    expect(overlaps(start + 15 * 60000, 30, start, 30)).toBe(true);
    expect(overlaps(start - 15 * 60000, 30, start, 30)).toBe(true);
    expect(overlaps(start + 30 * 60000, 30, start, 30)).toBe(false);
  });
  it('requires a customer name and an existing-format service ID', () => {
    expect(bookingInput.safeParse({ serviceId: 1, customerName: ' ', startTime: '2026-12-18T10:00:00Z' }).success).toBe(false);
    expect(bookingInput.safeParse({ serviceId: 0, customerName: 'Alex', startTime: '2026-12-18T10:00:00Z' }).success).toBe(false);
  });
  it('preserves positive service durations and nonnegative prices', () => {
    expect(serviceInput.safeParse({ name: 'Haircut', duration_minutes: 30, price: 20 }).success).toBe(true);
    expect(serviceInput.safeParse({ name: 'Haircut', duration_minutes: 0, price: 20 }).success).toBe(false);
    expect(serviceInput.safeParse({ name: 'Haircut', duration_minutes: 30, price: -1 }).success).toBe(false);
  });
});
