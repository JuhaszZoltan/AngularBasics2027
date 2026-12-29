import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { email, form, FormField, FormRoot, pattern, required } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Cart } from '../cart';
import { describeError, fieldError, isRejected } from '../describe-error';
import { FieldErrors } from '../field-errors/field-errors';
import { Customer, Order, Quote } from '../order';
import { OrderSummary } from '../order-summary/order-summary';
import { ProductStore } from '../product-store';

const FIELDS = ['customerName', 'email', 'postalCode', 'city', 'address'] as const;

@Component({
  imports: [FieldErrors, FormField, FormRoot, OrderSummary, RouterLink],
  selector: 'app-checkout',
  styleUrl: './checkout.css',
  templateUrl: './checkout.html',
})
export class Checkout {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly cart = inject(Cart);
  private readonly store = inject(ProductStore);

  protected readonly describeError = describeError;
  protected readonly couponCode = signal('');
  protected readonly message = signal<string | null>(null);

  // Csak azonosító, darab és kuponkód. Árat nem küldünk.
  private readonly basket = computed(() => ({
    items: this.cart.items(),
    couponCode: this.couponCode(),
  }));

  // Ha a kosár vagy a kupon változik, magától új árajánlatot kér. Üres kosárnál (undefined) nincs
  // kérés.
  protected readonly quoteResource = httpResource<Quote>(() =>
    this.cart.count() > 0 ? { url: '/api/quotes', method: 'POST', body: this.basket() } : undefined,
  );
  protected readonly quote = computed(() =>
    this.quoteResource.hasValue() ? this.quoteResource.value() : undefined,
  );

  private readonly customer = signal<Customer>({
    customerName: '',
    email: '',
    postalCode: '',
    city: '',
    address: '',
  });

  protected readonly checkoutForm = form(
    this.customer,
    (path) => {
      // Gyors visszajelzés. Ugyanezeket a szerver is ellenőrzi.
      required(path.customerName, { message: 'Add meg a neved.' });
      required(path.email, { message: 'Add meg az e-mail-címed.' });
      email(path.email, { message: 'Ez nem e-mail-cím.' });
      required(path.postalCode, { message: 'Add meg az irányítószámot.' });
      pattern(path.postalCode, /^[1-9][0-9]{3}$/, { message: 'Négy számjegy legyen.' });
      required(path.city, { message: 'Add meg a települést.' });
      required(path.address, { message: 'Add meg az utcát és a házszámot.' });
    },
    {
      submission: {
        action: async (submitted) => {
          this.message.set(null);

          try {
            const order = await firstValueFrom(
              this.http.post<Order>('/api/orders', {
                ...this.basket(),
                ...this.customer(),
                // Amit a vevő lát. Ha a szerver mást számol, 409-cel válaszol.
                expectedTotal: this.quote()?.total,
              }),
            );
            // Előbb elmegyünk az oldalról, csak utána ürítjük a kosarat: így nem villan fel üres
            // pénztár.
            await this.router.navigate(['/orders', order.code]);
            this.cart.clear();
            this.store.reload();
            return undefined;
          } catch (error) {
            this.message.set(describeError(error));
            if (isRejected(error)) {
              this.quoteResource.reload();
              this.store.reload();
            }

            // A szerver mezőhibái a mezők alá kerülnek.
            return FIELDS.flatMap((field) => {
              const message = fieldError(error, field);
              return message === undefined
                ? []
                : [{ kind: 'server', message, fieldTree: submitted[field] }];
            });
          }
        },
      },
    },
  );
}
