import {
  BadgeCheck,
  Box,
  CalendarClock,
  CreditCard,
  MapPin,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type { Ref } from 'react';
import { Link } from 'react-router';
import { ShareButton } from '@/components/ui/ShareButton';
import type { Offer, Showroom } from '@/data/schema';
import { SaveButton } from '@/features/list/SaveButton';
import { useLocale, useLocalizedHref, useT } from '@/i18n/locale-context';
import { pickText, textOf } from '@/i18n/localized';
import { track } from '@/lib/analytics';
import { config } from '@/lib/config';
import { formatPrice, joinParts } from '@/lib/format';
import { bankList, deliveryLine, endsOnLine, monthlyLine } from '../offer-format';
import { savingAmount, shouldShowOldPrice } from '../offer.logic';

type OfferSummaryProps = {
  offer: Offer;
  showroom: Showroom;
  active: boolean;
  onReserve: () => void;
  onSeeInRoom: () => void;
  /** The main call to action, watched to show the sticky bar once it scrolls away. */
  ctaRef: Ref<HTMLDivElement>;
};

export function OfferSummary({
  offer,
  showroom,
  active,
  onReserve,
  onSeeInRoom,
  ctaRef,
}: OfferSummaryProps) {
  const t = useT();
  const locale = useLocale();
  const href = useLocalizedHref();
  const title = pickText(offer.title, locale);
  const description = pickText(offer.description, locale);
  const monthly = monthlyLine(offer, locale, t);
  const saving = savingAmount(offer);
  const price = formatPrice(offer.priceNow, locale);

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          {offer.isDemo && (
            <span className="mb-2 inline-block rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold text-white">
              {t('offer.demo')}
            </span>
          )}
          <h1
            lang={title.lang}
            className="text-balance font-display text-title font-bold leading-tight text-primary"
          >
            {title.text}
          </h1>
        </div>
        <SaveButton offerId={offer.id} title={title.text} className="shrink-0 border border-line" />
      </div>
      <a
        href="#showroom"
        className="mt-2 inline-flex items-center gap-1.5 text-ink-muted hover:text-primary"
      >
        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
        {joinParts([textOf(showroom.name, locale), textOf(showroom.area, locale)], locale)}
      </a>
      <p lang={description.lang} className="mt-3 leading-relaxed">
        {description.text}
      </p>

      <div className="mt-5 rounded-lg border border-line bg-surface p-4 md:p-5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="font-display text-4xl font-bold text-ink">
            <span className="sr-only">{t('offer.priceNow')}: </span>
            {price}
          </p>
          {shouldShowOldPrice(offer) && (
            <p className="text-lg text-ink-muted">
              <span className="sr-only">{t('offer.wasLabel')}: </span>
              <s>{formatPrice(offer.priceBefore, locale)}</s>
            </p>
          )}
        </div>
        {saving !== null && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-action/10 px-2.5 py-1 text-sm font-semibold text-action-deep">
              {t('offer.saving', { amount: formatPrice(saving, locale) })}
            </span>
            <a
              href="#proof"
              className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-sm font-semibold text-primary transition-colors duration-fast hover:bg-primary/15"
            >
              <BadgeCheck className="h-4 w-4" aria-hidden="true" />
              {t('offer.priceProof')}
            </a>
          </div>
        )}

        <ul className="mt-4 space-y-2 text-[15px]">
          <li className="flex items-start gap-2">
            <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            {monthly ? (
              <a href="#installments" className="hover:underline">
                <span className="font-semibold">{monthly}</span>
                <span className="text-ink-muted"> · {bankList(offer, locale)}</span>
              </a>
            ) : (
              <span className="text-ink-muted">{t('offer.noInstallments')}</span>
            )}
          </li>
          <li className="flex items-start gap-2">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              {deliveryLine(offer, locale, t)} ·{' '}
              <span className="text-ink-muted">
                {t('offer.deliveryDays', { count: offer.deliveryDays })}
              </span>
            </span>
          </li>
          <li className="flex items-start gap-2">
            <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span className={active ? '' : 'font-semibold text-danger'}>
              {active ? endsOnLine(offer, locale, t) : t('offer.ended')}
            </span>
          </li>
        </ul>

        <div ref={ctaRef} className="mt-5 grid gap-2">
          <button
            type="button"
            onClick={onReserve}
            disabled={!active}
            className="btn-action w-full"
          >
            {t('offer.reserveSticky')}
          </button>
          <button type="button" onClick={onSeeInRoom} className="btn-quiet w-full">
            <Box className="h-5 w-5" aria-hidden="true" />
            {t('offer.seeInRoom')}
          </button>
        </div>
      </div>

      <div className="mt-4">
        <ShareButton
          label={t('offer.share')}
          text={t('offer.shareText', { title: title.text, price })}
          url={`${config.siteUrl}${href(`/offer/${offer.id}`)}`}
          onShare={() => track('share_family', { offer_id: offer.id })}
        />
      </div>

      <p className="mt-4 flex items-start gap-2 rounded-md bg-primary/5 p-3 text-sm">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <span>
          {t('offer.promiseShort')}{' '}
          <Link to={href('/complaint')} className="link">
            {t('home.promiseCta')}
          </Link>
        </span>
      </p>
    </div>
  );
}
