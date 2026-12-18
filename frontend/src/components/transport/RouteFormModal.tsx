import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { transportApi } from '../../lib/api';
import type { Route, RouteInput } from '../../lib/types';
import { Button } from '../ui/Button';
import { Field, Input } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { errorMessage } from './helpers';

export interface RouteFormModalProps {
  onClose: () => void;
  onCreated: (route: Route) => void;
}

interface RouteErrors {
  origin?: string;
  destination?: string;
  distanceKm?: string;
  estimatedMinutes?: string;
}

export function RouteFormModal({ onClose, onCreated }: RouteFormModalProps) {
  const toast = useToast();
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState('');
  const [errors, setErrors] = useState<RouteErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: RouteErrors = {};
    const trimmedOrigin = origin.trim();
    const trimmedDestination = destination.trim();
    if (!trimmedOrigin) nextErrors.origin = 'Enter the departure city.';
    if (!trimmedDestination) nextErrors.destination = 'Enter the arrival city.';
    else if (
      trimmedOrigin &&
      trimmedOrigin.toLowerCase() === trimmedDestination.toLowerCase()
    ) {
      nextErrors.destination = 'Origin and destination must be different.';
    }

    const trimmedDistance = distanceKm.trim();
    const parsedDistance = trimmedDistance === '' ? null : Number(trimmedDistance);
    if (
      parsedDistance !== null &&
      (!Number.isInteger(parsedDistance) || parsedDistance < 1 || parsedDistance > 20000)
    ) {
      nextErrors.distanceKm = 'Enter a whole number between 1 and 20,000.';
    }

    const trimmedMinutes = estimatedMinutes.trim();
    const parsedMinutes = trimmedMinutes === '' ? null : Number(trimmedMinutes);
    if (
      parsedMinutes !== null &&
      (!Number.isInteger(parsedMinutes) || parsedMinutes < 1 || parsedMinutes > 10000)
    ) {
      nextErrors.estimatedMinutes = 'Enter a whole number between 1 and 10,000.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: RouteInput = {
      origin: trimmedOrigin,
      destination: trimmedDestination,
      distanceKm: parsedDistance,
      estimatedMinutes: parsedMinutes,
    };

    setSubmitting(true);
    try {
      const created = await transportApi.createRoute(payload);
      onCreated(created);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not create the route.'));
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
      title="New route"
      eyebrow="Routes"
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="tp-route-form"
            loading={submitting}
            icon={<Plus size={16} aria-hidden="true" />}
          >
            Add route
          </Button>
        </>
      }
    >
      <form id="tp-route-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <Field label="Origin" htmlFor="tp-route-origin" error={errors.origin} required>
          <Input
            value={origin}
            onChange={(event) => setOrigin(event.target.value)}
            placeholder="e.g. Dhaka"
            maxLength={100}
            autoComplete="off"
          />
        </Field>
        <Field label="Destination" htmlFor="tp-route-destination" error={errors.destination} required>
          <Input
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="e.g. Sylhet"
            maxLength={100}
            autoComplete="off"
          />
        </Field>
        <Field
          label="Distance (km)"
          htmlFor="tp-route-distance"
          error={errors.distanceKm}
          hint="Optional. 1 to 20,000 km."
        >
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={20000}
            step={1}
            value={distanceKm}
            onChange={(event) => setDistanceKm(event.target.value)}
            placeholder="e.g. 240"
          />
        </Field>
        <Field
          label="Estimated travel time (minutes)"
          htmlFor="tp-route-minutes"
          error={errors.estimatedMinutes}
          hint="Optional. 1 to 10,000 minutes."
        >
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={10000}
            step={1}
            value={estimatedMinutes}
            onChange={(event) => setEstimatedMinutes(event.target.value)}
            placeholder="e.g. 300"
          />
        </Field>
      </form>
    </Modal>
  );
}
