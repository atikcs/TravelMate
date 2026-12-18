import { useCallback, useEffect, useMemo, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { transportApi } from '../../lib/api';
import { formatCurrency, formatDate, formatTime, titleCase } from '../../lib/format';
import type { BookingInput, Schedule, Seat } from '../../lib/types';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { RouteLine } from './RouteLine';
import { errorMessage, isConflict, isSeatAvailable, normalizeMode } from './helpers';

export interface SeatPickerModalProps {
  schedule: Schedule;
  onClose: () => void;
  onSchedulesChanged: () => void;
}

/** Column plan for a 2 + aisle + 2 cabin row; -1 marks the aisle. */
const SEAT_COLUMNS = [0, 1, -1, 2, 3] as const;
const SKELETON_SEATS = Array.from({ length: 16 }, (_, index) => index);

export function SeatPickerModal({ schedule, onClose, onSchedulesChanged }: SeatPickerModalProps) {
  const toast = useToast();
  const [seats, setSeats] = useState<Seat[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [booking, setBooking] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);

    transportApi
      .seats(schedule.id)
      .then((data) => {
        if (cancelled) return;
        const ordered = [...data].sort((a, b) => a.seatNumber - b.seatNumber);
        setSeats(ordered);
        // Drop any selection that is no longer free after a refresh.
        setSelected((current) =>
          current.filter((number) =>
            ordered.some((seat) => seat.seatNumber === number && isSeatAvailable(seat)),
          ),
        );
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setSeats([]);
        setLoadError(errorMessage(error, 'Could not load the seat map.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [schedule.id, reloadKey]);

  const rows = useMemo(() => {
    const chunks: Seat[][] = [];
    for (let index = 0; index < seats.length; index += 4) {
      chunks.push(seats.slice(index, index + 4));
    }
    return chunks;
  }, [seats]);

  const toggleSeat = useCallback((seat: Seat) => {
    if (!isSeatAvailable(seat)) return;
    setSelected((current) =>
      current.includes(seat.seatNumber)
        ? current.filter((number) => number !== seat.seatNumber)
        : [...current, seat.seatNumber],
    );
  }, []);

  const refreshSeats = () => setReloadKey((key) => key + 1);
  const total = schedule.price * selected.length;
  const mode = normalizeMode(schedule.mode);
  const handleClose = () => {
    if (!booking) onClose();
  };

  const handleBook = async () => {
    if (selected.length === 0 || booking) return;
    setBooking(true);
    try {
      const payload: BookingInput = {
        scheduleId: schedule.id,
        seats: [...selected].sort((a, b) => a - b),
        holdOnly: false,
      };
      const result = await transportApi.book(payload);
      const ticketNote = result.ticketId
        ? ` · Ticket ${result.ticketId.slice(0, 8).toUpperCase()}`
        : '';
      toast.success(`Booking ${result.bookingReference} confirmed${ticketNote}`);
      setSelected([]);
      refreshSeats();
      onSchedulesChanged();
    } catch (error) {
      if (isConflict(error)) {
        toast.error(
          `${errorMessage(error, 'Some of those seats were just taken.')} Seat map refreshed.`,
        );
        setSelected([]);
        refreshSeats();
        onSchedulesChanged();
      } else {
        toast.error(errorMessage(error, 'Could not complete the booking. Please try again.'));
      }
    } finally {
      setBooking(false);
    }
  };

  return (
    <Modal
      open
      onClose={handleClose}
      size="lg"
      className="tp-seat-modal"
      eyebrow={`${mode} · ${formatDate(schedule.date)} · ${formatTime(schedule.departureTime)}`}
      title={`${schedule.origin} to ${schedule.destination}`}
      footer={
        <div className="tp-seat-foot">
          <div className="tp-seat-total" aria-live="polite">
            <span className="tp-seat-total-label">
              {selected.length === 0
                ? 'Select seats to see the total'
                : `${selected.length} ${selected.length === 1 ? 'seat' : 'seats'} × ${formatCurrency(schedule.price)}`}
            </span>
            <strong className="tp-seat-total-value">{formatCurrency(total)}</strong>
          </div>
          <div className="tp-seat-foot-actions">
            <Button variant="ghost" onClick={handleClose} disabled={booking}>
              Close
            </Button>
            <Button
              onClick={handleBook}
              loading={booking}
              disabled={selected.length === 0 || loading}
            >
              Book seats
            </Button>
          </div>
        </div>
      }
    >
      <div className="tp-seat-body">
        <RouteLine origin={schedule.origin} destination={schedule.destination} compact />

        <ul className="tp-seat-legend" aria-label="Seat legend">
          <li>
            <span className="tp-seat-swatch tp-seat-swatch-available" aria-hidden="true" /> Available
          </li>
          <li>
            <span className="tp-seat-swatch tp-seat-swatch-selected" aria-hidden="true" /> Selected
          </li>
          <li>
            <span className="tp-seat-swatch tp-seat-swatch-booked" aria-hidden="true" /> Booked
          </li>
          <li>
            <span className="tp-seat-swatch tp-seat-swatch-held" aria-hidden="true" /> Held
          </li>
        </ul>

        {loading ? (
          <div className="tp-seat-loading" aria-busy="true">
            <div className="tp-seat-loading-grid" aria-hidden="true">
              {SKELETON_SEATS.map((item) => (
                <Skeleton key={item} variant="card" height={44} />
              ))}
            </div>
            <span className="sr-only" role="status">
              Loading seat map…
            </span>
          </div>
        ) : loadError ? (
          <div className="tp-alert" role="alert">
            <span className="tp-alert-copy">
              <CircleAlert size={17} aria-hidden="true" /> {loadError}
            </span>
            <Button size="sm" variant="secondary" onClick={refreshSeats}>
              Try again
            </Button>
          </div>
        ) : rows.length === 0 ? (
          <p className="tp-inline-empty">
            This departure has no seat map yet. Try again in a moment.
          </p>
        ) : (
          <div className="tp-cabin">
            <div className="tp-cabin-front" aria-hidden="true">
              Front of vehicle
            </div>
            <div className="tp-seat-grid" role="group" aria-label="Seat map">
              {rows.map((row, rowIndex) => (
                <div className="tp-seat-row" key={`row-${rowIndex}`}>
                  {SEAT_COLUMNS.map((column) => {
                    if (column < 0) {
                      return (
                        <span
                          className="tp-seat-aisle"
                          aria-hidden="true"
                          key={`aisle-${rowIndex}`}
                        />
                      );
                    }
                    const seat = row[column];
                    if (!seat) {
                      return (
                        <span
                          className="tp-seat-gap"
                          aria-hidden="true"
                          key={`gap-${rowIndex}-${column}`}
                        />
                      );
                    }
                    return (
                      <SeatButton
                        key={seat.id}
                        seat={seat}
                        selected={selected.includes(seat.seatNumber)}
                        onToggle={toggleSeat}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

interface SeatButtonProps {
  seat: Seat;
  selected: boolean;
  onToggle: (seat: Seat) => void;
}

function SeatButton({ seat, selected, onToggle }: SeatButtonProps) {
  const available = isSeatAvailable(seat);
  const statusClass = selected
    ? 'selected'
    : seat.status === 'Held'
      ? 'held'
      : seat.status === 'Booked'
        ? 'booked'
        : 'available';
  const statusLabel = selected ? 'selected' : seat.status.toLowerCase();
  const seatClass = titleCase(seat.class);

  return (
    <button
      type="button"
      className={`tp-seat tp-seat-${statusClass}`}
      aria-pressed={available ? selected : undefined}
      aria-label={`Seat ${seat.seatNumber}, ${statusLabel}`}
      title={`Seat ${seat.seatNumber}${seatClass ? ` · ${seatClass}` : ''} · ${selected ? 'Selected' : seat.status}`}
      disabled={!available}
      onClick={() => onToggle(seat)}
    >
      {seat.seatNumber}
    </button>
  );
}
