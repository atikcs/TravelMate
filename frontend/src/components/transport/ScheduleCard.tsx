import { formatCurrency, formatDate, formatTime } from '../../lib/format';
import type { Schedule } from '../../lib/types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ModeIcon } from './ModeIcon';
import { RouteLine } from './RouteLine';
import { normalizeMode } from './helpers';

export interface ScheduleCardProps {
  schedule: Schedule;
  onSelect: (schedule: Schedule) => void;
}

export function ScheduleCard({ schedule, onSelect }: ScheduleCardProps) {
  const mode = normalizeMode(schedule.mode);
  const soldOut = schedule.availableSeats <= 0;
  const seatTone = soldOut ? 'rose' : schedule.availableSeats <= 5 ? 'sun' : 'sage';
  const departure = formatTime(schedule.departureTime);

  return (
    <article className="tp-schedule-card">
      <div className="tp-schedule-time">
        <span className="tp-mode-chip">
          <ModeIcon mode={mode} size={15} />
          {mode}
        </span>
        <strong className="tp-time">{departure}</strong>
        <span className="tp-date">{formatDate(schedule.date)}</span>
      </div>

      <div className="tp-schedule-route">
        <RouteLine origin={schedule.origin} destination={schedule.destination} />
        <div className="tp-schedule-meta">
          <Badge tone={seatTone} dot>
            {soldOut ? 'Sold out' : `${schedule.availableSeats} seats available`}
          </Badge>
          <span className="tp-seat-total-note">of {schedule.seats} seats</span>
          <Badge>{schedule.status}</Badge>
        </div>
      </div>

      <div className="tp-schedule-buy">
        <span className="tp-price">{formatCurrency(schedule.price)}</span>
        <Button
          size="sm"
          variant={soldOut ? 'secondary' : 'primary'}
          disabled={soldOut}
          onClick={() => onSelect(schedule)}
          aria-label={
            soldOut
              ? `Sold out: ${mode} from ${schedule.origin} to ${schedule.destination}`
              : `Select seats for ${mode} from ${schedule.origin} to ${schedule.destination} at ${departure}`
          }
        >
          {soldOut ? 'Sold out' : 'Select seats'}
        </Button>
      </div>
    </article>
  );
}
