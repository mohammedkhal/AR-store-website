import { routeLocale } from '@/app/route-locale';
import { pageMeta } from '@/app/seo';
import { useT } from '@/i18n/locale-context';
import { translate, type MessageKey } from '@/i18n/translate';
import type { Route } from './+types/privacy';

export const meta = ({ params }: Route.MetaArgs) => {
  const locale = routeLocale(params.lang);
  return pageMeta({
    locale,
    path: '/privacy',
    title: translate(locale, 'meta.privacyTitle'),
    description: translate(locale, 'meta.privacyDescription'),
  });
};

const SECTIONS = ['collect', 'why', 'share', 'device', 'analytics', 'delete'] as const;

export default function Privacy() {
  const t = useT();

  return (
    <article className="page-wrap max-w-2xl py-12 md:py-16">
      <h1 className="font-display text-title font-semibold text-primary">{t('privacy.title')}</h1>
      <p className="mt-3 text-lg text-ink-muted">{t('privacy.intro')}</p>
      {SECTIONS.map((section) => (
        <section key={section} className="mt-8">
          <h2 className="font-display text-xl font-semibold text-primary">
            {t(`privacy.${section}Title` as MessageKey)}
          </h2>
          <p className="mt-2 leading-relaxed">{t(`privacy.${section}Body` as MessageKey)}</p>
        </section>
      ))}
      <p className="mt-10 border-t border-line pt-6 text-sm text-ink-muted">
        {t('privacy.lawNote')}
      </p>
    </article>
  );
}
