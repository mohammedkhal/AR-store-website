import { routeLocale } from '@/app/route-locale';
import { pageMeta } from '@/app/seo';
import { ShowroomsPage } from '@/features/showrooms/ShowroomsPage';
import { translate } from '@/i18n/translate';
import type { Route } from './+types/showrooms';

export const meta = ({ params }: Route.MetaArgs) => {
  const locale = routeLocale(params.lang);
  return pageMeta({
    locale,
    path: '/showrooms',
    title: translate(locale, 'meta.showroomsTitle'),
    description: translate(locale, 'meta.showroomsDescription'),
  });
};

export default function Showrooms() {
  return <ShowroomsPage />;
}
