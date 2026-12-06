import { Link } from 'react-router';
import { Picture } from '@/components/ui/Picture';
import { Sheet } from '@/components/ui/Sheet';
import type { Offer } from '@/data/schema';
import { deliveryLine, endsOnLine } from '@/features/offers/offer-format';
import { lowestMonthlyPlan } from '@/features/offers/offer.logic';
import { getShowroom } from '@/features/offers/offers.repository';
import { useLocale, useLocalizedHref, useT } from '@/i18n/locale-context';
import { pickText, textOf } from '@/i18n/localized';
import type { MessageKey } from '@/i18n/translate';
import { formatPrice, joinParts } from '@/lib/format';

type Row = {
  label: MessageKey;
  value: (offer: Offer) => string;
  /** Lower is better: the best value in the row is set in bold. */
  rank?: (offer: Offer) => number;
};

/** Two or three offers side by side, on the points a family weighs: cost, size and where. */
export function CompareSheet({ offers, onClose }: { offers: Offer[]; onClose: () => void }) {
  const t = useT();
  const locale = useLocale();
  const href = useLocalizedHref();

  const rows: Row[] = [
    {
      label: 'list.rowPrice',
      value: (offer) => formatPrice(offer.priceNow, locale),
      rank: (offer) => offer.priceNow,
    },
    {
      label: 'list.rowMonthly',
      value: (offer) => {
        const plan = lowestMonthlyPlan(offer);
        return plan
          ? t('list.monthlyValue', { amount: formatPrice(plan.monthly, locale) })
          : t('offer.noInstallments');
      },
      rank: (offer) => lowestMonthlyPlan(offer)?.monthly ?? Infinity,
    },
    {
      label: 'list.rowDelivery',
      value: (offer) => deliveryLine(offer, locale, t),
      rank: (offer) => offer.deliveryCost,
    },
    {
      label: 'list.rowSize',
      value: ({ dimensionsCm: { w, d, h } }) => t('offer.dimensionsValue', { w, d, h }),
    },
    {
      label: 'list.rowShowroom',
      value: (offer) => {
        const showroom = getShowroom(offer.showroomId);
        return joinParts([textOf(showroom.name, locale), textOf(showroom.area, locale)], locale);
      },
    },
    { label: 'list.rowEnds', value: (offer) => endsOnLine(offer, locale, t) },
  ];

  const isBest = (row: Row, offer: Offer) => {
    if (!row.rank) return false;
    const values = offers.map(row.rank);
    const best = Math.min(...values);
    // Only worth marking when the offers actually differ.
    return Number.isFinite(best) && new Set(values).size > 1 && row.rank(offer) === best;
  };

  return (
    <Sheet title={t('list.compareTitle')} onClose={onClose} size="lg">
      <div className="-mx-5 overflow-x-auto px-5 md:-mx-7 md:px-7">
        <table className="w-full min-w-[20rem] table-fixed border-collapse text-sm">
          <colgroup>
            <col className="w-[5.5rem] md:w-36" />
            {offers.map((offer) => (
              <col key={offer.id} />
            ))}
          </colgroup>
          <thead>
            <tr>
              <td />
              {offers.map((offer) => {
                const title = pickText(offer.title, locale);
                const cover = offer.images[0];
                return (
                  <th key={offer.id} scope="col" className="px-1.5 pb-3 text-start align-top">
                    {cover && (
                      <Picture
                        src={cover.src}
                        alt=""
                        sizes="160px"
                        imgClassName="aspect-[4/3] w-full rounded-md bg-white object-cover"
                      />
                    )}
                    <Link
                      to={href(`/offer/${offer.id}`)}
                      lang={title.lang}
                      className="link mt-2 line-clamp-3 font-display text-[15px] leading-snug"
                    >
                      {title.text}
                    </Link>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label} className="border-t border-line/70">
                <th
                  scope="row"
                  className="py-3 pe-2 text-start align-top font-semibold text-ink-muted"
                >
                  {t(row.label)}
                </th>
                {offers.map((offer) => (
                  <td
                    key={offer.id}
                    className={`px-1.5 py-3 align-top ${isBest(row, offer) ? 'font-bold text-primary' : ''}`}
                  >
                    {row.value(offer)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Sheet>
  );
}
