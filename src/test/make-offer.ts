import type { Offer, Showroom } from '@/data/schema';

/** A valid offer for tests; override only what the test is about. */
export function makeOffer(overrides: Partial<Offer> = {}): Offer {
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

export function makeShowroom(overrides: Partial<Showroom> = {}): Showroom {
  return {
    id: 'room',
    name: { ar: 'معرض', en: 'Showroom' },
    area: { ar: 'خلدا', en: 'Khalda' },
    areaId: 'khalda',
    address: { ar: 'خلدا، عمّان' },
    mapUrl: 'https://www.google.com/maps/search/?api=1&query=Khalda',
    hours: { ar: 'كل يوم' },
    isDemo: true,
    ...overrides,
  };
}
