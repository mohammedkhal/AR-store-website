// Imported by react-router.config.ts (Node), so it must not use the `@/` alias.

export const LOCALES = ['ar', 'en'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ar';

/** Intl locale per site language. `nu-latn` keeps Western digits (0–9) in Arabic; en-GB gives "21 January 2027". */
export const INTL_LOCALE: Record<Locale, string> = {
  ar: 'ar-JO-u-nu-latn',
  en: 'en-GB',
};

export const OG_LOCALE: Record<Locale, string> = { ar: 'ar_JO', en: 'en_US' };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

export function textDirection(locale: Locale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}

export function otherLocale(locale: Locale): Locale {
  return locale === 'ar' ? 'en' : 'ar';
}

/** The locale named by the first path segment, or the default one. */
export function localeFromPathname(pathname: string): Locale {
  const first = pathname.split('/')[1];
  return isLocale(first) ? first : DEFAULT_LOCALE;
}

/** The same page in another language: `/ar/offer/x?q=1` → `/en/offer/x?q=1`. */
export function switchLocaleInPath(pathAndQuery: string, target: Locale): string {
  const [pathname = '/', query] = pathAndQuery.split(/(?=\?)/);
  const segments = pathname.split('/');
  if (isLocale(segments[1])) segments[1] = target;
  else segments.splice(1, 0, target);
  const switched = segments.join('/').replace(/\/$/, '') || `/${target}`;
  return query ? `${switched}${query}` : switched;
}
