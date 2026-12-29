import { computed, effect, inject, Service, signal } from '@angular/core';
import { Product } from './product';
import { ProductStore } from './product-store';

// Ezt tároljuk: csak azonosító és darab. Ár nincs benne, mert az elavulhat.
export interface CartItem {
  readonly productId: number;
  readonly quantity: number;
}

// Ezt mutatjuk: a tétel mellé a termék friss adatai.
export interface CartLine {
  readonly product: Product;
  readonly quantity: number;
}

const STORAGE_KEY = 'mug-shop-cart';
const MAX_QUANTITY = 10;

@Service()
export class Cart {
  private readonly store = inject(ProductStore);
  private readonly itemsSignal = signal<readonly CartItem[]>(readItems());

  readonly items = this.itemsSignal.asReadonly();
  readonly count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));

  readonly lines = computed<readonly CartLine[]>(() =>
    this.items().flatMap((item) => {
      const product = this.store.products().find(({ id }) => id === item.productId);
      return product === undefined ? [] : [{ product, quantity: item.quantity }];
    }),
  );
  /** Ami a kosárban van, de a boltban már nincs. */
  readonly discontinued = computed(() =>
    this.store.products().length === 0
      ? []
      : this.items().filter(
          (item) => !this.store.products().some(({ id }) => id === item.productId),
        ),
  );
  // Tájékoztató összeg. Ami számít, azt a szerver számolja ki a pénztárnál.
  readonly subtotal = computed(() =>
    this.lines().reduce((sum, line) => sum + line.product.price * line.quantity, 0),
  );

  // Minden változás után elmenti a kosarat, ezért éli túl a frissítést.
  constructor() {
    effect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items())));
  }

  quantityOf(productId: number): number {
    return this.items().find((item) => item.productId === productId)?.quantity ?? 0;
  }

  maxQuantity(product: Product): number {
    return Math.min(product.stock, MAX_QUANTITY);
  }

  add(product: Product, quantity = 1): void {
    this.setQuantity(product, this.quantityOf(product.id) + quantity);
  }

  // 1 és a készlet (legfeljebb 10) közé szorítja a darabszámot.
  setQuantity(product: Product, quantity: number): void {
    const allowed = Math.min(Math.max(Math.trunc(quantity), 1), this.maxQuantity(product));
    if (allowed < 1) {
      this.remove(product.id);
      return;
    }

    const item: CartItem = { productId: product.id, quantity: allowed };

    this.itemsSignal.update((items) =>
      items.some(({ productId }) => productId === product.id)
        ? items.map((old) => (old.productId === product.id ? item : old))
        : [...items, item],
    );
  }

  remove(productId: number): void {
    this.itemsSignal.update((items) => items.filter((item) => item.productId !== productId));
  }

  removeDiscontinued(): void {
    const gone = this.discontinued();
    this.itemsSignal.update((items) => items.filter((item) => !gone.includes(item)));
  }

  clear(): void {
    this.itemsSignal.set([]);
  }
}

// A localStorage tartalmát a felhasználó átírhatja: hibás adatnál üres kosárral indulunk.
function readItems(): readonly CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as readonly CartItem[];
  } catch {
    return [];
  }
}
