import { Heart } from 'lucide-react';
import { useState } from 'react';
import { useT } from '@/i18n/locale-context';
import { track } from '@/lib/analytics';
import { savedOffers, toggleSaved } from './saved-offers';

type SaveButtonProps = { offerId: string; title: string; className?: string };

/** The heart: saves an offer to «قائمتي» on this device. */
export function SaveButton({ offerId, title, className = '' }: SaveButtonProps) {
  const t = useT();
  const saved = savedOffers.useValue().includes(offerId);
  // Pops only when the visitor taps it, not when a saved state loads from storage.
  const [popKey, setPopKey] = useState(0);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? t('offer.unsave', { title }) : t('offer.save', { title })}
      onClick={() => {
        savedOffers.set((ids) => toggleSaved(ids, offerId));
        if (!saved) {
          setPopKey((key) => key + 1);
          track('save_offer', { offer_id: offerId });
        }
      }}
      className={`group/save inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface/90 text-primary shadow-card backdrop-blur transition-transform duration-fast ease-out active:scale-90 ${className}`}
    >
      <Heart
        key={popKey}
        aria-hidden="true"
        className={`h-5 w-5 transition-colors duration-fast ${saved ? 'fill-action text-action' : 'group-hover/save:text-action'} ${popKey > 0 && saved ? 'animate-pop' : ''}`}
      />
    </button>
  );
}
