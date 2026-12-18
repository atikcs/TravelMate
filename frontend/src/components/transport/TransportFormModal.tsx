import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { transportApi } from '../../lib/api';
import type { Transport, TransportInput, TransportMode } from '../../lib/types';
import { Button } from '../ui/Button';
import { Field, Input, Select } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { errorMessage } from './helpers';

export interface TransportFormModalProps {
  onClose: () => void;
  onCreated: (transport: Transport) => void;
}

interface TransportErrors {
  name?: string;
  totalSeats?: string;
  code?: string;
  operatorName?: string;
}

export function TransportFormModal({ onClose, onCreated }: TransportFormModalProps) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [mode, setMode] = useState<TransportMode>('Bus');
  const [totalSeats, setTotalSeats] = useState('40');
  const [code, setCode] = useState('');
  const [operatorName, setOperatorName] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<TransportErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: TransportErrors = {};
    const trimmedName = name.trim();
    const parsedSeats = Number(totalSeats);
    if (!trimmedName) nextErrors.name = 'Give this transport a name.';
    else if (trimmedName.length > 150) nextErrors.name = 'Keep the name under 150 characters.';
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 1000) {
      nextErrors.totalSeats = 'Enter a whole number between 1 and 1000.';
    }
    if (code.trim().length > 50) nextErrors.code = 'Keep the code under 50 characters.';
    if (operatorName.trim().length > 150) {
      nextErrors.operatorName = 'Keep the operator name under 150 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: TransportInput = {
      name: trimmedName,
      mode,
      totalSeats: parsedSeats,
      code: code.trim() || null,
      operatorName: operatorName.trim() || null,
      isActive,
    };

    setSubmitting(true);
    try {
      const created = await transportApi.createTransport(payload);
      onCreated(created);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not create the transport.'));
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
      title="New transport"
      eyebrow="Fleet"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="tp-transport-form"
            loading={submitting}
            icon={<Plus size={16} aria-hidden="true" />}
          >
            Add transport
          </Button>
        </>
      }
    >
      <form id="tp-transport-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <Field
          label="Name"
          htmlFor="tp-transport-name"
          error={errors.name}
          required
          className="field-span"
        >
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Sundarban Express"
            maxLength={150}
            autoComplete="off"
          />
        </Field>
        <Field label="Mode" htmlFor="tp-transport-mode" required>
          <Select
            value={mode}
            onChange={(event) => setMode(event.target.value === 'Train' ? 'Train' : 'Bus')}
          >
            <option value="Bus">Bus</option>
            <option value="Train">Train</option>
          </Select>
        </Field>
        <Field
          label="Total seats"
          htmlFor="tp-transport-seats"
          error={errors.totalSeats}
          required
          hint="1 to 1000 seats."
        >
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            step={1}
            value={totalSeats}
            onChange={(event) => setTotalSeats(event.target.value)}
          />
        </Field>
        <Field
          label="Code"
          htmlFor="tp-transport-code"
          error={errors.code}
          hint="Optional. Auto-generated when left blank."
        >
          <Input
            value={code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="e.g. SB-EXP"
            maxLength={50}
            autoComplete="off"
          />
        </Field>
        <Field
          label="Operator name"
          htmlFor="tp-transport-operator"
          error={errors.operatorName}
          hint="Optional. Defaults to your account name."
        >
          <Input
            value={operatorName}
            onChange={(event) => setOperatorName(event.target.value)}
            placeholder="e.g. TravelMate Coach"
            maxLength={150}
            autoComplete="off"
          />
        </Field>
        <div className="field field-span">
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
            />
            <span>Active — this transport can be picked when publishing a schedule.</span>
          </label>
        </div>
      </form>
    </Modal>
  );
}
