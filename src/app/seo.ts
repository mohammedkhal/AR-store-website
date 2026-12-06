import type { MetaDescriptor } from 'react-router';
import { LOCALES, OG_LOCALE, type Locale } from '@/i18n/locales';
import { translate } from '@/i18n/translate';
import { config } from '@/lib/config';

const DEFAULT_IMAGE = '/og/jarrebha-og.png';

type PageMeta = {
  locale: Locale;
  /** The path after the language, e.g. `/offer/sofa` or `` for home. */
  path: string;
  title: string;
  description: string;
  /** A site-relative image path or an absolute URL. */
  image?: string;
  imageAlt?: string;
  type?: 'website' | 'product';
};

const absolute = (path: string) => (/^https?:\/\//.test(path) ? path : `${config.siteUrl}${path}`);

/** Title, description, canonical, hreflang alternates, Open Graph and Twitter tags for one page. */
export function pageMeta({
  locale,
  path,
  title,
  description,
  image = DEFAULT_IMAGE,
  imageAlt = translate(locale, 'meta.ogImageAlt'),
  type = 'website',
}: PageMeta): MetaDescriptor[] {
  const url = absolute(`/${locale}${path}`);
  return [
    { title },
    { name: 'description', content: description },
    { tagName: 'link', rel: 'canonical', href: url },
    ...LOCALES.map((alt) => ({
      tagName: 'link' as const,
      rel: 'alternate',
      hrefLang: alt,
      href: absolute(`/${alt}${path}`),
    })),
    { tagName: 'link', rel: 'alternate', hrefLang: 'x-default', href: absolute(`/ar${path}`) },
    { property: 'og:type', content: type },
    { property: 'og:site_name', content: translate(locale, 'brand.name') },
    { property: 'og:locale', content: OG_LOCALE[locale] },
    { property: 'og:url', content: url },
    { property: 'og:title', content: title },
    { property: 'og:description', content: description },
    { property: 'og:image', content: absolute(image) },
    { property: 'og:image:alt', content: imageAlt },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: title },
    { name: 'twitter:description', content: description },
    { name: 'twitter:image', content: absolute(image) },
  ];
}
