import { Component, computed, inject, signal } from '@angular/core';
import { Category } from '../item';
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
}
