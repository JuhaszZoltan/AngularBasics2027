import { Component, computed, inject, signal } from '@angular/core';
import { describeError, isRejected } from '../describe-error';
import { Category, Item } from '../item';
import { ItemCard } from '../item-card/item-card';
import { ItemFilter } from '../item-filter/item-filter';
import { ItemStore } from '../item-store';

@Component({
  imports: [ItemCard, ItemFilter],
  selector: 'app-item-list',
  styleUrl: './item-list.css',
  templateUrl: './item-list.html',
})
export class ItemList {
  protected readonly store = inject(ItemStore);

  // A szűrő csak ennek az oldalnak a dolga, ezért nem a közös tárolóban van.
  protected readonly query = signal('');
  protected readonly category = signal<Category | null>(null);

  // Melyik tárgyra várunk választ? Annak a gombja addig nem kattintható.
  protected readonly busyId = signal<number | null>(null);
  protected readonly message = signal<string | null>(null);

  protected readonly visibleItems = computed(() => {
    const query = this.query().trim().toLocaleLowerCase('hu');
    const category = this.category();

    return this.store
      .items()
      .filter(
        (item) =>
          item.name.toLocaleLowerCase('hu').includes(query) &&
          (category === null || item.category === category),
      );
  });

  protected borrow(id: number): Promise<void> {
    return this.run(id, () => this.store.borrow(id));
  }

  protected giveBack(id: number): Promise<void> {
    return this.run(id, () => this.store.giveBack(id));
  }

  // A kölcsönzés és a visszahozás közös kerete: foglalt gomb, hibaüzenet, majd felszabadítás.
  private async run(id: number, action: () => Promise<Item>): Promise<void> {
    this.busyId.set(id);
    this.message.set(null);

    try {
      await action();
    } catch (error) {
      this.message.set(describeError(error));
      // Az elutasítás azt jelenti, hogy a mi adatunk régi: kérjük le újra.
      if (isRejected(error)) {
        this.store.reload();
      }
    } finally {
      this.busyId.set(null);
    }
  }
}
