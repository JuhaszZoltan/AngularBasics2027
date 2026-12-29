import { DatePipe, DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order } from '../order';

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-order-page',
  styleUrl: './order-page.css',
  templateUrl: './order-page.html',
})
export class OrderPage {
  // Az útvonal :code része.
  readonly code = input.required<string>();

  protected readonly orderResource = httpResource<Order>(() => `/api/orders/${this.code()}`);
}
