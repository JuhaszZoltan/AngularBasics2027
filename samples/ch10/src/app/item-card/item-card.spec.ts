import { ApplicationRef, inputBinding, outputBinding, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { createItem } from '../test-items';
import { ItemCard } from './item-card';

describe('ItemCard', () => {
  const item = signal(createItem());
  // Üres függvény, amely megjegyzi, hányszor és mivel hívták.
  const borrowed = vi.fn();
  let card: HTMLElement;

  beforeEach(async () => {
    item.set(createItem({ id: 7, name: 'Projektor' }));
    borrowed.mockClear();

    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ItemCard, {
      // Ugyanaz, mint sablonban az [item]="…" és a (borrowed)="…".
      bindings: [inputBinding('item', item), outputBinding('borrowed', borrowed)],
    });
    await fixture.whenStable();
    card = fixture.nativeElement;
  });

  it('kiírja a tárgy nevét', () => {
    expect(card.querySelector('h2')?.textContent).toContain('Projektor');
  });

  it('kattintásra elküldi a tárgy azonosítóját', () => {
    card.querySelector('button')?.click();

    expect(borrowed).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('kölcsönadott tárgynál a visszahozás gombja látszik', async () => {
    item.set(createItem({ borrowedUntil: '2030-01-15T12:00:00Z' }));
    await TestBed.inject(ApplicationRef).whenStable();

    expect(card.querySelector('button')?.textContent).toContain('Visszahozták');
  });
});
