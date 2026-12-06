import { describe, expect, it } from 'vitest';
import type { Offer } from '@/data/schema';
import {
  isOfferActive,
  lowestMonthlyPlan,
  planTotal,
  reservationHeldUntil,
  savingAmount,
  shouldShowOldPrice,
  totalCost,
} from './offer.logic';

const bank = { ar: 'بنك' };

function makeOffer(overrides: Partial<Offer> = {}): Offer {
  return {
    id: 'test',
    showroomId: 'room',
    category: 'sofa',
    tags: [],
    title: { ar: 'كنبة' },
    description: { ar: 'وصف' },
    priceNow: 249,
    installments: [],
    deliveryCost: 10,
    assemblyCost: 5,
    deliveryDays: 3,
    warranty: { ar: 'سنة' },
    returnPolicy: { ar: '3 أيام' },
    offerStartsAt: '2026-12-06',
    offerEndsAt: '2027-01-31',
    dimensionsCm: { w: 200, d: 90, h: 80 },
    glb: '/media/models/x.glb',
    images: [{ src: '/media/x' }],
    isDemo: true,
    ...overrides,
  };
}

describe('shouldShowOldPrice', () => {
  it('needs both a higher old price and a proof image', () => {
    expect(shouldShowOldPrice(makeOffer({ priceBefore: 349 }))).toBe(false);
    expect(
      shouldShowOldPrice(makeOffer({ priceBefore: 349, priceProofImage: '/media/p.svg' })),
    ).toBe(true);
    expect(
      shouldShowOldPrice(makeOffer({ priceBefore: 200, priceProofImage: '/media/p.svg' })),
    ).toBe(false);
  });

  it('drives the saving amount', () => {
    expect(savingAmount(makeOffer({ priceBefore: 349, priceProofImage: '/media/p.svg' }))).toBe(
      100,
    );
    expect(savingAmount(makeOffer({ priceBefore: 349 }))).toBeNull();
  });
});

describe('isOfferActive', () => {
  const offer = makeOffer();

  it('runs from 00:00 on the start day to 23:59 on the end day, Amman time', () => {
    expect(isOfferActive(offer, new Date('2026-12-05T20:59:59Z'))).toBe(false);
    expect(isOfferActive(offer, new Date('2026-12-05T21:00:00Z'))).toBe(true);
    expect(isOfferActive(offer, new Date('2027-01-31T20:59:59Z'))).toBe(true);
    expect(isOfferActive(offer, new Date('2027-01-31T21:00:00Z'))).toBe(false);
  });
});

describe('installments', () => {
  it('picks the lowest monthly plan, interest-free first on a tie', () => {
    const offer = makeOffer({
      installments: [
        { bank, months: 12, monthly: 20, interestFree: false },
        { bank, months: 12, monthly: 20, interestFree: true },
        { bank, months: 6, monthly: 41.5, interestFree: true },
      ],
    });
    expect(lowestMonthlyPlan(offer)).toMatchObject({ monthly: 20, interestFree: true });
    expect(lowestMonthlyPlan(makeOffer())).toBeUndefined();
  });

  it('totals a plan without floating-point noise', () => {
    expect(planTotal({ bank, months: 12, monthly: 20.75, interestFree: true })).toBe(249);
  });
});

describe('costs and holds', () => {
  it('adds delivery and assembly to the total', () => {
    expect(totalCost(makeOffer())).toBe(264);
  });

  it('holds the price for 7 days', () => {
    expect(reservationHeldUntil(new Date('2026-12-06T10:00:00Z')).toISOString()).toBe(
      '2026-12-13T10:00:00.000Z',
    );
  });
});
