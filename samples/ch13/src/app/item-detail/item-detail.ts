import { DatePipe, DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthStore } from '../auth-store';
import { describeError, isRejected } from '../describe-error';
import { CATEGORY_LABELS, Item } from '../item';
import { ItemStore } from '../item-store';

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-item-detail',
  styleUrl: './item-detail.css',
  templateUrl: './item-detail.html',
})
export class ItemDetail {
  private readonly store = inject(ItemStore);
  private readonly router = inject(Router);

  protected readonly auth = inject(AuthStore);

  // Az útvonal :id része. Szövegként érkezik, mert a cím is szöveg.
  readonly id = input.required<string>();

  // A cím függvény: ha az id változik, a kérés magától újra elindul.
  protected readonly itemResource = httpResource<Item>(() => `/api/items/${this.id()}`);
  protected readonly categoryLabels = CATEGORY_LABELS;
  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);

  // A tároló a listát és a fejlécet frissíti, a saját lekérésünkbe nekünk kell betenni a friss
  // tárgyat.
  protected async borrow(item: Item): Promise<void> {
    await this.run(async () => this.itemResource.set(await this.store.borrow(item.id)));
  }

  protected async giveBack(item: Item): Promise<void> {
    await this.run(async () => this.itemResource.set(await this.store.giveBack(item.id)));
  }

  protected async remove(item: Item): Promise<void> {
    if (!confirm(`Biztosan törlöd? ${item.name}`)) {
      return;
    }

    await this.run(async () => {
      await this.store.remove(item.id);
      // Törlés után nincs mit mutatni ezen az oldalon.
      await this.router.navigateByUrl('/');
    });
  }

  // A három művelet közös kerete: foglalt gombok, hibaüzenet, majd felszabadítás.
  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    this.message.set(null);

    try {
      await action();
    } catch (error) {
      this.message.set(describeError(error));
      if (isRejected(error)) {
        this.itemResource.reload();
      }
    } finally {
      this.busy.set(false);
    }
  }
}
