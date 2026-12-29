import { DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartLine } from '../cart';

@Component({
  imports: [DecimalPipe, RouterLink],
  selector: 'app-cart-row',
  styleUrl: './cart-row.css',
  templateUrl: './cart-row.html',
})
export class CartRow {
  readonly line = input.required<CartLine>();
  readonly max = input.required<number>();
  readonly quantityChanged = output<number>();
  readonly removed = output<void>();

  // A kosár visszavághat az engedett darabra, ezért utána a mezőbe is a valódi érték kerül vissza.
  protected change(box: HTMLInputElement): void {
    this.quantityChanged.emit(box.valueAsNumber || 1);
    box.valueAsNumber = this.line().quantity;
  }
}
