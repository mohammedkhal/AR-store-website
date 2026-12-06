import { tokenize } from './normalize';

export type TextPart = { text: string; match: boolean };

/** Letters, digits and Arabic marks (harakat, tatweel) make up a word; anything else splits. */
const WORD = /([\p{L}\p{M}\p{N}\u0640]+)/u;

/**
 * Splits text into parts, marking the words whose search form is one of the matched terms, so
 * «الكنبة» lights up for a search that matched «كنبه». The text itself is never changed.
 */
export function highlightParts(text: string, terms: readonly string[]): TextPart[] {
  if (terms.length === 0) return [{ text, match: false }];
  const wanted = new Set(terms);
  const parts: TextPart[] = [];
  for (const piece of text.split(WORD)) {
    if (!piece) continue;
    const [word] = tokenize(piece);
    const match = WORD.test(piece) && word !== undefined && wanted.has(word);
    const last = parts.at(-1);
    if (last && last.match === match) last.text += piece;
    else parts.push({ text: piece, match });
  }
  return parts;
}
