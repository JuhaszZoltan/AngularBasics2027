import { APIRequestContext, expect, Page } from '@playwright/test';

export const CARETAKER = { userName: 'gondnok', password: 'kamra123' };
export const MEMBER = { userName: 'lakó', password: 'lakas123' };

// Belépés a felület nélkül: a tesztadat felvételéhez elég a token.
export async function getToken(request: APIRequestContext): Promise<string> {
  const response = await request.post('/api/login', { data: CARETAKER });
  const { token } = await response.json();

  return token;
}

export async function logIn(page: Page, user = CARETAKER): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Felhasználónév').fill(user.userName);
  await page.getByLabel('Jelszó').fill(user.password);
  await page.getByRole('button', { name: 'Belépek' }).click();
  await expect(page.getByRole('button', { name: 'Kilépés' })).toBeVisible();
}
