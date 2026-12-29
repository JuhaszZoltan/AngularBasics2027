import { filterItems } from './filter-items';
import { createItem } from './test-items';

describe('filterItems', () => {
  const ladder = createItem({ id: 1, name: 'Létra', category: 'tool' });
  const pot = createItem({ id: 2, name: 'Óriásfazék', category: 'kitchen' });
  const items = [ladder, pot];

  it('üres keresésre mindent visszaad', () => {
    const result = filterItems(items, '', null);

    expect(result).toEqual([ladder, pot]);
  });

  it('a kategóriára is szűr', () => {
    const result = filterItems(items, '', 'kitchen');

    expect(result).toEqual([pot]);
  });

  it('a kategóriának és a keresőszónak egyszerre kell teljesülnie', () => {
    const result = filterItems(items, 'létra', 'kitchen');

    expect(result).toEqual([]);
  });

  // Ugyanaz a teszt három adattal: nagybetű, ékezet, fölösleges szóköz.
  it.each(['óriás', 'ÓRIÁS', '  fazék  '])('megtalálja erre: "%s"', (query) => {
    expect(filterItems(items, query, null)).toEqual([pot]);
  });
});
