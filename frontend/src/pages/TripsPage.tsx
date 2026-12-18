import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bus,
  CalendarDays,
  CircleAlert,
  Compass,
  Download,
  HeartHandshake,
  MapPin,
  RefreshCw,
  Route,
  X,
} from 'lucide-react';
import { AppLink } from '../components/ui/AppLink';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { Tabs, type TabItem } from '../components/ui/Tabs';
import { useToast } from '../context/ToastContext';
import { companionsApi, toursApi, transportApi } from '../lib/api';
import { formatCurrency, formatDateRange, formatDateTime, todayISO } from '../lib/format';
import type {
  CustomTourRequest,
  Tour,
  TourBooking,
  TransportBooking,
  TravelRequest,
} from '../lib/types';
import '../styles/trips.css';

type TripTab = 'tours' | 'transport' | 'custom' | 'companions';
type LoadStatus = 'loading' | 'ready' | 'error';

interface TripsData {
  tourBookings: TourBooking[];
  tourSummaries: Record<string, Tour>;
  transportBookings: TransportBooking[];
  customTours: CustomTourRequest[];
  companionRequests: TravelRequest[];
}

const TAB_LABELS: Record<TripTab, string> = {
  tours: 'Booked tours',
  transport: 'Transport bookings',
  custom: 'Custom tour requests',
  companions: 'Companion trips',
};

const PANEL_TITLE_ID = 'trips-panel-title';

function isTripTab(value: string): value is TripTab {
  return value === 'tours' || value === 'transport' || value === 'custom' || value === 'companions';
}

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

function statusKey(status: string): string {
  return status.trim().toLowerCase();
}

function isCancelledStatus(status: string): boolean {
  return statusKey(status) === 'cancelled';
}

function bookingSeats(booking: TransportBooking): number[] {
  return booking.seats && booking.seats.length > 0 ? booking.seats : [booking.seat];
}

