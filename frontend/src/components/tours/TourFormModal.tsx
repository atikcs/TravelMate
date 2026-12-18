import { useId, useState, type FormEvent } from 'react';
import { CircleAlert } from 'lucide-react';
import { toursApi } from '../../lib/api';
import { todayISO } from '../../lib/format';
import type { Tour, TourInput, TourStatus } from '../../lib/types';
import { Button } from '../ui/Button';
import { Field, Input, Select, Textarea } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { TOUR_STATUSES, categoryOptions, errorMessage, normalizeCategory } from './tourUtils';

export interface TourFormModalProps {
  tour?: Tour | null;
  onClose: () => void;
  onSaved: (tour: Tour, mode: 'created' | 'updated') => void;
}

interface TourFormState {
  destination: string;
  title: string;
  date: string;
  endDate: string;
  capacity: string;
  price: string;
  category: string;
  status: TourStatus;
  description: string;
}

type TourFormErrors = Partial<Record<keyof TourFormState, string>>;

function validateTourForm(form: TourFormState, tour?: Tour | null): TourFormErrors {
  const errors: TourFormErrors = {};
  if (!form.destination.trim()) errors.destination = 'Destination is required.';
  if (!form.date) errors.date = 'Start date is required.';
  else if (form.date < todayISO()) errors.date = 'Choose today or a later date.';
  if (form.endDate && form.date && form.endDate < form.date) {
    errors.endDate = 'End date must be on or after the start date.';
  }

  const capacity = Number(form.capacity);
  if (!form.capacity.trim() || !Number.isInteger(capacity) || capacity < 1 || capacity > 100) {
    errors.capacity = 'Capacity must be a whole number from 1 to 100.';
  } else if (tour && capacity < tour.booked) {
    errors.capacity = `Capacity cannot be less than the ${tour.booked} already booked.`;
  }

  const price = form.price.trim() === '' ? 0 : Number(form.price);
  if (!Number.isFinite(price) || price < 0) errors.price = 'Price must be 0 or more.';
  return errors;
}

/**
 * Mounted only while open (keyed by tour id) so each open starts from fresh
 * state without an effect syncing props into state.
 */
export function TourFormModal({ tour, onClose, onSaved }: TourFormModalProps) {
  const formId = useId();
  const [form, setForm] = useState<TourFormState>(() => ({
    destination: tour?.destination ?? '',
    title: tour?.title ?? '',
    date: tour?.date ?? '',
    endDate: tour?.endDate ?? '',
    capacity: tour ? String(tour.capacity) : '',
    price: tour ? String(tour.price) : '',
    category: normalizeCategory(tour?.category ?? 'General'),
    status: (TOUR_STATUSES.includes((tour?.status ?? '') as TourStatus) ? tour?.status : 'Published') as TourStatus,
    description: tour?.description ?? '',
  }));
  const [errors, setErrors] = useState<TourFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const categories = categoryOptions(form.category);
  const editing = Boolean(tour);

  function setField<K extends keyof TourFormState>(key: K, value: TourFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validateTourForm(form, tour);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const input: TourInput = {
      destination: form.destination.trim(),
      title: form.title.trim() || null,
      date: form.date,
      endDate: form.endDate || null,
      capacity: Number(form.capacity),
      price: form.price.trim() === '' ? 0 : Number(form.price),
      category: form.category || 'General',
      status: form.status,
      description: form.description.trim() || null,
    };

    setSubmitting(true);
    setFormError(null);
    try {
      const saved = tour ? await toursApi.update(tour.id, input) : await toursApi.create(input);
      onSaved(saved, tour ? 'updated' : 'created');
    } catch (error) {
      setFormError(errorMessage(error, 'Could not save the tour. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={editing ? 'Edit tour' : 'New tour'}
      title={editing ? `Edit ${tour?.title || `${tour?.destination ?? 'tour'} Tour`}` : 'Create a tour'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={submitting}>
            {editing ? 'Save changes' : 'Create tour'}
          </Button>
        </>
      }
    >
      <form id={formId} className="modal-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <p className="form-alert" role="alert">
            <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{formError}</span>
          </p>
        ) : null}

        <div className="form-grid">
          <Field label="Destination" htmlFor={`${formId}-destination`} required error={errors.destination}>
            <Input
              value={form.destination}
              onChange={(event) => setField('destination', event.target.value)}
              placeholder="e.g. Kyoto, Japan"
              autoComplete="off"
              data-autofocus
            />
          </Field>

          <Field label="Title" htmlFor={`${formId}-title`} hint="Optional — defaults to the destination.">
            <Input
              value={form.title}
              onChange={(event) => setField('title', event.target.value)}
              placeholder="e.g. Kyoto in Autumn"
              autoComplete="off"
            />
          </Field>

          <Field label="Category" htmlFor={`${formId}-category`}>
            <Select value={form.category} onChange={(event) => setField('category', event.target.value)}>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Status" htmlFor={`${formId}-status`}>
            <Select
              value={form.status}
              onChange={(event) => setField('status', event.target.value as TourStatus)}
            >
              {TOUR_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Start date" htmlFor={`${formId}-date`} required error={errors.date}>
            <Input
              type="date"
              value={form.date}
              onChange={(event) => setField('date', event.target.value)}
            />
          </Field>

          <Field label="End date" htmlFor={`${formId}-endDate`} hint="Optional." error={errors.endDate}>
            <Input
              type="date"
              value={form.endDate}
              min={form.date || undefined}
              onChange={(event) => setField('endDate', event.target.value)}
            />
          </Field>

          <Field label="Capacity" htmlFor={`${formId}-capacity`} required error={errors.capacity}>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              step={1}
              value={form.capacity}
              onChange={(event) => setField('capacity', event.target.value)}
              placeholder="1–100"
            />
          </Field>

          <Field label="Price per person (USD)" htmlFor={`${formId}-price`} error={errors.price}>
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={form.price}
              onChange={(event) => setField('price', event.target.value)}
              placeholder="0"
            />
          </Field>

          <Field
            label="Description"
            htmlFor={`${formId}-description`}
            className="field-span"
            hint="Tell travelers what makes this journey worth taking."
          >
            <Textarea
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
              rows={4}
              placeholder="A few lines about the route, the pace and who it suits."
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
