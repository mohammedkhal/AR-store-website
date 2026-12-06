import { createPersistentStore, isStringArray, STORAGE_KEYS } from '@/lib/persistent-store';
import { RECENT_SEARCH_LIMIT } from '@/lib/rules';
import { normalizeText } from './normalize';

/** The visitor's last searches on this device, newest first. Never sent anywhere. */
export const recentSearches = createPersistentStore<string[]>(
  STORAGE_KEYS.recentSearches,
  [],
  isStringArray,
);

/** Puts a search first, drops an earlier search typed the same way, and keeps the newest few. */
export function addRecentSearch(list: readonly string[], text: string): string[] {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  const key = normalizeText(trimmed);
  if (!key) return [...list];
  const rest = list.filter((item) => normalizeText(item) !== key);
  return [trimmed, ...rest].slice(0, RECENT_SEARCH_LIMIT);
}
