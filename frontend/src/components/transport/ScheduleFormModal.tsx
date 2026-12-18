import { useMemo, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { transportApi } from '../../lib/api';
import type {
  Route,
  Schedule,
  ScheduleInput,
  Transport,
  TransportMode,
} from '../../lib/types';
import { Button } from '../ui/Button';
import { Field, Input, Select } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { bangladeshTodayISO, errorMessage, normalizeMode } from './helpers';

export interface ScheduleFormModalProps {
  transports: Transport[];
  routes: Route[];
  onClose: () => void;
  onCreated: (schedule: Schedule) => void;
}

interface ScheduleErrors {
  origin?: string;
  destination?: string;
  date?: string;
  departureTime?: string;
  seats?: string;
  price?: string;
}

export function ScheduleFormModal({
  transports,
  routes,
  onClose,
  onCreated,
}: ScheduleFormModalProps) {
  const toast = useToast();
  const minDate = useMemo(() => bangladeshTodayISO(), []);
  const [mode, setMode] = useState<TransportMode>('Bus');
  const [transportId, setTransportId] = useState('');
  const [routeId, setRouteId] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [date, setDate] = useState(minDate);
  const [departureTime, setDepartureTime] = useState('');
  const [seats, setSeats] = useState('40');
  const [price, setPrice] = useState('');
  const [errors, setErrors] = useState<ScheduleErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const selectedRoute = routes.find((route) => route.id === routeId) ?? null;

  const handleTransportChange = (value: string) => {
    setTransportId(value);
    const chosen = transports.find((transport) => transport.id === value);
    if (chosen) {
      setMode(normalizeMode(chosen.mode));
      setSeats(String(chosen.totalSeats));
    }
  };

  const handleRouteChange = (value: string) => {
    setRouteId(value);
    const chosen = routes.find((route) => route.id === value);
    if (chosen) {
      setOrigin(chosen.origin);
      setDestination(chosen.destination);
      setErrors((current) => ({ ...current, origin: undefined, destination: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: ScheduleErrors = {};
    const parsedSeats = Number(seats);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1 || parsedSeats > 1000) {
      nextErrors.seats = 'Enter a whole number between 1 and 1000.';
    }

    if (!selectedRoute) {
      const trimmedOrigin = origin.trim();
      const trimmedDestination = destination.trim();
      if (!trimmedOrigin) nextErrors.origin = 'Enter the departure city or pick a saved route.';
      if (!trimmedDestination) nextErrors.destination = 'Enter the arrival city or pick a saved route.';
      else if (trimmedOrigin && trimmedOrigin.toLowerCase() === trimmedDestination.toLowerCase()) {
        nextErrors.destination = 'Origin and destination must be different.';
      }
    }

    if (!date) nextErrors.date = 'Choose a travel date.';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < minDate) {
      nextErrors.date = 'Choose today or a later date (Bangladesh time).';
    }

    if (!departureTime) nextErrors.departureTime = 'Choose a departure time.';

    const trimmedPrice = price.trim();
    const parsedPrice = Number(trimmedPrice);
    if (trimmedPrice === '') nextErrors.price = 'Enter a fare.';
    else if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 1000000) {
      nextErrors.price = 'Enter a fare between 0 and 1,000,000.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload: ScheduleInput = {
      mode,
      origin: selectedRoute ? selectedRoute.origin : origin.trim(),
      destination: selectedRoute ? selectedRoute.destination : destination.trim(),
      date,
      departureTime: `${departureTime.slice(0, 5)}:00`,
      seats: parsedSeats,
      price: parsedPrice,
      transportId: transportId || null,
      routeId: routeId || null,
    };

    setSubmitting(true);
    try {
      const created = await transportApi.publishSchedule(payload);
      onCreated(created);
    } catch (error) {
      toast.error(errorMessage(error, 'Could not publish the schedule.'));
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
      title="Publish schedule"
      eyebrow="Timetable"
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="tp-schedule-form"
            loading={submitting}
            icon={<Plus size={16} aria-hidden="true" />}
          >
            Publish schedule
          </Button>
        </>
      }
    >
      <form id="tp-schedule-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <Field
          label="Saved route"
          htmlFor="tp-schedule-route"
          hint="Optional. Pick a route to fill origin and destination."
          className="field-span"
        >
          <Select value={routeId} onChange={(event) => handleRouteChange(event.target.value)}>
            <option value="">Enter cities manually</option>
            {routes.map((route) => (
              <option key={route.id} value={route.id}>
                {route.origin} to {route.destination}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Origin" htmlFor="tp-schedule-origin" error={errors.origin} required>
          <Input
            value={origin}
            disabled={Boolean(selectedRoute)}
            onChange={(event) => setOrigin(event.target.value)}
            placeholder="e.g. Dhaka"
            maxLength={100}
            autoComplete="off"
          />
        </Field>
        <Field label="Destination" htmlFor="tp-schedule-destination" error={errors.destination} required>
          <Input
            value={destination}
            disabled={Boolean(selectedRoute)}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="e.g. Rajshahi"
            maxLength={100}
            autoComplete="off"
          />
        </Field>

        <Field label="Mode" htmlFor="tp-schedule-mode" required>
          <Select
            value={mode}
            onChange={(event) => setMode(event.target.value === 'Train' ? 'Train' : 'Bus')}
          >
            <option value="Bus">Bus</option>
            <option value="Train">Train</option>
          </Select>
        </Field>
        <Field
          label="Travel date"
          htmlFor="tp-schedule-date"
          error={errors.date}
          required
          hint="Today or later, Bangladesh time."
        >
          <Input
            type="date"
            value={date}
            min={minDate}
            onChange={(event) => setDate(event.target.value)}
          />
        </Field>

        <Field
          label="Departure time"
          htmlFor="tp-schedule-time"
          error={errors.departureTime}
          required
        >
          <Input
            type="time"
            value={departureTime}
            onChange={(event) => setDepartureTime(event.target.value)}
          />
        </Field>
        <Field
          label="Seats"
          htmlFor="tp-schedule-seats"
          error={errors.seats}
          required
          hint="1 to 1000 seats; the seat map is generated on publish."
        >
          <Input
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            step={1}
            value={seats}
            onChange={(event) => setSeats(event.target.value)}
          />
        </Field>

        <Field
          label="Fare"
          htmlFor="tp-schedule-price"
          error={errors.price}
          required
          hint="Per seat, between 0 and 1,000,000."
        >
          <Input
            type="number"
            inputMode="decimal"
            min={0}
            max={1000000}
            step="0.01"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="e.g. 1200"
          />
        </Field>
        <Field
          label="Transport"
          htmlFor="tp-schedule-transport"
          hint="Optional. Active vehicles only; picking one prefills mode and seats."
        >
          <Select
            value={transportId}
            onChange={(event) => handleTransportChange(event.target.value)}
          >
            <option value="">Create automatically from mode &amp; seats</option>
            {transports.map((transport) => (
              <option key={transport.id} value={transport.id}>
                {transport.name} · {normalizeMode(transport.mode)} · {transport.totalSeats} seats
              </option>
            ))}
          </Select>
        </Field>
      </form>
    </Modal>
  );
}
