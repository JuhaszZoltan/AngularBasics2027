import { Component, computed, inject, signal } from '@angular/core';
import { Category } from './item';
import { ItemCard } from './item-card/item-card';
import { ItemFilter } from './item-filter/item-filter';
import { ItemStore } from './item-store';
import { Navbar } from './navbar/navbar';

@Component({
  imports: [ItemCard, ItemFilter, Navbar],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(ItemStore);

  // A kereső és a kategóriaszűrő csak ennek az oldalnak a dolga, ezért itt marad.
  protected readonly query = signal('');
  protected readonly category = signal<Category | null>(null);

  // A szűrt lista. Nem tároljuk külön, így nem is térhet el az eredetitől.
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
