import { expect, test } from '@playwright/test';
import { logIn } from './log-in';

test.beforeEach(async ({ page }) => {
  await logIn(page);
  await page.getByRole('link', { name: 'Új tárgy' }).click();
  // Az űrlap akkor kész, amikor a kezdőértéke is látszik. Amit ennél előbb írnánk be, azt az első
  // frissítés törölné.
  await expect(page.getByLabel('Kaució (Ft)')).toHaveValue('2000');
});

test('üresen elküldve megmondja, mi hiányzik', async ({ page }) => {
  await page.getByRole('button', { name: 'Felveszem' }).click();

  await expect(page.getByText('Adj nevet a tárgynak.')).toBeVisible();
  await expect(page).toHaveURL('/items/new');
});

test('felvétel után az új tárgy adatlapja nyílik meg', async ({ page }) => {
  const name = `Csocsóasztal ${crypto.randomUUID()}`;

  await page.getByLabel('Név').fill(name);
  await page.getByLabel('Kategória').selectOption('Ünnep');
  await page.getByLabel('Kaució (Ft)').fill('9000');
  await page.getByRole('button', { name: 'Felveszem' }).click();

  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByText('9 000 Ft')).toBeVisible();
});

test('foglalt névnél a mező alatt szól', async ({ page }) => {
  await page.getByLabel('Név').fill('Gofrisütő');
  await page.getByRole('button', { name: 'Felveszem' }).click();

  await expect(page.getByText('Ilyen nevű tárgy már van a kamrában.')).toBeVisible();
});
