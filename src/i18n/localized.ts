import type { LocalizedText } from '@/data/schema';
import type { Locale } from './locales';

export type PickedText = { text: string; lang: Locale };

/** The text in the page language, or the Arabic original when no translation exists. */
export function pickText(value: LocalizedText, locale: Locale): PickedText {
  if (locale === 'en' && value.en) return { text: value.en, lang: 'en' };
  return { text: value.ar, lang: 'ar' };
}

/** Just the string, for attributes and messages where a `lang` attribute can't be set. */
export function textOf(value: LocalizedText, locale: Locale): string {
  return pickText(value, locale).text;
}
