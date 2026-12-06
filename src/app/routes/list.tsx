import { routeLocale } from '@/app/route-locale';
import { pageMeta } from '@/app/seo';
import { ListPage } from '@/features/list/ListPage';
import { translate } from '@/i18n/translate';
import type { Route } from './+types/list';

export const meta = ({ params }: Route.MetaArgs) => {
  const locale = routeLocale(params.lang);
  return [
    ...pageMeta({
      locale,
      path: '/list',
      title: translate(locale, 'meta.listTitle'),
      description: translate(locale, 'meta.listDescription'),
    }),
    // Each visitor's list is their own; there is nothing here for a search engine.
    { name: 'robots', content: 'noindex, follow' },
  ];
};

export default function List() {
  return <ListPage />;
}
