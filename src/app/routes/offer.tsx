import { Link } from 'react-router';
import { routeLocale } from '@/app/route-locale';
import { pageMeta } from '@/app/seo';
import { shareImageOf } from '@/components/ui/Picture';
import { OfferView } from '@/features/offers/page/OfferView';
import { getOfferById, getShowroom } from '@/features/offers/offers.repository';
import { useLocalizedHref, useT } from '@/i18n/locale-context';
import { textOf } from '@/i18n/localized';
import { translate } from '@/i18n/translate';
import { formatPrice } from '@/lib/format';
import type { Route } from './+types/offer';

export const meta = ({ params }: Route.MetaArgs) => {
  const locale = routeLocale(params.lang);
  const offer = getOfferById(params.id);
  if (!offer) {
    return [
      { title: translate(locale, 'meta.notFoundTitle') },
      { name: 'robots', content: 'noindex' },
    ];
  }
  const showroom = getShowroom(offer.showroomId);
  const title = textOf(offer.title, locale);
  const cover = offer.images[0];

  return pageMeta({
    locale,
    path: `/offer/${offer.id}`,
    title: translate(locale, 'meta.offerTitle', {
      title,
      price: formatPrice(offer.priceNow, locale),
    }),
    description: translate(locale, 'meta.offerDescription', {
      showroom: textOf(showroom.name, locale),
      area: textOf(showroom.area, locale),
    }),
    image: cover ? shareImageOf(cover.src) : undefined,
    imageAlt: title,
    type: 'product',
  });
};

export default function OfferPage({ params }: Route.ComponentProps) {
  const offer = getOfferById(params.id);
  // Keyed by id so moving between offers starts fresh (tab, sheet, gallery position).
  return offer ? <OfferView key={offer.id} offer={offer} /> : <OfferNotFound />;
}

function OfferNotFound() {
  const t = useT();
  const href = useLocalizedHref();
  return (
    <div className="page-wrap py-20 text-center">
      <h1 className="section-title">{t('offer.notFound')}</h1>
      <Link to={`${href('/')}#offers`} className="btn-primary mt-6">
        {t('offer.backToOffers')}
      </Link>
    </div>
  );
}
