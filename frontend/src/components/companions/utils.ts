import { ApiError } from '../../lib/api';

/** Extracts a human-readable message from an API or network error. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error && err.message) return err.message;
  return 'Something went wrong. Please try again.';
}

/** True when the crew is full or the request's status says so. */
export function isCrewFull(request: {
  members: number;
  maxMembers: number;
  status: string;
}): boolean {
  return request.members >= request.maxMembers || request.status.toLowerCase() === 'full';
}

/** Open seats remaining on a request. */
export function seatsLeft(request: { members: number; maxMembers: number }): number {
  return Math.max(0, request.maxMembers - request.members);
}

/** Crew progress percentage for a progress bar. */
export function crewProgress(members: number, maxMembers: number): number {
  if (maxMembers <= 0) return 0;
  return Math.min(100, Math.round((members / maxMembers) * 100));
}
