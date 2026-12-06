// `npm run validate:data` runs this file before every build. If it fails, the build fails,
// so a broken offer (an old price without proof, a missing model) can never go live.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_MODEL_BYTES, MODEL_SIZE_TOLERANCE_CM } from '@/lib/rules';
import { modelSize, readGlbJson } from './glb-size';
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

    // «بالحجم الحقيقي»: AR places the model as it is, so it must be the size the page states,
    // with its front (glTF's +z) facing the viewer, so width runs side to side.
    it('has a model the size the offer states', () => {
      const size = modelSize(readGlbJson(readFileSync(publicFile(offer.glb))));
      const modelCm = { w: size.x * 100, h: size.y * 100, d: size.z * 100 };
      for (const axis of ['w', 'd', 'h'] as const) {
        const message = `${axis}: model ${modelCm[axis].toFixed(1)} cm, offer ${offer.dimensionsCm[axis]} cm`;
        expect(Math.abs(modelCm[axis] - offer.dimensionsCm[axis]), message).toBeLessThanOrEqual(
          MODEL_SIZE_TOLERANCE_CM,
        );
      }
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
