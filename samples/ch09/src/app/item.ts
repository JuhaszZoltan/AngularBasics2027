// Uniótípus: csak ez a négy érték létezik, az elgépelést a fordító jelzi.
export type Category = 'tool' | 'kitchen' | 'leisure' | 'party';

export const CATEGORIES: readonly Category[] = ['tool', 'kitchen', 'leisure', 'party'];

// A kódban angol azonosító áll, a képernyőre ez a felirat kerül. A Record miatt egyik sem maradhat
// ki.
export const CATEGORY_LABELS: Record<Category, string> = {
  tool: 'Szerszám',
  kitchen: 'Konyha',
  leisure: 'Szabadidő',
  party: 'Ünnep',
};

export interface Item {
  readonly id: number;
  readonly name: string;
  readonly description: string;
  readonly category: Category;
  readonly deposit: number;
  // Meddig van kölcsönadva (ISO dátum), vagy null, ha elvihető.
  readonly borrowedUntil: string | null;
}

// Új tárgynál az azonosítót és a kölcsönzés állapotát a szerver adja, ezért nincs benne.
export type NewItem = Omit<Item, 'id' | 'borrowedUntil'>;
