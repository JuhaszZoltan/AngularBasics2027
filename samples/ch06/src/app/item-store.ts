import { computed, effect, Service, signal } from '@angular/core';
import { Item } from './item';
import { SEED_ITEMS } from './seed-items';

const LOAN_DAYS = 14;
const STORAGE_KEY = 'share-shed-items-2';

@Service()
export class ItemStore {
  // Kívülről csak olvasni lehet, módosítani a metódusokon át.
  private readonly itemList = signal<readonly Item[]>(loadItems());

  readonly items = this.itemList.asReadonly();
  readonly availableCount = computed(
    () => this.items().filter((item) => item.borrowedUntil === null).length,
  );

  constructor() {
    // Minden változás után lefut, és elmenti a listát a böngészőbe.
    effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items()));
    });
  }

  borrow(id: number): void {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + LOAN_DAYS);

    this.setBorrowedUntil(id, dueDate.toISOString());
  }

  giveBack(id: number): void {
    this.setBorrowedUntil(id, null);
  }

  private setBorrowedUntil(id: number, borrowedUntil: string | null): void {
    // Új tömb készül, benne egyetlen lecserélt tárggyal.
    this.itemList.update((items) =>
      items.map((item) => (item.id === id ? { ...item, borrowedUntil } : item)),
    );
  }
}

// Az első indításkor még nincs mentett lista, ilyenkor a kezdőadat jön.
function loadItems(): readonly Item[] {
  const saved = localStorage.getItem(STORAGE_KEY);

  return saved === null ? SEED_ITEMS : (JSON.parse(saved) as readonly Item[]);
}
