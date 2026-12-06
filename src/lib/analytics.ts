/**
 * Analytics stub. Events go to `window.dataLayer` when a tag manager is added later, and to the
 * console in development. Never pass names, phone numbers or other personal data.
 */
export type AnalyticsEvent =
  | 'view_offer'
  | 'open_3d'
  | 'open_ar'
  | 'start_reservation'
  | 'reservation_done'
  | 'share_family'
  | 'open_price_proof'
  | 'search'
  | 'search_no_results'
  | 'switch_language'
  | 'open_hotspot'
  | 'toggle_dimensions'
  | 'fit_check'
  | 'open_calculator'
  | 'save_offer'
  | 'compare'
  | 'share_list';

type EventData = Record<string, string | number | boolean | undefined>;

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;
const UTM_STORAGE_KEY = 'jarrebha:utm';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

/** UTM parameters from the landing URL, kept for the rest of the visit. */
function campaign(): EventData {
  try {
    const stored = window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (stored) return JSON.parse(stored) as EventData;

    const params = new URLSearchParams(window.location.search);
    const utm = Object.fromEntries(
      UTM_KEYS.flatMap((key) => (params.has(key) ? [[key, params.get(key) ?? '']] : [])),
    );
    window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(utm));
    return utm;
  } catch {
    return {};
  }
}

export function track(event: AnalyticsEvent, data: EventData = {}): void {
  if (typeof window === 'undefined') return;
  const payload = { event, ...campaign(), ...data, path: window.location.pathname };
  window.dataLayer?.push(payload);
  if (import.meta.env.DEV) console.warn('[track]', payload);
}
