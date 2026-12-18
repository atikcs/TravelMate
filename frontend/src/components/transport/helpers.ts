import { ApiError } from '../../lib/api';
import type { Seat, TransportMode } from '../../lib/types';

/** Today's date in Bangladesh (UTC+6), matching the API's date rule. */
export function bangladeshTodayISO(): string {
  return new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return fallback;
}

export function isConflict(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409;
}

export function normalizeMode(mode: string): TransportMode {
  return mode === 'Train' ? 'Train' : 'Bus';
}

export function formatDuration(minutes: number | null): string | null {
  if (minutes === null || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (rest > 0) parts.push(`${rest}m`);
  return parts.join(' ');
}

export function seatsOfBooking(seats: number[] | null, seat: number): number[] {
  if (seats && seats.length > 0) return [...seats].sort((a, b) => a - b);
  return [seat];
}

export function isSeatAvailable(seat: Seat): boolean {
  return seat.status === 'Available';
}
