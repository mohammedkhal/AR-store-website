import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createTranslator, type Translator } from './translate';
import type { Locale } from './locales';

const LocaleContext = createContext<Locale | null>(null);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  const locale = useContext(LocaleContext);
  if (!locale) throw new Error('useLocale must be used inside <LocaleProvider>');
  return locale;
}

export function useT(): Translator {
  const locale = useLocale();
  return useMemo(() => createTranslator(locale), [locale]);
}

/** Builds a path in the current language: `href('/search')` → `/ar/search`. */
export function useLocalizedHref(): (path: string) => string {
  const locale = useLocale();
  return useMemo(() => (path: string) => `/${locale}${path === '/' ? '' : path}`, [locale]);
}
