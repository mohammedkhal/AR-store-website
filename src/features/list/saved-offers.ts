import { createPersistentStore, isStringArray, STORAGE_KEYS } from '@/lib/persistent-store';

/** Ids of the offers the visitor saved, newest first. */
export const savedOffers = createPersistentStore<string[]>(
  STORAGE_KEYS.savedOffers,
  [],
  isStringArray,
);

export function toggleSaved(ids: readonly string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((saved) => saved !== id) : [id, ...ids];
}

export function addAllSaved(ids: readonly string[], toAdd: readonly string[]): string[] {
  const fresh = toAdd.filter((id) => !ids.includes(id));
  return [...fresh, ...ids];
}
