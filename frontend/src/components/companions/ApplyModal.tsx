import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { CalendarDays, CircleAlert, Send, Users } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { companionsApi } from '../../lib/api';
import { formatDateRange } from '../../lib/format';
import { Button } from '../ui/Button';
import { Field, Textarea } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { errorMessage } from './utils';

/** Minimal trip details needed to send a join proposal — both TravelRequest and TravelMatch satisfy it. */
export interface ApplyTarget {
  id: string;
  destination: string;
  date: string;
  endDate: string | null;
  maxMembers: number;
  members: number;
  description?: string | null;
}

export interface ApplyModalProps {
  target: ApplyTarget;
  onClose: () => void;
  onApplied: () => void;
}

const MAX_MESSAGE = 500;

export function ApplyModal({ target, onClose, onApplied }: ApplyModalProps) {
  const toast = useToast();
  const formId = useId();
  const fieldId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [message, setMessage] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Runs after Modal's own focus effect, so the note field wins initial focus.
  useEffect(() => {
    textareaRef.current?.focus({ preventScroll: true });
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmed = message.trim();
    if (!trimmed) {
      setFieldError('Write a short note so the host knows you’re in.');
      setFormError('Add a message before sending your proposal.');
      return;
    }
    if (trimmed.length > MAX_MESSAGE) {
      setFieldError(`Keep your note under ${MAX_MESSAGE} characters.`);
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      await companionsApi.apply(target.id, { message: trimmed });
      toast.success(`Proposal sent to the ${target.destination} trip.`);
      onApplied();
    } catch (err) {
      const text = errorMessage(err);
      setFormError(text);
      toast.error(text);
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!submitting) onClose();
      }}
      eyebrow={target.destination}
      title="Ask to join this trip"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={formId}
            loading={submitting}
            icon={<Send size={16} strokeWidth={2.1} aria-hidden="true" />}
          >
            Send proposal
          </Button>
        </>
      }
    >
      <form id={formId} className="companions-form" onSubmit={handleSubmit} noValidate>
        <div className="companions-modal-summary">
          <div>
            <p className="eyebrow eyebrow-plain">The trip</p>
            <h3>{target.destination}</h3>
          </div>
          <div className="companions-summary-facts">
            <span>
              <CalendarDays size={15} strokeWidth={2.1} aria-hidden="true" />
              {formatDateRange(target.date, target.endDate)}
            </span>
            <span>
              <Users size={15} strokeWidth={2.1} aria-hidden="true" />
              {target.members} of {target.maxMembers} travellers joined
            </span>
          </div>
          {target.description ? (
            <p className="companions-summary-note">{target.description}</p>
          ) : null}
        </div>

        {formError ? (
          <p className="companions-form-alert" role="alert">
            <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>{formError}</span>
          </p>
        ) : null}

        <Field
          label="Your note to the host"
          htmlFor={fieldId}
          required
          error={fieldError}
          hint={`A few friendly lines go a long way. ${message.length}/${MAX_MESSAGE}`}
        >
          <Textarea
            ref={textareaRef}
            id={fieldId}
            name="message"
            rows={5}
            maxLength={MAX_MESSAGE}
            value={message}
            onChange={(event) => {
              setMessage(event.target.value);
              if (fieldError) setFieldError(null);
              if (formError) setFormError(null);
            }}
            placeholder="Hi! I’m also planning to be there that week — I’d love to swap ideas and share the trip."
          />
        </Field>
      </form>
    </Modal>
  );
}
