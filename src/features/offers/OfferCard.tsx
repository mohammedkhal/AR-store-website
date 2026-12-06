import { BadgeCheck, Box, CalendarClock, CreditCard, MapPin, Truck } from 'lucide-react';
import { Link } from 'react-router';
import { Picture } from '@/components/ui/Picture';
import type { Offer } from '@/data/schema';
import { SaveButton } from '@/features/list/SaveButton';
import { Highlight } from '@/features/search/Highlight';
import { useLocale, useLocalizedHref, useT } from '@/i18n/locale-context';
import { pickText, textOf } from '@/i18n/localized';
import { formatPrice, joinParts } from '@/lib/format';
import { bankList, deliveryLine, endsOnLine, monthlyLine } from './offer-format';
import { shouldShowOldPrice } from './offer.logic';
import { getShowroom } from './offers.repository';

type OfferCardProps = {
  offer: Offer;
  /** Cards in the first row of the page load their photo eagerly. */
  priority?: boolean;
  headingLevel?: 'h2' | 'h3';
  /** Search words to mark in the title. */
  highlight?: readonly string[];
};

/**
 * One offer, in the order a buyer decides: the photo, what and where, the price and its proof,
 * the monthly payment, delivery, the end date, then the two actions.
 */
export function OfferCard({
  offer,
  priority = false,
  headingLevel = 'h3',
  highlight = [],
}: OfferCardProps) {
  const t = useT();
  const locale = useLocale();
  const href = useLocalizedHref();
  const Heading = headingLevel;

  const showroom = getShowroom(offer.showroomId);
  const title = pickText(offer.title, locale);
  const offerHref = href(`/offer/${offer.id}`);
  const monthly = monthlyLine(offer, locale, t);
  const cover = offer.images[0];

  return (
    <article className="card group relative flex w-full flex-col overflow-hidden transition-[transform,box-shadow] duration-base ease-out hover:-translate-y-0.5 hover:shadow-lift">
      <div className="relative aspect-[4/3] overflow-hidden bg-white">
        {cover && (
          <Picture
            src={cover.src}
            alt={cover.alt ? textOf(cover.alt, locale) : ''}
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            priority={priority}
            imgClassName="h-full w-full object-cover transition-transform duration-slow ease-out group-hover:scale-[1.03]"
          />
        )}
        {offer.isDemo && (
          <span className="absolute start-3 top-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold text-white">
            {t('offer.demo')}
          </span>
        )}
        <SaveButton offerId={offer.id} title={title.text} className="absolute end-3 top-3 z-10" />
      </div>

      <div className="flex flex-1 flex-col p-4 md:p-5">
        <Heading className="font-display text-lg font-semibold leading-snug text-primary">
          {/* The title link covers the whole card; the buttons below sit above it. */}
          <Link
            to={offerHref}
            lang={title.lang}
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:outline-action"
          >
            <Highlight text={title.text} terms={highlight} />
          </Link>
        </Heading>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {joinParts([textOf(showroom.name, locale), textOf(showroom.area, locale)], locale)}
          </span>
        </p>

        <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="font-display text-2xl font-bold text-ink">
            <span className="sr-only">{t('offer.priceNow')}: </span>
            {formatPrice(offer.priceNow, locale)}
          </p>
          {shouldShowOldPrice(offer) && (
            <>
              <p className="text-ink-muted">
                <span className="sr-only">{t('offer.wasLabel')}: </span>
                <s>{formatPrice(offer.priceBefore, locale)}</s>
              </p>
              <Link
                to={`${offerHref}#proof`}
                className="relative z-10 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary transition-colors duration-fast hover:bg-primary/15"
              >
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {t('offer.priceProof')}
              </Link>
            </>
          )}
        </div>

        <ul className="mt-3 space-y-1.5 text-sm">
          <li className="flex items-start gap-2">
            <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            {monthly ? (
              <span>
                <span className="font-semibold">{monthly}</span>
                <span className="text-ink-muted"> · {bankList(offer, locale)}</span>
              </span>
            ) : (
              <span className="text-ink-muted">{t('offer.noInstallments')}</span>
            )}
          </li>
          <li className="flex items-center gap-2">
            <Truck className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{deliveryLine(offer, locale, t)}</span>
          </li>
          <li className="flex items-center gap-2 text-ink-muted">
            <CalendarClock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{endsOnLine(offer, locale, t)}</span>
          </li>
        </ul>

        <div className="relative z-10 mt-auto grid grid-cols-2 gap-2 pt-5">
          <Link to={`${offerHref}?reserve=1`} className="btn-action min-h-[44px] px-3 text-[15px]">
            {t('offer.reserve')}
          </Link>
          <Link to={`${offerHref}?view=room`} className="btn-quiet min-h-[44px] px-3 text-[15px]">
            <Box className="h-4 w-4" aria-hidden="true" />
            {t('offer.seeInRoom')}
          </Link>
        </div>
      </div>
    </article>
  );
}
