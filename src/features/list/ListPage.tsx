import { Check, Heart, Scale } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ShareButton } from '@/components/ui/ShareButton';
import type { Offer } from '@/data/schema';
import { OfferCard } from '@/features/offers/OfferCard';
import { isOfferActive } from '@/features/offers/offer.logic';
import { getOfferById } from '@/features/offers/offers.repository';
import { useLocale, useLocalizedHref, useT } from '@/i18n/locale-context';
import { pickText } from '@/i18n/localized';
import { track } from '@/lib/analytics';
import { COMPARE_LIMIT } from '@/lib/rules';
import { useClientSearchParams } from '@/lib/use-client-search-params';
import { useHydrated } from '@/lib/use-client-value';
import { useNow } from '@/lib/use-now';
import { CompareSheet } from './CompareSheet';
import { listShareUrl, parseListIds, toggleCompare } from './list-logic';
import { addAllSaved, savedOffers } from './saved-offers';

const LIST_PARAM = 'ids';

/**
 * «قائمتي»: the offers saved with the heart, or a list someone shared (`?ids=a,b`). Compare two
 * or three side by side, send the list to the family, or save a shared list as your own.
 */
export function ListPage() {
  const t = useT();
  const locale = useLocale();
  const hydrated = useHydrated();
  const now = useNow();
  const [params] = useClientSearchParams();
  const saved = savedOffers.useValue();
  const [selected, setSelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);

  const sharedIds = parseListIds(params.get(LIST_PARAM));
  const isShared = sharedIds.length > 0;
  // Offers that ended or were removed drop out of view; nothing on the page can act on them.
  const offers = (isShared ? sharedIds : saved)
    .map((id) => getOfferById(id))
    .filter((offer): offer is Offer => offer !== undefined && isOfferActive(offer, now));
  const ids = offers.map((offer) => offer.id);
  const chosen = selected.filter((id) => ids.includes(id));
  const allSaved = ids.every((id) => saved.includes(id));

  const openCompare = () => {
    setComparing(true);
    track('compare', { count: chosen.length });
  };

  return (
    <div className="page-wrap pb-32 pt-8 md:pt-12">
      <h1 className="section-title">{isShared ? t('list.sharedTitle') : t('list.title')}</h1>

      {/* Saved offers live on this device, so the list appears once the page is running. */}
      {hydrated && offers.length === 0 && <EmptyList />}

      {hydrated && offers.length > 0 && (
        <>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-ink-muted">
              {t('list.count', { count: offers.length })} · {t('list.compareHint')}
            </p>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              {isShared && (
                <button
                  type="button"
                  className="btn-primary px-5"
                  disabled={allSaved}
                  onClick={() => {
                    savedOffers.set((current) => addAllSaved(current, ids));
                    track('save_offer', { count: ids.length, from: 'shared_list' });
                  }}
                >
                  {allSaved ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Heart className="h-4 w-4" aria-hidden="true" />
                  )}
                  {allSaved ? t('list.allSaved') : t('list.saveAll')}
                </button>
              )}
              <ShareButton
                text={t('list.shareText')}
                url={listShareUrl(window.location.origin, locale, ids)}
                label={t('list.share')}
                onShare={() => track('share_list', { count: ids.length })}
              />
            </div>
          </div>

          <ul className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer, index) => (
              <li key={offer.id} className="reveal flex flex-col gap-2">
                <div className="flex flex-1">
                  <OfferCard offer={offer} priority={index < 3} />
                </div>
                <CompareToggle
                  offer={offer}
                  checked={chosen.includes(offer.id)}
                  disabled={!chosen.includes(offer.id) && chosen.length >= COMPARE_LIMIT}
                  onToggle={() => setSelected(toggleCompare(chosen, offer.id))}
                />
              </li>
            ))}
          </ul>

          <CompareBar count={chosen.length} onCompare={openCompare} />
        </>
      )}

      {comparing && chosen.length >= 2 && (
        <CompareSheet
          offers={chosen.flatMap((id) => offers.filter((offer) => offer.id === id))}
          onClose={() => setComparing(false)}
        />
      )}
    </div>
  );
}

function EmptyList() {
  const t = useT();
  const href = useLocalizedHref();
  return (
    <div className="card mt-6 flex flex-col items-center px-5 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Heart className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-4 max-w-sm text-balance text-lg">{t('list.empty')}</p>
      <Link to={href('/search')} className="btn-primary mt-6">
        {t('home.viewAll')}
      </Link>
    </div>
  );
}

function CompareToggle({
  offer,
  checked,
  disabled,
  onToggle,
}: {
  offer: Offer;
  checked: boolean;
  disabled: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const locale = useLocale();
  return (
    <label
      className={`chip min-h-[44px] cursor-pointer justify-center gap-2 transition-colors duration-fast has-[:checked]:border-primary has-[:checked]:bg-primary/10 ${
        disabled ? 'cursor-not-allowed opacity-50' : ''
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={onToggle}
        aria-label={t('list.select', { title: pickText(offer.title, locale).text })}
        className="h-4 w-4 accent-primary"
      />
      <span aria-hidden="true">{t('list.compare')}</span>
    </label>
  );
}

/** Appears once something is picked: a hint until there are two, then the compare button. */
function CompareBar({ count, onCompare }: { count: number; onCompare: () => void }) {
  const t = useT();
  if (count === 0) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-header border-t border-line/60 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md animate-enter">
      <div className="page-wrap flex min-h-[72px] items-center justify-between gap-4">
        <p className="text-sm text-ink-muted" aria-live="polite">
          {count < 2 ? t('list.compareHint') : t('list.compareCount', { count })}
        </p>
        <button type="button" className="btn-primary px-5" disabled={count < 2} onClick={onCompare}>
          <Scale className="h-4 w-4" aria-hidden="true" />
          {t('list.compare')}
        </button>
      </div>
    </div>
  );
}
