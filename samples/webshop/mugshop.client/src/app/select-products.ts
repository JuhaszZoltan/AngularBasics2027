import { Product } from './product';

export type ProductOrder = 'name' | 'cheapest' | 'dearest';

const COMPARERS: Record<ProductOrder, (a: Product, b: Product) => number> = {
  // Magyar ábécé szerint: az „Ö” nem a „Z” után jön.
  name: (a, b) => a.name.localeCompare(b.name, 'hu'),
  cheapest: (a, b) => a.price - b.price,
  dearest: (a, b) => b.price - a.price,
};

// Tiszta függvény: szűr, majd rendez. A filter új tömböt ad, ezért a sort nem az eredetit keveri
// össze.
export function selectProducts(
  products: readonly Product[],
  query: string,
  category: string | null,
  order: ProductOrder,
): readonly Product[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('hu');

  return products
    .filter(
      (product) =>
        product.name.toLocaleLowerCase('hu').includes(normalizedQuery) &&
        (category === null || product.category === category),
    )
    .sort(COMPARERS[order]);
}
