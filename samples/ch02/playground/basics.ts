// Uniótípus: csak ez a négy szöveg fogadható el.
type Category = 'tool' | 'kitchen' | 'leisure' | 'party';

// Egy tárgy alakja. A readonly miatt a mezőit létrehozás után nem lehet átírni.
interface Item {
  readonly id: number;
  readonly name: string;
  readonly category: Category;
  readonly deposit: number;
  readonly borrowedUntil: string | null;
}

// Record: minden kategóriához kötelező egy felirat. Ha egy kimarad, nem fordul le.
const CATEGORY_LABELS: Record<Category, string> = {
  tool: 'Szerszám',
  kitchen: 'Konyha',
  leisure: 'Szabadidő',
  party: 'Ünnep',
};

const items: readonly Item[] = [
  { id: 1, name: 'Ütvefúró', category: 'tool', deposit: 8000, borrowedUntil: null },
  { id: 3, name: 'Gofrisütő', category: 'kitchen', deposit: 3000, borrowedUntil: null },
  { id: 5, name: 'Sátor', category: 'leisure', deposit: 12000, borrowedUntil: '2027-01-04' },
];

function totalDeposit(items: readonly Item[]): number {
  let total = 0;

  for (const item of items) {
    total += item.deposit;
  }

  return total;
}

function describe(item: Item): string {
  const label = CATEGORY_LABELS[item.category];

  // A null vizsgálata után a TypeScript már tudja, hogy lent biztosan szöveg van benne.
  if (item.borrowedUntil === null) {
    return `${item.name} (${label}): elvihető`;
  }

  return `${item.name} (${label}): ${item.borrowedUntil.slice(5)} után vihető el`;
}

// Generikus függvény: a T helyére bármilyen típus kerülhet, és a visszatérési érték típusa ehhez
// igazodik.
function findFirst<T>(values: readonly T[], matches: (value: T) => boolean): T | null {
  for (const value of values) {
    if (matches(value)) {
      return value;
    }
  }

  return null;
}

console.log(totalDeposit(items));

for (const item of items) {
  console.log(describe(item));
}

const cheap = findFirst(items, (item) => item.deposit < 5000);
console.log(cheap?.name ?? 'nincs ilyen');

// Másolat egyetlen megváltoztatott mezővel. Az eredeti tárgy nem változik.
const returned: Item = { ...items[2], borrowedUntil: null };
console.log(describe(returned));
console.log(describe(items[2]));
