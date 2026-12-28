import { DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Cart } from '../cart';
import { CartRow } from '../cart-row/cart-row';
import { ProductStore } from '../product-store';

@Component({
  imports: [CartRow, DecimalPipe, RouterLink],
  selector: 'app-cart-page',
  styleUrl: './cart-page.css',
  templateUrl: './cart-page.html',
})
export class CartPage {
  protected readonly cart = inject(Cart);
  protected readonly store = inject(ProductStore);
}
