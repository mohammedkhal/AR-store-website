import { routeLocale } from '@/app/route-locale';
import { pageMeta } from '@/app/seo';
import { SearchPage } from '@/features/search/SearchPage';
import { translate } from '@/i18n/translate';
import type { Route } from './+types/search';

export const meta = ({ params }: Route.MetaArgs) => {
  const locale = routeLocale(params.lang);
  return pageMeta({
    locale,
    path: '/search',
    title: translate(locale, 'meta.searchTitle'),
    description: translate(locale, 'meta.searchDescription'),
  });
};

export default function Search() {
  return <SearchPage />;
}
