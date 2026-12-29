import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Cart } from './cart';

// Üres kosárral nincs mit fizetni: a pénztár helyett a kosár nyílik meg.
export const cartGuard: CanActivateFn = () =>
  inject(Cart).count() > 0 || inject(Router).parseUrl('/cart');
