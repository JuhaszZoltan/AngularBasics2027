import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Cart } from './cart';

export const cartGuard: CanActivateFn = () =>
  inject(Cart).count() > 0 || inject(Router).parseUrl('/cart');
