import { expect, test } from '@playwright/test';

test('save two offers, compare them, and close the comparison with Back', async ({ page }) => {
  await page.goto('/en/search');
  const save = page.getByRole('button', { name: /^Save .+ to my list$/ });
  await expect(save).toHaveCount(3);
  await save.first().click();
  // The first heart now reads "Remove…", so the first "Save" is the next offer.
  await save.first().click();
  await expect(page.getByRole('button', { name: /^Remove .+ from my list$/ })).toHaveCount(2);

  await page.getByRole('banner').getByRole('link', { name: 'My list' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'My list' })).toBeVisible();
  await expect(page.getByRole('article')).toHaveCount(2);

  const pick = page.getByRole('checkbox', { name: /^Select .+ to compare$/ });
  await pick.nth(0).check();
  await pick.nth(1).check();
  await page.getByRole('button', { name: 'Compare', exact: true }).click();

  const sheet = page.getByRole('dialog', { name: 'Comparison' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('rowheader', { name: 'Price' })).toBeVisible();

  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(/\/en\/list$/);
});

test('a shared list opens on another phone and can be saved there', async ({ page, browser }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/en/offer/sofa-sage-3-seat');
  await page.getByRole('button', { name: /^Save .+ to my list$/ }).click();
  await page.goto('/en/list');
  await page.getByRole('button', { name: 'Copy link' }).click();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/\/en\/list\?ids=sofa-sage-3-seat$/);

  // A fresh browser has nothing saved: the list comes from the link alone.
  const other = await browser.newContext();
  const friend = await other.newPage();
  await friend.goto(link);
  await expect(
    friend.getByRole('heading', { level: 1, name: 'A list shared with you' }),
  ).toBeVisible();
  await expect(friend.getByRole('article')).toHaveCount(1);
  await friend.getByRole('button', { name: 'Save them to my list' }).click();
  await expect(friend.getByRole('button', { name: 'All saved to your list' })).toBeDisabled();
  await other.close();
});
