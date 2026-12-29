import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { CATEGORIES, Category, CATEGORY_LABELS, Item } from './item';
import { SEED_ITEMS } from './seed-items';

const LOAN_DAYS = 14;

@Component({
  imports: [DatePipe, DecimalPipe],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('Kölcsönkamra');
  protected readonly categories = CATEGORIES;
  protected readonly categoryLabels = CATEGORY_LABELS;

  // Az állapot. Amit a képernyőn látsz, az mind ebből a három signalból következik.
  protected readonly items = signal<readonly Item[]>(SEED_ITEMS);
  // A kereső és a kategóriaszűrő csak ennek az oldalnak a dolga, ezért itt marad.
  protected readonly query = signal('');
  protected readonly category = signal<Category | null>(null);

  // Kiszámolt érték: magától frissül, ha a tárgyak változnak.
  protected readonly availableCount = computed(
    () => this.items().filter((item) => item.borrowedUntil === null).length,
  );

  // A szűrt lista. Nem tároljuk külön, így nem is térhet el az eredetitől.
  protected readonly visibleItems = computed(() => {
    const query = this.query().trim().toLocaleLowerCase('hu');
    const category = this.category();

    return this.items().filter(
      (item) =>
        item.name.toLocaleLowerCase('hu').includes(query) &&
        (category === null || item.category === category),
    );
  });

  protected borrow(id: number): void {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + LOAN_DAYS);

    this.setBorrowedUntil(id, dueDate.toISOString());
  }

  protected giveBack(id: number): void {
    this.setBorrowedUntil(id, null);
  }

  private setBorrowedUntil(id: number, borrowedUntil: string | null): void {
    // Új tömb készül, benne egyetlen lecserélt tárggyal. Az Angular ebből tudja, hogy változás
    // történt.
    this.items.update((items) =>
      items.map((item) => (item.id === id ? { ...item, borrowedUntil } : item)),
    );
  }
}
