import { expect, test } from '@playwright/test';

const OFFER = '/en/offer/sofa-sage-3-seat'; // 213 cm wide

test('the fit checker answers as the buyer types', async ({ page }) => {
  await page.goto(OFFER);
  const width = page.getByLabel('Space width (cm)');

  await width.fill('230');
  await expect(page.getByText("It fits, but it's tight: 8.5 cm left on each side.")).toBeVisible();

  // Arabic digits work too.
  await width.fill('٢٠٠');
  await expect(page.getByText("It doesn't fit. It needs 13 cm more width.")).toBeVisible();
});

test('Back closes the reservation sheet and stays on the offer', async ({ page }) => {
  await page.goto(OFFER);
  await page.getByRole('button', { name: 'Hold the price for 7 days' }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Hold the price for 7 days' });
  await expect(sheet).toBeVisible();

  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`${OFFER}$`));
});

test('Back closes the photo viewer and stays on the offer', async ({ page }) => {
  await page.goto(OFFER);
  await page
    .getByRole('button', { name: /^Enlarge photo/ })
    .first()
    .click();
  const viewer = page.getByRole('dialog');
  await expect(viewer).toBeVisible();

  await page.goBack();
  await expect(viewer).toBeHidden();
  await expect(page).toHaveURL(new RegExp(`${OFFER}$`));
});

test('old links from the first demo still land somewhere useful', async ({ request }) => {
  const response = await request.get('/cart', { maxRedirects: 0 });
  expect(response.status()).toBe(301);
  expect(response.headers().location).toBe('/ar/list');
});

test('an unknown page answers 404 and shows the not-found page', async ({ page }) => {
  const response = await page.goto('/en/no-such-page');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
