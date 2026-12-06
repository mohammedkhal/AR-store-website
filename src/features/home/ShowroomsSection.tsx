import { MapPin } from 'lucide-react';
import { Link } from 'react-router';
import { getShowrooms } from '@/features/offers/offers.repository';
import { useLocale, useLocalizedHref, useT } from '@/i18n/locale-context';
import { pickText, textOf } from '@/i18n/localized';

/** The showrooms taking part, each linking to the search filtered by its area. */
export function ShowroomsSection() {
  const t = useT();
  const locale = useLocale();
  const href = useLocalizedHref();

  return (
    <section aria-labelledby="showrooms-title" className="page-wrap py-14 md:py-20">
      <h2 id="showrooms-title" className="section-title">
        {t('home.showroomsTitle')}
      </h2>
      <p className="mt-2 text-ink-muted">{t('home.showroomsBody')}</p>
      <ul className="mt-6 flex flex-wrap gap-3">
        {getShowrooms().map((showroom) => {
          const name = pickText(showroom.name, locale);
          return (
            <li key={showroom.id}>
              <Link
                to={`${href('/search')}?area=${showroom.areaId}`}
                className="card flex min-h-[56px] items-center gap-3 px-4 py-2 transition-[transform,box-shadow] duration-base ease-out hover:-translate-y-0.5 hover:shadow-lift"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="flex flex-col">
                  <span lang={name.lang} className="font-semibold text-primary">
                    {name.text}
                  </span>
                  <span className="text-sm text-ink-muted">{textOf(showroom.area, locale)}</span>
                </span>
                {showroom.isDemo && (
                  <span className="ms-2 rounded-full bg-ink/80 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {t('offer.demo')}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
