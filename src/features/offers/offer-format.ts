import type { Offer } from '@/data/schema';
import { INTL_LOCALE, type Locale } from '@/i18n/locales';
import { textOf } from '@/i18n/localized';
import type { Translator } from '@/i18n/translate';
import { formatDate, formatPrice } from '@/lib/format';
import { lowestMonthlyPlan } from './offer.logic';

/** Display strings shared by the offer card, the offer page and the comparison table. */

/** «أو 11.5 دينار شهرياً», or null when the offer lists no installments. */
export function monthlyLine(offer: Offer, locale: Locale, t: Translator): string | null {
  const plan = lowestMonthlyPlan(offer);
  return plan ? t('offer.monthly', { amount: formatPrice(plan.monthly, locale) }) : null;
}

/** «البنك أ والبنك ب»: every bank that offers a plan, once each. */
export function bankList(offer: Offer, locale: Locale): string {
  const banks = [...new Set(offer.installments.map((plan) => textOf(plan.bank, locale)))];
  return new Intl.ListFormat(INTL_LOCALE[locale], { type: 'conjunction' }).format(banks);
}

export function deliveryLine(offer: Offer, locale: Locale, t: Translator): string {
  return offer.deliveryCost === 0
    ? t('offer.deliveryFree')
    : t('offer.delivery', { amount: formatPrice(offer.deliveryCost, locale) });
}

export function endsOnLine(offer: Offer, locale: Locale, t: Translator): string {
  return t('offer.endsOn', { date: formatDate(offer.offerEndsAt, locale) });
}
