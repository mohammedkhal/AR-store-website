import { Outlet } from 'react-router';
import { ErrorPage } from '@/app/layout/ErrorPage';
import { SiteShell } from '@/app/layout/SiteShell';
import { LocaleProvider } from '@/i18n/locale-context';
import { isLocale } from '@/i18n/locales';
import type { Route } from './+types/locale-layout';

export default function LocaleLayout({ params }: Route.ComponentProps) {
  // `/:lang` matches any first segment; anything but a known language is a 404.
  if (!isLocale(params.lang)) return <ErrorPage kind="not-found" />;

  return (
    <LocaleProvider locale={params.lang}>
      <SiteShell>
        <Outlet />
      </SiteShell>
    </LocaleProvider>
  );
}
