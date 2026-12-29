import { Category, Item } from './item';

// Tiszta függvény: csak a paramétereitől függ, ezért Angular nélkül is tesztelhető.
export function filterItems(
  items: readonly Item[],
  query: string,
  category: Category | null,
): readonly Item[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('hu');

  return items.filter(
    (item) =>
      item.name.toLocaleLowerCase('hu').includes(normalizedQuery) &&
      (category === null || item.category === category),
  );
}
