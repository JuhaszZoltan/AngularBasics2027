import { APIRequestContext } from '@playwright/test';

export async function createItem(request: APIRequestContext, label: string): Promise<string> {
  // Egyedi név: a tesztek így akkor sem zavarják egymást, ha egyszerre futnak.
  const name = `${label} ${crypto.randomUUID()}`;

  const response = await request.post('/api/items', {
    data: { name, description: 'Tesztadat', category: 'leisure', deposit: 1000 },
  });
  if (!response.ok()) {
    throw new Error(`Nem sikerült felvenni a tesztadatot: ${response.status()}`);
  }

  return name;
}
