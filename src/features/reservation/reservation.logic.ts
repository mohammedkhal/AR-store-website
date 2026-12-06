import { AMMAN_UTC_OFFSET } from '@/lib/format';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const AMMAN_OFFSET_MS = 3 * 60 * 60 * 1000;

export const NAME_MAX_LENGTH = 60;
/** How many days ahead a visitor can pick for the showroom visit (today included). */
export const VISIT_DAY_OPTIONS = 7;

/** Arabic-Indic (٠-٩) and Persian (۰-۹) digits to 0-9: phones type either. */
export function normalizeDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));
}

export type JordanMobile = {
  /** As Jordanians write it: 0791234567. */
  local: string;
  /** For wa.me and the showroom's systems: 962791234567. */
  international: string;
};

/**
 * A Jordanian mobile number (Zain 079, Orange 077, Umniah 078) in any common form:
 * 0791234567, 791234567, +962791234567, 00962791234567, with spaces or dashes.
 */
export function parseJordanMobile(input: string): JordanMobile | null {
  const digits = normalizeDigits(input).replace(/[\s\-().]/g, '');
  const match = /^(?:\+962|00962|962|0)?(7[789]\d{7})$/.exec(digits);
  if (!match?.[1]) return null;
  return { local: `0${match[1]}`, international: `962${match[1]}` };
}

/** `J-4821`: short enough to say out loud at the showroom. */
export function createReservationCode(randomValues: (array: Uint16Array) => Uint16Array): string {
  const [value = 0] = randomValues(new Uint16Array(1));
  return `J-${String(1000 + (value % 9000))}`;
}

/** The Amman calendar day of a moment, as `YYYY-MM-DD`. */
export function ammanDay(moment: Date): string {
  return new Date(moment.getTime() + AMMAN_OFFSET_MS).toISOString().slice(0, 10);
}

/** Today and the next days in Amman, as `YYYY-MM-DD`, for the visit-day picker. */
export function visitDayOptions(now: Date, count = VISIT_DAY_OPTIONS): string[] {
  const today = new Date(`${ammanDay(now)}T12:00:00${AMMAN_UTC_OFFSET}`);
  return Array.from({ length: count }, (_, i) =>
    ammanDay(new Date(today.getTime() + i * MS_PER_DAY)),
  );
}

export type ReservationInput = { name: string; phone: string; visitDay: string; consent: boolean };
export type ReservationField = keyof ReservationInput;
export type ReservationError =
  'nameRequired' | 'nameTooLong' | 'phoneInvalid' | 'visitDayRequired' | 'consentRequired';

export type ValidReservation = { name: string; phone: JordanMobile; visitDay: string };

export type ValidationResult =
  | { ok: true; value: ValidReservation }
  | { ok: false; errors: Partial<Record<ReservationField, ReservationError>> };

export function validateReservation(
  input: ReservationInput,
  allowedDays: readonly string[],
): ValidationResult {
  const errors: Partial<Record<ReservationField, ReservationError>> = {};
  const name = input.name.trim().replace(/\s+/g, ' ');
  const phone = parseJordanMobile(input.phone);

  if (!name) errors.name = 'nameRequired';
  else if (name.length > NAME_MAX_LENGTH) errors.name = 'nameTooLong';
  if (!phone) errors.phone = 'phoneInvalid';
  if (!allowedDays.includes(input.visitDay)) errors.visitDay = 'visitDayRequired';
  if (!input.consent) errors.consent = 'consentRequired';

  if (Object.keys(errors).length > 0 || !phone) return { ok: false, errors };
  return { ok: true, value: { name, phone, visitDay: input.visitDay } };
}

const icsText = (value: string) =>
  value.replace(/[\\,;]/g, (char) => `\\${char}`).replace(/\n/g, '\\n');

/** An all-day calendar reminder for the visit, as an iCalendar file. */
export function buildVisitIcs({
  code,
  day,
  title,
  details,
  location,
  createdAt,
}: {
  code: string;
  day: string;
  title: string;
  details: string;
  location: string;
  createdAt: Date;
}): string {
  const start = day.replace(/-/g, '');
  const end = ammanDay(
    new Date(new Date(`${day}T12:00:00${AMMAN_UTC_OFFSET}`).getTime() + MS_PER_DAY),
  ).replace(/-/g, '');
  const stamp = createdAt
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Jarrebha//Reservation//AR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${code}-${start}@jarrebha`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${icsText(title)}`,
    `DESCRIPTION:${icsText(details)}`,
    `LOCATION:${icsText(location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}
