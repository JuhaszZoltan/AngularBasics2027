import { Product } from './product';

export type ProductOrder = 'name' | 'cheapest' | 'dearest';

const COMPARERS: Record<ProductOrder, (a: Product, b: Product) => number> = {
  name: (a, b) => a.name.localeCompare(b.name, 'hu'),
  cheapest: (a, b) => a.price - b.price,
  dearest: (a, b) => b.price - a.price,
};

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
