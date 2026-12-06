import { Link, useLocation } from 'react-router';
import { LogoMark } from '@/components/ui/Logo';
import { localeFromPathname } from '@/i18n/locales';
import { translate } from '@/i18n/translate';

/**
 * Used by the root error boundary and the catch-all route, so it can't rely on the locale
 * layout: it reads the language from the URL itself.
 */
export function ErrorPage({ kind }: { kind: 'not-found' | 'error' }) {
  const locale = localeFromPathname(useLocation().pathname);
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);
  const title = kind === 'not-found' ? t('notFound.title') : t('error.title');

  return (
    <main className="page-wrap flex min-h-dvh flex-col items-start justify-center gap-5 py-16">
      <title>{kind === 'not-found' ? t('meta.notFoundTitle') : title}</title>
      <LogoMark className="h-12 w-12" />
      <h1 className="font-display text-title font-semibold text-primary">{title}</h1>
      <p className="max-w-md text-ink-muted">
        {kind === 'not-found' ? t('notFound.body') : t('error.body')}
      </p>
      {kind === 'not-found' ? (
        <Link to={`/${locale}`} className="btn-primary">
          {t('notFound.cta')}
        </Link>
      ) : (
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
          {t('error.reload')}
        </button>
      )}
    </main>
  );
}
