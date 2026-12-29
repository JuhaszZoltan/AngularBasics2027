import { expect, test } from '@playwright/test';
import { CARETAKER, logIn, MEMBER } from './log-in';

test('belépés után oda kerül, ahová indult', async ({ page }) => {
  await page.goto('/items/new');
  await expect(page.getByRole('heading', { name: 'Belépés' })).toBeVisible();

  await page.getByLabel('Felhasználónév').fill(CARETAKER.userName);
  await page.getByLabel('Jelszó').fill(CARETAKER.password);
  await page.getByRole('button', { name: 'Belépek' }).click();

  await expect(page).toHaveURL('/items/new');
});

test('hibás jelszónál üzenetet kap', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Felhasználónév').fill('gondnok');
  await page.getByLabel('Jelszó').fill('rossz');
  await page.getByRole('button', { name: 'Belépek' }).click();

  await expect(page.getByRole('alert')).toContainText('Hibás felhasználónév vagy jelszó.');
});

test('a lakó nem lát gondnoki műveleteket', async ({ page }) => {
  await logIn(page, MEMBER);
  await expect(page.getByRole('link', { name: 'Új tárgy' })).toBeHidden();

  await page.getByRole('link', { name: 'Gofrisütő' }).click();
  await expect(page.getByRole('button', { name: 'Kölcsönveszem' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Törlés' })).toBeHidden();
});
