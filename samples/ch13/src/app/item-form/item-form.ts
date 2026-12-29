import { Component, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  FormRoot,
  maxLength,
  min,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';
import { Router } from '@angular/router';
import { describeError, fieldError } from '../describe-error';
import { FieldErrors } from '../field-errors/field-errors';
import { CATEGORIES, CATEGORY_LABELS, NewItem } from '../item';
import { ItemStore } from '../item-store';

const MIN_TOOL_DEPOSIT = 2000;

@Component({
  imports: [FieldErrors, FormField, FormRoot],
  selector: 'app-item-form',
  styleUrl: './item-form.css',
  templateUrl: './item-form.html',
})
export class ItemForm {
  private readonly store = inject(ItemStore);
  private readonly router = inject(Router);

  protected readonly categories = CATEGORIES;
  protected readonly categoryLabels = CATEGORY_LABELS;
  protected readonly message = signal<string | null>(null);

  // Az űrlap adata egy közönséges signal: a mezők ezt írják, a szabályok ezt olvassák.
  private readonly model = signal<NewItem>({
    name: '',
    description: '',
    category: 'tool',
    deposit: 2000,
  });

  protected readonly itemForm = form(
    this.model,
    (path) => {
      // A szabályok. A szerver mindegyiket újra ellenőrzi, itt csak a gyors visszajelzés a cél.
      required(path.name, { message: 'Adj nevet a tárgynak.' });
      minLength(path.name, 3, { message: 'A név legalább 3 betű legyen.' });
      maxLength(path.description, 200, { message: 'A leírás legfeljebb 200 betű lehet.' });
      required(path.deposit, { message: 'Add meg a kauciót. Ha nincs, írj nullát.' });
      min(path.deposit, 0, { message: 'A kaució nem lehet negatív.' });
      validate(path.deposit, ({ value }) =>
        Number.isInteger(value())
          ? undefined
          : { kind: 'integer', message: 'A kaució egész forint legyen.' },
      );
      // Két mezőtől függő szabály: a valueOf egy másik mező értékét olvassa.
      validate(path.deposit, ({ value, valueOf }) =>
        valueOf(path.category) === 'tool' && value() < MIN_TOOL_DEPOSIT
          ? {
              kind: 'toolDeposit',
              message: `Szerszámnál legalább ${MIN_TOOL_DEPOSIT} Ft a kaució.`,
            }
          : undefined,
      );
    },
    {
      submission: {
        // Csak akkor fut le, ha minden szabály teljesül.
        action: async (submitted) => {
          this.message.set(null);

          try {
            const item = await this.store.add(this.model());
            await this.router.navigate(['/items', item.id]);
            return undefined;
          } catch (error) {
            // Ha a szervernek a névvel van baja, a hiba a mező alá kerül. Minden más az űrlap alján
            // jelenik meg.
            const nameError = fieldError(error, 'name');
            if (nameError !== undefined) {
              return { kind: 'server', message: nameError, fieldTree: submitted.name };
            }

            this.message.set(describeError(error));
            return undefined;
          }
        },
      },
    },
  );
}
