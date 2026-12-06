import { routeLocale } from '@/app/route-locale';
import { pageMeta } from '@/app/seo';
import { PriceCheckSection, PromiseSection, StepsSection } from '@/features/trust/TrustSections';
import { useT } from '@/i18n/locale-context';
import { translate } from '@/i18n/translate';
import type { Route } from './+types/how-it-works';

export const meta = ({ params }: Route.MetaArgs) => {
  const locale = routeLocale(params.lang);
  return pageMeta({
    locale,
    path: '/how-it-works',
    title: translate(locale, 'meta.howTitle'),
    description: translate(locale, 'meta.howDescription'),
  });
};

export default function HowItWorks() {
  const t = useT();

  return (
    <>
      <StepsSection headingLevel="h1" />
      <p className="page-wrap -mt-6 max-w-prose pb-4 text-ink-muted">{t('how.intro')}</p>
      <PriceCheckSection />
      <PromiseSection />
    </>
  );
}
