import { INTL_LOCALE, type Locale } from '@/i18n/locales';
import { translate } from '@/i18n/translate';

/** Jordan has used UTC+3 all year since 2022. Offer dates are calendar days in Amman. */
export const AMMAN_UTC_OFFSET = '+03:00';

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale], { maximumFractionDigits: 2 }).format(value);
}

/** «249 ديناراً» / "249 JD", with the Arabic plural form chosen from the number. */
export function formatPrice(amount: number, locale: Locale): string {
  return translate(locale, 'currency.amount', { count: amount });
}

/** A calendar day (`YYYY-MM-DD`) or an ISO time, e.g. «4 شباط 2027» / "4 February 2027". */
export function formatDate(date: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Amman',
  }).format(toDate(date));
}

/** «الخميس 10 كانون الأول» / "Thursday 10 December". */
export function formatWeekday(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Amman',
  }).format(date);
}

/** Parses `YYYY-MM-DD` as the start of that day in Amman; passes other values through. */
export function toDate(date: string | Date): Date {
  if (date instanceof Date) return date;
  return /^\d{4}-\d{2}-\d{2}$/.test(date)
    ? new Date(`${date}T00:00:00${AMMAN_UTC_OFFSET}`)
    : new Date(date);
}

/** «بيت الريم، خلدا» / "Beit Al-Reem, Khalda". */
export function joinParts(parts: readonly string[], locale: Locale): string {
  return parts.join(locale === 'ar' ? '، ' : ', ');
}

/** «الأحد» / "Sunday", for a calendar day in Amman. */
export function formatWeekdayName(date: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    weekday: 'long',
    timeZone: 'Asia/Amman',
  }).format(toDate(date));
}

/** «6 كانون الأول» / "6 December". */
export function formatDayMonth(date: string | Date, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    day: 'numeric',
    month: 'long',
    timeZone: 'Asia/Amman',
  }).format(toDate(date));
}
