import '@fontsource-variable/fraunces/wght-italic.css';
import { useEffect, useState } from 'react';
import { ArrowRight, CircleAlert, RefreshCw } from 'lucide-react';
import { AppLink, useAppNavigate } from '../components/ui/AppLink';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { HomeHero, type DepartureInfo, type HomeSearchQuery } from '../components/home/HomeHero';
import {
  CompanionHighlights,
  CuratedJourneys,
  HomeLoadingState,
  NextChapter,
  type ChapterCustom,
  type ChapterTour,
  type ChapterTransport,
} from '../components/home/HomeSections';
import { useAuth } from '../context/AuthContext';
import { companionsApi, toursApi, transportApi } from '../lib/api';
import { isoDate, todayISO } from '../lib/format';
import { getDestinationImage, type DestinationImage } from '../lib/images';
import type {
  CustomTourRequest,
  Tour,
  TourBooking,
  TransportBooking,
  TravelRequest,
} from '../lib/types';
import '../styles/home.css';

interface HomeData {
  tours: Tour[];
  tourBookings: TourBooking[];
  transportBookings: TransportBooking[];
  companionRequests: TravelRequest[];
  customTours: CustomTourRequest[];
}

const FALLBACK_DESTINATIONS = ['Kyoto', 'Santorini', "Cox's Bazar"];

function seasonLabel(date: Date): string {
  const m = date.getMonth();
  const season =
    m >= 2 && m <= 4 ? 'Spring' : m >= 5 && m <= 7 ? 'Summer' : m >= 8 && m <= 10 ? 'Autumn' : 'Winter';
  const month = date.toLocaleString('en-US', { month: 'long' });
  return `${month} ${date.getFullYear()} · ${season} travel season`;
}

function buildHeroImages(tours: Tour[]): DestinationImage[] {
  const images: DestinationImage[] = [];
  const seen = new Set<string>();

  for (const tour of tours) {
    if (images.length === 3) break;
    const key = tour.destination.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const image = getDestinationImage(tour.destination, tour.category, images.length);
    if (!images.some((existing) => existing.url === image.url)) images.push(image);
  }

  for (const place of FALLBACK_DESTINATIONS) {
    if (images.length === 3) break;
    const image = getDestinationImage(place);
    if (!images.some((existing) => existing.url === image.url)) images.push(image);
  }

  return images;
}

function buildDeparture(
  today: string,
  tours: Tour[],
  tourBookings: TourBooking[],
  companionRequests: TravelRequest[],
): DepartureInfo | null {
  const tourById = new Map(tours.map((tour) => [tour.id, tour]));
  const candidates: Array<{ date: string; priority: number; info: DepartureInfo }> = [];

  for (const booking of tourBookings) {
    if (booking.status.toLowerCase() === 'cancelled') continue;
    const tour = tourById.get(booking.tourId);
    if (!tour) continue;
    const date = isoDate(tour.date);
    if (date < today) continue;
    candidates.push({
      date,
      priority: 0,
      info: {
        eyebrow: 'Next departure',
        title: tour.destination,
        meta: `Tour · ${booking.participants} ${
          booking.participants === 1 ? 'traveller' : 'travellers'
        }`,
        date,
        to: '/trips',
      },
    });
  }

  for (const request of companionRequests) {
    if (request.status.toLowerCase() !== 'open' || request.members >= request.maxMembers) continue;
    const date = isoDate(request.date);
    if (date < today) continue;
    candidates.push({
      date,
      priority: 1,
      info: {
        eyebrow: 'Next departure',
        title: request.destination,
        meta: `Open companion group · ${request.members}/${request.maxMembers} joined`,
        date,
        to: '/companions',
      },
    });
  }

  candidates.sort((a, b) => a.date.localeCompare(b.date) || a.priority - b.priority);
  return candidates[0]?.info ?? null;
}

function buildUpcomingTour(
  today: string,
  tours: Tour[],
  bookings: TourBooking[],
): ChapterTour | null {
  const tourById = new Map(tours.map((tour) => [tour.id, tour]));
  const upcoming: ChapterTour[] = [];

  for (const booking of bookings) {
    if (booking.status.toLowerCase() === 'cancelled') continue;
    const tour = tourById.get(booking.tourId);
    if (!tour) continue;
    const date = isoDate(tour.date);
    if (date < today) continue;
    upcoming.push({
      id: tour.id,
      destination: tour.destination,
      title: tour.title,
      date,
      endDate: tour.endDate,
      participants: booking.participants,
    });
  }

  upcoming.sort((a, b) => a.date.localeCompare(b.date));
  return upcoming[0] ?? null;
}

function buildTransportBooking(bookings: TransportBooking[]): ChapterTransport | null {
  const active = bookings.filter((booking) => {
    const status = booking.status.toLowerCase();
    return status !== 'cancelled' && status !== 'expired';
  });
  const latest = [...active].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (!latest) return null;

  return {
    bookingReference: latest.bookingReference,
    seatCount: latest.seatCount || latest.seat || 1,
    totalAmount: latest.totalAmount,
    status: latest.status,
  };
}

function buildCustomTour(customTours: CustomTourRequest[]): ChapterCustom | null {
  const latest = [...customTours].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (!latest) return null;

  return {
    title: latest.title,
    destination: latest.destination,
    startDate: latest.startDate,
    endDate: latest.endDate,
    status: latest.status,
  };
}

