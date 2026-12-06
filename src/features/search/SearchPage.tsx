import { Check, ChevronDown, History, SearchX, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { useModalDialog } from '@/components/ui/use-modal-dialog';
import { WhatsAppButton } from '@/components/ui/WhatsAppButton';
import { CATEGORIES, type Category, type LocalizedText } from '@/data/schema';
import { OfferCard } from '@/features/offers/OfferCard';
import { getShowrooms } from '@/features/offers/offers.repository';
import { useLocale, useT } from '@/i18n/locale-context';
import { textOf } from '@/i18n/localized';
import type { MessageKey } from '@/i18n/translate';
import { track } from '@/lib/analytics';
import { formatNumber, formatPrice } from '@/lib/format';
import { useNow } from '@/lib/use-now';
import { addRecentSearch, recentSearches } from './recent-searches';
import { SORT_KEYS, type SearchFilters, type SortKey } from './search.service';
import { siteSearch } from './site-search';
import { useSearchQuery, type SearchQueryState } from './use-search-query';

const PRICE_TIERS = [100, 250, 500, 1000] as const;

const SORT_LABELS: Record<SortKey, MessageKey> = {
  relevance: 'search.sortRelevance',
  newest: 'search.sortNewest',
  priceAsc: 'search.sortPriceAsc',
  priceDesc: 'search.sortPriceDesc',
  ending: 'search.sortEnding',
};

const SUGGESTIONS: MessageKey[] = ['search.suggest1', 'search.suggest2', 'search.suggest3'];

/** Waits for typing to settle before reporting a search, so one search is one event. */
const TRACK_DELAY_MS = 900;

/** One entry per showroom area, in the order the showrooms are listed. */
function areaOptions() {
  const areas = new Map<string, LocalizedText>();
  for (const showroom of getShowrooms()) {
    if (!areas.has(showroom.areaId)) areas.set(showroom.areaId, showroom.area);
  }
  return [...areas].map(([id, label]) => ({ id, label }));
}

/** Leaves out filters that are switched off, so they stay out of the URL. */
function withoutEmpty(filters: SearchFilters): SearchFilters {
  return Object.fromEntries(Object.entries(filters).filter(([, value]) => Boolean(value)));
}

/** Drops filters the page has no control for (an unknown area in a hand-edited link). */
function knownFilters(filters: SearchFilters, areaIds: readonly string[]): SearchFilters {
  if (!filters.area || areaIds.includes(filters.area)) return filters;
  return withoutEmpty({ ...filters, area: undefined });
}

const activeFilterCount = ({ area, maxPrice, interestFree }: SearchFilters) =>
  [area, maxPrice, interestFree].filter(Boolean).length;

/**
 * The search page: one box that understands Arabic and English, category chips with counts,
 * filters, results that update as you type, and a way out when nothing matches.
 */
export function SearchPage() {
  const t = useT();
  const query = useSearchQuery();
  const now = useNow();
  const areas = areaOptions();
  const filters = knownFilters(
    query.filters,
    areas.map((area) => area.id),
  );
  const { text, sort } = query;
  const recent = recentSearches.useValue();

  const service = siteSearch();
  const hits = service.search({ text, filters, sort }, now);
  // Each chip counts what the search would show with that category chosen instead.
  const categoryCounts = countByCategory(
    service
      .search({ text, filters: withoutEmpty({ ...filters, category: undefined }), sort }, now)
      .map((hit) => hit.offer.category),
  );

  const hasText = text.trim().length > 0;
  const filtered = Object.keys(filters).length > 0;

  useEffect(() => {
    if (!hasText && !filtered) return;
    const timer = window.setTimeout(() => {
      const data = {
        query: text.trim().slice(0, 60),
        results: hits.length,
        category: filters.category,
        area: filters.area,
        max_price: filters.maxPrice,
        interest_free: filters.interestFree,
      };
      track('search', data);
      if (hits.length === 0) track('search_no_results', data);
    }, TRACK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [
    text,
    hasText,
    filtered,
    hits.length,
    filters.category,
    filters.area,
    filters.maxPrice,
    filters.interestFree,
  ]);

  const remember = () => recentSearches.set((list) => addRecentSearch(list, text));

  const pickSearch = (next: string) => {
    query.setText(next);
    recentSearches.set((list) => addRecentSearch(list, next));
  };

  return (
    <div className="page-wrap pb-20 pt-8 md:pt-12">
      <h1 className="section-title">{t('search.label')}</h1>

      <SearchBox text={text} onChange={query.setText} onSubmit={remember} />

      <div className="mt-4 flex items-center gap-2">
        <div className="shrink-0 md:hidden">
          <MobileFilters query={{ ...query, filters }} areas={areas} resultCount={hits.length} />
        </div>
        <CategoryChips
          selected={filters.category}
          counts={categoryCounts}
          onSelect={(category) => query.setFilters(withoutEmpty({ ...filters, category }))}
        />
      </div>
      <div className="mt-4 hidden flex-wrap items-end gap-3 md:flex">
        <FilterControls query={{ ...query, filters }} areas={areas} />
      </div>

      {!hasText && (
        <RecentOrSuggested
          recent={recent}
          onPick={pickSearch}
          onClear={() => recentSearches.set([])}
        />
      )}

      <div className="mt-8 flex items-center justify-between gap-4">
        <p role="status" className="font-semibold text-ink">
          {t('search.results', { count: hits.length })}
        </p>
        {filtered && (
          <button type="button" className="link text-sm" onClick={() => query.setFilters({})}>
            {t('search.clearFilters')}
          </button>
        )}
      </div>

      {hits.length > 0 ? (
        <ul
          className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          // Opening a result means the search found something: keep it in the recent list.
          onClickCapture={(event) => {
            if (hasText && (event.target as Element).closest('a')) remember();
          }}
        >
          {hits.map((hit, index) => (
            <li key={hit.offer.id} className="flex">
              <OfferCard offer={hit.offer} priority={index < 3} highlight={hit.terms} />
            </li>
          ))}
        </ul>
      ) : (
        <NoResults
          text={text.trim()}
          filtered={filtered}
          onClearFilters={() => query.setFilters({})}
          onPick={pickSearch}
        />
      )}
    </div>
  );
}

function countByCategory(categories: readonly Category[]): Map<Category, number> {
  const counts = new Map<Category, number>();
  for (const category of categories) counts.set(category, (counts.get(category) ?? 0) + 1);
  return counts;
}

const isFocusRequest = (state: unknown) =>
  typeof state === 'object' && state !== null && 'focusSearch' in state;

function SearchBox({
  text,
  onChange,
  onSubmit,
}: {
  text: string;
  onChange: (text: string) => void;
  onSubmit: () => void;
}) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  // The header's search icon asks for the box to be ready to type in.
  const focusOnArrival = isFocusRequest(useLocation().state);

  useEffect(() => {
    if (focusOnArrival) inputRef.current?.focus();
  }, [focusOnArrival]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
    // Closes the phone keyboard so the results are in view.
    inputRef.current?.blur();
  };

  return (
    <form role="search" onSubmit={submit} className="relative mt-5">
      <label htmlFor={inputId} className="sr-only">
        {t('search.label')}
      </label>
      <Search
        className="pointer-events-none absolute start-5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        id={inputId}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        spellCheck={false}
        value={text}
        onChange={(event) => onChange(event.target.value)}
        placeholder={t('search.placeholder')}
        className="field min-h-[56px] rounded-full pe-14 ps-14 text-lg shadow-card [&::-webkit-search-cancel-button]:appearance-none"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            inputRef.current?.focus();
          }}
          className="absolute end-2 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted transition-colors duration-fast hover:bg-primary/5"
          aria-label={t('search.clear')}
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
    </form>
  );
}

