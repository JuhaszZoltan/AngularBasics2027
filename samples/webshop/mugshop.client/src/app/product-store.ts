import { httpResource } from '@angular/common/http';
import { computed, Service } from '@angular/core';
import { Product } from './product';

@Service()
export class ProductStore {
  private readonly productsResource = httpResource<readonly Product[]>(() => '/api/products');

  // Hiba után a value() kivételt dobna, ezért előbb megkérdezzük, van-e érték.
  readonly products = computed(() =>
    this.productsResource.hasValue() ? this.productsResource.value() : [],
  );
  readonly loading = computed(
    () => this.productsResource.isLoading() && this.products().length === 0,
  );
  readonly error = this.productsResource.error;

  reload(): void {
    this.productsResource.reload();
  }
}
