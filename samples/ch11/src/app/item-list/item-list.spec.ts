import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ItemStore } from '../item-store';
import { createItem } from '../test-items';
import { ItemList } from './item-list';

describe('ItemList', () => {
  // Hamis tároló: csak annyit tud, amennyit a lista használ belőle.
  const store = {
    items: signal([createItem({ id: 1, name: 'Létra' }), createItem({ id: 2, name: 'Sátor' })]),
    loading: signal(false),
    error: signal(undefined),
    borrow: vi.fn(),
    reload: vi.fn(),
  };

  async function render() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ItemStore, useValue: store }],
    });
    const fixture = TestBed.createComponent(ItemList);
    await fixture.whenStable();

    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  it('minden tárgyhoz kirajzol egy kártyát', async () => {
    const { page } = await render();

    expect(page.querySelectorAll('app-item-card').length).toBe(2);
  });

  it('gépelésre szűkíti a listát', async () => {
    const { fixture, page } = await render();
    const searchBox = page.querySelector('input')!;

    searchBox.value = 'sát';
    // Gépeléskor a böngésző küldene input eseményt, itt nekünk kell.
    searchBox.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(page.querySelectorAll('app-item-card').length).toBe(1);
  });

  it('elutasított kölcsönzésnél üzen, és frissíti a listát', async () => {
    // A következő hívás hibával végződik: ez a 409-es ütközés, két böngészőablak nélkül.
    store.borrow.mockRejectedValueOnce(
      new HttpErrorResponse({ status: 409, error: { title: 'Más elvitte.' } }),
    );
    const { fixture, page } = await render();

    page.querySelector<HTMLButtonElement>('app-item-card button')?.click();
    await fixture.whenStable();

    expect(page.querySelector('[role="alert"]')?.textContent).toContain('Más elvitte.');
    expect(store.reload).toHaveBeenCalledOnce();
  });
});
