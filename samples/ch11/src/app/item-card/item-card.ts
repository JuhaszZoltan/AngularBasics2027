import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS, Item } from '../item';

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-item-card',
  styleUrl: './item-card.css',
  templateUrl: './item-card.html',
})
export class ItemCard {
  // Bemenet: a kártya kívülről kapja a tárgyat.
  readonly item = input.required<Item>();
  readonly busy = input(false);
  // Kimenet: a kártya csak szól, hogy kattintottak. Dönteni a szülő fog.
  readonly borrowed = output<number>();
  readonly returned = output<number>();

  protected readonly categoryLabel = computed(() => CATEGORY_LABELS[this.item().category]);
}
