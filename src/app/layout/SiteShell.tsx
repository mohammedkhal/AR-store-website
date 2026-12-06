import type { ReactNode } from 'react';
import { getOffers } from '@/features/offers/offers.repository';
import { useT } from '@/i18n/locale-context';
import { Footer } from './Footer';
import { Header } from './Header';

const hasDemoOffers = getOffers().some((offer) => offer.isDemo);

export function SiteShell({ children }: { children: ReactNode }) {
  const t = useT();

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only z-toast rounded-md bg-primary px-4 py-3 font-semibold text-primary-on focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
      >
        {t('nav.skipToContent')}
      </a>
      <Header />
      {hasDemoOffers && (
        <p className="border-b border-line/60 bg-bg-deep/70 py-2 text-center text-xs font-medium text-ink-muted">
          <span className="page-wrap block">{t('common.demoNotice')}</span>
        </p>
      )}
      <main id="content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer />
    </div>
  );
}
