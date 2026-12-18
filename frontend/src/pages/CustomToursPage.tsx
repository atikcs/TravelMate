import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type RefObject } from 'react';
import {
  CalendarDays,
  CircleAlert,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { toursApi } from '../lib/api';
import { formatCurrency, formatDateRange, formatDateTime, todayISO } from '../lib/format';
import type { CustomTourInput, CustomTourRequest } from '../lib/types';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Field, Input, Select, Textarea } from '../components/ui/Field';
import { PageHeader } from '../components/ui/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { ConfirmModal } from '../components/tours/ConfirmModal';
import {
  categoryOptions,
  categoryTone,
  errorMessage,
  normalizeCategory,
} from '../components/tours/tourUtils';
import '../styles/tours.css';

interface CustomFormState {
  title: string;
  destination: string;
  category: string;
  startDate: string;
  endDate: string;
  participants: string;
  budget: string;
  itineraryNotes: string;
}

type CustomFormErrors = Partial<Record<keyof CustomFormState, string>>;

function validateCustomForm(form: CustomFormState): CustomFormErrors {
  const errors: CustomFormErrors = {};

  const title = form.title.trim();
  if (!title) errors.title = 'Give your trip a title.';
  else if (title.length > 150) errors.title = 'Keep the title under 150 characters.';

  const destination = form.destination.trim();
  if (!destination) errors.destination = 'Destination is required.';
  else if (destination.length > 100) errors.destination = 'Keep the destination under 100 characters.';

  if (!form.startDate) errors.startDate = 'Start date is required.';
  else if (form.startDate < todayISO()) errors.startDate = 'Choose today or a later date.';

  if (form.endDate && form.startDate && form.endDate < form.startDate) {
    errors.endDate = 'End date must be on or after the start date.';
  }

  const participants = Number(form.participants);
  if (
    !form.participants.trim() ||
    !Number.isInteger(participants) ||
    participants < 1 ||
    participants > 100
  ) {
    errors.participants = 'Travelers must be a whole number from 1 to 100.';
  }

  if (form.budget.trim() !== '') {
    const budget = Number(form.budget);
    if (!Number.isFinite(budget) || budget < 0) errors.budget = 'Budget must be 0 or more.';
  }

  return errors;
}

interface CustomTourFormProps {
  request: CustomTourRequest | null;
  onCancelEdit: () => void;
  onSaved: (saved: CustomTourRequest, mode: 'created' | 'updated') => void;
}

