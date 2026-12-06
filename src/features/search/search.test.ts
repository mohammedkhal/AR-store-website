import { describe, expect, it } from 'vitest';
import synonyms from '@/data/search-synonyms.json';
import { makeOffer, makeShowroom } from '@/test/make-offer';
import { normalizeText, tokenize } from './normalize';
import { parseSearchParams, toSearchParams } from './search-params';
import { createSearchService, type SearchQuery } from './search.service';

const NOW = new Date('2026-12-10T09:00:00Z');

const showrooms = [
  makeShowroom(),
  makeShowroom({
    id: 'oak',
    name: { ar: 'دار السنديان', en: 'Dar Al-Sindian' },
    area: { ar: 'تلاع العلي', en: "Tla' Al-Ali" },
    areaId: 'tlaa-al-ali',
  }),
];

const offers = [
  makeOffer({
    id: 'sofa',
    title: { ar: 'كنبة 3 مقاعد بقماش أخضر', en: '3-seat sofa in green fabric' },
    tags: ['قماش', 'fabric'],
    priceNow: 249,
    offerStartsAt: '2026-12-01',
    installments: [{ bank: { ar: 'بنك' }, months: 12, monthly: 20.75, interestFree: true }],
  }),
  makeOffer({
    id: 'chair',
    category: 'chair',
    showroomId: 'oak',
    title: { ar: 'كرسي مكتب بإمالة', en: 'Reclining office chair' },
    priceNow: 89,
    offerStartsAt: '2026-12-05',
    offerEndsAt: '2027-01-15',
  }),
  makeOffer({
    id: 'table',
    category: 'table',
    title: { ar: 'طاولة سفرة خشب', en: 'Wooden dining table' },
    priceNow: 420,
    offerStartsAt: '2026-12-03',
  }),
  makeOffer({
    id: 'ended',
    title: { ar: 'كنبة قديمة', en: 'Old sofa' },
    offerStartsAt: '2026-10-01',
    offerEndsAt: '2026-11-30',
  }),
];

const categoryLabels = {
  sofa: ['كنب', 'Sofas'],
  chair: ['كراسي', 'Chairs'],
  table: ['طاولات', 'Tables'],
  bed: ['غرف نوم', 'Bedrooms'],
  storage: ['خزائن', 'Storage'],
  decor: ['ديكور ونباتات', 'Decor & plants'],
  rug: ['سجاد', 'Rugs'],
};

const service = createSearchService({ offers, showrooms, categoryLabels, synonyms });
const query = (text: string, overrides: Partial<SearchQuery> = {}): string[] =>
  service
    .search({ text, filters: {}, sort: 'relevance', ...overrides }, NOW)
    .map((hit) => hit.offer.id);

describe('normalizeText', () => {
  it('folds the ways Arabic is typed', () => {
    expect(normalizeText('كَنَبَة')).toBe(normalizeText('كنبه'));
    expect(normalizeText('كنبـــة')).toBe('كنبه');
    expect(normalizeText('أريكة إضافية آخر')).toBe('اريكه اضافيه اخر');
    expect(normalizeText('كرسى')).toBe('كرسي');
    expect(normalizeText('مؤجل مئة')).toBe('موجل ميه');
  });

  it('folds digits, accents, case and punctuation', () => {
    expect(normalizeText('طاولة ٤ كراسي')).toBe('طاوله 4 كراسي');
    expect(normalizeText('Sofá, CHAIR!')).toBe('sofa chair');
  });

  it('drops the Arabic article when tokenizing', () => {
    expect(tokenize('الكنبة والطاولة')).toEqual(['كنبه', 'طاوله']);
    expect(tokenize('ال')).toEqual(['ال']);
  });
});

