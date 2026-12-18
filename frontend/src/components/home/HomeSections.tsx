import { ViewTransition, type CSSProperties } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bus,
  CalendarDays,
  Compass,
  MapPin,
  PenLine,
  Plus,
  Users,
  Wallet,
} from 'lucide-react';
import { AppLink } from '../ui/AppLink';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { Skeleton } from '../ui/Skeleton';
import { clampText, formatCurrency, formatDateRange, titleCase } from '../../lib/format';
import { getDestinationImage } from '../../lib/images';
import { cx } from '../../lib/cx';
import type { Tour, TravelRequest } from '../../lib/types';

/* --------------------------------------------------------------------------
   Your next chapter
   -------------------------------------------------------------------------- */
export interface ChapterTour {
  id: string;
  destination: string;
  title: string;
  date: string;
  endDate: string | null;
  participants: number;
}

export interface ChapterTransport {
  bookingReference: string;
  seatCount: number;
  totalAmount: number;
  status: string;
}

export interface ChapterCustom {
  title: string;
  destination: string;
  startDate: string;
  endDate: string | null;
  status: string;
}

interface NextChapterProps {
  tour: ChapterTour | null;
  transport: ChapterTransport | null;
  custom: ChapterCustom | null;
}

export function NextChapter({ tour, transport, custom }: NextChapterProps) {
  const isEmpty = !tour && !transport && !custom;

  return (
    <section className="home-chapter surface" aria-labelledby="home-chapter-title">
      <div className="home-chapter-head">
        <div>
          <p className="eyebrow">Your next chapter</p>
          <h2 id="home-chapter-title" className="home-chapter-heading">
            The next thing to look forward to
          </h2>
        </div>
        <AppLink to="/trips" className="btn btn-ghost btn-sm home-chapter-link">
          All trips
          <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
        </AppLink>
      </div>

      {isEmpty ? (
        <div className="home-chapter-empty">
          <span className="home-chapter-empty-icon" aria-hidden="true">
            <Compass size={24} strokeWidth={1.7} />
          </span>
          <div className="home-chapter-empty-copy">
            <h3>Nothing on the calendar yet</h3>
            <p>
              Start with a curated journey, a bus or train seat, or a custom route shaped around
              your dates.
            </p>
          </div>
          <div className="btn-group">
            <AppLink to="/tours" className="btn btn-primary btn-md">
              Browse journeys
              <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
            </AppLink>
            <AppLink to="/custom-tours" className="btn btn-secondary btn-md">
              Plan a custom trip
            </AppLink>
          </div>
        </div>
      ) : (
        <div className="home-chapter-grid">
          {tour ? (
            <AppLink to="/trips" className="home-chapter-card">
              <span className="home-chapter-card-top">
                <span className="home-chapter-icon" aria-hidden="true">
                  <CalendarDays size={18} strokeWidth={2} />
                </span>
                <span className="home-chapter-eyebrow">Upcoming tour</span>
              </span>
              <span className="home-chapter-title">{tour.title || `${tour.destination} tour`}</span>
              <span className="home-chapter-meta">
                {tour.destination} · {formatDateRange(tour.date, tour.endDate)}
              </span>
              <span className="home-chapter-sub">
                {tour.participants} {tour.participants === 1 ? 'traveller' : 'travellers'} booked
              </span>
              <span className="home-chapter-cta">
                View trip
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </span>
            </AppLink>
          ) : (
            <AppLink to="/tours" className="home-chapter-card home-chapter-card-empty">
              <span className="home-chapter-card-top">
                <span className="home-chapter-icon" aria-hidden="true">
                  <Plus size={18} strokeWidth={2.2} />
                </span>
                <span className="home-chapter-eyebrow">Upcoming tour</span>
              </span>
              <span className="home-chapter-title">No tour booked yet</span>
              <span className="home-chapter-meta">
                Pick a departure and its dates will live here.
              </span>
              <span className="home-chapter-cta">
                Browse tours
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </span>
            </AppLink>
          )}

          {transport ? (
            <AppLink to="/trips" className="home-chapter-card">
              <span className="home-chapter-card-top">
                <span className="home-chapter-icon home-chapter-icon-sky" aria-hidden="true">
                  <Bus size={18} strokeWidth={2} />
                </span>
                <span className="home-chapter-eyebrow">Bus &amp; train</span>
              </span>
              <span className="home-chapter-title">
                {transport.bookingReference ? `Ref ${transport.bookingReference}` : 'Your ticket'}
              </span>
              <span className="home-chapter-meta">
                {transport.seatCount} {transport.seatCount === 1 ? 'seat' : 'seats'} ·{' '}
                {formatCurrency(transport.totalAmount)}
              </span>
              <span className="home-chapter-foot">
                <Badge>{transport.status}</Badge>
                <span className="home-chapter-cta">
                  View ticket
                  <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                </span>
              </span>
            </AppLink>
          ) : (
            <AppLink to="/transport" className="home-chapter-card home-chapter-card-empty">
              <span className="home-chapter-card-top">
                <span className="home-chapter-icon home-chapter-icon-sky" aria-hidden="true">
                  <Plus size={18} strokeWidth={2.2} />
                </span>
                <span className="home-chapter-eyebrow">Bus &amp; train</span>
              </span>
              <span className="home-chapter-title">No ticket yet</span>
              <span className="home-chapter-meta">
                Seats you book on buses and trains show up here.
              </span>
              <span className="home-chapter-cta">
                Find a seat
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </span>
            </AppLink>
          )}

          {custom ? (
            <AppLink to="/custom-tours" className="home-chapter-card">
              <span className="home-chapter-card-top">
                <span className="home-chapter-icon home-chapter-icon-sun" aria-hidden="true">
                  <PenLine size={18} strokeWidth={2} />
                </span>
                <span className="home-chapter-eyebrow">Custom trip</span>
              </span>
              <span className="home-chapter-title">{custom.title || custom.destination}</span>
              <span className="home-chapter-meta">
                {custom.destination} · {formatDateRange(custom.startDate, custom.endDate)}
              </span>
              <span className="home-chapter-foot">
                <Badge>{custom.status}</Badge>
                <span className="home-chapter-cta">
                  Open plan
                  <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
                </span>
              </span>
            </AppLink>
          ) : (
            <AppLink to="/custom-tours" className="home-chapter-card home-chapter-card-empty">
              <span className="home-chapter-card-top">
                <span className="home-chapter-icon home-chapter-icon-sun" aria-hidden="true">
                  <Plus size={18} strokeWidth={2.2} />
                </span>
                <span className="home-chapter-eyebrow">Custom trip</span>
              </span>
              <span className="home-chapter-title">No custom trip yet</span>
              <span className="home-chapter-meta">
                Tell us where and when — we will help shape the route.
              </span>
              <span className="home-chapter-cta">
                Design a trip
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </span>
            </AppLink>
          )}
        </div>
      )}
    </section>
  );
}

