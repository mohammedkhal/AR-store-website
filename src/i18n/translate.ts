import ar from './messages/ar.json';
import en from './messages/en.json';
import { INTL_LOCALE, type Locale } from './locales';

/** Plural variants keyed by `Intl.PluralRules` category. `other` is always required. */
type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/** The catalogue shape, with plural variants left open so each language lists only the forms it uses. */
type CatalogShape<T> = {
  [K in keyof T]: T[K] extends string
    ? string
    : T[K] extends { other: string }
      ? PluralForms
      : CatalogShape<T[K]>;
};

type Catalog = CatalogShape<typeof ar>;

/** Every message key, e.g. `offer.reserve`. A missing key is a compile error. */
type KeyPaths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string | { other: string }
    ? `${Prefix}${K}`
    : KeyPaths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type MessageKey = KeyPaths<typeof ar>;
export type MessageParams = Record<string, string | number>;
export type Translator = (key: MessageKey, params?: MessageParams) => string;

// Typing `en` against the Arabic shape makes a missing English key a compile error.
const catalogs: Record<Locale, Catalog> = { ar, en };

function isPluralForms(value: unknown): value is PluralForms {
  return typeof value === 'object' && value !== null && 'other' in value;
}

function lookup(catalog: Catalog, key: string): string | PluralForms | undefined {
  let node: unknown = catalog;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' || isPluralForms(node) ? node : undefined;
}

function interpolate(template: string, locale: Locale, params: MessageParams): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    if (value === undefined) return match;
    return typeof value === 'number'
      ? new Intl.NumberFormat(INTL_LOCALE[locale]).format(value)
      : value;
  });
}

export function translate(locale: Locale, key: MessageKey, params: MessageParams = {}): string {
  const message = lookup(catalogs[locale], key);
  if (message === undefined) return key;

  if (typeof message === 'string') return interpolate(message, locale, params);

  const count = typeof params.count === 'number' ? params.count : 0;
  const category = new Intl.PluralRules(INTL_LOCALE[locale]).select(count);
  return interpolate(message[category] ?? message.other, locale, params);
}

export function createTranslator(locale: Locale): Translator {
  return (key, params) => translate(locale, key, params);
}

/** All leaf keys of a catalogue, for the key-parity test. */
export function catalogKeys(locale: Locale): string[] {
  const keys: string[] = [];
  const walk = (node: unknown, prefix: string) => {
    if (typeof node === 'string' || isPluralForms(node)) {
      keys.push(prefix);
      return;
    }
    for (const [name, child] of Object.entries(node as Record<string, unknown>)) {
      walk(child, prefix ? `${prefix}.${name}` : name);
    }
  };
  walk(catalogs[locale], '');
  return keys.sort();
}
