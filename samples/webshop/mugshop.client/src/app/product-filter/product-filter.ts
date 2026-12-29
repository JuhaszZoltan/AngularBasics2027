import { Component, input, model } from '@angular/core';
import { ProductOrder } from '../select-products';

@Component({
  imports: [],
  selector: 'app-product-filter',
  styleUrl: './product-filter.css',
  templateUrl: './product-filter.html',
})
export class ProductFilter {
  readonly categories = input.required<readonly string[]>();
  readonly query = model('');
  readonly category = model<string | null>(null);
  readonly order = model<ProductOrder>('name');

  protected selectOrder(value: string): void {
    this.order.set(value as ProductOrder);
  }
}
