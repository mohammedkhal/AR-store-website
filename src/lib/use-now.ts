import { useClientValue } from './use-client-value';

/** The moment this site was built. Pre-rendered HTML and the first client render agree on it. */
export const BUILD_TIME = new Date(__BUILD_TIME__);

let pageOpenedAt: Date | undefined;
const readNow = () => (pageOpenedAt ??= new Date());

/**
 * "Now" for date rules such as hiding ended offers: the build time while hydrating, then the
 * moment the visitor opened the page.
 */
export function useNow(): Date {
  return useClientValue(readNow, BUILD_TIME);
}