describe('search', () => {
  it('finds Arabic spelling variants', () => {
    for (const text of ['كنبة', 'كنبه', 'كَنَبة', 'الكنبة']) expect(query(text)).toEqual(['sofa']);
  });

  it('matches word beginnings as you type', () => {
    expect(query('كنب')).toContain('sofa');
    expect(query('reclin')).toEqual(['chair']);
  });

  it('tolerates a typo in longer words', () => {
    expect(query('tablr')).toEqual(['table']);
    expect(query('طاولا')).toEqual(['table']);
  });

  it('uses synonyms across languages', () => {
    expect(query('couch')).toEqual(['sofa']);
    expect(query('صوفا')).toEqual(['sofa']);
    expect(query('ترابيزة')).toEqual(['table']);
    expect(query('sofa')).toEqual(['sofa']);
  });

  it('searches showrooms and areas in both languages', () => {
    expect(query('السنديان')).toEqual(['chair']);
    expect(query('tlaa al ali')).toEqual(['chair']);
    expect(query('تلاع')).toEqual(['chair']);
  });

  it('needs every word, but falls back to any word', () => {
    expect(query('كنبة قماش')).toEqual(['sofa']);
    expect(query('كنبة كرسي').sort()).toEqual(['chair', 'sofa']);
  });

  it('never shows ended offers', () => {
    expect(query('قديمة')).toEqual([]);
    expect(query('')).not.toContain('ended');
  });

  it('returns the matched words for highlighting', () => {
    const [hit] = service.search({ text: 'كنب', filters: {}, sort: 'relevance' }, NOW);
    expect(hit?.terms).toContain('كنبه');
  });

  it('filters by category, area, price and interest-free plans', () => {
    expect(query('', { filters: { category: 'chair' } })).toEqual(['chair']);
    expect(query('', { filters: { area: 'tlaa-al-ali' } })).toEqual(['chair']);
    expect(query('', { filters: { maxPrice: 250 } }).sort()).toEqual(['chair', 'sofa']);
    expect(query('', { filters: { interestFree: true } })).toEqual(['sofa']);
  });

  it('sorts', () => {
    expect(query('', { sort: 'priceAsc' })).toEqual(['chair', 'sofa', 'table']);
    expect(query('', { sort: 'priceDesc' })).toEqual(['table', 'sofa', 'chair']);
    expect(query('', { sort: 'ending' })[0]).toBe('chair');
    // Without words, "relevance" means newest first.
    expect(query('')).toEqual(['chair', 'table', 'sofa']);
  });

  it('searches 1,000 offers in under 50 ms', () => {
    const many = Array.from({ length: 1000 }, (_, i) =>
      makeOffer({
        id: `offer-${i}`,
        category: i % 2 ? 'sofa' : 'table',
        title: { ar: `${i % 2 ? 'كنبة' : 'طاولة'} رقم ${i}`, en: `Item ${i}` },
        priceNow: 50 + (i % 400),
      }),
    );
    const big = createSearchService({ offers: many, showrooms, categoryLabels, synonyms });
    big.search({ text: 'warm-up', filters: {}, sort: 'relevance' }, NOW);

    const started = performance.now();
    const hits = big.search({ text: 'كنبه', filters: { maxPrice: 300 }, sort: 'priceAsc' }, NOW);
    const elapsed = performance.now() - started;

    expect(hits.length).toBeGreaterThan(100);
    expect(elapsed).toBeLessThan(50);
  });
});

describe('search URL', () => {
  it('reads and writes the same query', () => {
    const query: SearchQuery = {
      text: 'كنبة',
      filters: { category: 'sofa', area: 'khalda', maxPrice: 250, interestFree: true },
      sort: 'priceAsc',
    };
    expect(parseSearchParams(toSearchParams(query))).toEqual(query);
  });

  it('leaves defaults out of the URL', () => {
    expect(toSearchParams({ text: '  ', filters: {}, sort: 'relevance' }).toString()).toBe('');
  });

  it('ignores unknown or broken values', () => {
    const parsed = parseSearchParams(
      new URLSearchParams('category=boats&max=-5&free=yes&sort=random&area=<b>'),
    );
    expect(parsed).toEqual({ text: '', filters: {}, sort: 'relevance' });
  });
});
