import { CalendarDays, Clock, Download, XCircle } from 'lucide-react';
import { formatCurrency, formatDate, formatDateTime, formatTime } from '../../lib/format';
import type { Schedule, TransportBooking } from '../../lib/types';
import { Badge, type BadgeTone } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ModeIcon } from './ModeIcon';
import { RouteLine } from './RouteLine';
import { normalizeMode, seatsOfBooking } from './helpers';

export interface BookingCardProps {
  booking: TransportBooking;
  schedule: Schedule | undefined;
  downloading: boolean;
  onDownload: (booking: TransportBooking) => void;
  onCancel: (booking: TransportBooking) => void;
}

const INACTIVE_STATUSES = new Set(['cancelled', 'canceled', 'expired']);

export function BookingCard({
  booking,
  schedule,
  downloading,
  onDownload,
  onCancel,
}: BookingCardProps) {
  const seats = seatsOfBooking(booking.seats, booking.seat);
  const normalizedStatus = booking.status.trim().toLowerCase();
  const cancellable = !INACTIVE_STATUSES.has(normalizedStatus);
  const statusTone: BadgeTone | undefined = normalizedStatus === 'held' ? 'sun' : undefined;
  const mode = schedule ? normalizeMode(schedule.mode) : 'Bus';

  return (
    <article className="tp-booking-card" aria-label={`Booking ${booking.bookingReference}`}>
      <header className="tp-booking-head">
        <div className="tp-booking-id">
          <span className="tp-booking-ref">{booking.bookingReference}</span>
          <Badge tone={statusTone} dot>
            {booking.status}
          </Badge>
        </div>
        <span className="tp-booking-created">Booked {formatDateTime(booking.createdAt)}</span>
      </header>

      {schedule ? (
        <div className="tp-booking-route">
          <span className="tp-mode-chip">
            <ModeIcon mode={mode} size={15} />
            {mode}
          </span>
          <RouteLine origin={schedule.origin} destination={schedule.destination} compact />
          <div className="tp-booking-when">
            <span>
              <CalendarDays size={15} strokeWidth={1.9} aria-hidden="true" />
              {formatDate(schedule.date)}
            </span>
            <span>
              <Clock size={15} strokeWidth={1.9} aria-hidden="true" />
              Departure {formatTime(schedule.departureTime)}
            </span>
          </div>
        </div>
      ) : (
        <p className="tp-booking-fallback">
          Schedule <code>{booking.scheduleId.slice(0, 8).toUpperCase()}</code> · route details
          unavailable
        </p>
      )}

      <div className="tp-booking-seats">
        <span className="tp-booking-label">
          Seats <span className="tp-booking-seatcount">({seats.length})</span>
        </span>
        <ul className="tp-seat-chips" aria-label="Booked seats">
          {seats.map((seat) => (
            <li key={seat}>Seat {seat}</li>
          ))}
        </ul>
      </div>

      <footer className="tp-booking-foot">
        <div className="tp-booking-total">
          <span className="tp-booking-label">Total amount</span>
          <strong className="tp-booking-amount">{formatCurrency(booking.totalAmount)}</strong>
        </div>
        <div className="tp-booking-actions">
          {booking.ticketId ? (
            <Button
              variant="secondary"
              size="sm"
              icon={<Download size={16} aria-hidden="true" />}
              loading={downloading}
              onClick={() => onDownload(booking)}
            >
              Download ticket
            </Button>
          ) : null}
          {cancellable ? (
            <Button
              variant="ghost"
              size="sm"
              className="tp-booking-cancel"
              icon={<XCircle size={16} aria-hidden="true" />}
              onClick={() => onCancel(booking)}
            >
              Cancel booking
            </Button>
          ) : null}
        </div>
      </footer>
    </article>
  );
}
