// Imported by react-router.config.ts (Node), so it must not use the `@/` alias.
import offers from '../data/offers.json';
import { LOCALES } from '../i18n/locales';

/** Pages that exist once per language, relative to `/:lang`. */
export const STATIC_PAGES = [
  '',
  '/search',
  '/list',
  '/how-it-works',
  '/showrooms',
  '/complaint',
  '/privacy',
];

/** Every page built to static HTML: each language's pages and every offer, including ended ones. */
export function prerenderPaths(): string[] {
  const localized = LOCALES.flatMap((locale) => [
    ...STATIC_PAGES.map((page) => `/${locale}${page}`),
    ...offers.map((offer) => `/${locale}/offer/${offer.id}`),
  ]);
  return ['/', ...localized];
}