function CategoryChips({
  selected,
  counts,
  onSelect,
}: {
  selected: Category | undefined;
  counts: Map<Category, number>;
  onSelect: (category: Category | undefined) => void;
}) {
  const t = useT();
  const locale = useLocale();
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  // A category with nothing to show is a dead end, unless it is the one chosen.
  const shown = CATEGORIES.filter((category) => counts.has(category) || category === selected);

  const chip = (label: string, count: number, pressed: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className="chip min-h-[40px] shrink-0 snap-start px-4 transition-colors duration-fast aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-on"
    >
      {label}
      <span className="text-xs opacity-70">{formatNumber(count, locale)}</span>
    </button>
  );

  return (
    <div
      role="group"
      aria-label={t('search.category')}
      className="-me-gutter flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto py-1 pe-gutter [scrollbar-width:none] md:me-0 md:pe-0 [&::-webkit-scrollbar]:hidden"
    >
      {chip(t('search.any'), total, !selected, () => onSelect(undefined))}
      {shown.map((category) =>
        chip(t(`categories.${category}`), counts.get(category) ?? 0, selected === category, () =>
          onSelect(selected === category ? undefined : category),
        ),
      )}
    </div>
  );
}

type AreaOption = ReturnType<typeof areaOptions>[number];

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-[11rem] flex-1 md:flex-none">
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="field appearance-none pe-10"
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

