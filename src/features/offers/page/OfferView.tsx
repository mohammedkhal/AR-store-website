import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Offer } from '@/data/schema';
import { FitChecker } from '@/features/fit/FitChecker';
import { ReservationSheet } from '@/features/reservation/ReservationSheet';
import { useLocale, useLocalizedHref, useT } from '@/i18n/locale-context';
import { pickText } from '@/i18n/localized';
import { track } from '@/lib/analytics';
import { formatPrice } from '@/lib/format';
import { useClientSearchParams } from '@/lib/use-client-search-params';
import { useNow } from '@/lib/use-now';
import { isOfferActive } from '../offer.logic';
import { getShowroom } from '../offers.repository';
import {
  DimensionsBlock,
  InstallmentsTable,
  PriceProof,
  PriceTable,
  ShowroomBlock,
  TermsBlock,
} from './OfferDetails';
import { InstallmentCalculator } from './InstallmentCalculator';
import { OfferMedia, type MediaTab } from './OfferMedia';
import { OfferSummary } from './OfferSummary';
import { StickyReserveBar } from './StickyReserveBar';

/** Shortcuts the offer cards link with: `?reserve=1` opens the sheet, `?view=room` the 3D tab. */
const RESERVE_PARAM = 'reserve';
const VIEW_PARAM = 'view';

export function OfferView({ offer }: { offer: Offer }) {
  const t = useT();
  const locale = useLocale();
  const href = useLocalizedHref();
  const [searchParams, setSearchParams] = useClientSearchParams();
  const ctaRef = useRef<HTMLDivElement>(null);

  const showroom = getShowroom(offer.showroomId);
  const title = pickText(offer.title, locale);
  const active = isOfferActive(offer, useNow());

  // The visitor's own choice wins; until they make one, the card's shortcut decides.
  const [tabChoice, setTabChoice] = useState<MediaTab | null>(null);
  const [reserveChoice, setReserveChoice] = useState<{ open: boolean; from: string } | null>(null);
  const tab = tabChoice ?? (searchParams.get(VIEW_PARAM) === 'room' ? 'room' : 'photos');
  const fromCard = searchParams.get(RESERVE_PARAM) === '1' && active;
  const reservation = reserveChoice ?? { open: fromCard, from: 'card' };

  /** Drops the card's shortcut from the URL, so Back or a reload doesn't repeat it. */
  const clearShortcuts = () => {
    if (!searchParams.has(RESERVE_PARAM) && !searchParams.has(VIEW_PARAM)) return;
    const next = new URLSearchParams(searchParams);
    next.delete(RESERVE_PARAM);
    next.delete(VIEW_PARAM);
    setSearchParams(next, { replace: true, preventScrollReset: true });
  };

  const changeTab = (next: MediaTab) => {
    setTabChoice(next);
    clearShortcuts();
  };

  const seeInRoom = () => {
    changeTab('room');
    document.getElementById('media')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    track('view_offer', { offer_id: offer.id });
  }, [offer.id]);

  return (
    <div className="page-wrap pb-28 pt-4 md:pt-8 lg:pb-20">
      <Link
        to={`${href('/')}#offers`}
        className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-primary"
      >
        <ArrowRight className="h-4 w-4 ltr:rotate-180" aria-hidden="true" />
        {t('offer.backToOffers')}
      </Link>

      <div className="mt-2 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
        <div className="lg:sticky lg:top-[calc(var(--header-height)+1.5rem)] lg:self-start">
          <OfferMedia
            offer={offer}
            title={title.text}
            tab={tab}
            onTabChange={changeTab}
            onReserve={active ? () => setReserveChoice({ open: true, from: 'ar' }) : undefined}
          />
        </div>
        <OfferSummary
          offer={offer}
          showroom={showroom}
          active={active}
          onReserve={() => setReserveChoice({ open: true, from: 'page' })}
          onSeeInRoom={seeInRoom}
          ctaRef={ctaRef}
        />
      </div>

      <div className="mt-12 grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        <PriceProof offer={offer} title={title.text} />
        <PriceTable offer={offer} />
        <InstallmentsTable offer={offer}>
          <InstallmentCalculator offer={offer} />
        </InstallmentsTable>
        <DimensionsBlock offer={offer}>
          <FitChecker offer={offer} onSeeInPlace={seeInRoom} />
        </DimensionsBlock>
        <ShowroomBlock showroom={showroom} offerId={offer.id} />
        <TermsBlock offer={offer} />
      </div>

      <StickyReserveBar
        price={formatPrice(offer.priceNow, locale)}
        watchRef={ctaRef}
        disabled={!active}
        onReserve={() => setReserveChoice({ open: true, from: 'sticky' })}
      />
      {reservation.open && (
        <ReservationSheet
          offer={offer}
          showroom={showroom}
          openedFrom={reservation.from}
          onClose={() => {
            setReserveChoice({ open: false, from: reservation.from });
            clearShortcuts();
          }}
        />
      )}
    </div>
  );
}
