import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Bus, CircleAlert, Search } from 'lucide-react';
import { transportApi } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { Schedule } from '../../lib/types';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { Field, Input, Select } from '../ui/Field';
import { Skeleton } from '../ui/Skeleton';
import { ScheduleCard } from './ScheduleCard';
import { SeatPickerModal } from './SeatPickerModal';
import { bangladeshTodayISO, errorMessage } from './helpers';

interface RideFilters {
  origin: string;
  destination: string;
  date: string;
  mode: string;
}

const EMPTY_FILTERS: RideFilters = { origin: '', destination: '', date: '', mode: '' };
const SKELETON_ROWS = [0, 1, 2];

function describeFilters(filters: RideFilters): string {
  const parts: string[] = [];
  const from = filters.origin.trim();
  const to = filters.destination.trim();
  if (from || to) parts.push(`${from || 'Any city'} → ${to || 'Any city'}`);
  if (filters.date) parts.push(formatDate(filters.date));
  if (filters.mode) parts.push(filters.mode);
  return parts.join(' · ');
}

export function FindRideTab() {
  const [draft, setDraft] = useState<RideFilters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<RideFilters>(EMPTY_FILTERS);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [picker, setPicker] = useState<Schedule | null>(null);
  const requestSeq = useRef(0);
  const minDate = useMemo(() => bangladeshTodayISO(), []);

  const load = useCallback(async (filters: RideFilters) => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const data = await transportApi.listSchedules({
        origin: filters.origin.trim() || undefined,
        destination: filters.destination.trim() || undefined,
        date: filters.date || undefined,
        mode: filters.mode || undefined,
      });
      if (seq !== requestSeq.current) return;
      setSchedules(data);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setSchedules([]);
      setError(errorMessage(err, 'Could not load departures. Please try again.'));
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(EMPTY_FILTERS);
    return () => {
      requestSeq.current += 1;
    };
  }, [load]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (draft.date && draft.date < minDate) {
      setFormError('Choose today or a later date (Bangladesh time).');
      return;
    }
    setFormError(null);
    const next: RideFilters = {
      ...draft,
      origin: draft.origin.trim(),
      destination: draft.destination.trim(),
    };
    setApplied(next);
    void load(next);
  };

  const handleClear = () => {
    setDraft(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setFormError(null);
    void load(EMPTY_FILTERS);
  };

  const hasAppliedFilters = Boolean(
    applied.origin || applied.destination || applied.date || applied.mode,
  );
  const summary = describeFilters(applied);

  return (
    <>
      <form className="tp-search-card" onSubmit={handleSearch} aria-label="Search departures">
        <div className="tp-search-head">
          <h2 className="tp-search-title">Plan your journey</h2>
          <p className="tp-search-sub">
            Leave a field blank to see every published departure.
          </p>
        </div>

        <div className="tp-search-grid">
          <Field label="From" htmlFor="tp-search-origin">
            <Input
              value={draft.origin}
              onChange={(event) => setDraft({ ...draft, origin: event.target.value })}
              placeholder="e.g. Dhaka"
              maxLength={100}
              autoComplete="off"
            />
          </Field>
          <Field label="To" htmlFor="tp-search-destination">
            <Input
              value={draft.destination}
              onChange={(event) => setDraft({ ...draft, destination: event.target.value })}
              placeholder="e.g. Chattogram"
              maxLength={100}
              autoComplete="off"
            />
          </Field>
          <Field label="Date" htmlFor="tp-search-date">
            <Input
              type="date"
              value={draft.date}
              min={minDate}
              onChange={(event) => setDraft({ ...draft, date: event.target.value })}
            />
          </Field>
          <Field label="Mode" htmlFor="tp-search-mode">
            <Select
              value={draft.mode}
              onChange={(event) => setDraft({ ...draft, mode: event.target.value })}
            >
              <option value="">All modes</option>
              <option value="Bus">Bus</option>
              <option value="Train">Train</option>
            </Select>
          </Field>
          <Button
            type="submit"
            className="tp-search-submit"
            icon={<Search size={17} aria-hidden="true" />}
            loading={loading}
          >
            Search
          </Button>
        </div>

        {formError ? (
          <p className="tp-search-error" role="alert">
            <CircleAlert size={15} aria-hidden="true" /> {formError}
          </p>
        ) : null}
      </form>

      <section className="tp-results" aria-busy={loading}>
        <div className="tp-results-head">
          <div>
            <h2 className="tp-results-title">Departures</h2>
            <p className="tp-results-meta">
              {loading
                ? 'Checking the timetable…'
                : `${schedules.length} ${schedules.length === 1 ? 'departure' : 'departures'}${summary ? ` · ${summary}` : ''}`}
            </p>
          </div>
          {hasAppliedFilters ? (
            <Button variant="ghost" size="sm" onClick={handleClear} disabled={loading}>
              Clear filters
            </Button>
          ) : null}
        </div>

        {loading ? (
          <div className="tp-schedule-list">
            {SKELETON_ROWS.map((item) => (
              <div
                className="tp-schedule-card tp-schedule-card-skeleton"
                key={item}
                aria-hidden="true"
              >
                <div className="tp-skeleton-stack">
                  <Skeleton variant="text" width="45%" />
                  <Skeleton variant="text" width="70%" height={22} />
                </div>
                <div className="tp-skeleton-stack">
                  <Skeleton variant="text" width="30%" />
                  <Skeleton variant="text" width="85%" height={22} />
                  <Skeleton variant="text" width="50%" />
                </div>
                <div className="tp-skeleton-stack tp-skeleton-stack-end">
                  <Skeleton variant="text" width="5rem" height={26} />
                  <Skeleton variant="text" width="7rem" height={44} />
                </div>
              </div>
            ))}
            <span className="sr-only" role="status">
              Loading departures…
            </span>
          </div>
        ) : error ? (
          <div className="tp-alert" role="alert">
            <span className="tp-alert-copy">
              <CircleAlert size={17} aria-hidden="true" /> {error}
            </span>
            <Button size="sm" variant="secondary" onClick={() => void load(applied)}>
              Try again
            </Button>
          </div>
        ) : schedules.length === 0 ? (
          <EmptyState
            icon={Bus}
            title="No departures found"
            description={
              hasAppliedFilters
                ? 'Try different cities or a nearby date — or clear the filters to see every published departure.'
                : 'No schedules have been published yet. Check back soon or ask an operator to publish one.'
            }
            action={
              hasAppliedFilters ? (
                <Button variant="secondary" onClick={handleClear}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="tp-schedule-list">
            {schedules.map((schedule) => (
              <ScheduleCard key={schedule.id} schedule={schedule} onSelect={setPicker} />
            ))}
          </div>
        )}
      </section>

      {picker ? (
        <SeatPickerModal
          key={picker.id}
          schedule={picker}
          onClose={() => setPicker(null)}
          onSchedulesChanged={() => {
            void load(applied);
          }}
        />
      ) : null}
    </>
  );
}
