import { Item } from './item';

// Mintatárgy a tesztekhez: csak azt kell megadni, ami az adott tesztben számít.
export function createItem(changes: Partial<Item> = {}): Item {
  return {
    id: 1,
    name: 'Létra',
    description: 'Hat méteres.',
    category: 'tool',
    deposit: 5000,
    borrowedUntil: null,
    ...changes,
  };
}
