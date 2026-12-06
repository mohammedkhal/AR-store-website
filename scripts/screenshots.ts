/**
 * Takes screenshots of the main pages in Arabic and English, on a phone and on desktop, into
 * docs/screenshots/. Start the built site first (`npm run build && npm run preview`), then:
 *
 *   npm run screenshots              (Playwright's Chromium)
 *   PLAYWRIGHT_CHANNEL=chrome npm run screenshots   (the Chrome already installed)
 */
import { mkdir } from 'node:fs/promises';
import { chromium, devices, type BrowserContextOptions } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173';
const OUT_DIR = 'docs/screenshots';
const LOCALES = ['ar', 'en'] as const;

const SCREENS: Record<string, BrowserContextOptions> = {
  phone: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } },
  desktop: { viewport: { width: 1280, height: 800 } },
};

const PAGES = [
  { name: 'home', path: '' },
  { name: 'offer', path: '/offer/sofa-sage-3-seat' },
  { name: 'search', path: '/search' },
  { name: 'list', path: '/list?ids=sofa-sage-3-seat,recliner-office-chair' },
];

await mkdir(OUT_DIR, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL });
for (const [screen, options] of Object.entries(SCREENS)) {
  // Reduced motion shows every section fully, without the scroll-in fade.
  const context = await browser.newContext({ ...options, reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const locale of LOCALES) {
    for (const { name, path } of PAGES) {
      await page.goto(`${BASE_URL}/${locale}${path}`, { waitUntil: 'networkidle' });
      const file = `${OUT_DIR}/${locale}-${name}-${screen}.jpg`;
      await page.screenshot({ path: file, type: 'jpeg', quality: 80 });
      console.log(file);
    }
  }
  await context.close();
}
await browser.close();
