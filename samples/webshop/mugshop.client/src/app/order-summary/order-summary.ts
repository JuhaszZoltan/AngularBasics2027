import { DecimalPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { Quote } from '../order';

@Component({
  imports: [DecimalPipe],
  selector: 'app-order-summary',
  styleUrl: './order-summary.css',
  templateUrl: './order-summary.html',
})
export class OrderSummary {
  readonly quote = input.required<Quote | undefined>();
  readonly calculating = input.required<boolean>();
  readonly submitting = input.required<boolean>();
  readonly couponEntered = output<string>();
}
