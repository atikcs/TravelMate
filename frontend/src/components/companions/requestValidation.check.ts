// Runnable self-check: `node src/components/companions/requestValidation.check.ts`
import { validateRequestForm } from './requestValidation.ts';

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(`FAIL: ${message}`);
}

const today = '2027-03-10';
const base = {
  destination: '  Kyoto  ',
  date: '2027-04-01',
  endDate: '',
  maxMembers: '4',
  budget: '',
  description: '   ',
};

const ok = validateRequestForm(base, null, today);
assert(ok.input !== null, 'valid form returns input');
assert(ok.input?.destination === 'Kyoto', 'destination is trimmed');
assert(
  ok.input?.endDate === null && ok.input?.budget === null && ok.input?.description === null,
  'blank optionals become null',
);
assert(ok.input?.maxMembers === 4, 'maxMembers parsed as a number');

const blank = validateRequestForm({ ...base, destination: '   ', date: '' }, null, today);
assert(blank.input === null, 'missing required fields rejected');
assert(
  Boolean(blank.errors.destination) && Boolean(blank.errors.date),
  'required field errors are set',
);

const past = validateRequestForm({ ...base, date: '2027-03-09' }, null, today);
assert(Boolean(past.errors.date), 'past start date rejected');
const startToday = validateRequestForm({ ...base, date: today }, null, today);
assert(startToday.input !== null, 'today is allowed as a start date');

const badRange = validateRequestForm({ ...base, endDate: '2027-03-30' }, null, today);
assert(Boolean(badRange.errors.endDate), 'end date before start rejected');

const lowMax = validateRequestForm({ ...base, maxMembers: '1' }, null, today);
assert(Boolean(lowMax.errors.maxMembers), 'maxMembers below 2 rejected');
const highMax = validateRequestForm({ ...base, maxMembers: '101' }, null, today);
assert(Boolean(highMax.errors.maxMembers), 'maxMembers above 100 rejected');
const decimal = validateRequestForm({ ...base, maxMembers: '3.5' }, null, today);
assert(Boolean(decimal.errors.maxMembers), 'non-integer maxMembers rejected');
const underMembers = validateRequestForm({ ...base, maxMembers: '2' }, { members: 3 }, today);
assert(Boolean(underMembers.errors.maxMembers), 'edit cannot drop below current members');

const negative = validateRequestForm({ ...base, budget: '-5' }, null, today);
assert(Boolean(negative.errors.budget), 'negative budget rejected');
const budget = validateRequestForm({ ...base, budget: '450.5' }, null, today);
assert(budget.input?.budget === 450.5, 'budget parsed as a number');
const tooLong = validateRequestForm({ ...base, description: 'x'.repeat(1001) }, null, today);
assert(Boolean(tooLong.errors.description), 'description over 1000 chars rejected');

console.log('requestValidation self-check passed');
