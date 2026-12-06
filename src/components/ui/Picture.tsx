import manifest from '@/data/images.generated.json';

type ManifestEntry = { width: number; height: number; widths: number[] };
const images: Record<string, ManifestEntry | undefined> = manifest;

type PictureProps = {
  /** A base path from images.generated.json (`/media/offers/sofa/photo-1`) or an `.svg` path. */
  src: string;
  alt: string;
  /** The rendered width per breakpoint, e.g. `(min-width: 1024px) 360px, 100vw`. */
  sizes: string;
  /** The first-screen image: loads eagerly at high priority. Everything else is lazy. */
  priority?: boolean;
  className?: string;
  imgClassName?: string;
  lang?: string;
};

const srcSet = (base: string, widths: number[], ext: 'avif' | 'webp') =>
  widths.map((w) => `${base}-${w}.${ext} ${w}w`).join(', ');

/**
 * A responsive photo: AVIF, then WebP, at the widths the image script generated. Width and
 * height come from the manifest, so the browser reserves the space and nothing jumps.
 */
export function Picture({
  src,
  alt,
  sizes,
  priority = false,
  className,
  imgClassName,
  lang,
}: PictureProps) {
  const loading = priority ? 'eager' : 'lazy';
  const fetchPriority = priority ? 'high' : 'auto';
  const entry = images[src];

  if (!entry) {
    // SVGs (and anything the image script did not process) are served as they are.
    return (
      <img
        src={src}
        alt={alt}
        lang={lang}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
        className={imgClassName ?? className}
      />
    );
  }

  const fallbackWidth = entry.widths.find((w) => w >= 960) ?? entry.widths.at(-1);

  return (
    <picture className={className}>
      <source type="image/avif" srcSet={srcSet(src, entry.widths, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={srcSet(src, entry.widths, 'webp')} sizes={sizes} />
      <img
        src={`${src}-${fallbackWidth}.webp`}
        alt={alt}
        lang={lang}
        width={entry.width}
        height={entry.height}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding={priority ? 'sync' : 'async'}
        className={imgClassName}
      />
    </picture>
  );
}

/** The 1200×630 link-preview JPEG the image script writes for an offer photo. */
export function shareImageOf(src: string): string | undefined {
  return src in images ? `${src}-share.jpg` : undefined;
}
