import { CATEGORIES, type Category } from '@/data/schema';
import { SORT_KEYS, type SearchQuery, type SortKey } from './search.service';

/** The query string keys, short so shared links stay readable. */
export const PARAM = {
  text: 'q',
  category: 'category',
  area: 'area',
  maxPrice: 'max',
  interestFree: 'free',
  sort: 'sort',
} as const;

export const DEFAULT_SORT: SortKey = 'relevance';

const isCategory = (value: string | null): value is Category =>
  CATEGORIES.includes(value as Category);
const isSortKey = (value: string | null): value is SortKey => SORT_KEYS.includes(value as SortKey);

/** Reads the search from the URL. Anything unknown or malformed is ignored, never an error. */
export function parseSearchParams(params: URLSearchParams): SearchQuery {
  const category = params.get(PARAM.category);
  const area = params.get(PARAM.area)?.trim();
  const maxPrice = Number(params.get(PARAM.maxPrice));
  const sort = params.get(PARAM.sort);

  return {
    text: params.get(PARAM.text)?.trim() ?? '',
    filters: {
      ...(isCategory(category) && { category }),
      ...(area && /^[a-z0-9-]+$/.test(area) && { area }),
      ...(Number.isFinite(maxPrice) && maxPrice > 0 && { maxPrice }),
      ...(params.get(PARAM.interestFree) === '1' && { interestFree: true }),
    },
    sort: isSortKey(sort) ? sort : DEFAULT_SORT,
  };
}

/** Writes the search to the URL, leaving out defaults so links stay short. */
export function toSearchParams({ text, filters, sort }: SearchQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (text.trim()) params.set(PARAM.text, text.trim());
  if (filters.category) params.set(PARAM.category, filters.category);
  if (filters.area) params.set(PARAM.area, filters.area);
  if (filters.maxPrice) params.set(PARAM.maxPrice, String(filters.maxPrice));
  if (filters.interestFree) params.set(PARAM.interestFree, '1');
  if (sort !== DEFAULT_SORT) params.set(PARAM.sort, sort);
  return params;
}

export const hasFilters = ({ filters }: SearchQuery): boolean => Object.keys(filters).length > 0;
