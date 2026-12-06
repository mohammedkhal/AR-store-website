import { Link } from 'react-router';
import { Logo } from '@/components/ui/Logo';
import { useLocalizedHref, useT } from '@/i18n/locale-context';
import { config, isWhatsAppConfigured } from '@/lib/config';
import { whatsAppLink } from '@/lib/whatsapp';
import { LanguageSwitch } from './LanguageSwitch';

const footerLink =
  'inline-flex min-h-[44px] items-center text-sm font-medium text-primary-on/85 hover:text-primary-on';

export function Footer() {
  const t = useT();
  const href = useLocalizedHref();
  const year = new Date(__BUILD_TIME__).getFullYear();

  return (
    <footer className="mt-auto bg-primary text-primary-on">
      <div className="page-wrap grid gap-8 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm space-y-4">
          <span className="inline-block rounded-lg bg-primary-on/95 p-2 pe-3">
            <Logo name={t('brand.name')} latinName={t('brand.latinName')} />
          </span>
          <p className="text-sm leading-relaxed text-primary-on/85">{t('footer.about')}</p>
        </div>

        <nav aria-label={t('nav.howItWorks')}>
          <ul className="grid gap-0.5">
            <li>
              <Link className={footerLink} to={href('/how-it-works')}>
                {t('nav.howItWorks')}
              </Link>
            </li>
            <li>
              <Link className={footerLink} to={href('/showrooms')}>
                {t('nav.showrooms')}
              </Link>
            </li>
            <li>
              <Link className={footerLink} to={href('/complaint')}>
                {t('nav.complaint')}
              </Link>
            </li>
            <li>
              <Link className={footerLink} to={href('/privacy')}>
                {t('nav.privacy')}
              </Link>
            </li>
            <li>
              <Link className={footerLink} to={href('/list')}>
                {t('nav.myList')}
              </Link>
            </li>
          </ul>
        </nav>

        <ul className="grid content-start gap-0.5">
          {isWhatsAppConfigured() && (
            <li>
              <a
                className={footerLink}
                href={whatsAppLink(config.businessWhatsApp)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('footer.whatsapp')}
              </a>
            </li>
          )}
          {config.instagramUrl && (
            <li>
              <a
                className={footerLink}
                href={config.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('footer.instagram')}
              </a>
            </li>
          )}
          <li>
            <LanguageSwitch className="-ms-3 text-primary-on hover:bg-primary-on/10" />
          </li>
        </ul>
      </div>
      <div className="border-t border-primary-on/15">
        <p className="page-wrap py-4 text-xs text-primary-on/70">
          {t('footer.rights', { year: String(year) })}
        </p>
      </div>
    </footer>
  );
}
