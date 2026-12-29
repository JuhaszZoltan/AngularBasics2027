// A szerver C#-rekordjainak párja. Ha ott változik valami, itt is át kell vezetni.
export interface Quote {
  readonly subtotal: number;
  readonly discountPercent: number;
  readonly discount: number;
  readonly shipping: number;
  readonly total: number;
  readonly freeShippingFrom: number;
  readonly couponProblem: string | null;
}

export interface OrderItem {
  readonly name: string;
  readonly quantity: number;
  readonly unitPrice: number;
}

export interface Order {
  readonly code: string;
  readonly createdAt: string;
  readonly items: readonly OrderItem[];
  readonly discount: number;
  readonly shipping: number;
  readonly total: number;
}

export interface Customer {
  readonly customerName: string;
  readonly email: string;
  readonly postalCode: string;
  readonly city: string;
  readonly address: string;
}
