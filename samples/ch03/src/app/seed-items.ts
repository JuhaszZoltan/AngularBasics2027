import { Item } from './item';

// Kezdőadat, amíg nincs szerver.
export const SEED_ITEMS: readonly Item[] = [
  { id: 1, name: 'Ütvefúró', category: 'tool', deposit: 8000, borrowedUntil: null },
  {
    id: 2,
    name: 'Kihúzható létra',
    category: 'tool',
    deposit: 6000,
    borrowedUntil: '2027-01-08T12:00:00Z',
  },
  { id: 3, name: 'Gofrisütő', category: 'kitchen', deposit: 3000, borrowedUntil: null },
  {
    id: 4,
    name: 'Óriásfazék (30 literes)',
    category: 'kitchen',
    deposit: 2500,
    borrowedUntil: null,
  },
  {
    id: 5,
    name: 'Négyszemélyes sátor',
    category: 'leisure',
    deposit: 12000,
    borrowedUntil: '2027-01-04T12:00:00Z',
  },
  { id: 6, name: 'Szánkó', category: 'leisure', deposit: 2000, borrowedUntil: null },
  { id: 7, name: 'Projektor vászonnal', category: 'party', deposit: 15000, borrowedUntil: null },
  { id: 8, name: 'Mosható poharak (50 db)', category: 'party', deposit: 1500, borrowedUntil: null },
];
