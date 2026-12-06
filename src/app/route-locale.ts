import { DEFAULT_LOCALE, isLocale, type Locale } from '@/i18n/locales';

/** The `:lang` param as a Locale. Invalid values are rendered as a 404 by the locale layout. */
export function routeLocale(lang: string | undefined): Locale {
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}
