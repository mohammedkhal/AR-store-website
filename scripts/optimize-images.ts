/**
 * Turns the original photos in assets-src/ into responsive AVIF and WebP files in
 * public/media/, and writes src/data/images.generated.json with each image's size,
 * so <Picture> can reserve space (no layout shift) and build srcset.
 *
 * Run after adding or changing a photo:  npm run images
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const SOURCE_DIR = 'assets-src';
const OUTPUT_DIR = 'public/media';
const MANIFEST_PATH = 'src/data/images.generated.json';
const TARGET_WIDTHS = [480, 960, 1440];
const SOURCE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const QUALITY = { avif: 55, webp: 76 } as const;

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

async function optimize(file: string): Promise<[string, ManifestEntry]> {
  const relative = path.relative(SOURCE_DIR, file);
  const base = relative.slice(0, -path.extname(relative).length).split(path.sep).join('/');
  const outBase = path.join(OUTPUT_DIR, base);
  await mkdir(path.dirname(outBase), { recursive: true });

  const { width = 0, height = 0 } = await sharp(file).metadata();
  const widths = TARGET_WIDTHS.filter((w) => w < width)
    .concat(width)
    .slice(0, TARGET_WIDTHS.length);

  await Promise.all(
    widths.flatMap((w) => [
      sharp(file)
        .resize({ width: w })
        .avif({ quality: QUALITY.avif })
        .toFile(`${outBase}-${w}.avif`),
      sharp(file)
        .resize({ width: w })
        .webp({ quality: QUALITY.webp })
        .toFile(`${outBase}-${w}.webp`),
    ]),
  );

  return [`/media/${base}`, { width, height, widths }];
}

const files = await listImages(SOURCE_DIR);
const entries = await Promise.all(files.map(optimize));
const manifest = Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b)));
await writeFile(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
console.warn(`Optimized ${files.length} images → ${OUTPUT_DIR}, manifest → ${MANIFEST_PATH}`);
