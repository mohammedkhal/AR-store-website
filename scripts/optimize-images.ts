/**
 * Turns the original photos in assets-src/ into responsive AVIF and WebP files in
 * public/media/, and writes src/data/images.generated.json with each image's size,
 * so <Picture> can reserve space (no layout shift) and build srcset.
 *
 * Offer photos also get a 1200×630 JPEG for link previews (WhatsApp, Instagram, Facebook),
 * letterboxed on the photo's own background colour so nothing is cropped.
 *
 * Run after adding or changing a photo:  npm run images
 */
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SOURCE_DIR = 'assets-src';
const OUTPUT_DIR = 'public/media';
const MANIFEST_PATH = 'src/data/images.generated.json';
const TARGET_WIDTHS = [480, 960, 1440];
const SOURCE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const QUALITY = { avif: 55, webp: 76, jpeg: 82 } as const;
const SHARE_SIZE = { width: 1200, height: 630 } as const;

type ManifestEntry = { width: number; height: number; widths: number[] };

async function listImages(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) return listImages(full);
      return SOURCE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()) ? [full] : [];
    }),
  );
  return nested.flat();
}

/** The colour of the photo's top-left corner, used to letterbox the share image. */
async function cornerColour(file: string) {
  const { channels } = await sharp(file)
    .extract({ left: 0, top: 0, width: 12, height: 12 })
    .stats();
  const [r = 255, g = 255, b = 255] = channels.map((channel) => Math.round(channel.mean));
  return { r, g, b };
}

async function writeShareImage(file: string, outBase: string) {
  await sharp(file)
    .resize({ ...SHARE_SIZE, fit: 'contain', background: await cornerColour(file) })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: QUALITY.jpeg, mozjpeg: true })
    .toFile(`${outBase}-share.jpg`);
}

/** Removes the sizes written for this photo last time, so a smaller original leaves no stale files. */
async function removeOldSizes(outBase: string) {
  const dir = path.dirname(outBase);
  const prefix = `${path.basename(outBase)}-`;
  const files = await readdir(dir);
  const stale = files.filter(
    (file) => file.startsWith(prefix) && /^\d+\.(avif|webp)$/.test(file.slice(prefix.length)),
  );
  await Promise.all(stale.map((file) => rm(path.join(dir, file))));
}

async function optimize(file: string): Promise<[string, ManifestEntry]> {
  const relative = path.relative(SOURCE_DIR, file);
  const base = relative.slice(0, -path.extname(relative).length).split(path.sep).join('/');
  const outBase = path.join(OUTPUT_DIR, base);
  await mkdir(path.dirname(outBase), { recursive: true });
  await removeOldSizes(outBase);

  const { width = 0, height = 0 } = await sharp(file).metadata();
  const widths = TARGET_WIDTHS.filter((w) => w < width)
    .concat(width)
    .slice(0, TARGET_WIDTHS.length);

  await Promise.all([
    ...widths.flatMap((w) => [
      sharp(file)
        .resize({ width: w })
        .avif({ quality: QUALITY.avif })
        .toFile(`${outBase}-${w}.avif`),
      sharp(file)
        .resize({ width: w })
        .webp({ quality: QUALITY.webp })
        .toFile(`${outBase}-${w}.webp`),
    ]),
    ...(base.startsWith('offers/') ? [writeShareImage(file, outBase)] : []),
  ]);

  return [`/media/${base}`, { width, height, widths }];
}

const files = await listImages(SOURCE_DIR);
const entries = await Promise.all(files.map(optimize));
const manifest = Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
console.warn(`Optimized ${files.length} images → ${OUTPUT_DIR}, manifest → ${MANIFEST_PATH}`);
