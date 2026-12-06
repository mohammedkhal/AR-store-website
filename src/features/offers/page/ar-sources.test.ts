import { describe, expect, it } from 'vitest';
import { arSources } from './ar-sources';

const text = {
  sizes: 'العرض 52 · العمق 58 · الارتفاع 100 سم',
  title: 'كرسي مكتب منزلي',
  action: 'احجز السعر 7 أيام',
};

/** Reads a URL the way model-viewer does (query) and Quick Look does (fragment). */
const parts = (url: string) => {
  const parsed = new URL(url, 'https://example.test');
  return {
    path: parsed.pathname,
    query: parsed.searchParams,
    fragment: new URLSearchParams(parsed.hash.slice(1)),
  };
};

describe('arSources', () => {
  it('gives Scene Viewer a title that starts with the sizes', () => {
    const { path, query } = parts(arSources({ glb: '/media/models/chair.glb' }, text).src);
    expect(path).toBe('/media/models/chair.glb');
    expect(query.get('title')).toBe(`${text.sizes} · ${text.title}`);
  });

  it('gives Quick Look a banner with the title, the sizes and the button', () => {
    const { fragment } = parts(arSources({ glb: '/m.glb' }, text).src);
    expect(fragment.get('checkoutTitle')).toBe(text.title);
    expect(fragment.get('checkoutSubtitle')).toBe(text.sizes);
    expect(fragment.get('callToAction')).toBe(text.action);
  });

  it('encodes spaces as %20, which Quick Look reads, never as +', () => {
    const { src } = arSources({ glb: '/m.glb' }, { sizes: 'Width 52 cm', title: 'A chair' });
    expect(src).toContain('checkoutTitle=A%20chair');
    expect(src).not.toContain('+');
  });

  it('leaves the button out when there is no action', () => {
    const { fragment } = parts(arSources({ glb: '/m.glb' }, { ...text, action: undefined }).src);
    expect(fragment.has('callToAction')).toBe(false);
  });

  it('puts the banner on a USDZ file only when the offer has one', () => {
    expect(arSources({ glb: '/m.glb' }, text).iosSrc).toBeUndefined();
    const { path, fragment } = parts(arSources({ glb: '/m.glb', usdz: '/m.usdz' }, text).iosSrc!);
    expect(path).toBe('/m.usdz');
    expect(fragment.get('checkoutSubtitle')).toBe(text.sizes);
  });
});
