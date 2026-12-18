import { ArrowRight } from 'lucide-react';
import { cx } from '../../lib/cx';

export interface RouteLineProps {
  origin: string;
  destination: string;
  compact?: boolean;
}

/** Dotted origin-to-destination motif shared by schedule, booking and route cards. */
export function RouteLine({ origin, destination, compact = false }: RouteLineProps) {
  return (
    <div className={cx('tp-route', compact ? 'tp-route-sm' : null)}>
      <span className="tp-city">{origin}</span>
      <span className="tp-route-line" aria-hidden="true">
        <span className="tp-route-dot" />
        <span className="tp-route-track" />
        <ArrowRight size={15} strokeWidth={2.2} />
      </span>
      <span className="tp-city">{destination}</span>
    </div>
  );
}
