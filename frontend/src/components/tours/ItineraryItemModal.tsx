import { useId, useState, type FormEvent } from 'react';
import { CircleAlert } from 'lucide-react';
import { toursApi } from '../../lib/api';
import type { ItineraryItem, ItineraryItemInput } from '../../lib/types';
import { Button } from '../ui/Button';
import { Field, Input, Textarea } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { errorMessage, fromTimeInput, toTimeInput } from './tourUtils';

export interface ItineraryItemModalProps {
  tourId: string;
  item?: ItineraryItem | null;
  defaultDay?: number;
  onClose: () => void;
  onSaved: (item: ItineraryItem, mode: 'created' | 'updated') => void;
}

interface ItineraryFormState {
  dayNumber: string;
  title: string;
  description: string;
  location: string;
  startTime: string;
  endTime: string;
  sortOrder: string;
}

type ItineraryFormErrors = Partial<Record<keyof ItineraryFormState, string>>;

function validateItineraryForm(form: ItineraryFormState): ItineraryFormErrors {
  const errors: ItineraryFormErrors = {};

  const day = Number(form.dayNumber);
  if (!form.dayNumber.trim() || !Number.isInteger(day) || day < 1 || day > 365) {
    errors.dayNumber = 'Day number must be a whole number from 1 to 365.';
  }

  if (!form.title.trim()) errors.title = 'Title is required.';
  else if (form.title.trim().length > 150) errors.title = 'Keep the title under 150 characters.';

  if (form.startTime && form.endTime && form.endTime < form.startTime) {
    errors.endTime = 'End time must be after the start time.';
  }

  const order = form.sortOrder.trim() === '' ? 0 : Number(form.sortOrder);
  if (!Number.isInteger(order) || order < 0 || order > 1000) {
    errors.sortOrder = 'Sort order must be a whole number from 0 to 1000.';
  }
  return errors;
}

/** Mounted only while open (keyed by item id) so each open starts with fresh state. */
export function ItineraryItemModal({
  tourId,
  item,
  defaultDay = 1,
  onClose,
  onSaved,
}: ItineraryItemModalProps) {
  const formId = useId();
  const [form, setForm] = useState<ItineraryFormState>(() => ({
    dayNumber: String(item?.dayNumber ?? defaultDay),
    title: item?.title ?? '',
    description: item?.description ?? '',
    location: item?.location ?? '',
    startTime: toTimeInput(item?.startTime),
    endTime: toTimeInput(item?.endTime),
    sortOrder: String(item?.sortOrder ?? 0),
  }));
  const [errors, setErrors] = useState<ItineraryFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const editing = Boolean(item);

  function setField<K extends keyof ItineraryFormState>(key: K, value: ItineraryFormState[K]) {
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
    const nextErrors = validateItineraryForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const input: ItineraryItemInput = {
      dayNumber: Number(form.dayNumber),
      title: form.title.trim(),
      description: form.description.trim() || null,
      location: form.location.trim() || null,
      startTime: fromTimeInput(form.startTime),
      endTime: fromTimeInput(form.endTime),
      sortOrder: form.sortOrder.trim() === '' ? 0 : Number(form.sortOrder),
    };

    setSubmitting(true);
    setFormError(null);
    try {
      const saved = item
        ? await toursApi.updateItineraryItem(item.id, input)
        : await toursApi.addItinerary(tourId, input);
      onSaved(saved, item ? 'updated' : 'created');
    } catch (error) {
      setFormError(errorMessage(error, 'Could not save the itinerary item. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={editing ? 'Edit itinerary' : 'Itinerary'}
      title={editing ? 'Edit itinerary item' : 'Add itinerary item'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form={formId} loading={submitting}>
            {editing ? 'Save changes' : 'Add to itinerary'}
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
          <Field label="Title" htmlFor={`${formId}-title`} required error={errors.title} className="field-span">
            <Input
              value={form.title}
              onChange={(event) => setField('title', event.target.value)}
              placeholder="e.g. Sunrise walk through Arashiyama"
              autoComplete="off"
              data-autofocus
            />
          </Field>

          <Field label="Day number" htmlFor={`${formId}-day`} required error={errors.dayNumber}>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={365}
              step={1}
              value={form.dayNumber}
              onChange={(event) => setField('dayNumber', event.target.value)}
            />
          </Field>

          <Field label="Sort order" htmlFor={`${formId}-order`} hint="Lower numbers appear first." error={errors.sortOrder}>
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={1000}
              step={1}
              value={form.sortOrder}
              onChange={(event) => setField('sortOrder', event.target.value)}
            />
          </Field>

          <Field label="Start time" htmlFor={`${formId}-start`}>
            <Input
              type="time"
              value={form.startTime}
              onChange={(event) => setField('startTime', event.target.value)}
            />
          </Field>

          <Field label="End time" htmlFor={`${formId}-end`} error={errors.endTime}>
            <Input
              type="time"
              value={form.endTime}
              onChange={(event) => setField('endTime', event.target.value)}
            />
          </Field>

          <Field label="Location" htmlFor={`${formId}-location`} className="field-span">
            <Input
              value={form.location}
              onChange={(event) => setField('location', event.target.value)}
              placeholder="e.g. Arashiyama Bamboo Grove"
              autoComplete="off"
            />
          </Field>

          <Field label="Description" htmlFor={`${formId}-description`} className="field-span">
            <Textarea
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
              rows={3}
              placeholder="What happens during this stop?"
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
