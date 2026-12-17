import { z } from 'zod';
import type { Tables } from '@/integrations/supabase/types';
export type Service = Tables<'services'>;
export const bookingInput = z.object({ serviceId: z.number().int().positive(), customerName: z.string().trim().min(1).max(100), startTime: z.string().datetime({ offset: true }), trap: z.string().max(200).default('') });
export const serviceInput = z.object({ name: z.string().trim().min(1).max(100), duration_minutes: z.number().int().min(1).max(480), price: z.number().min(0).max(99999), description: z.string().max(500).default(''), category: z.string().max(50).default('Cut & Style'), image_key: z.string().max(30).default('cut') });
export function validateFuture(start: string, now = Date.now()) { return new Date(start).getTime() > now; }
export function overlaps(start: number, duration: number, existingStart: number, existingDuration: number) { return start < existingStart + existingDuration * 60000 && start + duration * 60000 > existingStart; }
export function formatPrice(price: number) { return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price); }
