import { Link, useLocation } from 'react-router';
import { useLocale, useT } from '@/i18n/locale-context';
import { otherLocale, switchLocaleInPath, type Locale } from '@/i18n/locales';
import { track } from '@/lib/analytics';
import { createPersistentStore, STORAGE_KEYS } from '@/lib/persistent-store';

const isLocaleValue = (value: unknown): value is Locale | null =>
  value === null || value === 'ar' || value === 'en';

/** The visitor's explicit language choice. Never guessed from the browser (see README). */
export const savedLocale = createPersistentStore<Locale | null>(
  STORAGE_KEYS.locale,
  null,
  isLocaleValue,
);

export function LanguageSwitch({ className = '' }: { className?: string }) {
  const locale = useLocale();
  const t = useT();
  const { pathname, search } = useLocation();
  const target = otherLocale(locale);

  return (
    <Link
      to={switchLocaleInPath(`${pathname}${search}`, target)}
      lang={target}
      hrefLang={target}
      aria-label={t('nav.switchLanguageLabel')}
      onClick={() => {
        savedLocale.set(target);
        track('switch_language', { to: target });
      }}
      className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-3 text-sm font-semibold text-primary transition-colors duration-fast hover:bg-primary/5 ${className}`}
    >
      {t('nav.switchLanguage')}
    </Link>
  );
}
