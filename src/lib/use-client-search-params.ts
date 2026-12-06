import { useSearchParams, type SetURLSearchParams } from 'react-router';
import { useHydrated } from './use-client-value';

const EMPTY = new URLSearchParams();

/**
 * The query string, read only after hydration. Pages are pre-rendered without one, so reading it
 * during hydration would produce markup that differs from the HTML React is hydrating.
 */
export function useClientSearchParams(): [URLSearchParams, SetURLSearchParams] {
  const [params, setParams] = useSearchParams();
  return [useHydrated() ? params : EMPTY, setParams];
}