export default function HomePage() {
  const { user } = useAuth();
  const navigate = useAppNavigate();

  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setData(null);

    // The API helpers do not accept an AbortSignal, so stale responses are ignored instead.
    Promise.all([
      toursApi.list(),
      toursApi.myBookings(),
      transportApi.myBookings(),
      companionsApi.listRequests({ openOnly: true }),
      toursApi.myCustom(),
    ])
      .then(([tours, tourBookings, transportBookings, companionRequests, customTours]) => {
        if (cancelled) return;
        setData({
          tours: Array.isArray(tours) ? tours : [],
          tourBookings: Array.isArray(tourBookings) ? tourBookings : [],
          transportBookings: Array.isArray(transportBookings) ? transportBookings : [],
          companionRequests: Array.isArray(companionRequests) ? companionRequests : [],
          customTours: Array.isArray(customTours) ? customTours : [],
        });
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(
          reason instanceof Error && reason.message
            ? reason.message
            : 'Something went wrong while loading your travel desk.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const fullName = user?.fullName?.trim() ?? '';
  const firstName = fullName.split(/\s+/)[0] || 'traveller';
  const today = todayISO();
  const eyebrow = seasonLabel(new Date());

  const tours = data?.tours ?? [];
  const publishedTours = tours.filter((tour) => tour.status === 'Published');
  const upcomingPublished = publishedTours.filter((tour) => isoDate(tour.date) >= today);
  const curatedSource = upcomingPublished.length > 0 ? upcomingPublished : publishedTours;
  const curatedTours = [...curatedSource]
    .sort((a, b) => isoDate(a.date).localeCompare(isoDate(b.date)))
    .slice(0, 4);
  const categories = Array.from(
    new Set(publishedTours.map((tour) => tour.category.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));
  const heroImages = buildHeroImages(curatedSource.length > 0 ? curatedSource : publishedTours);
  const companionRequests = (data?.companionRequests ?? [])
    .filter(
      (request) => request.status.toLowerCase() === 'open' && request.members < request.maxMembers,
    )
    .sort((a, b) => isoDate(a.date).localeCompare(isoDate(b.date)))
    .slice(0, 3);

  const departure = data
    ? buildDeparture(today, tours, data.tourBookings, data.companionRequests)
    : null;
  const chapterTour = data ? buildUpcomingTour(today, tours, data.tourBookings) : null;
  const chapterTransport = data ? buildTransportBooking(data.transportBookings) : null;
  const chapterCustom = data ? buildCustomTour(data.customTours) : null;

  function handleSearch(query: HomeSearchQuery) {
    const params = new URLSearchParams();
    if (query.destination.trim()) params.set('destination', query.destination.trim());
    if (query.category) params.set('category', query.category);
    if (query.date) params.set('date', query.date);
    const qs = params.toString();
    navigate(qs ? `/tours?${qs}` : '/tours');
  }

  return (
    <div className="page home-page">
      <div className="container">
        <HomeHero
          firstName={firstName}
          eyebrow={eyebrow}
          images={heroImages}
          categories={categories}
          departure={departure}
          isLoading={data === null && error === null}
          hasError={error !== null}
          onSearch={handleSearch}
        />

        {error ? (
          <div className="home-error" role="alert">
            <EmptyState
              headingLevel={2}
              icon={CircleAlert}
              title="We couldn't load your travel desk"
              description={error}
              action={
                <Button
                  variant="primary"
                  icon={<RefreshCw size={16} strokeWidth={2.2} aria-hidden="true" />}
                  onClick={() => setReloadKey((key) => key + 1)}
                >
                  Try again
                </Button>
              }
            />
          </div>
        ) : data === null ? (
          <HomeLoadingState />
        ) : (
          <>
            <NextChapter tour={chapterTour} transport={chapterTransport} custom={chapterCustom} />
            <CuratedJourneys tours={curatedTours} />
            <CompanionHighlights requests={companionRequests} />

            <section className="home-cta" aria-labelledby="home-cta-title">
              <svg
                className="home-cta-route"
                viewBox="0 0 460 260"
                fill="none"
                aria-hidden="true"
                focusable="false"
              >
                <path
                  d="M-10 226C88 232 122 158 206 138S364 86 474 18"
                  stroke="#F7F2E8"
                  strokeWidth="3"
                  strokeDasharray="2 12"
                  strokeLinecap="round"
                  strokeOpacity="0.55"
                />
                <circle cx="206" cy="138" r="7" fill="#F2B84B" stroke="#DF5F3A" strokeWidth="2.5" />
                <circle cx="404" cy="72" r="6" fill="#F7F2E8" stroke="#DF5F3A" strokeWidth="2.5" />
              </svg>
              <div className="home-cta-copy">
                <p className="eyebrow">Custom tours</p>
                <h2 id="home-cta-title" className="home-cta-title">
                  Design it <em>your way.</em>
                </h2>
                <p className="home-cta-text">
                  Tell us where, when and how many. We will shape a private route around your pace,
                  your budget and your people — then keep every update in one place.
                </p>
              </div>
              <div className="home-cta-actions">
                <AppLink to="/custom-tours" className="btn btn-lg home-cta-btn">
                  Start a custom trip
                  <ArrowRight size={18} strokeWidth={2.2} aria-hidden="true" />
                </AppLink>
              </div>
            </section>

            <footer className="home-foot">
              <p>
                TravelMate — one calm desk for curated group tours, bus and train tickets, travel
                companions and custom routes. Dates, prices and open seats always come straight
                from live listings.
              </p>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
