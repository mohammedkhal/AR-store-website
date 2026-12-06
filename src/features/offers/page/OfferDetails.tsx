import { BadgeCheck, Check, Clock, ExternalLink, MapPin, Minus, Ruler } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Picture } from '@/components/ui/Picture';
import { Sheet } from '@/components/ui/Sheet';
import type { Offer, Showroom } from '@/data/schema';
import { useLocale, useT } from '@/i18n/locale-context';
import { pickText, textOf } from '@/i18n/localized';
import { formatDate, formatNumber, formatPrice } from '@/lib/format';
import { track } from '@/lib/analytics';
import { shouldShowOldPrice, totalCost } from '../offer.logic';
import { ZoomableImage } from './ZoomableImage';

/** A titled block on the offer page. */
export function DetailCard({
  id,
  title,
  icon,
  children,
}: {
  id: string;
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="card p-5 md:p-6">
      <h2
        id={`${id}-title`}
        className="flex items-center gap-2 font-display text-xl font-semibold text-primary"
      >
        {icon}
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** The old-price proof, openable full size. Rendered only when the old price may be shown. */
export function PriceProof({ offer, title }: { offer: Offer; title: string }) {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  if (!shouldShowOldPrice(offer)) return null;

  const alt = t('offer.proofImageAlt', { title });
  const source = offer.priceProofSource ? pickText(offer.priceProofSource, locale) : null;

  return (
    <DetailCard
      id="proof"
      title={t('offer.proofTitle')}
      icon={<BadgeCheck className="h-5 w-5" aria-hidden="true" />}
    >
      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            track('open_price_proof', { offer_id: offer.id });
          }}
          className="w-28 shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-line bg-white"
          aria-label={`${t('offer.openPhoto')}: ${alt}`}
        >
          <Picture src={offer.priceProofImage} alt="" sizes="112px" imgClassName="w-full" />
        </button>
        <div className="space-y-1.5 text-sm">
          <p className="font-display text-lg font-semibold">
            <span className="sr-only">{t('offer.wasLabel')}: </span>
            <s>{formatPrice(offer.priceBefore, locale)}</s>
          </p>
          {offer.priceProofDate && (
            <p className="text-ink-muted">
              {t('offer.proofDate', { date: formatDate(offer.priceProofDate, locale) })}
            </p>
          )}
          {source && (
            <p lang={source.lang} className="text-ink-muted">
              {t('offer.proofSource', { source: source.text })}
            </p>
          )}
          {offer.instagramConfirmUrl && (
            <p>
              <a
                href={offer.instagramConfirmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="link inline-flex items-center gap-1"
              >
                {t('offer.showroomConfirm')}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </p>
          )}
        </div>
      </div>

      {open && (
        <Sheet
          title={t('offer.proofTitle')}
          onClose={() => {
            setOpen(false);
            setZoom(1);
          }}
        >
          {(close) => (
            <div className="overflow-hidden rounded-md border border-line bg-white">
              <ZoomableImage
                zoom={zoom}
                onZoomChange={setZoom}
                onSwipe={(direction) => direction === 'down' && close()}
              >
                <Picture
                  src={offer.priceProofImage}
                  alt={alt}
                  sizes="512px"
                  imgClassName="w-full"
                />
              </ZoomableImage>
            </div>
          )}
        </Sheet>
      )}
    </DetailCard>
  );
}

/** Every amount the buyer pays, added up. */
export function PriceTable({ offer }: { offer: Offer }) {
  const t = useT();
  const locale = useLocale();
  const amount = (value: number) => (value === 0 ? t('common.free') : formatPrice(value, locale));
  const rows = [
    { label: t('offer.rowPrice'), value: formatPrice(offer.priceNow, locale) },
    { label: t('offer.rowDelivery'), value: amount(offer.deliveryCost) },
    { label: t('offer.rowAssembly'), value: amount(offer.assemblyCost) },
  ];

  return (
    <DetailCard id="price" title={t('offer.priceTitle')}>
      <table className="w-full text-start">
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-line/70">
              <th scope="row" className="py-2.5 text-start font-normal text-ink-muted">
                {row.label}
              </th>
              <td className="py-2.5 text-end font-semibold">{row.value}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" className="pt-3 text-start font-semibold">
              {t('offer.rowTotal')}
            </th>
            <td className="pt-3 text-end font-display text-xl font-bold text-primary">
              {formatPrice(totalCost(offer), locale)}
            </td>
          </tr>
        </tbody>
      </table>
    </DetailCard>
  );
}

/** The banks' plans, as listed by the showroom. */
export function InstallmentsTable({ offer, children }: { offer: Offer; children?: ReactNode }) {
  const t = useT();
  const locale = useLocale();
  const finance = offer.financeOptions ? pickText(offer.financeOptions, locale) : null;

  return (
    <DetailCard id="installments" title={t('offer.installmentsTitle')}>
      {offer.installments.length === 0 ? (
        <p className="text-ink-muted">{t('offer.noInstallments')}</p>
      ) : (
        // Fits a phone's width without scrolling sideways; long bank names wrap.
        <div className="-mx-1">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-ink-muted">
                <th scope="col" className="px-1 pb-2 text-start font-semibold">
                  {t('offer.colBank')}
                </th>
                <th scope="col" className="px-1 pb-2 text-start font-semibold">
                  {t('offer.colMonths')}
                </th>
                <th scope="col" className="px-1 pb-2 text-start font-semibold">
                  {t('offer.colMonthly')}
                </th>
                <th scope="col" className="px-1 pb-2 text-start font-semibold">
                  {t('offer.colInterestFree')}
                </th>
              </tr>
            </thead>
            <tbody>
              {offer.installments.map((plan) => {
                const bank = pickText(plan.bank, locale);
                return (
                  <tr key={`${bank.text}-${plan.months}`} className="border-b border-line/60">
                    <td lang={bank.lang} className="px-1 py-2.5 font-medium">
                      {bank.text}
                    </td>
                    <td className="px-1 py-2.5">{formatNumber(plan.months, locale)}</td>
                    <td className="px-1 py-2.5 font-semibold">
                      {formatPrice(plan.monthly, locale)}
                    </td>
                    <td className="px-1 py-2.5">
                      {plan.interestFree ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-primary">
                          <Check className="h-4 w-4" aria-hidden="true" />
                          {t('common.yes')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-ink-muted">
                          <Minus className="h-4 w-4" aria-hidden="true" />
                          {t('common.no')}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {finance && (
        <div className="mt-4 rounded-md bg-bg-deep/60 p-4 text-sm">
          <p className="font-semibold">{t('offer.financeTitle')}</p>
          <p lang={finance.lang} className="mt-1 text-ink-muted">
            {finance.text}
          </p>
        </div>
      )}
      {children}
    </DetailCard>
  );
}

/** Width, depth and height, the numbers a buyer measures the room against. */
export function DimensionsBlock({ offer, children }: { offer: Offer; children?: ReactNode }) {
  const t = useT();
  const locale = useLocale();
  const { w, d, h } = offer.dimensionsCm;
  const items = [
    { label: t('offer.width'), value: w },
    { label: t('offer.depth'), value: d },
    { label: t('offer.height'), value: h },
  ];

  return (
    <DetailCard
      id="dimensions"
      title={t('offer.dimensions')}
      icon={<Ruler className="h-5 w-5" aria-hidden="true" />}
    >
      <dl className="grid grid-cols-3 gap-2 text-center">
        {items.map((item) => (
          <div key={item.label} className="rounded-md bg-bg-deep/60 px-2 py-3">
            <dt className="text-xs font-semibold text-ink-muted">{item.label}</dt>
            <dd className="mt-1 font-display text-xl font-bold text-primary">
              {formatNumber(item.value, locale)}
              <span className="ms-1 text-sm font-medium text-ink-muted">{t('common.cm')}</span>
            </dd>
          </div>
        ))}
      </dl>
      {children}
    </DetailCard>
  );
}

export function ShowroomBlock({ showroom }: { showroom: Showroom }) {
  const t = useT();
  const locale = useLocale();
  const name = pickText(showroom.name, locale);
  const address = pickText(showroom.address, locale);

  return (
    <DetailCard
      id="showroom"
      title={t('offer.showroomTitle')}
      icon={<MapPin className="h-5 w-5" aria-hidden="true" />}
    >
      <p lang={name.lang} className="font-display text-lg font-semibold">
        {name.text}
        {showroom.isDemo && (
          <span className="ms-2 rounded-full bg-ink/80 px-2 py-0.5 align-middle text-[11px] font-semibold text-white">
            {t('offer.demo')}
          </span>
        )}
      </p>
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
      <div className="mt-4 flex flex-wrap gap-2">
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
    </DetailCard>
  );
}

export function TermsBlock({ offer }: { offer: Offer }) {
  const t = useT();
  const locale = useLocale();
  const warranty = pickText(offer.warranty, locale);
  const returns = pickText(offer.returnPolicy, locale);

  return (
    <DetailCard id="terms" title={t('offer.termsTitle')}>
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="font-semibold">{t('offer.rowDelivery')}</dt>
          <dd className="mt-0.5 text-ink-muted">
            {t('offer.deliveryDays', { count: offer.deliveryDays })}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">{t('offer.warranty')}</dt>
          <dd lang={warranty.lang} className="mt-0.5 text-ink-muted">
            {warranty.text}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">{t('offer.returns')}</dt>
          <dd lang={returns.lang} className="mt-0.5 text-ink-muted">
            {returns.text}
          </dd>
        </div>
      </dl>
    </DetailCard>
  );
}
