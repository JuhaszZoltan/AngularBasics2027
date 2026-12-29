import { DatePipe, DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS, Item } from '../item';

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-item-detail',
  styleUrl: './item-detail.css',
  templateUrl: './item-detail.html',
})
export class ItemDetail {
  // Az útvonal :id része. Szövegként érkezik, mert a cím is szöveg.
  readonly id = input.required<string>();

  // A cím függvény: ha az id változik, a kérés magától újra elindul.
  protected readonly itemResource = httpResource<Item>(() => `/api/items/${this.id()}`);
  protected readonly categoryLabels = CATEGORY_LABELS;
}
