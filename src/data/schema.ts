import { z } from 'zod';
import { MIN_OFFER_DAYS } from '@/lib/rules';

export const CATEGORIES = ['sofa', 'chair', 'table', 'bed', 'storage', 'decor', 'rug'] as const;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'lowercase-kebab-case id');
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');
const mediaPath = z.string().regex(/^\/media\/[\w\-/.]+$/, 'a path under /media/');
const money = z.number().positive();

/** Arabic is required; English is optional and falls back to Arabic. */
export const localizedTextSchema = z.object({
  ar: z.string().trim().min(1),
  en: z.string().trim().min(1).optional(),
});

const imageSchema = z.object({
  /** Base path without size or extension (see images.generated.json), or a .svg file. */
  src: mediaPath,
  alt: localizedTextSchema.optional(),
});

const installmentSchema = z.object({
  bank: localizedTextSchema,
  months: z.number().int().positive(),
  monthly: money,
  interestFree: z.boolean(),
});

const hotspotSchema = z.object({
  id: slug,
  /** model-viewer `data-position`, metres: "x y z". */
  position: z.string().regex(/^-?[\d.]+m? -?[\d.]+m? -?[\d.]+m?$/),
  /** model-viewer `data-normal`: "x y z". */
  normal: z.string().regex(/^-?[\d.]+m? -?[\d.]+m? -?[\d.]+m?$/),
  label: localizedTextSchema,
  note: localizedTextSchema.optional(),
});

const variantSchema = z.object({
  /** The glTF KHR_materials_variants name inside the model. */
  materialVariant: z.string().min(1),
  name: localizedTextSchema,
});

export const showroomSchema = z.object({
  id: slug,
  name: localizedTextSchema,
  area: localizedTextSchema,
  areaId: slug,
  address: localizedTextSchema,
  mapUrl: z.url(),
  hours: localizedTextSchema,
  instagramUrl: z.url().optional(),
  isDemo: z.boolean(),
});

export const offerSchema = z
  .object({
    id: slug,
    showroomId: slug,
    category: z.enum(CATEGORIES),
    tags: z.array(z.string().min(1)),
    title: localizedTextSchema,
    description: localizedTextSchema,
    priceNow: money,
    priceBefore: money.optional(),
    priceProofImage: mediaPath.optional(),
    priceProofDate: isoDay.optional(),
    priceProofSource: localizedTextSchema.optional(),
    installments: z.array(installmentSchema),
    financeOptions: localizedTextSchema.optional(),
    deliveryCost: z.number().nonnegative(),
    assemblyCost: z.number().nonnegative(),
    deliveryDays: z.number().int().nonnegative(),
    warranty: localizedTextSchema,
    returnPolicy: localizedTextSchema,
    offerStartsAt: isoDay,
    offerEndsAt: isoDay,
    instagramConfirmUrl: z.url().optional(),
    dimensionsCm: z.object({ w: money, d: money, h: money }),
    glb: mediaPath.refine((p) => p.endsWith('.glb'), 'a .glb file'),
    usdz: mediaPath.refine((p) => p.endsWith('.usdz'), 'a .usdz file').optional(),
    images: z.array(imageSchema).min(1),
    videoUrl: z.url().optional(),
    fabricCloseupImage: imageSchema.optional(),
    hotspots: z.array(hotspotSchema).optional(),
    variants: z.array(variantSchema).optional(),
    isDemo: z.boolean(),
  })
  .superRefine((offer, ctx) => {
    const issue = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });

    if (offer.priceBefore !== undefined) {
      if (!offer.priceProofImage) issue('priceProofImage', 'an old price needs a proof image');
      if (!offer.priceProofDate) issue('priceProofDate', 'an old price needs a proof date');
      if (offer.priceBefore <= offer.priceNow) issue('priceBefore', 'must be higher than priceNow');
    }
    if (offer.priceProofImage && offer.priceBefore === undefined) {
      issue('priceBefore', 'a proof image without an old price');
    }

    const days = (Date.parse(offer.offerEndsAt) - Date.parse(offer.offerStartsAt)) / MS_PER_DAY;
    if (days < MIN_OFFER_DAYS) {
      issue('offerEndsAt', `must be at least ${MIN_OFFER_DAYS} days after offerStartsAt`);
    }

    if (!offer.isDemo && !offer.instagramConfirmUrl) {
      issue('instagramConfirmUrl', "a real offer needs the showroom's confirming post");
    }
  });

export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type Category = (typeof CATEGORIES)[number];
export type Showroom = z.infer<typeof showroomSchema>;
export type Offer = z.infer<typeof offerSchema>;
export type OfferImage = z.infer<typeof imageSchema>;
export type Installment = z.infer<typeof installmentSchema>;
export type Hotspot = z.infer<typeof hotspotSchema>;
