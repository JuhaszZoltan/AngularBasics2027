import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ItemStore } from './item-store';
import { createItem } from './test-items';

describe('ItemStore', () => {
  let server: HttpTestingController;
  let store: ItemStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    server = TestBed.inject(HttpTestingController);
    store = TestBed.inject(ItemStore);

    // A httpResource csak ekkor küldi el a kérését, a hamis szerver pedig itt válaszol rá.
    TestBed.tick();
    server.expectOne('/api/items').flush([createItem({ id: 1 }), createItem({ id: 2 })]);
    await TestBed.inject(ApplicationRef).whenStable();
  });

  // Elbukik, ha maradt olyan kérés, amelyre egyik teszt sem számított.
  afterEach(() => server.verify());

  it('induláskor letölti a listát', () => {
    expect(store.items().length).toBe(2);
    expect(store.availableCount()).toBe(2);
  });

  it('kölcsönzéskor szól a szervernek, és átveszi a válaszát', async () => {
    // Szándékosan nincs előtte await: előbb válaszolnia kell a szervernek, csak utána várhatunk rá.
    const borrowing = store.borrow(1);

    const request = server.expectOne('/api/items/1/loan');
    expect(request.request.method).toBe('POST');
    request.flush(createItem({ id: 1, borrowedUntil: '2030-01-15T12:00:00Z' }));
    await borrowing;

    expect(store.availableCount()).toBe(1);
  });

  it('ha a szerver elutasítja, a lista nem változik', async () => {
    const borrowing = store.borrow(1);

    server
      .expectOne('/api/items/1/loan')
      .flush(
        { title: 'Ezt a tárgyat közben más elvitte.' },
        { status: 409, statusText: 'Conflict' },
      );

    await expect(borrowing).rejects.toThrow();
    expect(store.availableCount()).toBe(2);
  });
});
