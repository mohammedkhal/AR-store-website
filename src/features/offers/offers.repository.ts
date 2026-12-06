import offersJson from '@/data/offers.json';
import type { Offer, Showroom } from '@/data/schema';
import showroomsJson from '@/data/showrooms.json';

// Typed by assertion, not parsed at runtime: src/data/data.test.ts validates both files
// against the schema before every build, which keeps the validator out of the bundle.
const offers = offersJson as Offer[];
const showrooms = showroomsJson as Showroom[];

const offersById = new Map(offers.map((offer) => [offer.id, offer]));
const showroomsById = new Map(showrooms.map((showroom) => [showroom.id, showroom]));

export function getOffers(): readonly Offer[] {
  return offers;
}

export function getOfferById(id: string): Offer | undefined {
  return offersById.get(id);
}

export function getShowrooms(): readonly Showroom[] {
  return showrooms;
}

export function getShowroom(id: string): Showroom {
  const showroom = showroomsById.get(id);
  if (!showroom) throw new Error(`Unknown showroom "${id}"`);
  return showroom;
}
