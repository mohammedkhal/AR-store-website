import MiniSearch from 'minisearch';
import type { Category, LocalizedText, Offer, Showroom } from '@/data/schema';
import { hasInterestFreePlan, isOfferActive } from '@/features/offers/offer.logic';
import { normalizeText, tokenize } from './normalize';

export const SORT_KEYS = ['relevance', 'newest', 'priceAsc', 'priceDesc', 'ending'] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export type SearchFilters = {
  category?: Category;
  /** A showroom `areaId`, e.g. `khalda`. */
  area?: string;
  maxPrice?: number;
  interestFree?: boolean;
};

export type SearchQuery = { text: string; filters: SearchFilters; sort: SortKey };

export type SearchHit = {
  offer: Offer;
  /** The normalized index words that matched, for highlighting. */
  terms: string[];
};

export interface SearchService {
  search(query: SearchQuery, now: Date): SearchHit[];
}

type IndexedOffer = {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string;
  showroom: string;
  area: string;
  keywords: string;
};

const both = (value: LocalizedText) => [value.ar, value.en ?? ''].join(' ');

/** Every synonym group that shares a whole word or phrase with the text. */
function synonymsFor(text: string, groups: readonly (readonly string[])[]): string[] {
  const haystack = ` ${tokenize(text).join(' ')} `;
  return groups
    .filter((group) => group.some((term) => haystack.includes(` ${tokenize(term).join(' ')} `)))
    .flat();
}

type SearchServiceInput = {
  offers: readonly Offer[];
  showrooms: readonly Showroom[];
  /** The category names in every language, so «كنب» and "Sofas" both find sofas. */
  categoryLabels: Record<Category, readonly string[]>;
  synonyms: readonly (readonly string[])[];
};

/**
 * Full-text search over the offers in both languages. Typing variants are folded (see
 * normalize.ts), words match as prefixes, longer words tolerate a typo, and synonyms are added
 * at index time, so "couch" finds a «كنبة» and «تخت» finds a bed.
 */
export function createSearchService({
  offers,
  showrooms,
  categoryLabels,
  synonyms,
}: SearchServiceInput): SearchService {
  const showroomsById = new Map(showrooms.map((showroom) => [showroom.id, showroom]));
  const offersById = new Map(offers.map((offer) => [offer.id, offer]));

  const index = new MiniSearch<IndexedOffer>({
    fields: ['title', 'description', 'category', 'tags', 'showroom', 'area', 'keywords'],
    tokenize,
    processTerm: (term) => term || null,
    searchOptions: {
      boost: { title: 3, category: 2, keywords: 2, tags: 1.5, showroom: 1.5, area: 1.5 },
      prefix: true,
      fuzzy: (term) => (term.length >= 4 ? 0.2 : false),
      combineWith: 'AND',
    },
  });

  index.addAll(
    offers.map((offer) => {
      const showroom = showroomsById.get(offer.showroomId);
      const fields = {
        title: both(offer.title),
        description: both(offer.description),
        category: categoryLabels[offer.category].join(' '),
        tags: offer.tags.join(' '),
        showroom: showroom ? both(showroom.name) : '',
        area: showroom ? `${both(showroom.area)} ${showroom.areaId.replace(/-/g, ' ')}` : '',
      };
      return {
        id: offer.id,
        ...fields,
        keywords: synonymsFor(Object.values(fields).join(' '), synonyms).join(' '),
      };
    }),
  );

  const matchesFilters = (offer: Offer, filters: SearchFilters) =>
    (!filters.category || offer.category === filters.category) &&
    (!filters.area || showroomsById.get(offer.showroomId)?.areaId === filters.area) &&
    (filters.maxPrice === undefined || offer.priceNow <= filters.maxPrice) &&
    (!filters.interestFree || hasInterestFreePlan(offer));

  const textHits = (text: string): SearchHit[] => {
    let results = index.search(text);
    // All words first; if nothing has every word, show what matches any of them.
    if (results.length === 0 && tokenize(text).length > 1) {
      results = index.search(text, { combineWith: 'OR' });
    }
    return results.flatMap((result) => {
      const offer = offersById.get(String(result.id));
      return offer ? [{ offer, terms: result.terms }] : [];
    });
  };

  const sorters: Record<Exclude<SortKey, 'relevance'>, (a: Offer, b: Offer) => number> = {
    newest: (a, b) => b.offerStartsAt.localeCompare(a.offerStartsAt),
    priceAsc: (a, b) => a.priceNow - b.priceNow,
    priceDesc: (a, b) => b.priceNow - a.priceNow,
    ending: (a, b) => a.offerEndsAt.localeCompare(b.offerEndsAt),
  };

  return {
    search({ text, filters, sort }, now) {
      const hasText = normalizeText(text).length > 0;
      const hits = hasText
        ? textHits(text)
        : offers.map((offer) => ({ offer, terms: [] as string[] }));
      const visible = hits.filter(
        ({ offer }) => isOfferActive(offer, now) && matchesFilters(offer, filters),
      );
      // Relevance is the search order; without words to rank by, the newest come first.
      const order = sort === 'relevance' ? (hasText ? null : sorters.newest) : sorters[sort];
      return order ? [...visible].sort((a, b) => order(a.offer, b.offer)) : visible;
    },
  };
}
