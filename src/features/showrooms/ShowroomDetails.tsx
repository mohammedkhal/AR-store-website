import { Clock, ExternalLink, MapPin } from 'lucide-react';
import type { Showroom } from '@/data/schema';
import { useLocale, useT } from '@/i18n/locale-context';
import { pickText, textOf } from '@/i18n/localized';

/** «معرض تجريبي» beside a showroom that is only an example. */
export function DemoBadge() {
  const t = useT();
  return (
    <span className="ms-2 inline-block rounded-full bg-ink/80 px-2 py-0.5 align-middle text-[11px] font-semibold text-white">
      {t('showrooms.demo')}
    </span>
  );
}

/** The showroom's address (street and district only) and its opening hours. */
export function ShowroomFacts({ showroom }: { showroom: Showroom }) {
  const t = useT();
  const locale = useLocale();
  const address = pickText(showroom.address, locale);

  return (
    <>
      <p lang={address.lang} className="mt-1 text-ink-muted">
        {address.text}
      </p>
      <p className="mt-3 flex items-start gap-2 text-sm">
        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span>
          <span className="font-semibold">{t('offer.hours')}: </span>
          {textOf(showroom.hours, locale)}
        </span>
      </p>
    </>
  );
}

/** Directions, and the showroom's own Instagram when it has one. */
export function ShowroomLinks({ showroom }: { showroom: Showroom }) {
  const t = useT();

  return (
    <div className="flex flex-wrap gap-2">
      <a href={showroom.mapUrl} target="_blank" rel="noopener noreferrer" className="btn-quiet">
        <MapPin className="h-4 w-4" aria-hidden="true" />
        {t('offer.openMap')}
      </a>
      {showroom.instagramUrl && (
        <a
          href={showroom.instagramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-quiet"
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          {t('footer.instagram')}
        </a>
      )}
    </div>
  );
}
