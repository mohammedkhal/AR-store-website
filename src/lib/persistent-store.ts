import { useSyncExternalStore } from 'react';

export const STORAGE_KEYS = {
  locale: 'jarrebha:locale',
  savedOffers: 'jarrebha:saved-offers',
  recentSearches: 'jarrebha:recent-searches',
} as const;

export type PersistentStore<T> = {
  get: () => T;
  set: (next: T | ((current: T) => T)) => void;
  subscribe: (listener: () => void) => () => void;
  /** React hook. Returns the fallback during pre-render and hydration, so markup matches. */
  useValue: () => T;
};

/**
 * A value kept in localStorage and shared by every component that reads it, across tabs too.
 * Storage can be missing or full (private mode, in-app browsers): it then lives in memory only.
 */
export function createPersistentStore<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T,
): PersistentStore<T> {
  let cache: T | undefined;
  const listeners = new Set<() => void>();

  const read = (): T => {
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      const parsed: unknown = raw === null ? fallback : JSON.parse(raw);
      return isValid(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  };

  const get = (): T => (cache ??= read());

  const notify = () => listeners.forEach((listener) => listener());

  const set: PersistentStore<T>['set'] = (next) => {
    cache = typeof next === 'function' ? (next as (current: T) => T)(get()) : next;
    try {
      window.localStorage.setItem(key, JSON.stringify(cache));
    } catch {
      // Storage unavailable: keep the value for this visit only.
    }
    notify();
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== key) return;
    cache = read();
    notify();
  };

  const subscribe = (listener: () => void) => {
    if (listeners.size === 0) window.addEventListener('storage', onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener('storage', onStorage);
    };
  };

  const useValue = () => useSyncExternalStore(subscribe, get, () => fallback);

  return { get, set, subscribe, useValue };
}

export const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');