/** Mounted fresh via key whenever the edited request or reset version changes. */
function CustomTourForm({ request, onCancelEdit, onSaved }: CustomTourFormProps) {
  const formId = useId();
  const [form, setForm] = useState<CustomFormState>(() => ({
    title: request?.title ?? '',
    destination: request?.destination ?? '',
    category: normalizeCategory(request?.category ?? 'Custom', 'Custom'),
    startDate: request?.startDate ?? '',
    endDate: request?.endDate ?? '',
    participants: request ? String(request.participants) : '',
    budget: request?.budget !== null && request?.budget !== undefined ? String(request.budget) : '',
    itineraryNotes: request?.itineraryNotes ?? '',
  }));
  const [errors, setErrors] = useState<CustomFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const editing = Boolean(request);

  const categories = categoryOptions(form.category);

  function setField<K extends keyof CustomFormState>(key: K, value: CustomFormState[K]) {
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
    const nextErrors = validateCustomForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const input: CustomTourInput = {
      title: form.title.trim(),
      destination: form.destination.trim(),
      category: form.category || 'Custom',
      startDate: form.startDate,
      endDate: form.endDate || null,
      participants: Number(form.participants),
      budget: form.budget.trim() === '' ? null : Number(form.budget),
      itineraryNotes: form.itineraryNotes.trim() || null,
    };

    setSubmitting(true);
    setFormError(null);
    try {
      const saved = request
        ? await toursApi.updateCustom(request.id, input)
        : await toursApi.createCustom(input);
      onSaved(saved, request ? 'updated' : 'created');
    } catch (error) {
      setFormError(errorMessage(error, 'Could not save your request. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <header className="custom-form-head">
        <div>
          <p className="eyebrow">{editing ? 'Edit draft' : 'New request'}</p>
          <h2 id="custom-form-heading" className="display-md">
            {editing ? `Refine "${request?.title}"` : 'Plan something personal'}
          </h2>
          <p className="muted">
            {editing
              ? 'Update the details below, or cancel to leave the draft as it was.'
              : 'A few details are enough to start. Saving keeps it as a draft until you choose to submit.'}
          </p>
        </div>
        {editing ? (
          <Button variant="ghost" size="sm" onClick={onCancelEdit} disabled={submitting}>
            Cancel edit
          </Button>
        ) : null}
      </header>

      <form id={formId} className="modal-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <p className="form-alert" role="alert">
            <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{formError}</span>
          </p>
        ) : null}

        <div className="form-grid">
          <Field label="Trip title" htmlFor={`${formId}-title`} required error={errors.title} className="field-span">
            <Input
              value={form.title}
              onChange={(event) => setField('title', event.target.value)}
              placeholder="e.g. Slow week in Kyoto"
              autoComplete="off"
            />
          </Field>

          <Field label="Destination" htmlFor={`${formId}-destination`} required error={errors.destination}>
            <Input
              value={form.destination}
              onChange={(event) => setField('destination', event.target.value)}
              placeholder="e.g. Kyoto, Japan"
              autoComplete="off"
            />
          </Field>

          <Field label="Category" htmlFor={`${formId}-category`}>
            <Select
              value={form.category}
              onChange={(event) => setField('category', event.target.value)}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Start date" htmlFor={`${formId}-start`} required error={errors.startDate}>
            <Input
              type="date"
              value={form.startDate}
              onChange={(event) => setField('startDate', event.target.value)}
            />
          </Field>

          <Field label="End date" htmlFor={`${formId}-end`} hint="Optional." error={errors.endDate}>
            <Input
              type="date"
              value={form.endDate}
              min={form.startDate || undefined}
              onChange={(event) => setField('endDate', event.target.value)}
            />
          </Field>

          <Field label="Travelers" htmlFor={`${formId}-participants`} required error={errors.participants}>
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              step={1}
              value={form.participants}
              onChange={(event) => setField('participants', event.target.value)}
              placeholder="e.g. 4"
            />
          </Field>

          <Field
            label="Budget (USD)"
            htmlFor={`${formId}-budget`}
            hint="Optional — leave empty if flexible."
            error={errors.budget}
          >
            <Input
              type="number"
              inputMode="decimal"
              min={0}
              step={50}
              value={form.budget}
              onChange={(event) => setField('budget', event.target.value)}
              placeholder="Any"
            />
          </Field>

          <Field
            label="Itinerary notes"
            htmlFor={`${formId}-notes`}
            className="field-span"
            hint="Must-sees, pace, dietary needs, accessibility — anything that shapes the trip."
          >
            <Textarea
              value={form.itineraryNotes}
              onChange={(event) => setField('itineraryNotes', event.target.value)}
              rows={5}
              placeholder="What would make this trip feel like yours?"
            />
          </Field>
        </div>

        <div className="form-actions">
          {editing ? (
            <Button variant="ghost" onClick={onCancelEdit} disabled={submitting}>
              Cancel
            </Button>
          ) : null}
          <Button
            type="submit"
            loading={submitting}
            icon={editing ? undefined : <Plus size={16} aria-hidden="true" />}
          >
            {editing ? 'Update draft' : 'Save draft'}
          </Button>
        </div>
      </form>
    </>
  );
}

interface CustomRequestCardProps {
  request: CustomTourRequest;
  onEdit: (request: CustomTourRequest) => void;
  onSubmit: (request: CustomTourRequest) => void;
}

function CustomRequestCard({ request, onEdit, onSubmit }: CustomRequestCardProps) {
  const isSubmitted = request.status === 'Submitted';
  return (
    <article className="custom-request card">
      <div>
        <div className="cluster custom-request-badges">
          <Badge tone={isSubmitted ? 'sky' : 'neutral'} dot>
            {request.status}
          </Badge>
          <Badge tone={categoryTone(request.category)}>{request.category}</Badge>
        </div>
        <h3 className="custom-request-title">{request.title}</h3>
        <p className="custom-request-destination">
          <MapPin size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>{request.destination}</span>
        </p>
      </div>

      <dl className="custom-request-facts">
        <div>
          <dt>
            <CalendarDays size={13} strokeWidth={2.2} aria-hidden="true" />
            Dates
          </dt>
          <dd>{formatDateRange(request.startDate, request.endDate)}</dd>
        </div>
        <div>
          <dt>
            <Users size={13} strokeWidth={2.2} aria-hidden="true" />
            Travelers
          </dt>
          <dd>{request.participants}</dd>
        </div>
        <div>
          <dt>
            <Wallet size={13} strokeWidth={2.2} aria-hidden="true" />
            Budget
          </dt>
          <dd>{request.budget !== null && request.budget !== undefined ? formatCurrency(request.budget) : 'Flexible'}</dd>
        </div>
      </dl>

      {request.itineraryNotes ? (
        <p className="custom-request-notes">{request.itineraryNotes}</p>
      ) : null}

      <p className="custom-request-dates muted">
        Created {formatDateTime(request.createdAt)}
        {isSubmitted && request.submittedAt
          ? ` · Submitted ${formatDateTime(request.submittedAt)}`
          : ''}
      </p>

      {isSubmitted ? (
        <p className="custom-request-submitted">
          <Send size={14} strokeWidth={2.2} aria-hidden="true" />
          <span>Submitted for review. Editing is locked once a request is submitted.</span>
        </p>
      ) : (
        <div className="custom-request-actions">
          <Button
            variant="secondary"
            size="sm"
            icon={<Pencil size={15} aria-hidden="true" />}
            onClick={() => onEdit(request)}
            aria-label={`Edit ${request.title}`}
          >
            Edit
          </Button>
          <Button
            size="sm"
            icon={<Send size={15} aria-hidden="true" />}
            onClick={() => onSubmit(request)}
            aria-label={`Submit ${request.title}`}
          >
            Submit
          </Button>
        </div>
      )}
    </article>
  );
}

function RequestSkeletons() {
  return (
    <div className="custom-request-list" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading your requests…</span>
      {[0, 1].map((slot) => (
        <div key={slot} className="custom-request card" aria-hidden="true">
          <div className="stack stack-sm">
            <Skeleton variant="text" width="30%" height="0.75rem" />
            <Skeleton variant="text" width="70%" height="1.4rem" />
            <Skeleton variant="text" width="42%" />
          </div>
          <Skeleton variant="text" width="100%" height="3.6rem" />
          <Skeleton variant="text" width="55%" />
        </div>
      ))}
    </div>
  );
}

export default function CustomToursPage() {
  const toast = useToast();
  const formCardRef: RefObject<HTMLElement | null> = useRef<HTMLElement>(null);

  const [requests, setRequests] = useState<CustomTourRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [editingRequest, setEditingRequest] = useState<CustomTourRequest | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [submitTarget, setSubmitTarget] = useState<CustomTourRequest | null>(null);
  const [submitBusy, setSubmitBusy] = useState(false);

  const refresh = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError(null);

    toursApi
      .myCustom()
      .then((data) => {
        if (!ignore) setRequests(data);
      })
      .catch((error: unknown) => {
        if (ignore) return;
        setRequests([]);
        setLoadError(errorMessage(error, 'We could not load your custom requests.'));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  function handleStartEdit(request: CustomTourRequest) {
    setEditingRequest(request);
    setFormVersion((version) => version + 1);
    formCardRef.current?.scrollIntoView({ block: 'start' });
  }

  function handleCancelEdit() {
    setEditingRequest(null);
    setFormVersion((version) => version + 1);
  }

  async function handleSubmitRequest() {
    if (!submitTarget) return;
    setSubmitBusy(true);
    try {
      await toursApi.submitCustom(submitTarget.id);
      toast.success(`"${submitTarget.title}" was submitted for review.`);
      if (editingRequest?.id === submitTarget.id) {
        setEditingRequest(null);
        setFormVersion((version) => version + 1);
      }
      setSubmitTarget(null);
      refresh();
    } catch (error) {
      toast.error(errorMessage(error, 'Could not submit the request. Please try again.'));
      if (editingRequest?.id === submitTarget.id) {
        setEditingRequest(null);
        setFormVersion((version) => version + 1);
      }
      setSubmitTarget(null);
      refresh();
    } finally {
      setSubmitBusy(false);
    }
  }

  return (
    <div className="page">
      <div className="container">
        <PageHeader
          eyebrow="Made to measure"
          title="Designed around you."
          description="Have a place in mind but no fixed plan? Sketch the trip, set a budget and tell us what matters. Save it as a draft, then submit when it feels right."
        />

        <div className="custom-layout">
          <section
            ref={formCardRef}
            className="custom-form-card card"
            aria-labelledby="custom-form-heading"
          >
            <CustomTourForm
              key={`${editingRequest?.id ?? 'new'}-${formVersion}`}
              request={editingRequest}
              onCancelEdit={handleCancelEdit}
              onSaved={(saved, mode) => {
                toast.success(
                  mode === 'created'
                    ? `"${saved.title}" was saved as a draft.`
                    : `"${saved.title}" was updated.`,
                );
                setEditingRequest(null);
                setFormVersion((version) => version + 1);
                refresh();
              }}
            />
          </section>

          <section className="custom-list" aria-labelledby="custom-list-heading">
            <div className="custom-list-head">
              <div>
                <h2 id="custom-list-heading" className="display-md">
                  Your requests
                </h2>
                <p className="muted">Drafts stay editable until you submit them.</p>
              </div>
              {!loading && !loadError ? (
                <Badge tone="neutral">
                  {requests.length} {requests.length === 1 ? 'request' : 'requests'}
                </Badge>
              ) : null}
            </div>

            {loading ? (
              <RequestSkeletons />
            ) : loadError ? (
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
            ) : requests.length === 0 ? (
              <EmptyState
                icon={Sparkles}
                title="No requests yet"
                description="Use the form to sketch your first custom trip. It will appear here as a draft you can refine and submit."
              />
            ) : (
              <div className="custom-request-list">
                {requests.map((request) => (
                  <CustomRequestCard
                    key={request.id}
                    request={request}
                    onEdit={handleStartEdit}
                    onSubmit={setSubmitTarget}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmModal
        open={submitTarget !== null}
        eyebrow="Submit request"
        title={submitTarget ? `Submit "${submitTarget.title}"?` : 'Submit request?'}
        description="Once submitted, this request is sent for review and can no longer be edited."
        confirmLabel="Submit request"
        variant="primary"
        loading={submitBusy}
        onClose={() => {
          if (!submitBusy) setSubmitTarget(null);
        }}
        onConfirm={handleSubmitRequest}
      />
    </div>
  );
}
