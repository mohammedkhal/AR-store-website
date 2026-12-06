import { COMPARE_LIMIT } from '@/lib/rules';

/** Most offers a shared link can carry, so a link stays short enough for any chat app. */
export const MAX_SHARED_IDS = 12;

const OFFER_ID = /^[a-z0-9-]+$/;

/** The offer ids in a shared list link (`?ids=a,b`), cleaned: valid, unique, in order. */
export function parseListIds(value: string | null): string[] {
  if (!value) return [];
  const ids = value
    .split(',')
    .map((id) => id.trim())
    .filter((id) => OFFER_ID.test(id));
  return [...new Set(ids)].slice(0, MAX_SHARED_IDS);
}

/** The link that opens this list on someone else's phone. */
export function listShareUrl(origin: string, locale: string, ids: readonly string[]): string {
  return `${origin}/${locale}/list?ids=${ids.slice(0, MAX_SHARED_IDS).join(',')}`;
}

/** Adds or removes an offer from the comparison, never going past the limit. */
export function toggleCompare(
  selected: readonly string[],
  id: string,
  limit = COMPARE_LIMIT,
): string[] {
  if (selected.includes(id)) return selected.filter((item) => item !== id);
  return selected.length < limit ? [...selected, id] : [...selected];
}
