import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CircleAlert, Compass, LayoutList, Plus, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { toursApi } from '../lib/api';
import type { Tour, TourListParams } from '../lib/types';
import { AppLink } from '../components/ui/AppLink';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Field, Input, Select } from '../components/ui/Field';
import { PageHeader } from '../components/ui/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { Tabs } from '../components/ui/Tabs';
import { ConfirmModal } from '../components/tours/ConfirmModal';
import { TourCard } from '../components/tours/TourCard';
import { TourFormModal } from '../components/tours/TourFormModal';
import { TOUR_CATEGORIES, errorMessage } from '../components/tours/tourUtils';
import '../styles/tours.css';

interface Filters {
  destination: string;
  category: string;
  date: string;
  maxPrice: string;
}

const EMPTY_FILTERS: Filters = { destination: '', category: '', date: '', maxPrice: '' };

function readFilters(params: URLSearchParams): Filters {
  const rawCategory = (params.get('category') ?? '').trim();
  const category =
    TOUR_CATEGORIES.find((option) => option.toLowerCase() === rawCategory.toLowerCase()) ?? '';
  const rawPrice = (params.get('maxPrice') ?? '').trim();
  const price = Number(rawPrice);
  const maxPrice = rawPrice !== '' && Number.isFinite(price) && price >= 0 ? rawPrice : '';

  return {
    destination: params.get('destination') ?? '',
    category,
    date: params.get('date') ?? '',
    maxPrice,
  };
}

function filtersToParams(filters: Filters): TourListParams {
  const params: TourListParams = {};
  if (filters.destination.trim()) params.destination = filters.destination.trim();
  if (filters.category) params.category = filters.category;
  if (filters.date) params.date = filters.date;
  const price = Number(filters.maxPrice);
  if (filters.maxPrice.trim() !== '' && Number.isFinite(price) && price >= 0) {
    params.maxPrice = price;
  }
  return params;
}

interface FilterBarProps {
  initial: Filters;
  onApply: (next: Filters) => void;
  onClear: () => void;
}

