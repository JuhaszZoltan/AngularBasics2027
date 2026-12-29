import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Item, NewItem } from './item';

@Service()
export class ItemStore {
  private readonly http = inject(HttpClient);
  // Magától elküldi a kérést, és signalokban adja vissza az eredményt, a töltést és a hibát.
  private readonly itemsResource = httpResource<readonly Item[]>(() => '/api/items', {
    defaultValue: [],
  });

  // Hiba után a value() kivételt dobna, ezért előbb megkérdezzük, van-e érték.
  readonly items = computed(() =>
    this.itemsResource.hasValue() ? this.itemsResource.value() : [],
  );
  // Frissítés közben a régi lista látszik tovább, csak az első betöltés számít töltésnek.
  readonly loading = computed(() => this.itemsResource.isLoading() && this.items().length === 0);
  readonly error = this.itemsResource.error;
  readonly availableCount = computed(
    () => this.items().filter((item) => item.borrowedUntil === null).length,
  );

  reload(): void {
    this.itemsResource.reload();
  }

  // A szerver a kész tárgyat küldi vissza, már azonosítóval. Ezt tesszük a listába, nem azt, amit
  // elküldtünk.
  async add(newItem: NewItem): Promise<Item> {
    const item = await firstValueFrom(this.http.post<Item>('/api/items', newItem));
    this.change((items) => [...items, item]);

    return item;
  }

  // A határidőt a szerver számolja. Ha elutasítja a kérést, itt kivétel keletkezik, és a lista nem
  // változik.
  async borrow(id: number): Promise<Item> {
    const item = await firstValueFrom(this.http.post<Item>(`/api/items/${id}/loan`, null));
    this.replace(item);

    return item;
  }

  async giveBack(id: number): Promise<Item> {
    const item = await firstValueFrom(this.http.delete<Item>(`/api/items/${id}/loan`));
    this.replace(item);

    return item;
  }

  async remove(id: number): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`/api/items/${id}`));
    this.change((items) => items.filter((item) => item.id !== id));
  }

  private replace(changed: Item): void {
    this.change((items) => items.map((item) => (item.id === changed.id ? changed : item)));
  }

  // Ha a lista még nem érkezett meg, nincs mit átírni benne: inkább az egészet újra lekérjük.
  private change(update: (items: readonly Item[]) => readonly Item[]): void {
    if (this.items().length === 0) {
      this.reload();
      return;
    }

    this.itemsResource.value.update(update);
  }
}