/* --------------------------------------------------------------------------
   Curated journeys
   -------------------------------------------------------------------------- */
interface TourSpotlightProps {
  tour: Tour;
  index: number;
}

function TourSpotlight({ tour, index }: TourSpotlightProps) {
  const image = getDestinationImage(tour.destination, tour.category, index);
  const seatsLeft = Math.max(0, tour.capacity - tour.booked);

  return (
    <AppLink to={`/tours/${tour.id}`} className="home-tour-card card card-interactive">
      <div className="home-tour-media-wrap">
        <ViewTransition name={`tour-${tour.id}`} share="morph" default="none">
          <div className="home-tour-media">
            <img src={image.url} alt={image.alt} loading="lazy" decoding="async" />
          </div>
        </ViewTransition>
        <Badge tone="ink" className="home-tour-badge">
          {titleCase(tour.category || 'Journey')}
        </Badge>
      </div>
      <div className="home-tour-body">
        <p className="home-tour-destination">
          <MapPin size={14} strokeWidth={2.1} aria-hidden="true" />
          <span>{tour.destination}</span>
        </p>
        <h3 className="home-tour-title">{tour.title || `${tour.destination} escape`}</h3>
        <p className="home-tour-dates">
          <CalendarDays size={15} strokeWidth={2} aria-hidden="true" />
          <span>{formatDateRange(tour.date, tour.endDate)}</span>
        </p>
        <div className="home-tour-foot">
          <span className="home-tour-price">
            {formatCurrency(tour.price)}
            <span className="home-tour-price-unit"> / person</span>
          </span>
          <span className={cx('home-tour-seats', seatsLeft <= 3 && 'is-low')}>
            {seatsLeft > 0
              ? `${seatsLeft} ${seatsLeft === 1 ? 'seat' : 'seats'} left`
              : 'Fully booked'}
          </span>
        </div>
      </div>
    </AppLink>
  );
}

