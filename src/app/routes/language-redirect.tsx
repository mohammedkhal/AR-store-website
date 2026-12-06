import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { savedLocale } from '@/app/layout/LanguageSwitch';
import { LogoMark } from '@/components/ui/Logo';
import { DEFAULT_LOCALE } from '@/i18n/locales';
import { translate } from '@/i18n/translate';

export const meta = () => [
  { title: translate('ar', 'meta.homeTitle') },
  { name: 'robots', content: 'noindex' },
  { tagName: 'link', rel: 'canonical', href: '/ar' },
];

/**
 * `/` sends the visitor to the language they chose before, otherwise Arabic. The browser
 * language is ignored on purpose: many Jordanian phones are set to English while their
 * owners prefer Arabic. Without JavaScript, the two links below do the job.
 */
export default function LanguageRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    const { search, hash } = window.location;
    navigate(`/${savedLocale.get() ?? DEFAULT_LOCALE}${search}${hash}`, { replace: true });
  }, [navigate]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <LogoMark className="h-14 w-14" />
      <h1 className="sr-only">{translate('ar', 'nav.chooseLanguage')}</h1>
      <div className="flex gap-3">
        <Link to="/ar" lang="ar" className="btn-primary">
          عربي
        </Link>
        <Link to="/en" lang="en" className="btn-quiet">
          English
        </Link>
      </div>
    </main>
  );
}
