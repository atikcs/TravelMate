import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/cx';

export type BadgeTone = 'neutral' | 'accent' | 'sage' | 'sun' | 'sky' | 'rose' | 'ink';

const STATUS_TONES: Record<string, BadgeTone> = {
  published: 'sage',
  active: 'sage',
  confirmed: 'sage',
  accepted: 'sage',
  approved: 'sage',
  completed: 'sage',
  complete: 'sage',
  success: 'sage',
  succeeded: 'sage',
  available: 'sage',
  open: 'sage',
  paid: 'sage',
  verified: 'sage',

  pending: 'sun',
  processing: 'sun',
  'in progress': 'sun',
  'in-progress': 'sun',
  awaiting: 'sun',
  upcoming: 'sun',
  hold: 'sun',
  'on hold': 'sun',
  waitlist: 'sun',
  waitlisted: 'sun',
  limited: 'sun',
  review: 'sun',
  'under review': 'sun',

  booked: 'sky',
  scheduled: 'sky',
  reserved: 'sky',
  matched: 'sky',
  departed: 'sky',
  'en route': 'sky',
  'en-route': 'sky',
  forming: 'sky',

  cancelled: 'rose',
  canceled: 'rose',
  rejected: 'rose',
  declined: 'rose',
  failed: 'rose',
  error: 'rose',
  expired: 'rose',
  unavailable: 'rose',
  suspended: 'rose',
  overdue: 'rose',
  full: 'rose',

  featured: 'accent',
  popular: 'accent',
  new: 'accent',
  custom: 'accent',
  premium: 'accent',
  recommended: 'accent',

  draft: 'neutral',
  archived: 'neutral',
  inactive: 'neutral',
  past: 'neutral',
  hidden: 'neutral',
  private: 'neutral',
  paused: 'neutral',
};

/** Maps a status label to a badge tone. Unknown values fall back to neutral. */
export function getStatusTone(status: string): BadgeTone {
  const key = status.trim().toLowerCase().replace(/[_]+/g, ' ').replace(/\s+/g, ' ');
  return STATUS_TONES[key] ?? 'neutral';
}

export interface BadgeProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  children?: ReactNode;
  /** Omit to infer the tone from a text status (e.g. "Published", "Pending"). */
  tone?: BadgeTone;
  dot?: boolean;
}

export function Badge({ children, tone, dot = false, className, ...rest }: BadgeProps) {
  const inferred =
    typeof children === 'string' || typeof children === 'number'
      ? getStatusTone(String(children))
      : 'neutral';
  const resolvedTone = tone ?? inferred;

  return (
    <span className={cx('badge', `badge-${resolvedTone}`, className)} {...rest}>
      {dot ? <span className="badge-dot" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
