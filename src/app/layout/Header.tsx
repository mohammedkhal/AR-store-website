import { Heart, Search } from 'lucide-react';
import { Form, Link } from 'react-router';
import { Logo } from '@/components/ui/Logo';
import { savedOffers } from '@/features/list/saved-offers';
import { useLocalizedHref, useT } from '@/i18n/locale-context';
import { LanguageSwitch } from './LanguageSwitch';

const iconButton =
  'relative inline-flex h-11 w-11 items-center justify-center rounded-full text-primary transition-colors duration-fast hover:bg-primary/5';

export function Header() {
  const t = useT();
  const href = useLocalizedHref();
  const savedCount = savedOffers.useValue().length;

  return (
    <header className="sticky top-0 z-header border-b border-line/60 bg-bg/90 backdrop-blur-md supports-[backdrop-filter]:bg-bg/75">
      <div className="page-wrap flex h-header items-center gap-3">
        {/* Named by the logo's visible text, so voice control users can say what they see. */}
        <Link to={href('/')} className="me-auto rounded-md">
          <Logo name={t('brand.name')} latinName={t('brand.latinName')} />
        </Link>

        <Form
          method="get"
          action={href('/search')}
          role="search"
          className="relative hidden w-72 md:block"
        >
          <label htmlFor="header-search" className="sr-only">
            {t('search.label')}
          </label>
          <Search
            className="pointer-events-none absolute start-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            id="header-search"
            name="q"
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder={t('search.placeholder')}
            className="field min-h-[44px] rounded-full ps-10"
          />
        </Form>

        <nav aria-label={t('nav.home')} className="flex items-center">
          <Link
            to={href('/search')}
            state={{ focusSearch: true }}
            className={`${iconButton} md:hidden`}
            aria-label={t('search.open')}
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </Link>
          <Link to={href('/list')} className={iconButton} aria-label={t('nav.myList')}>
            <Heart className="h-5 w-5" aria-hidden="true" />
            {savedCount > 0 && (
              <span className="absolute end-1 top-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-action px-1 text-[11px] font-bold text-action-on">
                {savedCount}
              </span>
            )}
          </Link>
          <LanguageSwitch />
        </nav>
      </div>
    </header>
  );
}
