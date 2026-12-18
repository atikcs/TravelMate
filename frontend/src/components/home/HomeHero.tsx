import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowRight, CalendarDays, Compass, MapPin, Search } from 'lucide-react';
import { AppLink } from '../ui/AppLink';
import { Button } from '../ui/Button';
import { formatDate, titleCase, todayISO } from '../../lib/format';
import type { DestinationImage } from '../../lib/images';

export interface HomeSearchQuery {
  destination: string;
  category: string;
  date: string;
}

export interface DepartureInfo {
  eyebrow: string;
  title: string;
  meta?: string;
  /** ISO date (YYYY-MM-DD) used for the countdown. */
  date?: string;
  to: string;
}

export interface HomeHeroProps {
  firstName: string;
  eyebrow: string;
  images: DestinationImage[];
  categories: string[];
  departure: DepartureInfo | null;
  isLoading: boolean;
  hasError: boolean;
  onSearch: (query: HomeSearchQuery) => void;
}

function daysUntil(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - start.getTime()) / 86_400_000);
}

function countdownLabel(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

function RouteLine() {
  return (
    <svg
      className="home-route"
      viewBox="0 0 520 520"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M14 504C120 514 168 420 264 378S420 268 458 92"
        stroke="#DF5F3A"
        strokeWidth="3.2"
        strokeDasharray="2 11"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      <circle cx="264" cy="378" r="7.5" fill="#F2B84B" stroke="#FFFCF6" strokeWidth="3" />
      <circle cx="458" cy="92" r="8" fill="#DF5F3A" stroke="#FFFCF6" strokeWidth="3" />
      <path
        d="M458 92c14-20 26-34 44-44"
        stroke="#102820"
        strokeWidth="2"
        strokeOpacity="0.35"
        strokeLinecap="round"
        strokeDasharray="3 6"
      />
      <circle cx="502" cy="48" r="3.5" fill="#102820" fillOpacity="0.4" />
    </svg>
  );
}

export function HomeHero({
  firstName,
  eyebrow,
  images,
  categories,
  departure,
  isLoading,
  hasError,
  onSearch,
}: HomeHeroProps) {
  const [destination, setDestination] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const minDate = todayISO();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearch({ destination: destination.trim(), category, date });
  }

  let chipContent: ReactNode;
  if (isLoading) {
    chipContent = (
      <div className="home-departure home-departure-static" aria-live="polite">
        <span className="home-departure-icon" aria-hidden="true">
          <Compass size={20} strokeWidth={1.9} />
        </span>
        <span className="home-departure-copy">
          <span className="home-departure-eyebrow">Next departure</span>
          <span className="home-departure-title">Checking your calendar…</span>
          <span className="home-departure-meta">One moment</span>
        </span>
      </div>
    );
  } else if (hasError) {
    chipContent = (
      <div className="home-departure home-departure-static">
        <span className="home-departure-icon" aria-hidden="true">
          <Compass size={20} strokeWidth={1.9} />
        </span>
        <span className="home-departure-copy">
          <span className="home-departure-eyebrow">Next departure</span>
          <span className="home-departure-title">Calendar unavailable</span>
          <span className="home-departure-meta">Refresh below to try again</span>
        </span>
      </div>
    );
  } else if (departure) {
    const days = departure.date ? daysUntil(departure.date) : null;
    const dateText = departure.date
      ? `${formatDate(departure.date, { month: 'short', day: 'numeric' })}${
          days === null ? '' : ` · ${countdownLabel(days)}`
        }`
      : '';
    const meta = [dateText, departure.meta].filter(Boolean).join(' · ');

    chipContent = (
      <AppLink to={departure.to} className="home-departure">
        <span className="home-departure-icon" aria-hidden="true">
          <CalendarDays size={20} strokeWidth={1.9} />
        </span>
        <span className="home-departure-copy">
          <span className="home-departure-eyebrow">{departure.eyebrow}</span>
          <span className="home-departure-title">{departure.title}</span>
          {meta ? <span className="home-departure-meta">{meta}</span> : null}
        </span>
        <ArrowRight className="home-departure-arrow" size={16} strokeWidth={2.2} aria-hidden="true" />
      </AppLink>
    );
  } else {
    chipContent = (
      <AppLink to="/tours" className="home-departure">
        <span className="home-departure-icon" aria-hidden="true">
          <Compass size={20} strokeWidth={1.9} />
        </span>
        <span className="home-departure-copy">
          <span className="home-departure-eyebrow">Next departure</span>
          <span className="home-departure-title">Your calendar is open</span>
          <span className="home-departure-meta">Find a journey to look forward to</span>
        </span>
        <ArrowRight className="home-departure-arrow" size={16} strokeWidth={2.2} aria-hidden="true" />
      </AppLink>
    );
  }

  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h1 id="home-hero-title" className="display-xl home-hero-title">
          Where to next, <em>{firstName}?</em>
        </h1>
        <p className="lede home-hero-lede">
          Choose a place, a style and a date — then let a hand-built itinerary, a train seat and a
          few good companions handle the rest.
        </p>

        <form className="home-search" role="search" aria-label="Find a journey" onSubmit={handleSubmit}>
          <div className="home-search-field home-search-destination">
            <label htmlFor="home-search-destination">Destination</label>
            <div className="home-search-control">
              <MapPin size={17} strokeWidth={2.1} aria-hidden="true" />
              <input
                id="home-search-destination"
                name="destination"
                className="input"
                type="text"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                placeholder="Try Kyoto, Rome or Cox's Bazar"
                autoComplete="off"
                maxLength={80}
              />
            </div>
          </div>

          <div className="home-search-field">
            <label htmlFor="home-search-category">Style</label>
            <select
              id="home-search-category"
              name="category"
              className="select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
            >
              <option value="">Any style</option>
              {categories.map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
          </div>

          <div className="home-search-field">
            <label htmlFor="home-search-date">Travel date</label>
            <input
              id="home-search-date"
              name="date"
              className="input"
              type="date"
              value={date}
              min={minDate}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="md"
            className="home-search-submit"
            icon={<Search size={17} strokeWidth={2.2} aria-hidden="true" />}
          >
            Search
          </Button>
        </form>
      </div>

      <div className="home-hero-visual">
        <div className="home-collage">
          {images.slice(0, 3).map((image, index) => (
            <figure key={image.url} className={`home-collage-item home-collage-item-${index}`}>
              <img
                src={image.url}
                alt={image.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                decoding="async"
              />
            </figure>
          ))}
        </div>
        <RouteLine />
        {chipContent}
      </div>
    </section>
  );
}