export function CuratedJourneys({ tours }: { tours: Tour[] }) {
  return (
    <section className="section home-section" aria-labelledby="home-curated-title">
      <div className="section-head">
        <div>
          <p className="eyebrow">Curated journeys</p>
          <h2 id="home-curated-title">Departures worth clearing a weekend for</h2>
          <p>Real group tours with published dates, prices and seats still open.</p>
        </div>
        <AppLink to="/tours" className="btn btn-secondary btn-md">
          See all tours
          <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
        </AppLink>
      </div>

      {tours.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No journeys on the board yet"
          description="New group departures appear here as soon as they are published. In the meantime, we can shape a private route around your dates."
          action={
            <AppLink to="/custom-tours" className="btn btn-primary btn-md">
              Design a custom trip
            </AppLink>
          }
        />
      ) : (
        <ul className="home-tour-grid" role="list">
          {tours.map((tour, index) => (
            <li key={tour.id} className="home-tour-item">
              <TourSpotlight tour={tour} index={index} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* --------------------------------------------------------------------------
   Find people
   -------------------------------------------------------------------------- */
function CompanionSpotlight({ request }: { request: TravelRequest }) {
  const total = Math.max(request.maxMembers, 1);
  const joined = Math.min(Math.max(request.members, 0), total);
  const spotsLeft = Math.max(0, request.maxMembers - request.members);
  const progress = Math.round((joined / total) * 100);

  return (
    <AppLink to="/companions" className="home-companion-card card card-interactive">
      <div className="home-companion-top">
        <span className="home-companion-icon" aria-hidden="true">
          <Users size={19} strokeWidth={2} />
        </span>
        <div className="home-companion-heading">
          <h3>{request.destination}</h3>
          <p>
            <CalendarDays size={14} strokeWidth={2} aria-hidden="true" />
            <span>{formatDateRange(request.date, request.endDate)}</span>
          </p>
        </div>
      </div>

      {request.description ? (
        <p className="home-companion-desc">{clampText(request.description, 120)}</p>
      ) : null}

      <div className="home-companion-progress">
        <div className="home-companion-progress-head">
          <span>
            {request.members} of {request.maxMembers} joined
          </span>
          <span>
            {spotsLeft} {spotsLeft === 1 ? 'spot' : 'spots'} left
          </span>
        </div>
        <div
          className="progress"
          role="progressbar"
          aria-label={`${request.destination} group members`}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={joined}
        >
          <span style={{ '--progress': `${progress}%` } as CSSProperties} />
        </div>
      </div>

      <div className="home-companion-foot">
        <span className="home-companion-budget">
          <Wallet size={15} strokeWidth={2} aria-hidden="true" />
          {request.budget === null || request.budget === undefined
            ? 'Budget flexible'
            : `${formatCurrency(request.budget)} budget`}
        </span>
        <span className="home-companion-cta">
          View group
          <ArrowUpRight size={15} strokeWidth={2.2} aria-hidden="true" />
        </span>
      </div>
    </AppLink>
  );
}

export function CompanionHighlights({ requests }: { requests: TravelRequest[] }) {
  return (
    <section className="section home-section" aria-labelledby="home-companions-title">
      <div className="section-head">
        <div>
          <p className="eyebrow">Find people</p>
          <h2 id="home-companions-title">Good company, going the same way</h2>
          <p>Open travel requests from people looking for one more seat at the table.</p>
        </div>
        <AppLink to="/companions" className="btn btn-secondary btn-md">
          Browse companions
          <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
        </AppLink>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No open groups right now"
          description="Post your destination and dates — travellers heading the same way can apply to join."
          action={
            <AppLink to="/companions" className="btn btn-primary btn-md">
              Start a travel request
            </AppLink>
          }
        />
      ) : (
        <ul className="home-companion-grid" role="list">
          {requests.map((request) => (
            <li key={request.id}>
              <CompanionSpotlight request={request} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* --------------------------------------------------------------------------
   Loading skeleton
   -------------------------------------------------------------------------- */
export function HomeLoadingState() {
  return (
    <div className="home-loading" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading your travel desk…</span>

      <div className="home-chapter surface home-loading-chapter" aria-hidden="true">
        <Skeleton variant="text" width="8rem" />
        <Skeleton variant="text" width="min(22rem, 70%)" height="1.4rem" />
        <div className="home-chapter-grid">
          {[0, 1, 2].map((item) => (
            <div key={item} className="home-loading-cell">
              <Skeleton variant="circle" width={36} height={36} />
              <Skeleton variant="text" width="55%" />
              <Skeleton variant="text" width="85%" />
            </div>
          ))}
        </div>
      </div>

      <div className="section home-loading-section" aria-hidden="true">
        <div className="home-loading-head">
          <Skeleton variant="text" width="9rem" />
          <Skeleton variant="text" width="min(26rem, 80%)" height="1.5rem" />
        </div>
        <div className="home-skeleton-grid">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="home-skeleton-card">
              <Skeleton variant="card" height={190} />
              <Skeleton variant="text" width="45%" />
              <Skeleton variant="text" width="90%" height="1.1rem" />
              <Skeleton variant="text" width="65%" />
            </div>
          ))}
        </div>
      </div>

      <div className="section home-loading-section" aria-hidden="true">
        <div className="home-loading-head">
          <Skeleton variant="text" width="7rem" />
          <Skeleton variant="text" width="min(24rem, 75%)" height="1.5rem" />
        </div>
        <div className="home-companion-grid">
          {[0, 1, 2].map((item) => (
            <div key={item} className="home-loading-cell home-loading-cell-card">
              <Skeleton variant="circle" width={42} height={42} />
              <Skeleton variant="text" width="55%" height="1.1rem" />
              <Skeleton variant="text" width="80%" />
              <Skeleton variant="text" width="100%" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
