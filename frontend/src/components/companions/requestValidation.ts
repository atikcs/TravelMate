import type { RequestInput, TravelRequest } from '../../lib/types';

export interface RequestFormValues {
  destination: string;
  date: string;
  endDate: string;
  maxMembers: string;
  budget: string;
  description: string;
}

export type RequestFormErrors = Partial<Record<keyof RequestFormValues, string>>;

const MAX_BUDGET = 100_000_000;

/**
 * Validates the create/edit trip form before submitting, mirroring the API's
 * RequestInput rules: destination required (max 100), date today or later,
 * maxMembers 2–100 (and never below the current crew when editing), optional
 * end date not before the start, budget 0–100,000,000, description max 1000.
 */
export function validateRequestForm(
  values: RequestFormValues,
  editing: Pick<TravelRequest, 'members'> | null,
  today: string,
): { errors: RequestFormErrors; input: RequestInput | null } {
  const errors: RequestFormErrors = {};

  const destination = values.destination.trim();
  if (!destination) errors.destination = 'Tell us where you’re headed.';
  else if (destination.length > 100) errors.destination = 'Keep the destination under 100 characters.';

  if (!values.date) errors.date = 'Pick a start date.';
  else if (values.date < today) errors.date = 'Choose today or a later date.';

  if (values.endDate) {
    if (values.endDate < today) errors.endDate = 'Choose today or a later date.';
    else if (values.date && values.endDate < values.date) {
      errors.endDate = 'End date can’t be before the start date.';
    }
  }

  const maxMembers = Number(values.maxMembers);
  if (!values.maxMembers.trim()) {
    errors.maxMembers = 'How many travellers, including you?';
  } else if (!Number.isInteger(maxMembers)) {
    errors.maxMembers = 'Enter a whole number of travellers.';
  } else if (maxMembers < 2 || maxMembers > 100) {
    errors.maxMembers = 'Choose between 2 and 100 travellers.';
  } else if (editing && maxMembers < editing.members) {
    errors.maxMembers = `${editing.members} travellers are already in — keep at least that many.`;
  }

  let budget: number | null = null;
  if (values.budget.trim()) {
    budget = Number(values.budget);
    if (!Number.isFinite(budget) || budget < 0 || budget > MAX_BUDGET) {
      errors.budget = `Enter a budget between 0 and ${MAX_BUDGET.toLocaleString('en-US')}.`;
      budget = null;
    }
  }

  const description = values.description.trim();
  if (description.length > 1000) errors.description = 'Keep it under 1,000 characters.';

  if (Object.keys(errors).length > 0) return { errors, input: null };

  return {
    errors,
    input: {
      destination,
      date: values.date,
      maxMembers,
      endDate: values.endDate || null,
      budget,
      description: description || null,
    },
  };
}
