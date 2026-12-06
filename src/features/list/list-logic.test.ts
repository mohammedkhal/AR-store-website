import { describe, expect, it } from 'vitest';
import { COMPARE_LIMIT } from '@/lib/rules';
import { addAllSaved, toggleSaved } from './saved-offers';
import { listShareUrl, MAX_SHARED_IDS, parseListIds, toggleCompare } from './list-logic';

describe('parseListIds', () => {
  it('keeps valid ids once, in order', () => {
    expect(parseListIds('sofa, chair,sofa,,BAD!,plant-1')).toEqual(['sofa', 'chair', 'plant-1']);
    expect(parseListIds(null)).toEqual([]);
    expect(parseListIds('<script>')).toEqual([]);
  });

  it('caps how many a link can carry', () => {
    const many = Array.from({ length: 30 }, (_, i) => `o${i}`).join(',');
    expect(parseListIds(many)).toHaveLength(MAX_SHARED_IDS);
  });

  it('round-trips through the share link', () => {
    const url = new URL(listShareUrl('https://example.test', 'ar', ['sofa', 'chair']));
    expect(url.pathname).toBe('/ar/list');
    expect(parseListIds(url.searchParams.get('ids'))).toEqual(['sofa', 'chair']);
  });
});

describe('toggleCompare', () => {
  it('adds and removes, up to the limit', () => {
    expect(toggleCompare([], 'a')).toEqual(['a']);
    expect(toggleCompare(['a', 'b'], 'a')).toEqual(['b']);
    const full = Array.from({ length: COMPARE_LIMIT }, (_, i) => `o${i}`);
    expect(toggleCompare(full, 'extra')).toEqual(full);
  });
});

describe('saved offers', () => {
  it('toggles with the newest first', () => {
    expect(toggleSaved(['a'], 'b')).toEqual(['b', 'a']);
    expect(toggleSaved(['b', 'a'], 'b')).toEqual(['a']);
  });

  it('saves a shared list without duplicates', () => {
    expect(addAllSaved(['a', 'b'], ['c', 'a', 'd'])).toEqual(['c', 'd', 'a', 'b']);
  });
});
