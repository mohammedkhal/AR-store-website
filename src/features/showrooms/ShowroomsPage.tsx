import type { Offer, Showroom } from '@/data/schema';
import { OfferCard } from '@/features/offers/OfferCard';
import { activeOffers } from '@/features/offers/offer.logic';
import { getOffers, getShowrooms } from '@/features/offers/offers.repository';
import { useLocale, useT } from '@/i18n/locale-context';
import { pickText } from '@/i18n/localized';
import { useNow } from '@/lib/use-now';
import { DemoBadge, ShowroomFacts, ShowroomLinks } from './ShowroomDetails';

/**
 * Every participating showroom with its address, hours and current offers. Each one is a
 * section with the showroom's id, so `/showrooms#<id>` opens straight at it.
 */
export function ShowroomsPage() {
  const t = useT();
  const offers = activeOffers(getOffers(), useNow());

  return (
    <div className="page-wrap py-10 md:py-14">
      <h1 className="section-title">{t('showrooms.title')}</h1>
      <p className="mt-3 max-w-prose text-ink-muted">{t('showrooms.intro')}</p>
      <div className="mt-8 divide-y divide-line">
        {getShowrooms().map((showroom) => (
          <ShowroomSection
            key={showroom.id}
            showroom={showroom}
            offers={offers.filter((offer) => offer.showroomId === showroom.id)}
          />
        ))}
      </div>
    </div>
  );
}

function ShowroomSection({ showroom, offers }: { showroom: Showroom; offers: Offer[] }) {
  const t = useT();
  const locale = useLocale();
  const name = pickText(showroom.name, locale);
  const titleId = `${showroom.id}-title`;

  return (
    <section id={showroom.id} aria-labelledby={titleId} className="py-8 first:pt-0">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h2
            id={titleId}
            lang={name.lang}
            className="font-display text-xl font-semibold text-primary md:text-2xl"
          >
            {name.text}
            {showroom.isDemo && <DemoBadge />}
          </h2>
          <ShowroomFacts showroom={showroom} />
        </div>
        <ShowroomLinks showroom={showroom} />
      </div>

      {offers.length > 0 ? (
        <>
          <p className="eyebrow mt-6">{t('showrooms.offerCount', { count: offers.length })}</p>
          <ul className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <li key={offer.id} className="flex">
                <OfferCard offer={offer} headingLevel="h3" />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-6 text-ink-muted">{t('showrooms.noOffers')}</p>
      )}
    </section>
  );
}
