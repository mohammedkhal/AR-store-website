import { expect, test } from '@playwright/test';

test('a showroom on the home page opens at its address, hours and offers', async ({ page }) => {
  await page.goto('/en');
  await page
    .getByRole('region', { name: 'Participating showrooms' })
    .getByRole('link', { name: /Beit Al-Reem/ })
    .click();

  await expect(page).toHaveURL(/\/en\/showrooms#beit-al-reem$/);
  const showroom = page.getByRole('region', { name: /Beit Al-Reem/ });
  await expect(showroom).toBeInViewport();
  await expect(showroom.getByText(/Opening hours/)).toBeVisible();
  await expect(showroom.getByRole('link', { name: 'Open in maps' })).toBeVisible();
  // Its two offers: the sofa and the plant.
  await expect(showroom.getByRole('heading', { level: 3 })).toHaveCount(2);
});

test("an offer links to the showroom's other offers only when it has some", async ({ page }) => {
  await page.goto('/en/offer/sofa-sage-3-seat');
  await page.getByRole('link', { name: '1 more offer from this showroom' }).click();
  await expect(page).toHaveURL(/\/en\/showrooms#beit-al-reem$/);

  // The chair is its showroom's only offer.
  await page.goto('/en/offer/recliner-office-chair');
  await expect(page.getByRole('link', { name: /more offers? from this showroom/ })).toHaveCount(0);
});
