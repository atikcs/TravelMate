import { useEffect, useState } from 'react';
import { CircleAlert, Search, Ticket } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { transportApi } from '../../lib/api';
import { formatCurrency } from '../../lib/format';
import type { Schedule, TransportBooking } from '../../lib/types';
import { AppLink } from '../ui/AppLink';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';
import { BookingCard } from './BookingCard';
import { errorMessage, seatsOfBooking } from './helpers';

export interface MyBookingsTabProps {
  onBrowse: () => void;
}

const SKELETON_CARDS = [0, 1];

export function MyBookingsTab({ onBrowse }: MyBookingsTabProps) {
  const toast = useToast();
  const [bookings, setBookings] = useState<TransportBooking[]>([]);
  const [schedulesById, setSchedulesById] = useState<Map<string, Schedule>>(() => new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [cancelTarget, setCancelTarget] = useState<TransportBooking | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    Promise.all([
      transportApi.myBookings(),
      transportApi.listSchedules().catch(() => [] as Schedule[]),
    ])
      .then(([bookingList, scheduleList]) => {
        if (cancelled) return;
        setBookings(bookingList);
        setSchedulesById(new Map(scheduleList.map((schedule) => [schedule.id, schedule])));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(errorMessage(err, 'Could not load your bookings.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleDownload = async (booking: TransportBooking) => {
    if (!booking.ticketId) return;
    setDownloadingId(booking.id);
    try {
      const { blob, filename } = await transportApi.downloadTicket(booking.ticketId);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Ticket for ${booking.bookingReference} downloaded.`);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not download the ticket.'));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      await transportApi.cancelBooking(cancelTarget.id);
      toast.success(`Booking ${cancelTarget.bookingReference} cancelled.`);
      setCancelTarget(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not cancel the booking.'));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="tp-booking-list" aria-busy="true">
        {SKELETON_CARDS.map((item) => (
          <div className="tp-booking-card tp-booking-card-skeleton" key={item} aria-hidden="true">
            <div className="tp-skeleton-stack">
              <Skeleton variant="text" width="35%" height={22} />
              <Skeleton variant="text" width="65%" height={22} />
              <Skeleton variant="text" width="50%" />
            </div>
            <div className="tp-skeleton-row">
              <Skeleton variant="text" width="7rem" height={20} />
              <Skeleton variant="text" width="13rem" height={44} />
            </div>
          </div>
        ))}
        <span className="sr-only" role="status">
          Loading your bookings…
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="tp-alert" role="alert">
        <span className="tp-alert-copy">
          <CircleAlert size={17} aria-hidden="true" /> {error}
        </span>
        <Button size="sm" variant="secondary" onClick={() => setReloadKey((key) => key + 1)}>
          Try again
        </Button>
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <EmptyState
        headingLevel={2}
        icon={Ticket}
        title="No bookings yet"
        description="Once you reserve a seat, your booking reference, seat list and e-ticket will live here."
        action={
          <AppLink to="/transport" replace className="btn btn-primary" onClick={onBrowse}>
            <Search size={16} aria-hidden="true" />
            Find a ride
          </AppLink>
        }
      />
    );
  }

  return (
    <>
      <div className="tp-booking-list">
        {bookings.map((booking) => (
          <BookingCard
            key={booking.id}
            booking={booking}
            schedule={schedulesById.get(booking.scheduleId)}
            downloading={downloadingId === booking.id}
            onDownload={handleDownload}
            onCancel={setCancelTarget}
          />
        ))}
      </div>

      {cancelTarget ? (
        <Modal
          open
          onClose={() => {
            if (!cancelling) setCancelTarget(null);
          }}
          title="Cancel this booking?"
          eyebrow={cancelTarget.bookingReference}
          size="sm"
          footer={
            <>
              <Button
                variant="ghost"
                onClick={() => setCancelTarget(null)}
                disabled={cancelling}
              >
                Keep booking
              </Button>
              <Button
                variant="danger"
                onClick={() => void handleCancel()}
                loading={cancelling}
              >
                Cancel booking
              </Button>
            </>
          }
        >
          <div className="tp-confirm-body">
            <p>
              Your seats will be released back to this departure and the e-ticket will be voided.
              This can’t be undone.
            </p>
            <dl className="tp-confirm-facts">
              <div>
                <dt>Seats</dt>
                <dd>
                  {seatsOfBooking(cancelTarget.seats, cancelTarget.seat)
                    .map((seat) => `Seat ${seat}`)
                    .join(', ')}
                </dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{formatCurrency(cancelTarget.totalAmount)}</dd>
              </div>
            </dl>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
