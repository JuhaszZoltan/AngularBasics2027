import { expect, test } from '@playwright/test';
import { createItem } from './create-item';

test('a kölcsönzés frissítés után is megmarad', async ({ page, request }) => {
  const name = await createItem(request, 'Tollasütő');
  await page.goto('/');

  // A lokátor nem elem, hanem keresési szabály: minden használatkor újra keres.
  const card = page.locator('app-item-card').filter({ hasText: name });
  await card.getByRole('button', { name: 'Kölcsönveszem' }).click();
  await expect(card.getByRole('button', { name: 'Visszahozták' })).toBeVisible();

  await page.reload();
  await expect(card.getByRole('button', { name: 'Visszahozták' })).toBeVisible();
});

test('ha valaki gyorsabb volt, a második üzenetet kap', async ({ browser, request }) => {
  const name = await createItem(request, 'Fűnyíró');
  // Két külön böngészőlap, mintha két ember nézné egyszerre a listát.
  const firstPage = await browser.newPage();
  const secondPage = await browser.newPage();
  await firstPage.goto('/');
  await secondPage.goto('/');

  const firstCard = firstPage.locator('app-item-card').filter({ hasText: name });
  const secondCard = secondPage.locator('app-item-card').filter({ hasText: name });
  await expect(secondCard).toBeVisible();

  await firstCard.getByRole('button', { name: 'Kölcsönveszem' }).click();
  await expect(firstCard.getByRole('button', { name: 'Visszahozták' })).toBeVisible();
  await secondCard.getByRole('button', { name: 'Kölcsönveszem' }).click();

  await expect(secondPage.getByRole('alert')).toContainText('közben más elvitte');
  await expect(secondCard.getByRole('button', { name: 'Visszahozták' })).toBeVisible();
});

test('leállt szervernél hibaüzenet és Újra gomb látszik', async ({ page }) => {
  // A kérést elkapjuk, és 500-as hibával válaszolunk rá: a szervert nem kell leállítani.
  await page.route('/api/items', (route) => route.fulfill({ status: 500 }));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('nem érhető el');

  await page.unroute('/api/items');
  await page.getByRole('button', { name: 'Újra' }).click();

  await expect(page.getByRole('link', { name: 'Gofrisütő' })).toBeVisible();
});
