import { DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Cart } from '../cart';
import { Product } from '../product';

@Component({
  imports: [DecimalPipe, RouterLink],
  selector: 'app-product-detail',
  styleUrl: './product-detail.css',
  templateUrl: './product-detail.html',
})
export class ProductDetail {
  private readonly router = inject(Router);

  protected readonly cart = inject(Cart);

  readonly id = input.required<string>();

  protected readonly productResource = httpResource<Product>(() => `/api/products/${this.id()}`);

  protected async addToCart(product: Product, quantity: number): Promise<void> {
    this.cart.add(product, quantity);
    await this.router.navigateByUrl('/cart');
  }
}
