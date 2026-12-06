import {
  Armchair,
  BadgeCheck,
  CalendarCheck,
  Camera,
  FileSearch,
  Link2,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router';
import { useLocalizedHref, useT } from '@/i18n/locale-context';

/** The three steps: see it, hold the price, try it and pay in the showroom. */
export function StepsSection({ headingLevel = 'h2' }: { headingLevel?: 'h1' | 'h2' }) {
  const t = useT();
  const Heading = headingLevel;
  const steps = [
    { icon: Camera, title: t('home.step1Title'), body: t('home.step1Body') },
    { icon: CalendarCheck, title: t('home.step2Title'), body: t('home.step2Body') },
    { icon: Armchair, title: t('home.step3Title'), body: t('home.step3Body') },
  ];

  return (
    <section aria-labelledby="steps-title" className="page-wrap py-14 md:py-20">
      <Heading id="steps-title" className="section-title">
        {headingLevel === 'h1' ? t('how.title') : t('home.stepsTitle')}
      </Heading>
      <ol className="mt-8 grid gap-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, body }, index) => (
          <li key={title} className="card flex gap-4 p-5 md:flex-col md:p-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-on">
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-action">{index + 1}</p>
              <h3 className="mt-1 font-display text-lg font-semibold text-primary">{title}</h3>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">{body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** How every discount is checked, beside an example proof card. */
export function PriceCheckSection() {
  const t = useT();
  const points = [
    { icon: FileSearch, text: t('home.proofPoint1') },
    { icon: BadgeCheck, text: t('home.proofPoint2') },
    { icon: Link2, text: t('home.proofPoint3') },
  ];

  return (
    <section aria-labelledby="proof-title" className="bg-bg-deep/60 py-14 md:py-20">
      <div className="page-wrap grid items-center gap-10 md:grid-cols-2">
        <div>
          <h2 id="proof-title" className="section-title">
            {t('home.proofTitle')}
          </h2>
          <p className="mt-3 max-w-prose text-ink-muted">{t('home.proofBody')}</p>
          <ul className="mt-6 space-y-4">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3">
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <figure className="mx-auto w-full max-w-xs">
          <img
            src="/media/offers/sofa/proof-demo.svg"
            alt={t('home.proofExampleLabel')}
            width={800}
            height={1000}
            loading="lazy"
            className="w-full rounded-lg shadow-lift"
          />
        </figure>
      </div>
    </section>
  );
}

/** The 48-hour follow-up promise, with the complaint link. */
export function PromiseSection() {
  const t = useT();
  const href = useLocalizedHref();

  return (
    <section aria-labelledby="promise-title" className="page-wrap py-14 md:py-20">
      <div className="flex flex-col items-start gap-5 rounded-xl bg-primary p-6 text-primary-on md:flex-row md:items-center md:p-10">
        <ShieldCheck className="h-12 w-12 shrink-0 text-primary-on" aria-hidden="true" />
        <div className="flex-1">
          <h2 id="promise-title" className="font-display text-title font-semibold">
            {t('home.promiseTitle')}
          </h2>
          <p className="mt-2 max-w-2xl text-primary-on/90">{t('home.promiseBody')}</p>
        </div>
        <Link to={href('/complaint')} className="btn bg-primary-on text-primary hover:bg-white">
          {t('home.promiseCta')}
        </Link>
      </div>
    </section>
  );
}
