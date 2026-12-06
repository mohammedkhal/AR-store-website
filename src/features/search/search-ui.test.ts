import { describe, expect, it } from 'vitest';
import { RECENT_SEARCH_LIMIT } from '@/lib/rules';
import { highlightParts } from './highlight-parts';
import { addRecentSearch } from './recent-searches';

describe('addRecentSearch', () => {
  it('puts the newest first and drops the same search typed another way', () => {
    expect(addRecentSearch(['طاولة', 'كنبه'], '  الكنبة ')).toEqual(['الكنبة', 'طاولة', 'كنبه']);
    expect(addRecentSearch(['كنبه', 'طاولة'], 'كنبة')).toEqual(['كنبة', 'طاولة']);
  });

  it('ignores empty searches and keeps only the newest few', () => {
    expect(addRecentSearch(['a'], '   ')).toEqual(['a']);
    const many = Array.from({ length: RECENT_SEARCH_LIMIT }, (_, i) => `item ${i}`);
    const next = addRecentSearch(many, 'new');
    expect(next).toHaveLength(RECENT_SEARCH_LIMIT);
    expect(next[0]).toBe('new');
  });
});

describe('highlightParts', () => {
  const marked = (text: string, terms: string[]) =>
    highlightParts(text, terms)
      .filter((part) => part.match)
      .map((part) => part.text);

  it('marks whole words whose search form matched, keeping the original spelling', () => {
    expect(marked('كنبة 3 مقاعد بقماش أخضر', ['كنبه'])).toEqual(['كنبة']);
    expect(marked('الكنبة الخضراء', ['كنبه'])).toEqual(['الكنبة']);
    expect(marked('3-seat sofa in green fabric', ['sofa', 'fabric'])).toEqual(['sofa', 'fabric']);
  });

  it('gives back the text unchanged', () => {
    const text = 'كَنَبة، 3-seat!';
    expect(
      highlightParts(text, ['كنبه', 'seat'])
        .map((part) => part.text)
        .join(''),
    ).toBe(text);
    expect(highlightParts(text, [])).toEqual([{ text, match: false }]);
  });
});
