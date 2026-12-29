import { httpResource } from '@angular/common/http';
import { computed, Service } from '@angular/core';
import { Item } from './item';

const LOAN_DAYS = 14;

@Service()
export class ItemStore {
  // Magától elküldi a kérést, és signalokban adja vissza az eredményt, a töltést és a hibát.
  private readonly itemsResource = httpResource<readonly Item[]>(() => '/api/items', {
    defaultValue: [],
  });

  // Hiba után a value() kivételt dobna, ezért előbb megkérdezzük, van-e érték.
  readonly items = computed(() =>
    this.itemsResource.hasValue() ? this.itemsResource.value() : [],
  );
  readonly loading = this.itemsResource.isLoading;
  readonly error = this.itemsResource.error;
  readonly availableCount = computed(
    () => this.items().filter((item) => item.borrowedUntil === null).length,
  );

  reload(): void {
    this.itemsResource.reload();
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
    // Egyelőre csak a böngészőben változik, a szerver még nem tud róla.
    this.itemsResource.value.update((items) =>
      items.map((item) => (item.id === id ? { ...item, borrowedUntil } : item)),
    );
  }
}
