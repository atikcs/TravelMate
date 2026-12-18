import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { CircleAlert, Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { companionsApi } from '../../lib/api';
import { todayISO } from '../../lib/format';
import type { TravelRequest } from '../../lib/types';
import { Button } from '../ui/Button';
import { Field, Input, Textarea } from '../ui/Field';
import { Modal } from '../ui/Modal';
import {
  validateRequestForm,
  type RequestFormErrors,
  type RequestFormValues,
} from './requestValidation';
import { errorMessage } from './utils';

export interface RequestFormModalProps {
  /** Pass a request to edit it; null creates a new trip. */
  editing: TravelRequest | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Create or edit a travel request. You count as the first traveller in the group. */
export function RequestFormModal({ editing, onClose, onSaved }: RequestFormModalProps) {
  const toast = useToast();
  const baseId = useId();
  const formId = `${baseId}-form`;
  const destinationRef = useRef<HTMLInputElement>(null);
  const today = todayISO();

  const [values, setValues] = useState<RequestFormValues>(() => ({
    destination: editing?.destination ?? '',
    date: editing?.date ?? '',
    endDate: editing?.endDate ?? '',
    maxMembers: editing ? String(editing.maxMembers) : '4',
    budget: editing?.budget != null ? String(editing.budget) : '',
    description: editing?.description ?? '',
  }));
  const [errors, setErrors] = useState<RequestFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Runs after Modal's own focus effect, so the destination field wins initial focus.
  useEffect(() => {
    destinationRef.current?.focus({ preventScroll: true });
  }, []);

  const update = (patch: Partial<RequestFormValues>) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(patch) as Array<keyof RequestFormValues>) delete next[key];
      return next;
    });
    if (formError) setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const { errors: nextErrors, input } = validateRequestForm(values, editing, today);
    if (!input) {
      setErrors(nextErrors);
      setFormError('Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      if (editing) {
        await companionsApi.updateRequest(editing.id, input);
        toast.success('Trip updated.');
      } else {
        await companionsApi.createRequest(input);
        toast.success('Trip posted — let the companions find you.');
      }
      onSaved();
    } catch (err) {
      const message = errorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!submitting) onClose();
      }}
      eyebrow={editing ? 'My trips' : 'New travel request'}
      title={editing ? 'Edit your trip' : 'Create a trip'}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={submitting}
            icon={<Plus size={16} strokeWidth={2.2} aria-hidden="true" />}
          >
            {editing ? 'Save changes' : 'Post trip'}
          </Button>
        </>
      }
    >
      <form id={formId} className="companions-form" onSubmit={handleSubmit} noValidate>
        <p className="companions-form-intro">
          {editing
            ? 'Update the plan — your group will see the new details straight away.'
            : 'Tell us where and when. You count as the first traveller, and a group opens for you automatically.'}
        </p>

        {formError ? (
          <p className="companions-form-alert" role="alert">
            <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{formError}</span>
          </p>
        ) : null}

        <div className="form-grid">
          <Field
            label="Destination"
            htmlFor={`${baseId}-destination`}
            error={errors.destination}
            required
            className="field-span"
          >
            <Input
              ref={destinationRef}
              id={`${baseId}-destination`}
              name="destination"
              value={values.destination}
              onChange={(event) => update({ destination: event.target.value })}
              placeholder="e.g. Kyoto, Sylhet, or Lisbon"
              maxLength={100}
              autoComplete="off"
            />
          </Field>

          <Field label="Start date" htmlFor={`${baseId}-date`} error={errors.date} required>
            <Input
              id={`${baseId}-date`}
              name="date"
              type="date"
              min={today}
              value={values.date}
              onChange={(event) => update({ date: event.target.value })}
            />
          </Field>

          <Field
            label="End date"
            htmlFor={`${baseId}-endDate`}
            error={errors.endDate}
            hint="Optional — leave blank for a day trip."
          >
            <Input
              id={`${baseId}-endDate`}
              name="endDate"
              type="date"
              min={values.date || today}
              value={values.endDate}
              onChange={(event) => update({ endDate: event.target.value })}
            />
          </Field>

          <Field
            label="Max travellers"
            htmlFor={`${baseId}-maxMembers`}
            error={errors.maxMembers}
            required
            hint="You count as one. Choose 2–100."
          >
            <Input
              id={`${baseId}-maxMembers`}
              name="maxMembers"
              type="number"
              inputMode="numeric"
              min={2}
              max={100}
              step={1}
              value={values.maxMembers}
              onChange={(event) => update({ maxMembers: event.target.value })}
            />
          </Field>

          <Field
            label="Budget"
            htmlFor={`${baseId}-budget`}
            error={errors.budget}
            hint="Optional, per person in USD."
          >
            <Input
              id={`${baseId}-budget`}
              name="budget"
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={values.budget}
              onChange={(event) => update({ budget: event.target.value })}
              placeholder="e.g. 450"
            />
          </Field>

          <Field
            label="Description"
            htmlFor={`${baseId}-description`}
            error={errors.description}
            hint={`${values.description.length}/1,000 · What’s the vibe, pace, or plan?`}
            className="field-span"
          >
            <Textarea
              id={`${baseId}-description`}
              name="description"
              rows={4}
              maxLength={1000}
              value={values.description}
              onChange={(event) => update({ description: event.target.value })}
              placeholder="Slow mornings, street food, and a day hike — looking for easygoing company."
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}
