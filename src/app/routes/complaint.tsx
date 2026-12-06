import { routeLocale } from '@/app/route-locale';
import { pageMeta } from '@/app/seo';
import { WhatsAppButton } from '@/components/ui/WhatsAppButton';
import { useT } from '@/i18n/locale-context';
import { translate } from '@/i18n/translate';
import type { Route } from './+types/complaint';

export const meta = ({ params }: Route.MetaArgs) => {
  const locale = routeLocale(params.lang);
  return pageMeta({
    locale,
    path: '/complaint',
    title: translate(locale, 'meta.complaintTitle'),
    description: translate(locale, 'meta.complaintDescription'),
  });
};

export default function Complaint() {
  const t = useT();
  const steps = [t('complaint.step1'), t('complaint.step2'), t('complaint.step3')];

  return (
    <div className="page-wrap max-w-2xl py-12 md:py-16">
      <h1 className="font-display text-title font-semibold text-primary">{t('complaint.title')}</h1>
      <p className="mt-3 text-ink-muted">{t('complaint.intro')}</p>
      <ol className="mt-8 space-y-4">
        {steps.map((step, index) => (
          <li key={step} className="card flex items-start gap-4 p-5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-on">
              {index + 1}
            </span>
            <span className="pt-1.5">{step}</span>
          </li>
        ))}
      </ol>
      <div className="mt-8">
        <WhatsAppButton
          message={t('complaint.message')}
          variant="action"
          className="w-full sm:w-auto"
        >
          {t('complaint.cta')}
        </WhatsAppButton>
      </div>
    </div>
  );
}
