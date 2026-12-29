import { APIRequestContext } from '@playwright/test';
import { getToken } from './log-in';

export async function createItem(request: APIRequestContext, label: string): Promise<string> {
  // Egyedi név: a tesztek így akkor sem zavarják egymást, ha egyszerre futnak.
  const name = `${label} ${crypto.randomUUID()}`;

  const response = await request.post('/api/items', {
    headers: { Authorization: `Bearer ${await getToken(request)}` },
    data: { name, description: 'Tesztadat', category: 'leisure', deposit: 1000 },
  });
  if (!response.ok()) {
    throw new Error(`Nem sikerült felvenni a tesztadatot: ${response.status()}`);
  }

  return name;
}
