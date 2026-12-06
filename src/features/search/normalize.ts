import { normalizeDigits } from '@/lib/digits';

const ARABIC_DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL = /\u0640/g;
const LATIN_ACCENTS = /[\u0300-\u036f]/g;
const LETTER_FOLDS: [RegExp, string][] = [
  [/[أإآٱ]/g, 'ا'],
  [/ى/g, 'ي'],
  [/ة/g, 'ه'],
  [/ؤ/g, 'و'],
  [/ئ/g, 'ي'],
  // Persian keyboards: ی and ک.
  [/ی/g, 'ي'],
  [/ک/g, 'ك'],
];

/**
 * Folds the ways people type the same word into one form, so كنبة, كنبه and كَنَبة match, and
 * "Sofá" matches "sofa": no diacritics or tatweel, one alef, ى→ي, ة→ه, ؤ→و, ئ→ي,
 * Arabic-Indic digits → 0-9, lower case, punctuation as spaces.
 */
export function normalizeText(text: string): string {
  let folded = normalizeDigits(text)
    .normalize('NFKD')
    .replace(LATIN_ACCENTS, '')
    .replace(ARABIC_DIACRITICS, '')
    .replace(TATWEEL, '')
    .toLowerCase();
  for (const [pattern, replacement] of LETTER_FOLDS) folded = folded.replace(pattern, replacement);
  return folded
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/** The Arabic article on a word (ال، وال), when enough of the word is left without it. */
const ARTICLE = /^و?ال(?=\S{2,})/;

/**
 * Normalized words without the Arabic article, for indexing, searching and highlighting:
 * «الكنبة» and «كنبه» become the same word.
 */
export function tokenize(text: string): string[] {
  const normalized = normalizeText(text);
  return normalized ? normalized.split(' ').map((word) => word.replace(ARTICLE, '')) : [];
}
