import { Routes } from '@angular/router';
import { cartGuard } from './cart-guard';
import { CartPage } from './cart-page/cart-page';
import { Checkout } from './checkout/checkout';
import { NotFound } from './not-found/not-found';
import { OrderPage } from './order-page/order-page';
import { ProductDetail } from './product-detail/product-detail';
import { ProductList } from './product-list/product-list';

export const routes: Routes = [
  { path: '', component: ProductList, title: 'Bögrebolt' },
  { path: 'products/:id', component: ProductDetail, title: 'Bögre – Bögrebolt' },
  { path: 'cart', component: CartPage, title: 'Kosár – Bögrebolt' },
  {
    path: 'checkout',
    component: Checkout,
    canActivate: [cartGuard],
    title: 'Pénztár – Bögrebolt',
  },
  { path: 'orders/:code', component: OrderPage, title: 'Rendelés – Bögrebolt' },
  { path: '**', component: NotFound, title: 'Nincs ilyen oldal – Bögrebolt' },
];
