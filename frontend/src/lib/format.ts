const EM_DASH = '—';

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const timeFormat = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
});

const pad = (n: number) => String(n).padStart(2, '0');

/** Parse a DateOnly ("YYYY-MM-DD") as local time so it never shifts a day; ISO datetimes as instants. */
function parseDate(value: string | Date): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const raw = value.trim();
  if (!raw) return null;

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (dateOnly) {
    const date = new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatCurrency(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return EM_DASH;
  return currency.format(value);
}

export function formatDate(
  date: string | null | undefined,
  opts?: Intl.DateTimeFormatOptions,
): string {
  if (!date) return EM_DASH;
  const parsed = parseDate(date);
  if (!parsed) return EM_DASH;
  return opts ? new Intl.DateTimeFormat('en-US', opts).format(parsed) : dateFormat.format(parsed);
}

export function formatDateRange(
  start: string | null | undefined,
  end?: string | null,
): string {
  if (!start) return end ? formatDate(end) : EM_DASH;
  if (!end || end === start) return formatDate(start);
  return `${formatDate(start)} – ${formatDate(end)}`;
}

/** Accepts "HH:mm" or "HH:mm:ss" (ASP.NET TimeOnly) and formats as "9:30 AM". */
export function formatTime(time?: string | null): string {
  if (!time) return EM_DASH;
  const match = /^(\d{1,2}):(\d{2})/.exec(time.trim());
  if (!match) return time;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return time;
  return timeFormat.format(new Date(2000, 0, 1, hours, minutes));
}

export function formatDateTime(iso?: string | null): string {
  if (!iso) return EM_DASH;
  const parsed = parseDate(iso);
  if (!parsed) return EM_DASH;
  return dateTimeFormat.format(parsed);
}

/** Formats a Date or date string as a local "YYYY-MM-DD" value for <input type="date">. */
export function toDateInputValue(date: Date | string): string {
  const parsed = parseDate(date);
  if (!parsed) return '';
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
}

/** API-ready DateOnly string ("YYYY-MM-DD"). */
export function isoDate(date: Date | string = new Date()): string {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) return date.trim();
  return toDateInputValue(date);
}

export function todayISO(): string {
  return toDateInputValue(new Date());
}

export function addDaysISO(date: string | Date, days: number): string {
  const parsed = parseDate(date) ?? new Date();
  const shifted = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + days);
  return toDateInputValue(shifted);
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

export function titleCase(value: string): string {
  if (!value) return '';
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}

export function clampText(value: string | null | undefined, max = 140): string {
  if (!value) return '';
  const text = value.trim();
  if (text.length <= max) return text;
  if (max <= 1) return '…';
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
