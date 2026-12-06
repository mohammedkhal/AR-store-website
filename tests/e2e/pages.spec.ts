import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  '/ar',
  '/en',
  '/ar/search?q=كنب',
  '/en/search?q=chair',
  '/ar/offer/sofa-sage-3-seat',
  '/en/offer/recliner-office-chair',
  '/ar/list?ids=sofa-sage-3-seat,dieffenbachia-plant',
  '/en/how-it-works',
  '/ar/showrooms',
  '/en/showrooms',
  '/ar/complaint',
  '/en/privacy',
];

// Scroll-in motion fades content up; with reduced motion everything is fully shown, so the
// contrast check sees the real colours.
test.use({ reducedMotion: 'reduce' });

for (const path of PAGES) {
  test(`${path}: accessible, no errors, no sideways scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto(path);
    await page.waitForLoadState('networkidle');

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const where = (v: (typeof violations)[number]) =>
      v.nodes
        .slice(0, 3)
        .map((node) => node.target.join(' '))
        .join(' | ');
    expect(violations.map((v) => `${v.id}: ${v.help} at ${where(v)}`)).toEqual([]);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, 'page scrolls sideways').toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}