/** Controlled filter bar; the parent keys it by the applied query so it resets on navigation. */
function FilterBar({ initial, onApply, onClear }: FilterBarProps) {
  const [values, setValues] = useState<Filters>(initial);
  const [priceError, setPriceError] = useState<string | null>(null);

  function setField<K extends keyof Filters>(key: K, value: Filters[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const priceText = values.maxPrice.trim();
    if (priceText !== '' && (!Number.isFinite(Number(priceText)) || Number(priceText) < 0)) {
      setPriceError('Enter a max price of 0 or more.');
      return;
    }
    setPriceError(null);
    onApply({
      destination: values.destination.trim(),
      category: values.category,
      date: values.date,
      maxPrice: priceText,
    });
  }

  function handleClear() {
    setPriceError(null);
    setValues(EMPTY_FILTERS);
    onClear();
  }

  return (
    <form className="tours-filter-form" role="search" onSubmit={handleSubmit} aria-label="Filter tours">
      <Field label="Destination" htmlFor="tour-filter-destination">
        <Input
          type="search"
          value={values.destination}
          onChange={(event) => setField('destination', event.target.value)}
          placeholder="e.g. Kyoto, Bali, Cox's Bazar"
          autoComplete="off"
        />
      </Field>

      <Field label="Category" htmlFor="tour-filter-category">
        <Select
          value={values.category}
          onChange={(event) => setField('category', event.target.value)}
        >
          <option value="">All categories</option>
          {TOUR_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Starts on" htmlFor="tour-filter-date">
        <Input
          type="date"
          value={values.date}
          onChange={(event) => setField('date', event.target.value)}
        />
      </Field>

      <Field label="Max price (USD)" htmlFor="tour-filter-price" error={priceError}>
        <Input
          type="number"
          inputMode="decimal"
          min={0}
          step={50}
          value={values.maxPrice}
          onChange={(event) => {
            setField('maxPrice', event.target.value);
            if (priceError) setPriceError(null);
          }}
          placeholder="Any"
        />
      </Field>

      <div className="tours-filter-actions">
        <Button
          variant="ghost"
          onClick={handleClear}
          icon={<RotateCcw size={16} aria-hidden="true" />}
        >
          Clear
        </Button>
        <Button type="submit" icon={<Search size={16} aria-hidden="true" />}>
          Apply
        </Button>
      </div>
    </form>
  );
}

function TourCardSkeletons() {
  return (
    <div className="tours-grid" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading tours…</span>
      {[0, 1, 2, 3, 4, 5].map((slot) => (
        <div key={slot} className="tour-card tour-card-skeleton" aria-hidden="true">
          <Skeleton className="tour-skeleton-media" />
          <div className="tour-card-body">
            <Skeleton variant="text" width="38%" height="0.7rem" />
            <Skeleton variant="text" width="84%" height="1.35rem" />
            <Skeleton variant="text" width="56%" />
            <div className="tour-card-foot">
              <Skeleton variant="text" width="6rem" height="1.4rem" />
              <Skeleton variant="text" width="5rem" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

type TourView = 'explore' | 'manage';

export default function ToursPage() {
  const { isOperator } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const queryKey = searchParams.toString();
  const filters = useMemo(() => readFilters(new URLSearchParams(queryKey)), [queryKey]);

  const [view, setView] = useState<TourView>('explore');
  const activeView: TourView = isOperator ? view : 'explore';

  const [tours, setTours] = useState<Tour[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [tourForm, setTourForm] = useState<{ tour: Tour | null } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Tour | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError(null);

    toursApi
      .list(filtersToParams(filters))
      .then((data) => {
        if (!ignore) setTours(data);
      })
      .catch((error: unknown) => {
        if (ignore) return;
        setTours([]);
        setLoadError(errorMessage(error, 'We could not load tours right now.'));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [filters, reloadKey]);

  const applyFilters = useCallback(
    (next: Filters) => {
      const params = new URLSearchParams();
      if (next.destination) params.set('destination', next.destination);
      if (next.category) params.set('category', next.category);
      if (next.date) params.set('date', next.date);
      if (next.maxPrice) params.set('maxPrice', next.maxPrice);
      if (params.toString() === queryKey) {
        refresh();
      } else {
        setSearchParams(params, { replace: true });
      }
    },
    [queryKey, refresh, setSearchParams],
  );

  const clearFilters = useCallback(() => {
    if (queryKey === '') {
      refresh();
    } else {
      setSearchParams({}, { replace: true });
    }
  }, [queryKey, refresh, setSearchParams]);

  const hasActiveFilters = Boolean(
    filters.destination || filters.category || filters.date || filters.maxPrice,
  );

  // Explore only shows published tours; Manage adds drafts/cancelled, bookings and actions.
  const visibleTours =
    activeView === 'manage' ? tours : tours.filter((tour) => tour.status === 'Published');

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    try {
      await toursApi.remove(deleteTarget.id);
      toast.success(`"${deleteTarget.title || `${deleteTarget.destination} Tour`}" was deleted.`);
      setDeleteTarget(null);
      refresh();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not delete the tour. Please try again.'));
    } finally {
      setDeleteBusy(false);
    }
  }

  const tabItems = useMemo(
    () => [
      { id: 'explore', label: 'Explore', icon: Compass },
      { id: 'manage', label: 'Manage', icon: LayoutList },
    ],
    [],
  );

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          eyebrow="Curated journeys"
          title="Find your kind somewhere."
          description="Small-group tours shaped around a place and the people you will share it with. Filter by destination, category, date or budget, then step inside the plan."
          actions={
            isOperator ? (
              <>
                <Tabs
                  items={tabItems}
                  value={activeView}
                  onChange={(id) => setView(id === 'manage' ? 'manage' : 'explore')}
                  ariaLabel="Tours view"
                />
                <Button
                  icon={<Plus size={17} aria-hidden="true" />}
                  onClick={() => setTourForm({ tour: null })}
                >
                  New tour
                </Button>
              </>
            ) : undefined
          }
        />

        <section className="tours-filters card" aria-label="Filter tours">
          <FilterBar
            key={queryKey}
            initial={filters}
            onApply={applyFilters}
            onClear={clearFilters}
          />
        </section>

        {!loading && !loadError && visibleTours.length > 0 ? (
          <p className="tours-count" aria-live="polite">
            Showing {visibleTours.length}{' '}
            {activeView === 'manage'
              ? visibleTours.length === 1
                ? 'tour to manage'
                : 'tours to manage'
              : visibleTours.length === 1
                ? 'journey'
                : 'journeys'}
            {hasActiveFilters ? ' matching your filters' : ''}.
          </p>
        ) : null}

        {loadError ? (
          <div className="tours-error" role="alert">
            <p className="form-alert">
              <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>{loadError}</span>
            </p>
            <Button
              variant="secondary"
              onClick={refresh}
              icon={<RotateCcw size={16} aria-hidden="true" />}
            >
              Try again
            </Button>
          </div>
        ) : loading ? (
          <TourCardSkeletons />
        ) : visibleTours.length === 0 ? (
          <EmptyState
            headingLevel={2}
            icon={activeView === 'manage' ? LayoutList : Compass}
            title={
              hasActiveFilters
                ? 'No tours match these filters'
                : activeView === 'manage'
                  ? 'No tours to manage yet'
                  : 'Nothing on the calendar yet'
            }
            description={
              hasActiveFilters
                ? 'Try a different destination, widen the date or raise the max price.'
                : isOperator
                  ? 'Create your first tour to fill this space. You can save it as a draft and publish when it is ready.'
                  : 'The next departures are still being planned. Tell us where you would like to go and we will design it around you.'
            }
            action={
              <>
                {hasActiveFilters ? (
                  <Button
                    variant="secondary"
                    onClick={clearFilters}
                    icon={<RotateCcw size={16} aria-hidden="true" />}
                  >
                    Clear filters
                  </Button>
                ) : null}
                {isOperator ? (
                  <Button
                    icon={<Plus size={16} aria-hidden="true" />}
                    onClick={() => setTourForm({ tour: null })}
                  >
                    New tour
                  </Button>
                ) : null}
                <AppLink to="/custom-tours" className="btn btn-secondary">
                  Design a custom tour
                </AppLink>
              </>
            }
          />
        ) : (
          <div className="tours-grid">
            {visibleTours.map((tour, index) => (
              <TourCard
                key={tour.id}
                tour={tour}
                index={index}
                manage={activeView === 'manage'}
                onEdit={(selected) => setTourForm({ tour: selected })}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        )}
      </div>

      {tourForm ? (
        <TourFormModal
          key={tourForm.tour?.id ?? 'new-tour'}
          tour={tourForm.tour}
          onClose={() => setTourForm(null)}
          onSaved={(saved, mode) => {
            setTourForm(null);
            toast.success(
              mode === 'created'
                ? `"${saved.title || `${saved.destination} Tour`}" was created.`
                : `"${saved.title || `${saved.destination} Tour`}" was updated.`,
            );
            refresh();
          }}
        />
      ) : null}

      <ConfirmModal
        open={deleteTarget !== null}
        eyebrow="Delete tour"
        title={
          deleteTarget
            ? `Delete "${deleteTarget.title || `${deleteTarget.destination} Tour`}"?`
            : 'Delete tour?'
        }
        description="This removes the tour, its itinerary and every booking attached to it. This cannot be undone."
        confirmLabel="Delete tour"
        variant="danger"
        loading={deleteBusy}
        onClose={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}
