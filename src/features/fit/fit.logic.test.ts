import { describe, expect, it } from 'vitest';
import { TIGHT_FIT_CM } from '@/lib/rules';
import { checkFit, parseCm } from './fit.logic';

const sofa = { w: 213, d: 93 };

describe('checkFit', () => {
  it('fits with room to spare', () => {
    expect(checkFit(sofa, { w: 260 })).toEqual({
      status: 'fits',
      sideGap: 23.5,
      missingWidth: 0,
      missingDepth: null,
    });
  });

  it('is tight below the spare-width threshold on each side', () => {
    expect(checkFit(sofa, { w: sofa.w + 2 * TIGHT_FIT_CM }).status).toBe('fits');
    expect(checkFit(sofa, { w: sofa.w + 2 * TIGHT_FIT_CM - 1 }).status).toBe('tight');
    expect(checkFit(sofa, { w: sofa.w }).status).toBe('tight');
  });

  it("doesn't fit when too wide, and says by how much", () => {
    const result = checkFit(sofa, { w: 200 });
    expect(result.status).toBe('noFit');
    expect(result.missingWidth).toBe(13);
    expect(result.sideGap).toBe(-6.5);
  });

  it('lets a depth turn the answer into no, never into yes', () => {
    expect(checkFit(sofa, { w: 260, d: 90 })).toMatchObject({ status: 'noFit', missingDepth: 3 });
    expect(checkFit(sofa, { w: 260, d: 120 })).toMatchObject({ status: 'fits', missingDepth: 0 });
    expect(checkFit(sofa, { w: 200, d: 120 }).status).toBe('noFit');
  });
});

describe('parseCm', () => {
  it('reads Arabic and Latin digits and decimals', () => {
    expect(parseCm('٢٣٠')).toBe(230);
    expect(parseCm('230.5')).toBe(230.5);
    expect(parseCm('230٫5')).toBe(230.5);
    expect(parseCm(' 230 سم')).toBe(230);
  });

  it('rejects empty and impossible sizes', () => {
    expect(parseCm('')).toBeNull();
    expect(parseCm('5')).toBeNull();
    expect(parseCm('99999')).toBeNull();
  });
});
