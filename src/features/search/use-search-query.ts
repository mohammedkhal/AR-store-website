import { useState } from 'react';
import { useLocation } from 'react-router';
import { useClientSearchParams } from '@/lib/use-client-search-params';
import { useHydrated } from '@/lib/use-client-value';
import { parseSearchParams, toSearchParams } from './search-params';
import type { SearchFilters, SearchQuery, SortKey } from './search.service';

/** Marks the URL changes this page makes itself, so typing is never overwritten mid-word. */
type OwnNavigation = { fromSearchPage: true };

const isOwnNavigation = (state: unknown): state is OwnNavigation =>
  typeof state === 'object' && state !== null && 'fromSearchPage' in state;

export type SearchQueryState = {
  /** What is in the search box right now. */
  text: string;
  filters: SearchFilters;
  sort: SortKey;
  setText: (text: string) => void;
  setFilters: (filters: SearchFilters) => void;
  /** Filters and sort in one URL change, for the phone's filter sheet. */
  setRefinements: (refinements: Refinements) => void;
};

export type Refinements = Pick<SearchQuery, 'filters' | 'sort'>;

/**
 * The search lives in the URL, so a search can be shared, reloaded and reached from the header
 * or a link. The box keeps its own text while typing and mirrors it into the URL; it takes the
 * URL's text only when something else changed the URL (a link, the header search, hydration).
 */
export function useSearchQuery(): SearchQueryState {
  const [params, setParams] = useClientSearchParams();
  const location = useLocation();
  const hydrated = useHydrated();
  const fromUrl = parseSearchParams(params);

  const [text, setTextState] = useState(fromUrl.text);
  // Adjusting state while rendering, React's pattern for following a changed input.
  const urlVersion = hydrated ? location.key : 'pre-render';
  const [seenVersion, setSeenVersion] = useState(urlVersion);
  if (urlVersion !== seenVersion) {
    setSeenVersion(urlVersion);
    if (!isOwnNavigation(location.state)) setTextState(fromUrl.text);
  }

  /** Typing updates in place; a filter or sort change animates the results to their new order. */
  const write = (next: SearchQuery, animate = true) => {
    setParams(toSearchParams(next), {
      replace: true,
      preventScrollReset: true,
      viewTransition: animate,
      state: { fromSearchPage: true } satisfies OwnNavigation,
    });
  };

  return {
    text,
    filters: fromUrl.filters,
    sort: fromUrl.sort,
    setText: (next) => {
      setTextState(next);
      write({ ...fromUrl, text: next }, false);
    },
    setFilters: (filters) => write({ ...fromUrl, text, filters }),
    setRefinements: (refinements) => write({ ...fromUrl, text, ...refinements }),
  };
}
