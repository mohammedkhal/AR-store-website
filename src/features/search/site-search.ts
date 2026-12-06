import { CATEGORIES, type Category } from '@/data/schema';
import synonyms from '@/data/search-synonyms.json';
import { getOffers, getShowrooms } from '@/features/offers/offers.repository';
import { LOCALES } from '@/i18n/locales';
import { translate, type MessageKey } from '@/i18n/translate';
import { createSearchService, type SearchService } from './search.service';

let service: SearchService | undefined;

/** The site's search over the published offers, built on first use and then reused. */
export function siteSearch(): SearchService {
  service ??= createSearchService({
    offers: getOffers(),
    showrooms: getShowrooms(),
    categoryLabels: Object.fromEntries(
      CATEGORIES.map((category) => [
        category,
        LOCALES.map((locale) => translate(locale, `categories.${category}` as MessageKey)),
      ]),
    ) as Record<Category, string[]>,
    synonyms,
  });
  return service;
}
