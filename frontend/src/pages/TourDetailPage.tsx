import { useCallback, useEffect, useState, ViewTransition, type CSSProperties } from 'react';
import { useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CircleAlert,
  Clock,
  Compass,
  MapPin,
  Minus,
  Mountain,
  Pencil,
  Plus,
  Route,
  Ticket,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError, toursApi } from '../lib/api';
import {
  formatCurrency,
  formatDateRange,
  formatDateTime,
  formatTime,
} from '../lib/format';
import { getDestinationImage } from '../lib/images';
import type { ItineraryItem, Tour, TourBooking } from '../lib/types';
import { AppLink, useAppNavigate } from '../components/ui/AppLink';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { ConfirmModal } from '../components/tours/ConfirmModal';
import { ItineraryItemModal } from '../components/tours/ItineraryItemModal';
import { TourFormModal } from '../components/tours/TourFormModal';
import {
  capacityPercent,
  categoryTone,
  errorMessage,
  isPastDate,
  seatsLeft,
  statusTone,
} from '../components/tours/tourUtils';
import '../styles/tours.css';

interface ItineraryDay {
  dayNumber: number;
  items: ItineraryItem[];
}

function groupItinerary(items: ItineraryItem[]): ItineraryDay[] {
  const sorted = [...items].sort(
    (a, b) =>
      a.dayNumber - b.dayNumber ||
      a.sortOrder - b.sortOrder ||
      (a.startTime ?? '').localeCompare(b.startTime ?? ''),
  );
  const days: ItineraryDay[] = [];
  for (const item of sorted) {
    const current = days[days.length - 1];
    if (current && current.dayNumber === item.dayNumber) {
      current.items.push(item);
    } else {
      days.push({ dayNumber: item.dayNumber, items: [item] });
    }
  }
  return days;
}

function itineraryTimeLabel(item: ItineraryItem): string {
  if (item.startTime && item.endTime) {
    return `${formatTime(item.startTime)} – ${formatTime(item.endTime)}`;
  }
  if (item.startTime) return formatTime(item.startTime);
  if (item.endTime) return `Until ${formatTime(item.endTime)}`;
  return 'Time to be set';
}

function DetailSkeleton() {
  return (
    <div className="tour-detail-skeleton" role="status" aria-live="polite">
      <span className="sr-only">Loading tour details…</span>
      <Skeleton variant="text" width="7rem" height="1rem" />
      <Skeleton className="tour-skeleton-hero" />
      <div className="tour-detail-grid">
        <div className="stack">
          <Skeleton variant="text" width="42%" height="1.7rem" />
          <Skeleton variant="text" />
          <Skeleton variant="text" />
          <Skeleton variant="text" width="78%" />
          <Skeleton variant="card" height={220} />
        </div>
        <Skeleton variant="card" height={320} />
      </div>
    </div>
  );
}

