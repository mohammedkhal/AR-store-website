// `npm run validate:data` runs this file before every build. If it fails, the build fails,
// so a broken offer (an old price without proof, a missing model) can never go live.
import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_MODEL_BYTES } from '@/lib/rules';
import imageManifest from './images.generated.json';
import offers from './offers.json';
import { offerSchema, showroomSchema } from './schema';
import showrooms from './showrooms.json';
import synonyms from './search-synonyms.json';

const publicFile = (mediaPath: string) => `public${mediaPath}`;
const hasImage = (src: string) =>
  src.endsWith('.svg') ? existsSync(publicFile(src)) : src in imageManifest;

describe('showrooms.json', () => {
  it.each(showrooms.map((s) => [s.id, s]))('%s matches the schema', (_id, showroom) => {
    expect(() => showroomSchema.parse(showroom)).not.toThrow();
  });

  it('has unique ids', () => {
    const ids = showrooms.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('offers.json', () => {
  const showroomIds = new Set(showrooms.map((s) => s.id));

  it('has unique ids', () => {
    const ids = offers.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  describe.each(offers.map((o) => [o.id, o]))('%s', (_id, raw) => {
    const offer = offerSchema.parse(raw);

    it('belongs to a known showroom', () => {
      expect(showroomIds).toContain(offer.showroomId);
    });

    it('has every image it references', () => {
      const images = [
        ...offer.images,
        ...(offer.fabricCloseupImage ? [offer.fabricCloseupImage] : []),
      ];
      for (const image of images) expect(hasImage(image.src), image.src).toBe(true);
      if (offer.priceProofImage) expect(hasImage(offer.priceProofImage)).toBe(true);
    });

    it(`has a 3D model under ${MAX_MODEL_BYTES / 1024 / 1024} MB`, () => {
      expect(existsSync(publicFile(offer.glb)), offer.glb).toBe(true);
      expect(statSync(publicFile(offer.glb)).size).toBeLessThanOrEqual(MAX_MODEL_BYTES);
      if (offer.usdz) expect(existsSync(publicFile(offer.usdz)), offer.usdz).toBe(true);
    });
  });
});

describe('search-synonyms.json', () => {
  it('is a list of groups of at least two terms', () => {
    for (const group of synonyms) {
      expect(group.length).toBeGreaterThanOrEqual(2);
      for (const term of group) expect(term.trim()).not.toBe('');
    }
  });
});
