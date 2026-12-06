import { describe, expect, it } from 'vitest';
import { formatDate, formatPrice } from '@/lib/format';
import { localeFromPathname, switchLocaleInPath } from './locales';
import { pickText } from './localized';
import { catalogKeys, translate } from './translate';

describe('message catalogues', () => {
  it('have exactly the same keys in Arabic and English', () => {
    expect(catalogKeys('en')).toEqual(catalogKeys('ar'));
  });

  it('interpolate parameters', () => {
    expect(translate('en', 'offer.endsOn', { date: '4 February 2027' })).toBe(
      'Offer ends 4 February 2027',
    );
  });
});

describe('Arabic plurals', () => {
  it.each([
    [1, '1 دينار'],
    [10, '10 دنانير'],
    [18, '18 ديناراً'],
    [249, '249 ديناراً'],
    [300, '300 دينار'],
    [1200, '1,200 دينار'],
  ])('%i → %s', (amount, expected) => {
    expect(formatPrice(amount, 'ar')).toBe(expected);
  });

  it('uses Western digits and JD in English', () => {
    expect(formatPrice(1200, 'en')).toBe('1,200 JD');
  });

  it('picks the right form for counts', () => {
    expect(translate('ar', 'search.results', { count: 2 })).toBe('نتيجتين');
    expect(translate('ar', 'search.results', { count: 5 })).toBe('5 نتائج');
    expect(translate('en', 'search.results', { count: 1 })).toBe('1 result');
  });
});

describe('dates', () => {
  it('use the month names used in Jordan', () => {
    expect(formatDate('2027-01-21', 'ar')).toBe('21 كانون الثاني 2027');
    expect(formatDate('2027-01-21', 'en')).toBe('21 January 2027');
  });
});

describe('locale paths', () => {
  it('reads the locale from the first segment', () => {
    expect(localeFromPathname('/en/offer/x')).toBe('en');
    expect(localeFromPathname('/fr/x')).toBe('ar');
  });

  it('switches the language and keeps the page and query', () => {
    expect(switchLocaleInPath('/ar/search?q=كنبة', 'en')).toBe('/en/search?q=كنبة');
    expect(switchLocaleInPath('/ar', 'en')).toBe('/en');
    expect(switchLocaleInPath('/', 'en')).toBe('/en');
  });
});

describe('localized content', () => {
  it('falls back to Arabic and says so', () => {
    expect(pickText({ ar: 'كنبة' }, 'en')).toEqual({ text: 'كنبة', lang: 'ar' });
    expect(pickText({ ar: 'كنبة', en: 'Sofa' }, 'en')).toEqual({ text: 'Sofa', lang: 'en' });
  });
});
