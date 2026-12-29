import { Component, computed, inject, signal } from '@angular/core';
import { Cart } from '../cart';
import { ProductCard } from '../product-card/product-card';
import { ProductFilter } from '../product-filter/product-filter';
import { ProductStore } from '../product-store';
import { ProductOrder, selectProducts } from '../select-products';

@Component({
  imports: [ProductCard, ProductFilter],
  selector: 'app-product-list',
  styleUrl: './product-list.css',
  templateUrl: './product-list.html',
})
export class ProductList {
  protected readonly store = inject(ProductStore);
  protected readonly cart = inject(Cart);

  protected readonly query = signal('');
  protected readonly category = signal<string | null>(null);
  protected readonly order = signal<ProductOrder>('name');

  // A kategóriák a termékekből jönnek: a Set kiszűri az ismétlődést.
  protected readonly categories = computed(() => [
    ...new Set(this.store.products().map((product) => product.category)),
  ]);
  protected readonly visibleProducts = computed(() =>
    selectProducts(this.store.products(), this.query(), this.category(), this.order()),
  );
}
