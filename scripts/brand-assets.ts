/**
 * Writes the favicons and the site's link-preview image from the brand mark and fonts:
 *   public/favicon.svg, public/favicon-32.png, public/apple-touch-icon.png,
 *   public/og/jarrebha-og.png (1200×630)
 *
 * The preview image is rendered in the system's Edge or Chrome, so Arabic is shaped by a real
 * browser with the site's own fonts. Run after changing the mark, colours or slogan:
 *   npm run brand
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const require = createRequire(import.meta.url);

const COLOUR = {
  olive: '#2F4A3A',
  linen: '#F4EDE2',
  paper: '#FBF8F3',
  terracotta: '#B3471F',
  ink: '#1F1F1F',
  muted: '#5B5650',
} as const;

/** The same mark as <LogoMark>: an AR scan frame around a sofa line. */
const markSvg = (
  size: number,
  radius = 11,
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}">
  <rect width="40" height="40" rx="${radius}" fill="${COLOUR.olive}"/>
  <path d="M9 15V10.5A1.5 1.5 0 0 1 10.5 9H15M25 9h4.5A1.5 1.5 0 0 1 31 10.5V15M31 25v4.5a1.5 1.5 0 0 1-1.5 1.5H25M15 31h-4.5A1.5 1.5 0 0 1 9 29.5V25" fill="none" stroke="${COLOUR.paper}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <g fill="none" stroke="${COLOUR.terracotta}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M14 24v-4.2a1.8 1.8 0 0 1 1.8-1.8h8.4a1.8 1.8 0 0 1 1.8 1.8V24"/>
    <path d="M12.5 24h15v2.5h-15z"/>
  </g>
</svg>`;

/** A fontsource stylesheet with its font files inlined, so a page from disk can use them. */
async function inlineFontCss(cssModule: string): Promise<string> {
  const cssPath = require.resolve(cssModule);
  const css = await readFile(cssPath, 'utf8');
  const urls = [...css.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)/g)].map((match) => match[1]!);
  let inlined = css.replace(/,\s*url\([^)]+\.woff\)\s*format\('woff'\)/g, '');
  for (const file of new Set(urls)) {
    const data = await readFile(path.join(path.dirname(cssPath), 'files', file));
    inlined = inlined.replaceAll(
      `./files/${file}`,
      `data:font/woff2;base64,${data.toString('base64')}`,
    );
  }
  return inlined;
}

async function writeIcons() {
  await writeFile('public/favicon.svg', markSvg(40));
  await sharp(Buffer.from(markSvg(32, 9)))
    .png()
    .toFile('public/favicon-32.png');
  // iOS rounds the corners itself: a full-bleed square looks right on the home screen.
  await sharp(Buffer.from(markSvg(180, 0)))
    .png()
    .toFile('public/apple-touch-icon.png');
}

async function writeShareCard() {
  const fonts = (
    await Promise.all([
      inlineFontCss('@fontsource-variable/readex-pro/wght.css'),
      inlineFontCss('@fontsource/ibm-plex-sans-arabic/500.css'),
    ])
  ).join('\n');
  const sofa = await sharp('assets-src/home/hero-sofa.jpeg')
    .resize({ width: 900 })
    .jpeg()
    .toBuffer();

  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><style>
${fonts}
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: ${COLOUR.linen}; color: ${COLOUR.ink};
  font-family: 'IBM Plex Sans Arabic', sans-serif; display: grid; grid-template-columns: 520px 1fr;
  align-items: center; padding: 64px 72px; gap: 32px; }
.brand { display: flex; align-items: center; gap: 16px; }
.brand b { font: 700 40px 'Readex Pro Variable'; color: ${COLOUR.olive}; }
h1 { font: 700 76px/1.1 'Readex Pro Variable'; color: ${COLOUR.olive}; margin-top: 40px; }
p { font-size: 28px; line-height: 1.5; color: ${COLOUR.muted}; margin-top: 20px; }
.chips { display: flex; gap: 10px; margin-top: 32px; flex-wrap: wrap; }
.chips span { font-size: 22px; font-weight: 500; color: ${COLOUR.olive}; background: ${COLOUR.paper};
  border: 1.5px solid #DCD2C2; border-radius: 999px; padding: 6px 18px; }
.visual { position: relative; padding: 36px 28px; }
.visual img { width: 100%; display: block; mix-blend-mode: multiply; }
.corner { position: absolute; width: 56px; height: 56px; border: 5px solid ${COLOUR.terracotta}; }
.tl { top: 0; left: 0; border-right: 0; border-bottom: 0; border-top-left-radius: 16px; }
.tr { top: 0; right: 0; border-left: 0; border-bottom: 0; border-top-right-radius: 16px; }
.bl { bottom: 0; left: 0; border-right: 0; border-top: 0; border-bottom-left-radius: 16px; }
.br { bottom: 0; right: 0; border-left: 0; border-top: 0; border-bottom-right-radius: 16px; }
</style></head><body>
<div>
  <div class="brand">${markSvg(64)}<b>جرّبها</b></div>
  <h1>جرّبها قبل<br>ما تدفع</h1>
  <p>عروض أثاث من معارض عمّان، كل خصم بدليل.</p>
  <div class="chips"><span>احجز السعر 7 أيام</span><span>ادفع بالمعرض</span></div>
</div>
<div class="visual">
  <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
  <img src="data:image/jpeg;base64,${sofa.toString('base64')}" alt="">
</div>
</body></html>`;

  const browser = await chromium
    .launch({ channel: 'msedge' })
    .catch(() => chromium.launch({ channel: 'chrome' }));
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot({ type: 'png' });
    await mkdir('public/og', { recursive: true });
    await sharp(png)
      .png({ compressionLevel: 9, palette: true, quality: 90 })
      .toFile('public/og/jarrebha-og.png');
  } finally {
    await browser.close();
  }
}

await writeIcons();
await writeShareCard();
console.warn('Wrote favicons and public/og/jarrebha-og.png');
