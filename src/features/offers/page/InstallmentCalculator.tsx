import { BadgeCheck, Info } from 'lucide-react';
import { useId, useState } from 'react';
import type { Offer } from '@/data/schema';
import { useLocale, useT } from '@/i18n/locale-context';
import { textOf } from '@/i18n/localized';
import { track } from '@/lib/analytics';
import { formatPrice } from '@/lib/format';
import { lowestMonthlyPlan, planTotal } from '../offer.logic';

/**
 * Pick a bank and a term from the offer's own plans and see the monthly amount and the total.
 * It shows only the plans in the data; it never works out a rate we were not given.
 */
export function InstallmentCalculator({ offer }: { offer: Offer }) {
  const t = useT();
  const locale = useLocale();
  const selectId = useId();
  const plans = offer.installments;
  const [index, setIndex] = useState(() => {
    const lowest = lowestMonthlyPlan(offer);
    return lowest ? plans.indexOf(lowest) : 0;
  });
  const [used, setUsed] = useState(false);
  const plan = plans[index];
  if (!plan) return null;

  return (
    <div className="mt-5 border-t border-line/70 pt-5">
      <h3 className="font-display text-lg font-semibold text-primary">{t('calculator.title')}</h3>
      <label htmlFor={selectId} className="field-label mt-3">
        {t('calculator.plan')}
      </label>
      <select
        id={selectId}
        value={index}
        onChange={(event) => {
          setIndex(Number(event.target.value));
          if (!used) {
            setUsed(true);
            track('open_calculator', { offer_id: offer.id });
          }
        }}
        className="field"
      >
        {plans.map((option, i) => (
          <option key={i} value={i}>
            {t('calculator.planOption', {
              bank: textOf(option.bank, locale),
              months: option.months,
            })}
          </option>
        ))}
      </select>

      <dl className="mt-4 grid grid-cols-2 gap-3" aria-live="polite">
        <div className="rounded-md bg-bg-deep/60 p-3">
          <dt className="text-xs font-semibold text-ink-muted">{t('calculator.monthly')}</dt>
          <dd className="mt-1 font-display text-2xl font-bold text-primary">
            {formatPrice(plan.monthly, locale)}
          </dd>
        </div>
        <div className="rounded-md bg-bg-deep/60 p-3">
          <dt className="text-xs font-semibold text-ink-muted">{t('calculator.total')}</dt>
          <dd className="mt-1 font-display text-2xl font-bold text-ink">
            {formatPrice(planTotal(plan), locale)}
          </dd>
        </div>
      </dl>

      <p
        className={`mt-3 flex items-start gap-2 text-sm font-semibold ${plan.interestFree ? 'text-primary' : 'text-ink'}`}
      >
        {plan.interestFree ? (
          <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        {plan.interestFree ? t('calculator.interestFree') : t('calculator.withInterest')}
      </p>
      <p className="mt-2 text-xs text-ink-muted">{t('calculator.note')}</p>
    </div>
  );
}