export default function TourDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated, isOperator } = useAuth();
  const toast = useToast();
  const navigate = useAppNavigate();

  const [tour, setTour] = useState<Tour | null>(null);
  const [itinerary, setItinerary] = useState<ItineraryItem[]>([]);
  const [myBooking, setMyBooking] = useState<TourBooking | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ status: number | null; message: string } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [participantCount, setParticipantCount] = useState(1);
  const [booking, setBooking] = useState(false);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const [tourFormOpen, setTourFormOpen] = useState(false);
  const [itineraryModal, setItineraryModal] = useState<{ item: ItineraryItem | null } | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    if (!id) {
      setTour(null);
      setItinerary([]);
      setMyBooking(null);
      setLoading(false);
      setLoadError({ status: 404, message: 'This link is missing a tour id.' });
      return;
    }

    let ignore = false;
    setLoading(true);
    setLoadError(null);

    const bookingsPromise = isAuthenticated
      ? toursApi.myBookings().catch(() => null)
      : Promise.resolve([] as TourBooking[]);

    Promise.all([toursApi.get(id), toursApi.itinerary(id), bookingsPromise])
      .then(([tourData, itineraryData, bookingsData]) => {
        if (ignore) return;
        setTour(tourData);
        setItinerary(itineraryData);
        if (bookingsData) {
          setMyBooking(bookingsData.find((item) => item.tourId === tourData.id) ?? null);
        }
      })
      .catch((error: unknown) => {
        if (ignore) return;
        setTour(null);
        setLoadError({
          status: error instanceof ApiError ? error.status : null,
          message: errorMessage(error, 'We could not load this tour.'),
        });
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id, isAuthenticated, reloadKey]);

  const showSkeleton = loading && (!tour || tour.id !== id);

  if (showSkeleton) {
    return (
      <div className="page">
        <div className="container">
          <DetailSkeleton />
        </div>
      </div>
    );
  }

  if (!tour) {
    const notFound = loadError?.status === 404;
    return (
      <div className="page">
        <div className="container">
          <EmptyState
            headingLevel={1}
            icon={notFound ? Compass : CircleAlert}
            title={notFound ? 'We could not find that tour' : 'This tour is out of reach'}
            description={loadError?.message ?? 'The tour may have been removed, or the link may be wrong.'}
            action={
              <AppLink to="/tours" direction="back" className="btn btn-primary">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to tours
              </AppLink>
            }
          />
        </div>
      </div>
    );
  }

  const image = getDestinationImage(tour.destination, tour.category);
  const imageFailed = failedUrl === image.url;
  const title = tour.title || `${tour.destination} Tour`;

  const remaining = seatsLeft(tour);
  const percent = capacityPercent(tour);
  const isFull = remaining <= 0;
  const isPast = isPastDate(tour.date);
  const maxParticipants = Math.max(1, Math.min(remaining, 50));
  const participants = Math.min(Math.max(1, participantCount), maxParticipants);

  let bookingBlockReason: string | null = null;
  if (tour.status !== 'Published') {
    bookingBlockReason =
      tour.status === 'Draft'
        ? 'This tour is still a draft and is not open for booking yet.'
        : 'This tour has been cancelled.';
  } else if (isPast) {
    bookingBlockReason = 'This departure date has passed.';
  } else if (isFull) {
    bookingBlockReason = 'Every seat on this tour is taken.';
  }
  const bookingBlocked = Boolean(bookingBlockReason);

  const days = groupItinerary(itinerary);
  const nextDayNumber = days.length > 0 ? days[days.length - 1].dayNumber : 1;

  function handleParticipantsChange(value: string) {
    const parsed = Math.trunc(Number(value));
    if (!Number.isFinite(parsed)) {
      setParticipantCount(1);
      return;
    }
    setParticipantCount(Math.min(Math.max(1, parsed), maxParticipants));
  }

  async function handleBook() {
    if (!tour || booking || bookingBlocked) return;
    setBooking(true);
    try {
      const result = await toursApi.book({ tourId: tour.id, participants });
      setMyBooking(result);
      toast.success(
        `You're booked for ${result.participants} ${
          result.participants === 1 ? 'traveler' : 'travelers'
        } — total ${formatCurrency(result.totalPrice)}.`,
      );
      refresh();
    } catch (error) {
      toast.error(errorMessage(error, 'Booking failed. Please try again.'));
      if (error instanceof ApiError && error.status === 409) refresh();
    } finally {
      setBooking(false);
    }
  }

  async function handleDeleteTour() {
    if (!tour) return;
    setDeleteBusy(true);
    try {
      await toursApi.remove(tour.id);
      toast.success(`"${title}" was deleted.`);
      navigate('/tours', { direction: 'back' });
    } catch (error) {
      toast.error(errorMessage(error, 'Could not delete the tour. Please try again.'));
      setDeleteBusy(false);
    }
  }

  const itineraryEmptyAction = isOperator ? (
    <Button
      icon={<Plus size={16} aria-hidden="true" />}
      onClick={() => setItineraryModal({ item: null })}
    >
      Add itinerary item
    </Button>
  ) : undefined;

  return (
    <div className="page">
      <div className="container">
        <AppLink to="/tours" direction="back" className="tour-back">
          <ArrowLeft size={16} aria-hidden="true" />
          All tours
        </AppLink>

        <article className="tour-detail">
          <header className="tour-hero">
            <ViewTransition name={`tour-${tour.id}`} share="morph" default="none">
              <div
                className="tour-hero-media"
                style={{ '--tour-accent': image.accent } as CSSProperties}
              >
                {imageFailed ? (
                  <div className="tour-media-fallback tour-hero-fallback" role="img" aria-label={image.alt}>
                    <Mountain size={46} strokeWidth={1.4} aria-hidden="true" />
                  </div>
                ) : (
                  <img
                    src={image.url}
                    alt={image.alt}
                    decoding="async"
                    onError={() => setFailedUrl(image.url)}
                  />
                )}
              </div>
            </ViewTransition>

            <div className="tour-hero-content">
              <div className="cluster tour-hero-badges">
                <Badge tone={categoryTone(tour.category)}>{tour.category}</Badge>
                <Badge tone={statusTone(tour.status)} dot>
                  {tour.status}
                </Badge>
                {isPast ? <Badge tone="neutral">Past</Badge> : null}
              </div>
              <h1 className="display-lg tour-hero-title">{title}</h1>
              <ul className="tour-hero-meta" role="list">
                <li>
                  <MapPin size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>{tour.destination}</span>
                </li>
                <li>
                  <CalendarDays size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>{formatDateRange(tour.date, tour.endDate)}</span>
                </li>
                <li>
                  <Users size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>
                    {isFull ? 'Fully booked' : `${remaining} of ${tour.capacity} seats available`}
                  </span>
                </li>
                <li>
                  <Wallet size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>{formatCurrency(tour.price)} per person</span>
                </li>
              </ul>
            </div>
          </header>

          <div className="tour-detail-grid">
            <div className="tour-detail-main stack-lg">
              <section aria-labelledby="tour-about-heading">
                <h2 id="tour-about-heading" className="display-md">
                  About this journey
                </h2>
                {tour.description.trim() ? (
                  <p className="tour-description">{tour.description}</p>
                ) : (
                  <p className="muted">The operator has not added a description yet.</p>
                )}
              </section>

              <section aria-labelledby="tour-itinerary-heading">
                <div className="section-head tour-itinerary-head">
                  <div>
                    <h2 id="tour-itinerary-heading" className="display-md">
                      Day by day
                    </h2>
                    <p>
                      {itinerary.length > 0
                        ? `${days.length} ${days.length === 1 ? 'day' : 'days'} · ${itinerary.length} ${
                            itinerary.length === 1 ? 'stop' : 'stops'
                          }`
                        : 'The plan for each day.'}
                    </p>
                  </div>
                  {isOperator && days.length > 0 ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<Plus size={16} aria-hidden="true" />}
                      onClick={() => setItineraryModal({ item: null })}
                    >
                      Add itinerary item
                    </Button>
                  ) : null}
                </div>

                {days.length === 0 ? (
                  <EmptyState
                    icon={Route}
                    title="No itinerary yet"
                    description={
                      isOperator
                        ? 'Add the first stop so travelers can see how the days take shape.'
                        : 'The day-by-day plan has not been added yet. Check back soon.'
                    }
                    action={itineraryEmptyAction}
                  />
                ) : (
                  <ol className="itinerary-days" role="list">
                    {days.map((day) => (
                      <li key={day.dayNumber} className="itinerary-day">
                        <h3 className="itinerary-day-badge">Day {day.dayNumber}</h3>
                        <ol className="itinerary-items" role="list">
                          {day.items.map((item) => (
                            <li key={item.id} className="itinerary-item">
                              <p className="itinerary-time">
                                <Clock size={14} strokeWidth={2.2} aria-hidden="true" />
                                <span>{itineraryTimeLabel(item)}</span>
                              </p>
                              <div className="itinerary-body">
                                <h4 className="itinerary-title">{item.title}</h4>
                                {item.location ? (
                                  <p className="itinerary-location">
                                    <MapPin size={14} strokeWidth={2.2} aria-hidden="true" />
                                    <span>{item.location}</span>
                                  </p>
                                ) : null}
                                {item.description ? (
                                  <p className="itinerary-desc">{item.description}</p>
                                ) : null}
                              </div>
                              {isOperator ? (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="itinerary-edit"
                                  icon={<Pencil size={15} aria-hidden="true" />}
                                  onClick={() => setItineraryModal({ item })}
                                  aria-label={`Edit itinerary item ${item.title}`}
                                >
                                  Edit
                                </Button>
                              ) : null}
                            </li>
                          ))}
                        </ol>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            </div>

            <aside className="tour-booking" aria-label="Booking">
              <div className="tour-booking-card card">
                <div className="tour-booking-price">
                  <span className="tour-booking-amount">{formatCurrency(tour.price)}</span>
                  <span className="tour-booking-unit">per person</span>
                </div>

                <div className="tour-booking-seats">
                  <div className="cluster cluster-between">
                    <span className="tour-booking-seats-label">
                      <Users size={15} strokeWidth={2.2} aria-hidden="true" />
                      {isFull ? 'No seats left' : `${remaining} ${remaining === 1 ? 'seat' : 'seats'} left`}
                    </span>
                    <span className="muted">
                      {tour.booked} / {tour.capacity} booked
                    </span>
                  </div>
                  <div
                    className="progress"
                    role="progressbar"
                    aria-label="Seats booked"
                    aria-valuemin={0}
                    aria-valuemax={tour.capacity}
                    aria-valuenow={tour.booked}
                  >
                    <span style={{ '--progress': `${percent}%` } as CSSProperties} />
                  </div>
                </div>

                <hr className="divider tour-booking-divider" />

                {myBooking ? (
                  <div className="tour-booked" role="status">
                    <div className="tour-booked-top">
                      <span className="tour-booked-icon" aria-hidden="true">
                        <Check size={18} strokeWidth={2.4} />
                      </span>
                      <div>
                        <p className="tour-booked-title">You're booked</p>
                        <p className="tour-booked-meta">
                          {myBooking.participants}{' '}
                          {myBooking.participants === 1 ? 'traveler' : 'travelers'} ·{' '}
                          {formatCurrency(myBooking.totalPrice)}
                        </p>
                        <p className="tour-booked-date">
                          Booked {formatDateTime(myBooking.bookedAt)}
                        </p>
                      </div>
                    </div>
                    <AppLink to="/trips" className="btn btn-secondary btn-sm btn-full">
                      View in trips
                    </AppLink>
                  </div>
                ) : (
                  <>
                    <div className="tour-booking-field">
                      <label className="field-label" htmlFor="tour-participants">
                        Participants
                      </label>
                      <div className="stepper">
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => setParticipantCount(participants - 1)}
                          disabled={participants <= 1 || bookingBlocked || booking}
                          aria-label="Remove one participant"
                        >
                          <Minus size={16} strokeWidth={2.2} aria-hidden="true" />
                        </button>
                        <input
                          id="tour-participants"
                          className="stepper-input"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          max={maxParticipants}
                          step={1}
                          value={participants}
                          onChange={(event) => handleParticipantsChange(event.target.value)}
                          disabled={bookingBlocked || booking}
                          aria-describedby={remaining > 50 ? 'tour-participants-hint' : undefined}
                        />
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => setParticipantCount(participants + 1)}
                          disabled={participants >= maxParticipants || bookingBlocked || booking}
                          aria-label="Add one participant"
                        >
                          <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                        </button>
                      </div>
                      {remaining > 50 ? (
                        <p id="tour-participants-hint" className="field-hint">
                          Up to 50 travelers per booking.
                        </p>
                      ) : null}
                    </div>

                    <p className="tour-booking-total">
                      <span>
                        Total · {formatCurrency(tour.price)} × {participants}
                      </span>
                      <strong>{formatCurrency(tour.price * participants)}</strong>
                    </p>

                    {bookingBlockReason ? (
                      <p className="tour-booking-note" role="status">
                        {bookingBlockReason}
                      </p>
                    ) : null}

                    <Button
                      fullWidth
                      size="lg"
                      onClick={handleBook}
                      loading={booking}
                      disabled={bookingBlocked}
                      icon={<Ticket size={18} aria-hidden="true" />}
                    >
                      {booking ? 'Booking…' : 'Book tour'}
                    </Button>
                  </>
                )}
              </div>
            </aside>
          </div>

          {isOperator ? (
            <section className="tour-manage card" aria-labelledby="tour-manage-heading">
              <div className="tour-manage-copy">
                <p className="eyebrow">Operator tools</p>
                <h2 id="tour-manage-heading" className="display-md">
                  Manage tour
                </h2>
                <p className="muted">
                  Update the listing, shape the day-by-day plan or take the tour down. Deleting
                  also removes its bookings and itinerary.
                </p>
              </div>
              <div className="tour-manage-actions">
                <Button
                  variant="secondary"
                  icon={<Pencil size={16} aria-hidden="true" />}
                  onClick={() => setTourFormOpen(true)}
                >
                  Edit tour
                </Button>
                <Button
                  variant="secondary"
                  icon={<Plus size={16} aria-hidden="true" />}
                  onClick={() => setItineraryModal({ item: null })}
                >
                  Add itinerary item
                </Button>
                <Button
                  variant="danger"
                  icon={<Trash2 size={16} aria-hidden="true" />}
                  onClick={() => setDeleteOpen(true)}
                >
                  Delete tour
                </Button>
              </div>
            </section>
          ) : null}
        </article>
      </div>

      {tourFormOpen ? (
        <TourFormModal
          key={tour.id}
          tour={tour}
          onClose={() => setTourFormOpen(false)}
          onSaved={(saved) => {
            setTourFormOpen(false);
            toast.success(`"${saved.title || `${saved.destination} Tour`}" was updated.`);
            refresh();
          }}
        />
      ) : null}

      {itineraryModal ? (
        <ItineraryItemModal
          key={itineraryModal.item?.id ?? `new-day-${nextDayNumber}`}
          tourId={tour.id}
          item={itineraryModal.item}
          defaultDay={nextDayNumber}
          onClose={() => setItineraryModal(null)}
          onSaved={(saved, mode) => {
            setItineraryModal(null);
            toast.success(
              mode === 'created'
                ? `"${saved.title}" was added to the itinerary.`
                : `"${saved.title}" was updated.`,
            );
            refresh();
          }}
        />
      ) : null}

      <ConfirmModal
        open={deleteOpen}
        eyebrow="Delete tour"
        title={`Delete "${title}"?`}
        description="This removes the tour, its itinerary and every booking attached to it. You will be taken back to all tours. This cannot be undone."
        confirmLabel="Delete tour"
        variant="danger"
        loading={deleteBusy}
        onClose={() => {
          if (!deleteBusy) setDeleteOpen(false);
        }}
        onConfirm={handleDeleteTour}
      />
    </div>
  );
}