/** Area, price, interest-free and sort. Shown in a row on wide screens and in a sheet on phones. */
function FilterControls({ query, areas }: { query: SearchQueryState; areas: AreaOption[] }) {
  const t = useT();
  const locale = useLocale();
  const { filters } = query;
  // A price from a shared link that is not one of the tiers still shows as chosen.
  const tiers = [...new Set([...PRICE_TIERS, filters.maxPrice ?? PRICE_TIERS[0]])].sort(
    (a, b) => a - b,
  );
  const update = (patch: SearchFilters) => query.setFilters(withoutEmpty({ ...filters, ...patch }));

  return (
    <>
      <SelectField
        label={t('search.area')}
        value={filters.area ?? ''}
        onChange={(area) => update({ area: area || undefined })}
      >
        <option value="">{t('search.any')}</option>
        {areas.map((area) => (
          <option key={area.id} value={area.id}>
            {textOf(area.label, locale)}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t('search.maxPrice')}
        value={String(filters.maxPrice ?? '')}
        onChange={(price) => update({ maxPrice: Number(price) || undefined })}
      >
        <option value="">{t('search.anyPrice')}</option>
        {tiers.map((price) => (
          <option key={price} value={price}>
            {t('search.upTo', { price: formatPrice(price, locale) })}
          </option>
        ))}
      </SelectField>

      <SelectField
        label={t('search.sort')}
        value={query.sort}
        onChange={(sort) => query.setSort(sort as SortKey)}
      >
        {SORT_KEYS.map((key) => (
          <option key={key} value={key}>
            {t(SORT_LABELS[key])}
          </option>
        ))}
      </SelectField>

      <button
        type="button"
        aria-pressed={Boolean(filters.interestFree)}
        onClick={() => update({ interestFree: !filters.interestFree })}
        className="chip min-h-[48px] gap-2 px-4 transition-colors duration-fast aria-pressed:border-primary aria-pressed:bg-primary/10"
      >
        <span
          className={`flex h-5 w-5 items-center justify-center rounded border ${
            filters.interestFree ? 'border-primary bg-primary text-primary-on' : 'border-line'
          }`}
          aria-hidden="true"
        >
          {filters.interestFree && <Check className="h-3.5 w-3.5" />}
        </span>
        {t('search.interestFree')}
      </button>
    </>
  );
}

function MobileFilters({
  query,
  areas,
  resultCount,
}: {
  query: SearchQueryState;
  areas: AreaOption[];
  resultCount: number;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const count = activeFilterCount(query.filters);

  return (
    <>
      <button type="button" className="chip min-h-[40px] gap-2 px-4" onClick={() => setOpen(true)}>
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        {t('search.filters')}
        {count > 0 && (
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-action px-1 text-xs font-bold text-action-on">
            {count}
          </span>
        )}
      </button>
      {open && (
        <FiltersSheet
          query={query}
          areas={areas}
          resultCount={resultCount}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function FiltersSheet({
  query,
  areas,
  resultCount,
  onClose,
}: {
  query: SearchQueryState;
  areas: AreaOption[];
  resultCount: number;
  onClose: () => void;
}) {
  const t = useT();
  const titleId = useId();
  const dialogRef = useModalDialog(true, onClose);
  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-xl bg-surface p-0 text-ink shadow-sheet backdrop:bg-ink/45 open:animate-sheet-in"
    >
      <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" aria-hidden="true" />
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="font-display text-xl font-semibold text-primary">
            {t('search.filters')}
          </h2>
          <button
            type="button"
            onClick={close}
            className="-me-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors duration-fast hover:bg-primary/5"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="mt-4 flex flex-col gap-4">
          <FilterControls query={query} areas={areas} />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            className="btn-quiet px-3"
            onClick={() => query.setFilters({})}
            disabled={activeFilterCount(query.filters) === 0}
          >
            {t('search.clearFilters')}
          </button>
          <button type="button" className="btn-primary px-3" onClick={close}>
            {t('search.showResults', { count: resultCount })}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function RecentOrSuggested({
  recent,
  onPick,
  onClear,
}: {
  recent: readonly string[];
  onPick: (text: string) => void;
  onClear: () => void;
}) {
  const t = useT();
  const items = recent.length > 0 ? recent : SUGGESTIONS.map((key) => t(key));

  return (
    <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
      <span className="flex items-center gap-1.5 font-semibold text-ink-muted">
        {recent.length > 0 && <History className="h-4 w-4" aria-hidden="true" />}
        {recent.length > 0 ? t('search.recent') : t('search.suggestions')}
      </span>
      {items.map((item) => (
        <button key={item} type="button" className="chip" onClick={() => onPick(item)}>
          {item}
        </button>
      ))}
      {recent.length > 0 && (
        <button type="button" className="link ms-1 text-sm" onClick={onClear}>
          {t('search.clearRecent')}
        </button>
      )}
    </div>
  );
}

/** Keeps a search typed in another direction (Latin in Arabic copy) from scrambling the sentence. */
const isolate = (text: string) => `\u2068${text}\u2069`;

function NoResults({
  text,
  filtered,
  onClearFilters,
  onPick,
}: {
  text: string;
  filtered: boolean;
  onClearFilters: () => void;
  onPick: (text: string) => void;
}) {
  const t = useT();

  return (
    <div className="card mt-4 flex flex-col items-center px-5 py-10 text-center md:py-14">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <SearchX className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-4 max-w-md text-balance font-display text-xl font-semibold text-primary">
        {text ? t('search.noResults', { query: isolate(text) }) : t('search.noResultsFiltered')}
      </p>

      {filtered && (
        <button type="button" className="btn-quiet mt-5" onClick={onClearFilters}>
          {t('search.clearFilters')}
        </button>
      )}

      {text && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="font-semibold text-ink-muted">{t('search.suggestions')}</span>
          {SUGGESTIONS.map((key) => (
            <button key={key} type="button" className="chip" onClick={() => onPick(t(key))}>
              {t(key)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-6">
        <WhatsAppButton
          variant="quiet"
          message={t('search.askUsMessage', { query: text || t('search.askUsAnything') })}
        >
          {t('search.askUs')}
        </WhatsAppButton>
      </div>
    </div>
  );
}
