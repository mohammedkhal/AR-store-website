import { Link } from 'react-router';
import { routeLocale } from '@/app/route-locale';
import { pageMeta } from '@/app/seo';
import { FaqSection } from '@/features/home/FaqSection';
import { HeroSection } from '@/features/home/HeroSection';
import { ShowroomsSection } from '@/features/home/ShowroomsSection';
import { OfferCard } from '@/features/offers/OfferCard';
import { activeOffers } from '@/features/offers/offer.logic';
import { getOffers } from '@/features/offers/offers.repository';
import { PriceCheckSection, PromiseSection, StepsSection } from '@/features/trust/TrustSections';
import { useLocalizedHref, useT } from '@/i18n/locale-context';
import { translate } from '@/i18n/translate';
import { useNow } from '@/lib/use-now';
import type { Route } from './+types/home';

export const meta = ({ params }: Route.MetaArgs) => {
  const locale = routeLocale(params.lang);
  return pageMeta({
    locale,
    path: '',
    title: translate(locale, 'meta.homeTitle'),
    description: translate(locale, 'meta.homeDescription'),
  });
};

export default function Home() {
  return (
    <>
      <HeroSection />
      <OffersSection />
      <StepsSection />
      <PriceCheckSection />
      <PromiseSection />
      <ShowroomsSection />
      <FaqSection />
    </>
  );
}

function OffersSection() {
  const t = useT();
  const href = useLocalizedHref();
  const offers = activeOffers(getOffers(), useNow());

  return (
    <section id="offers" aria-labelledby="offers-title" className="page-wrap py-14 md:py-20">
      <div className="flex items-end justify-between gap-4">
        <h2 id="offers-title" className="section-title">
          {t('home.offersTitle')}
        </h2>
        {offers.length > 0 && (
          <Link to={href('/search')} className="link shrink-0">
            {t('home.viewAll')}
          </Link>
        )}
      </div>
      {offers.length > 0 ? (
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <li key={offer.id} className="reveal flex">
              <OfferCard offer={offer} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-ink-muted">{t('home.offersEmpty')}</p>
      )}
    </section>
  );
}
