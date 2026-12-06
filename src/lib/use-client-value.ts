import { useSyncExternalStore } from 'react';

const subscribeNever = () => () => {};

/**
 * A value only the browser knows (the clock, the user agent). Pre-rendering and hydration use
 * `serverValue`, so the markup matches; React then re-renders once with the browser's value.
 * `read` must return the same value on every call (cache it), as useSyncExternalStore requires.
 */
export function useClientValue<T>(read: () => T, serverValue: T): T {
  return useSyncExternalStore(subscribeNever, read, () => serverValue);
}

const readTrue = () => true;

/** False while pre-rendering and hydrating, true once the page runs in the browser. */
export function useHydrated(): boolean {
  return useClientValue(readTrue, false);
}
