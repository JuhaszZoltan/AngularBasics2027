import { Component, model } from '@angular/core';
import { CATEGORIES, Category, CATEGORY_LABELS } from '../item';

@Component({
  imports: [],
  selector: 'app-item-filter',
  styleUrl: './item-filter.css',
  templateUrl: './item-filter.html',
})
export class ItemFilter {
  // Kétirányú kapcsolat: a szülő is beállíthatja, és a változás hozzá is visszajut.
  readonly query = model('');
  readonly category = model<Category | null>(null);

  protected readonly categories = CATEGORIES;
  protected readonly categoryLabels = CATEGORY_LABELS;
}
