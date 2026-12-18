import { ApiError } from '../../lib/api';
import { todayISO } from '../../lib/format';
import type { Tour } from '../../lib/types';
import type { BadgeTone } from '../ui/Badge';

export const TOUR_CATEGORIES = ['Adventure', 'Cultural', 'Beach', 'Family', 'General', 'Custom'] as const;
export const TOUR_STATUSES = ['Published', 'Draft', 'Cancelled'] as const;

const CATEGORY_TONES: Record<string, BadgeTone> = {
  adventure: 'accent',
  cultural: 'sun',
  beach: 'sky',
  family: 'sage',
  general: 'neutral',
  custom: 'ink',
};

export function categoryTone(category: string): BadgeTone {
  return CATEGORY_TONES[category.trim().toLowerCase()] ?? 'neutral';
}

export function statusTone(status: string): BadgeTone {
  const key = status.trim().toLowerCase();
  if (key === 'published') return 'sage';
  if (key === 'cancelled') return 'rose';
  return 'neutral';
}

/** Matches a category from the API to its canonical option, keeping unknown values intact. */
export function normalizeCategory(value: string | null | undefined, fallback = 'General'): string {
  const raw = value?.trim() ?? '';
  if (!raw) return fallback;
  return TOUR_CATEGORIES.find((c) => c.toLowerCase() === raw.toLowerCase()) ?? raw;
}

/** Canonical categories plus any custom value already stored on the record. */
export function categoryOptions(current?: string | null): string[] {
  const extra = current?.trim();
  if (extra && !TOUR_CATEGORIES.some((c) => c.toLowerCase() === extra.toLowerCase())) {
    return [...TOUR_CATEGORIES, extra];
  }
  return [...TOUR_CATEGORIES];
}

export function errorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof ApiError || error instanceof Error) return error.message || fallback;
  return fallback;
}

export function seatsLeft(tour: Pick<Tour, 'capacity' | 'booked'>): number {
  return Math.max(0, tour.capacity - tour.booked);
}

export function capacityPercent(tour: Pick<Tour, 'capacity' | 'booked'>): number {
  if (tour.capacity <= 0) return 0;
  return Math.min(100, Math.round((tour.booked / tour.capacity) * 100));
}

export function isPastDate(date: string | null | undefined): boolean {
  return Boolean(date) && (date as string) < todayISO();
}

/** "09:30:00" -> "09:30" for <input type="time"> values. */
export function toTimeInput(time: string | null | undefined): string {
  if (!time) return '';
  const match = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!match) return '';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

/** <input type="time"> value -> "HH:mm:ss" as the API expects for TimeOnly. */
export function fromTimeInput(value: string): string | null {
  if (!value) return null;
  return value.length === 5 ? `${value}:00` : value;
}