function shortRef(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

interface SummaryStatProps {
  label: string;
  value: number;
  meta: string;
  accent: 'terracotta' | 'sun' | 'sage' | 'sky';
  loading: boolean;
  unavailable: boolean;
}

function SummaryStat({ label, value, meta, accent, loading, unavailable }: SummaryStatProps) {
  return (
    <div className="stat-card trips-stat" data-accent={accent} aria-busy={loading || undefined}>
      <span className="stat-label">{label}</span>
      {loading ? (
        <>
          <Skeleton width="3.4rem" height="2.1rem" className="trips-stat-skeleton-value" />
          <Skeleton width="7rem" height="0.75rem" />
        </>
      ) : (
        <>
          <span className="stat-value">{unavailable ? '—' : value}</span>
          <span className="stat-meta">{unavailable ? 'Unavailable' : meta}</span>
        </>
      )}
    </div>
  );
}

function TripsLoadingState() {
  return (
    <div className="trips-loading" aria-busy="true">
      <p className="sr-only" role="status">
        Loading your journeys…
      </p>
      <div className="trips-grid" aria-hidden="true">
        {[0, 1, 2].map((slot) => (
          <div key={slot} className="card trips-card trips-card-skeleton">
            <div className="trips-skel-row">
              <Skeleton width="5.5rem" height="1.65rem" />
              <Skeleton width="7rem" height="0.85rem" />
            </div>
            <Skeleton width="78%" height="1.55rem" />
            <Skeleton width="48%" height="0.9rem" />
            <div className="trips-skel-facts">
              <Skeleton width="100%" height="2.75rem" />
              <Skeleton width="100%" height="2.75rem" />
            </div>
            <Skeleton width="6rem" height="1rem" />
          </div>
        ))}
      </div>
    </div>
  );
}

function ToursPanel({
  bookings,
  summaries,
}: {
  bookings: TourBooking[];
  summaries: Record<string, Tour>;
}) {
  if (bookings.length === 0) {
    return (
      <EmptyState
        icon={Compass}
        title="No tours booked yet"
        description="When you book a group tour, it will appear here with its destination, travelers and booking status."
        action={
          <AppLink to="/tours" className="btn btn-primary">
            Explore tours
            <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </AppLink>
        }
      />
    );
  }

  return (
    <>
      <ul role="list" className="trips-grid">
        {bookings.map((booking) => {
          const summary = summaries[booking.tourId];
          const title = summary?.title?.trim() || `Tour ${booking.tourId.slice(0, 8)}`;
          const tourPath = `/tours/${booking.tourId}`;

          return (
            <li key={booking.id}>
              <article className="card trips-card">
                <div className="trips-card-top">
                  <Badge dot>{booking.status}</Badge>
                  <span className="trips-card-meta">
                    <CalendarDays size={15} strokeWidth={2} aria-hidden="true" />
                    <span>Booked {formatDateTime(booking.bookedAt)}</span>
                  </span>
                </div>
                <div className="trips-card-main">
                  <h3 className="trips-card-title">
                    <AppLink to={tourPath} className="trips-title-link">
                      {title}
                    </AppLink>
                  </h3>
                  {summary?.destination ? (
                    <p className="trips-card-place">
                      <MapPin size={15} strokeWidth={2} aria-hidden="true" />
                      <span>{summary.destination}</span>
                    </p>
                  ) : null}
                </div>
                <dl className="trips-facts">
                  <div className="trips-fact">
                    <dt>Travelers</dt>
                    <dd>{booking.participants}</dd>
                  </div>
                  <div className="trips-fact">
                    <dt>Total</dt>
                    <dd>{formatCurrency(booking.totalPrice)}</dd>
                  </div>
                </dl>
                <div className="trips-card-foot">
                  <AppLink to={tourPath} className="trips-text-link">
                    View tour
                    <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                  </AppLink>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      <div className="trips-panel-foot">
        <AppLink to="/tours" className="btn btn-ghost btn-sm">
          Browse all tours
          <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </AppLink>
      </div>
    </>
  );
}

interface TransportPanelProps {
  bookings: TransportBooking[];
  downloadingId: string | null;
  onDownload: (booking: TransportBooking) => void;
  onCancel: (booking: TransportBooking) => void;
}

function TransportPanel({ bookings, downloadingId, onDownload, onCancel }: TransportPanelProps) {
  if (bookings.length === 0) {
    return (
      <EmptyState
        icon={Bus}
        title="No transport bookings yet"
        description="Bus and train tickets you book will show up here, ready to download or cancel."
        action={
          <AppLink to="/transport" className="btn btn-primary">
            Find transport
            <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </AppLink>
        }
      />
    );
  }

  return (
    <>
      <ul role="list" className="trips-grid">
        {bookings.map((booking) => {
          const reference = booking.bookingReference?.trim() || shortRef(booking.id);
          const seats = bookingSeats(booking);
          const cancelled = isCancelledStatus(booking.status);
          const held = statusKey(booking.status) === 'held';
          const hasActions = Boolean(booking.ticketId) || !cancelled;

          return (
            <li key={booking.id}>
              <article className="card trips-card">
                <div className="trips-card-top">
                  <Badge dot>{booking.status}</Badge>
                  <span className="trips-card-meta">
                    <CalendarDays size={15} strokeWidth={2} aria-hidden="true" />
                    <span>Booked {formatDateTime(booking.createdAt)}</span>
                  </span>
                </div>
                <div className="trips-card-main">
                  <p className="trips-card-kicker">Booking reference</p>
                  <h3 className="trips-card-title trips-ref" translate="no">
                    {reference}
                  </h3>
                </div>
                <dl className="trips-facts">
                  <div className="trips-fact">
                    <dt>{seats.length === 1 ? 'Seat' : 'Seats'}</dt>
                    <dd>{seats.join(', ')}</dd>
                  </div>
                  <div className="trips-fact">
                    <dt>Total</dt>
                    <dd>{formatCurrency(booking.totalAmount)}</dd>
                  </div>
                </dl>
                {held && booking.expiresAt ? (
                  <p className="trips-card-note">Hold expires {formatDateTime(booking.expiresAt)}</p>
                ) : null}
                {cancelled && booking.cancelledAt ? (
                  <p className="trips-card-note">Cancelled {formatDateTime(booking.cancelledAt)}</p>
                ) : null}
                {hasActions ? (
                  <div className="trips-card-actions">
                    {booking.ticketId ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={<Download size={16} strokeWidth={2.1} aria-hidden="true" />}
                        loading={downloadingId === booking.id}
                        aria-label={`Download ticket for booking ${reference}`}
                        onClick={() => onDownload(booking)}
                      >
                        Download ticket
                      </Button>
                    ) : null}
                    {!cancelled ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="trips-cancel-btn"
                        icon={<X size={16} strokeWidth={2.2} aria-hidden="true" />}
                        aria-label={`Cancel booking ${reference}`}
                        onClick={() => onCancel(booking)}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                ) : null}
              </article>
            </li>
          );
        })}
      </ul>
      <div className="trips-panel-foot">
        <AppLink to="/transport" className="btn btn-ghost btn-sm">
          Book another journey
          <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </AppLink>
      </div>
    </>
  );
}

function CustomToursPanel({ requests }: { requests: CustomTourRequest[] }) {
  if (requests.length === 0) {
    return (
      <EmptyState
        icon={Route}
        title="No custom tours yet"
        description="Have a route in mind? Request a custom itinerary and follow its status here."
        action={
          <AppLink to="/custom-tours" className="btn btn-primary">
            Plan a custom tour
            <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </AppLink>
        }
      />
    );
  }

  return (
    <>
      <ul role="list" className="trips-grid">
        {requests.map((request) => (
          <li key={request.id}>
            <article className="card trips-card">
              <div className="trips-card-top">
                <Badge dot>{request.status}</Badge>
                <span className="trips-card-kicker">{request.category?.trim() || 'Custom tour'}</span>
              </div>
              <div className="trips-card-main">
                <h3 className="trips-card-title">{request.title}</h3>
                <p className="trips-card-place">
                  <MapPin size={15} strokeWidth={2} aria-hidden="true" />
                  <span>{request.destination}</span>
                </p>
              </div>
              <dl className="trips-facts">
                <div className="trips-fact">
                  <dt>Dates</dt>
                  <dd>{formatDateRange(request.startDate, request.endDate)}</dd>
                </div>
                <div className="trips-fact">
                  <dt>Travelers</dt>
                  <dd>{request.participants}</dd>
                </div>
                <div className="trips-fact">
                  <dt>Budget</dt>
                  <dd>
                    {request.budget !== null && request.budget !== undefined
                      ? formatCurrency(request.budget)
                      : 'Flexible'}
                  </dd>
                </div>
              </dl>
            </article>
          </li>
        ))}
      </ul>
      <div className="trips-panel-foot">
        <AppLink to="/custom-tours" className="btn btn-ghost btn-sm">
          Plan another custom tour
          <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </AppLink>
      </div>
    </>
  );
}

function CompanionsPanel({ requests }: { requests: TravelRequest[] }) {
  if (requests.length === 0) {
    return (
      <EmptyState
        icon={HeartHandshake}
        title="No companion trips yet"
        description="Create a companion request and gather fellow travelers for your next destination."
        action={
          <AppLink to="/companions" className="btn btn-primary">
            Find travel companions
            <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </AppLink>
        }
      />
    );
  }

  return (
    <>
      <ul role="list" className="trips-grid">
        {requests.map((request) => {
          const maxMembers = Math.max(request.maxMembers, 1);
          const members = Math.min(Math.max(request.members, 0), maxMembers);

          return (
            <li key={request.id}>
              <article className="card trips-card">
                <div className="trips-card-top">
                  <Badge dot>{request.status}</Badge>
                  <span className="trips-card-kicker">Companion trip</span>
                </div>
                <div className="trips-card-main">
                  <h3 className="trips-card-title">{request.destination}</h3>
                  <p className="trips-card-place">
                    <CalendarDays size={15} strokeWidth={2} aria-hidden="true" />
                    <span>{formatDateRange(request.date, request.endDate)}</span>
                  </p>
                </div>
                <div className="trips-members">
                  <div className="trips-members-row">
                    <span>Travelers</span>
                    <strong>
                      {request.members} of {request.maxMembers}
                    </strong>
                  </div>
                  <progress
                    className="progress"
                    max={maxMembers}
                    value={members}
                    aria-label={`${request.members} of ${request.maxMembers} travelers joined`}
                  />
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      <div className="trips-panel-foot">
        <AppLink to="/companions" className="btn btn-ghost btn-sm">
          Find travel companions
          <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </AppLink>
      </div>
    </>
  );
}

export default function TripsPage() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [data, setData] = useState<TripsData | null>(null);

  const rawTab = searchParams.get('tab');
  const activeTab: TripTab = rawTab && isTripTab(rawTab) ? rawTab : 'tours';

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<TransportBooking | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // Load all four collections together, then enrich tour bookings in parallel.
  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError('');

    (async () => {
      try {
        const [tourBookings, transportBookings, customTours, companionRequests] = await Promise.all([
          toursApi.myBookings(),
          transportApi.myBookings(),
          toursApi.myCustom(),
          companionsApi.myRequests(),
        ]);
        if (cancelled) return;

        const tourIds = Array.from(new Set(tourBookings.map((booking) => booking.tourId).filter(Boolean)));
        const summaries = await Promise.all(
          tourIds.map(async (tourId) => {
            try {
              return await toursApi.get(tourId);
            } catch {
              return null;
            }
          }),
        );
        if (cancelled) return;

        const tourSummaries: Record<string, Tour> = {};
        for (const summary of summaries) {
          if (summary) tourSummaries[summary.id] = summary;
        }

        setData({ tourBookings, tourSummaries, transportBookings, customTours, companionRequests });
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        setData(null);
        setError(errorText(err, 'We could not load your journeys. Please check your connection and try again.'));
        setStatus('error');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleRetry = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  const handleTabChange = useCallback(
    (id: string) => {
      if (!isTripTab(id)) return;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (id === 'tours') next.delete('tab');
          else next.set('tab', id);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleDownloadTicket = useCallback(
    async (booking: TransportBooking) => {
      if (!booking.ticketId) return;
      setDownloadingId(booking.id);
      try {
        const { blob, filename } = await transportApi.downloadTicket(booking.ticketId);
        if (!aliveRef.current) return;

        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename || `ticket-${booking.id}.txt`;
        anchor.rel = 'noopener';
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);

        toast.success(`Downloaded ${filename || 'your ticket'}.`);
      } catch (err) {
        if (aliveRef.current) {
          toast.error(errorText(err, 'We could not download your ticket. Please try again.'));
        }
      } finally {
        if (aliveRef.current) setDownloadingId(null);
      }
    },
    [toast],
  );

  const handleAskCancel = useCallback((booking: TransportBooking) => {
    setCancelTarget(booking);
  }, []);

  const closeCancelModal = useCallback(() => {
    if (!cancelling) setCancelTarget(null);
  }, [cancelling]);

  const handleConfirmCancel = useCallback(async () => {
    if (!cancelTarget || cancelling) return;
    const target = cancelTarget;
    const reference = target.bookingReference?.trim() || shortRef(target.id);
    setCancelling(true);

    try {
      const updated = await transportApi.cancelBooking(target.id);
      if (!aliveRef.current) return;

      setData((prev) =>
        prev
          ? {
              ...prev,
              transportBookings: prev.transportBookings.map((booking) =>
                booking.id === updated.id ? updated : booking,
              ),
            }
          : prev,
      );
      setCancelTarget(null);
      setCancelling(false);
      toast.success(`Booking ${reference} cancelled.`);

      try {
        const fresh = await transportApi.myBookings();
        if (aliveRef.current) {
          setData((prev) => (prev ? { ...prev, transportBookings: fresh } : prev));
        }
      } catch {
        // The optimistic update above already reflects the cancellation.
      }
    } catch (err) {
      if (aliveRef.current) {
        toast.error(errorText(err, 'We could not cancel this booking. Please try again.'));
      }
    } finally {
      if (aliveRef.current) setCancelling(false);
    }
  }, [cancelTarget, cancelling, toast]);

  const isReady = status === 'ready' && data !== null;
  const today = todayISO();

  const tourBookingCount = data?.tourBookings.length ?? 0;
  const upcomingTours = data
    ? data.tourBookings.filter((booking) => {
        if (isCancelledStatus(booking.status)) return false;
        const summary = data.tourSummaries[booking.tourId];
        if (!summary?.date) return true;
        return summary.date >= today;
      }).length
    : 0;

  const transportBookingCount = data?.transportBookings.length ?? 0;
  const activeTransport = data
    ? data.transportBookings.filter((booking) => {
        const key = statusKey(booking.status);
        return key !== 'cancelled' && key !== 'expired';
      }).length
    : 0;

  const customTourCount = data?.customTours.length ?? 0;
  const submittedCustomTours = data
    ? data.customTours.filter((request) => statusKey(request.status) !== 'draft').length
    : 0;

  const companionCount = data?.companionRequests.length ?? 0;
  const openCompanions = data
    ? data.companionRequests.filter((request) => statusKey(request.status) === 'open').length
    : 0;

  const tabItems: TabItem[] = [
    { id: 'tours', label: 'Tours', icon: Compass, count: isReady ? tourBookingCount : undefined },
    {
      id: 'transport',
      label: 'Transport',
      icon: Bus,
      count: isReady ? transportBookingCount : undefined,
    },
    {
      id: 'custom',
      label: 'Custom tours',
      icon: Route,
      count: isReady ? customTourCount : undefined,
    },
    {
      id: 'companions',
      label: 'Companions',
      icon: HeartHandshake,
      count: isReady ? companionCount : undefined,
    },
  ];

  const cancelReference = cancelTarget
    ? cancelTarget.bookingReference?.trim() || shortRef(cancelTarget.id)
    : '';

  return (
    <div className="page trips-page">
      <div className="container">
        <PageHeader
          eyebrow="Your journeys"
          title="Everything you set in motion."
          description="Booked tours, tickets on the way, custom escapes in the works and the companions you have gathered — collected in one calm place."
        />

        <section className="trips-stats" aria-label="Trip summary">
          <SummaryStat
            label="Upcoming tours"
            value={upcomingTours}
            meta={`${tourBookingCount} booked total`}
            accent="terracotta"
            loading={status === 'loading'}
            unavailable={status === 'error'}
          />
          <SummaryStat
            label="Transport bookings"
            value={transportBookingCount}
            meta={`${activeTransport} active`}
            accent="sun"
            loading={status === 'loading'}
            unavailable={status === 'error'}
          />
          <SummaryStat
            label="Custom tour requests"
            value={customTourCount}
            meta={`${submittedCustomTours} submitted`}
            accent="sage"
            loading={status === 'loading'}
            unavailable={status === 'error'}
          />
          <SummaryStat
            label="Companion trips"
            value={companionCount}
            meta={`${openCompanions} open`}
            accent="sky"
            loading={status === 'loading'}
            unavailable={status === 'error'}
          />
        </section>

        <div className="trips-board">
          <div className="trips-board-bar">
            <Tabs
              items={tabItems}
              value={activeTab}
              onChange={handleTabChange}
              ariaLabel="Your trips by type"
            />
          </div>

          <section
            className="trips-panel"
            role="tabpanel"
            aria-labelledby={PANEL_TITLE_ID}
            aria-busy={status === 'loading' || undefined}
          >
            <h2 id={PANEL_TITLE_ID} className="sr-only">
              {TAB_LABELS[activeTab]}
            </h2>

            {status === 'loading' ? <TripsLoadingState /> : null}

            {status === 'error' ? (
              <EmptyState
                icon={CircleAlert}
                title="We couldn't load your journeys"
                description={error}
                action={
                  <Button
                    variant="primary"
                    icon={<RefreshCw size={16} strokeWidth={2.2} aria-hidden="true" />}
                    onClick={handleRetry}
                  >
                    Try again
                  </Button>
                }
              />
            ) : null}

            {isReady && data ? (
              <>
                {activeTab === 'tours' ? (
                  <ToursPanel bookings={data.tourBookings} summaries={data.tourSummaries} />
                ) : null}
                {activeTab === 'transport' ? (
                  <TransportPanel
                    bookings={data.transportBookings}
                    downloadingId={downloadingId}
                    onDownload={handleDownloadTicket}
                    onCancel={handleAskCancel}
                  />
                ) : null}
                {activeTab === 'custom' ? <CustomToursPanel requests={data.customTours} /> : null}
                {activeTab === 'companions' ? (
                  <CompanionsPanel requests={data.companionRequests} />
                ) : null}
              </>
            ) : null}
          </section>
        </div>
      </div>

      <Modal
        open={cancelTarget !== null}
        onClose={closeCancelModal}
        title="Cancel this transport booking?"
        eyebrow="Transport booking"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={closeCancelModal} disabled={cancelling}>
              Keep booking
            </Button>
            <Button
              variant="danger"
              loading={cancelling}
              icon={<X size={16} strokeWidth={2.2} aria-hidden="true" />}
              onClick={handleConfirmCancel}
            >
              Cancel booking
            </Button>
          </>
        }
      >
        <div className="stack stack-sm">
          <p>
            This releases your seats and cannot be undone. You can book the journey again from the
            transport page whenever you are ready.
          </p>
          {cancelTarget ? (
            <dl className="trips-cancel-summary">
              <div>
                <dt>Reference</dt>
                <dd translate="no">{cancelReference}</dd>
              </div>
              <div>
                <dt>{bookingSeats(cancelTarget).length === 1 ? 'Seat' : 'Seats'}</dt>
                <dd>{bookingSeats(cancelTarget).join(', ')}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>{formatCurrency(cancelTarget.totalAmount)}</dd>
              </div>
            </dl>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}
