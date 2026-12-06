import type { Installment, Offer } from '@/data/schema';
import { AMMAN_UTC_OFFSET } from '@/lib/format';
import { RESERVATION_DAYS } from '@/lib/rules';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** The first moment the offer is valid: the start day, 00:00 in Amman. */
export function offerStart(offer: Offer): Date {
  return new Date(`${offer.offerStartsAt}T00:00:00${AMMAN_UTC_OFFSET}`);
}

/** The last moment the offer is valid: the end day, 23:59:59 in Amman. */
export function offerEnd(offer: Offer): Date {
  return new Date(`${offer.offerEndsAt}T23:59:59.999${AMMAN_UTC_OFFSET}`);
}

export function isOfferActive(offer: Offer, now: Date): boolean {
  return offerStart(offer) <= now && now <= offerEnd(offer);
}

export function activeOffers(offers: readonly Offer[], now: Date): Offer[] {
  return offers.filter((offer) => isOfferActive(offer, now));
}

/** The one rule for showing an old price: it must be higher, with proof. */
export function shouldShowOldPrice(
  offer: Offer,
): offer is Offer & { priceBefore: number; priceProofImage: string } {
  return (
    offer.priceBefore !== undefined &&
    offer.priceProofImage !== undefined &&
    offer.priceBefore > offer.priceNow
  );
}

export function savingAmount(offer: Offer): number | null {
  return shouldShowOldPrice(offer) ? offer.priceBefore - offer.priceNow : null;
}

/** The plan with the lowest monthly payment, preferring interest-free plans on a tie. */
export function lowestMonthlyPlan(offer: Offer): Installment | undefined {
  return [...offer.installments].sort(
    (a, b) => a.monthly - b.monthly || Number(b.interestFree) - Number(a.interestFree),
  )[0];
}

export function hasInterestFreePlan(offer: Offer): boolean {
  return offer.installments.some((plan) => plan.interestFree);
}

/** What the buyer pays in total: the piece, delivery and assembly. */
export function totalCost(offer: Offer): number {
  return offer.priceNow + offer.deliveryCost + offer.assemblyCost;
}

/** Total of an installment plan (monthly × months), rounded to fils. */
export function planTotal(plan: Installment): number {
  return Math.round(plan.monthly * plan.months * 1000) / 1000;
}

export function reservationHeldUntil(now: Date): Date {
  return new Date(now.getTime() + RESERVATION_DAYS * MS_PER_DAY);
}
