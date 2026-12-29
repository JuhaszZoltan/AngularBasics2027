import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS } from '../item';
import { ItemStore } from '../item-store';

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-item-detail',
  styleUrl: './item-detail.css',
  templateUrl: './item-detail.html',
})
export class ItemDetail {
  private readonly store = inject(ItemStore);

  // Az útvonal :id része. Szövegként érkezik, mert a cím is szöveg.
  readonly id = input.required({ transform: numberAttribute });

  protected readonly item = computed(() =>
    this.store.items().find((item) => item.id === this.id()),
  );
  protected readonly categoryLabels = CATEGORY_LABELS;
}
