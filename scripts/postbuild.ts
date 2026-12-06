/**
 * Runs after `react-router build` and shapes build/client for Cloudflare Pages:
 *
 * 1. Each pre-rendered page moves from `ar/search/index.html` to `ar/search.html`. Pages serves
 *    `x.html` at `/x`, while `x/index.html` lives at `/x/` and the bare `/x` is redirected there.
 *    The app's links and canonical URLs have no trailing slash, so this saves a redirect.
 * 2. The SPA fallback is copied to `404.html`. Pages serves it, with a 404 status, for any path
 *    that has no file, so a mistyped link still gets the app, which shows its not-found page.
 */
import { access, copyFile, readdir, rename, rmdir } from 'node:fs/promises';
import path from 'node:path';

const OUT = 'build/client';
const FALLBACK = '__spa-fallback.html';

async function flattenPages(dir: string): Promise<number> {
  let moved = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const child = path.join(dir, entry.name);
    moved += await flattenPages(child);
    const page = path.join(child, 'index.html');
    try {
      await access(page);
    } catch {
      continue;
    }
    await rename(page, `${child}.html`);
    moved += 1;
    // Leave the folder only if other pages still live under it (`ar/` holds `ar/search.html`).
    if ((await readdir(child)).length === 0) await rmdir(child);
  }
  return moved;
}

const moved = await flattenPages(OUT);
await copyFile(path.join(OUT, FALLBACK), path.join(OUT, '404.html'));
console.log(`postbuild: ${moved} pages flattened, ${FALLBACK} copied to 404.html`);
