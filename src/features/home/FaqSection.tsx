import { ChevronDown } from 'lucide-react';
import { useT } from '@/i18n/locale-context';
import type { MessageKey } from '@/i18n/translate';

const QUESTIONS = [1, 2, 3, 4, 5] as const;

/** Questions buyers ask before trusting a new page, as native disclosure widgets. */
export function FaqSection() {
  const t = useT();

  return (
    <section aria-labelledby="faq-title" className="bg-bg-deep/60 py-14 md:py-20">
      <div className="page-wrap max-w-3xl">
        <h2 id="faq-title" className="section-title">
          {t('home.faqTitle')}
        </h2>
        <div className="mt-6 divide-y divide-line rounded-lg border border-line bg-surface">
          {QUESTIONS.map((n) => (
            <details key={n} className="group/faq">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 font-semibold text-primary [&::-webkit-details-marker]:hidden">
                {t(`home.faq.q${n}` as MessageKey)}
                <ChevronDown
                  className="h-5 w-5 shrink-0 transition-transform duration-base ease-out group-open/faq:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <p className="px-5 pb-5 leading-relaxed text-ink-muted">
                {t(`home.faq.a${n}` as MessageKey)}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
