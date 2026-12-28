# 9. Űrlapok

A kamrába új tárgyak érkeznek, és valakinek be kell írnia az adataikat. Ebben a fejezetben elkészül az **Új tárgy** oldal. Egy űrlapot kirakni könnyű. Az a nehéz, hogy menet közben segítse a kitöltőt: szóljon, ha valami hiányzik, de ne piroslódjon az első másodperctől, és azt is jelezze, amit csak a szerver tud.

![Az űrlap megmondja, mi hiányzik](img/ch09.png)

**Ismétlés, ha kell:**

- HTML-űrlap, `label`, `input`, `select`: [Web forms](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms) (MDN)
- Bootstrap: [Form controls](https://getbootstrap.com/docs/5.3/forms/form-control/) és [Validation](https://getbootstrap.com/docs/5.3/forms/validation/)
- ebből a jegyzetből: `HttpClient` és hibakezelés ([8. fejezet](08-saving-data.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **Signal Forms** | Az Angular űrlapkezelője: az űrlap adata egy signal, minden mezőnek állapota van. |
| **modell** (model) | Az a signal, amelyben az űrlap adatai vannak. |
| **validátor** (validator) | Szabály, amely megmondja, jó-e egy mező értéke. |
| **`touched`** | Igaz, ha a felhasználó már járt a mezőben, és kilépett belőle. |

> **Régebbi kódban** `ngModel`, `FormGroup` vagy `FormControl` szerepel. Ezek a korábbi űrlapkezelők, ma is működnek. A Signal Forms a 22-es változatban lett végleges, új projektben ezt érdemes használni.

## 9.1. Mit küldünk el?

Az új tárgynak nincs még azonosítója, azt a szerver adja, és nem is lehet kölcsönadva. Az `item.ts` végére kerül a típusa:

```ts
export type NewItem = Omit<Item, 'id' | 'borrowedUntil'>;
```

Az **`Omit`** egy meglévő típusból készít újat, néhány tulajdonság nélkül. Ha az `Item` később bővül, a `NewItem` vele együtt változik.

Az `item-store.ts`-ben az importba felkerül a `NewItem`, a `borrow` elé pedig egy új metódus:

```ts
async add(newItem: NewItem): Promise<Item> {
  const item = await firstValueFrom(this.http.post<Item>('/api/items', newItem));
  this.change((items) => [...items, item]);

  return item;
}
```

A `post` második paramétere most nem `null`, hanem az elküldendő adat. Az Angular alakítja JSON-ná.

## 9.2. Az első változat: adat és mezők

```text
ng g c item-form
```

Az `item-form.ts` egyelőre szabályok nélkül:

```ts
import { Component, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { CATEGORIES, CATEGORY_LABELS, NewItem } from '../item';

@Component({
  imports: [FormField],
  selector: 'app-item-form',
  styleUrl: './item-form.css',
  templateUrl: './item-form.html',
})
export class ItemForm {
  protected readonly categories = CATEGORIES;
  protected readonly categoryLabels = CATEGORY_LABELS;

  private readonly model = signal<NewItem>({
    name: '',
    description: '',
    category: 'tool',
    deposit: 2000,
  });

  protected readonly itemForm = form(this.model);
}
```

A `model` közönséges signal, benne az üres űrlap kezdőértékeivel. A **`form`** ráépít egy űrlapot: minden tulajdonságból mező lesz, `itemForm.name`, `itemForm.deposit` és így tovább.

A sablonban a **`[formField]`** köti össze a mezőt a beviteli elemmel, oda-vissza. Az `item-form.html`:

```html
<h1>Új tárgy a kamrába</h1>

<form class="col-md-8 col-lg-6">
  <div class="mb-3">
    <label class="form-label" for="name">Név</label>
    <input id="name" type="text" class="form-control" [formField]="itemForm.name" />
  </div>

  <div class="mb-3">
    <label class="form-label" for="category">Kategória</label>
    <select id="category" class="form-select" [formField]="itemForm.category">
      @for (option of categories; track option) {
        <option [value]="option">{{ categoryLabels[option] }}</option>
      }
    </select>
  </div>

  <div class="mb-3">
    <label class="form-label" for="deposit">Kaució (Ft)</label>
    <input id="deposit" type="number" class="form-control" [formField]="itemForm.deposit" />
  </div>

  <div class="mb-3">
    <label class="form-label" for="description">Leírás</label>
    <textarea
      id="description"
      rows="3"
      class="form-control"
      [formField]="itemForm.description"
    ></textarea>
  </div>
</form>
```

Ha elírod egy mező nevét, például `itemForm.nev`, a program le sem fordul: `Property 'nev' does not exist on type 'FieldTree<NewItem…>'`. A szám típusú mezőből szám érkezik a modellbe, nem szöveg, nem kell átalakítani.

Kell még egy útvonal az `app.routes.ts`-be:

```ts
{ path: 'items/new', component: ItemForm, title: 'Új tárgy – Kölcsönkamra' },
{ path: 'items/:id', component: ItemDetail, title: 'Adatlap – Kölcsönkamra' },
```

**A sorrend itt számít.** Az `items/:id` az `items/new` címre is illik, a `new` lenne az azonosító. Ha fordítva írod, az űrlap helyén ez fogad: „Nincs ilyen tárgy”. A konkrét cím mindig a paraméteres elé kerül.

A `navbar.html`-ben a két menüpont közé:

```html
<li class="nav-item">
  <a
    class="nav-link text-reset"
    routerLink="/items/new"
    routerLinkActive="active"
    ariaCurrentWhenActive="page"
  >
    Új tárgy
  </a>
</li>
```

## 9.3. Szabályok

A `form` második paramétere egy függvény, amely felsorolja a szabályokat:

```ts
protected readonly itemForm = form(this.model, (path) => {
  required(path.name, { message: 'Adj nevet a tárgynak.' });
  minLength(path.name, 3, { message: 'A név legalább 3 betű legyen.' });
  maxLength(path.description, 200, { message: 'A leírás legfeljebb 200 betű lehet.' });
  required(path.deposit, { message: 'Add meg a kauciót. Ha nincs, írj nullát.' });
  min(path.deposit, 0, { message: 'A kaució nem lehet negatív.' });
});
```

A `required`, a `minLength` és társai a `@angular/forms/signals` csomagból jönnek. A `path` nem az adat, hanem a mezők „térképe”: azt mondja meg, **melyik** mezőre vonatkozik a szabály.

A `maxLength` a beviteli elemre a HTML `maxlength` attribútumát is ráteszi, ezért gépelni eleve nem lehet 200 betűnél többet. A szabály így is kell: a kódból beállított értékre a HTML-attribútum nem vonatkozik.

A saját szabályhoz a **`validate`** való. A számmezőbe tört szám is beírható, a kaució viszont egész forint. A többi szabály után:

```ts
validate(path.deposit, ({ value }) =>
  Number.isInteger(value())
    ? undefined
    : { kind: 'integer', message: 'A kaució egész forint legyen.' },
);
```

A függvény `undefined` értéket ad, ha minden rendben, különben egy hibát. A `value()` a mező értéke.

Egy szabály másik mezőt is megnézhet. A kamrában szerszámot csak legalább 2000 forint kaucióval adunk ki. Az importok alá:

```ts
const MIN_TOOL_DEPOSIT = 2000;
```

A szabályok végére pedig:

```ts
validate(path.deposit, ({ value, valueOf }) =>
  valueOf(path.category) === 'tool' && value() < MIN_TOOL_DEPOSIT
    ? {
        kind: 'toolDeposit',
        message: `Szerszámnál legalább ${MIN_TOOL_DEPOSIT} Ft a kaució.`,
      }
    : undefined,
);
```

A `value()` a mező saját értéke, a `valueOf` egy **másik** mezőé. Ezért ha a kategóriát „Konyhára” állítod, a kaució hibája magától eltűnik.

## 9.4. Mikor szóljunk?

Minden mezőnek van állapota, amelyet a mező meghívásával érsz el: `itemForm.name().touched()`. Az első zárójel a mező állapotát adja, a második kiolvassa belőle a signalt.

| Signal | Mit mond meg? |
|---|---|
| `value()` | a mező értéke |
| `errors()` | a hibák listája |
| `valid()`, `invalid()` | rendben van-e |
| `touched()` | járt-e már itt a felhasználó |
| `submitting()` | éppen küldés alatt van-e |

Az üres név már az oldal megnyitásakor hibás, de akkor még udvariatlanság lenne szólni. A hiba ezért csak akkor jelenik meg, ha a mező `touched`. Ez minden mezőnél ugyanaz, tehát legyen saját komponense:

```text
ng g c field-errors
```

A `field-errors.ts`:

```ts
import { Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

@Component({
  imports: [],
  selector: 'app-field-errors',
  styleUrl: './field-errors.css',
  templateUrl: './field-errors.html',
})
export class FieldErrors {
  readonly field = input.required<FieldTree<unknown>>();
}
```

A `field-errors.html`:

```html
@if (field()().touched() && field()().errors().at(0); as error) {
  <p class="text-danger mb-0" role="alert">{{ error.message }}</p>
}
```

A `field()` a bemenet (egy mező), a `field()()` a mező állapota. Csak az első hibát mutatjuk. Az üres kaucióra egyszerre több szabály is panaszkodik, de a felhasználónak egy teendő is elég.

A komponens a mezők alá kerül, például:

```html
<input id="name" type="text" class="form-control" [formField]="itemForm.name" />
<app-field-errors [field]="itemForm.name" />
```

Ugyanígy a kaució és a leírás alá.

A piros keretet a Bootstrap `is-invalid` osztálya adja. Nem kell mezőnként megírni, az `app.config.ts`-ben egyszer beállítható az összes űrlapra:

```ts
import { provideSignalFormsConfig } from '@angular/forms/signals';
```

```ts
provideSignalFormsConfig({
  classes: {
    'is-invalid': (formField) => formField.state().touched() && formField.state().invalid(),
  },
}),
```

## 9.5. Küldés

Az `item-form.ts` végleges alakja:

```ts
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

  private readonly model = signal<NewItem>({
    name: '',
    description: '',
    category: 'tool',
    deposit: 2000,
  });

  protected readonly itemForm = form(
    this.model,
    (path) => {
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
        action: async (submitted) => {
          this.message.set(null);

          try {
            const item = await this.store.add(this.model());
            await this.router.navigate(['/items', item.id]);
            return undefined;
          } catch (error) {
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
```

A `form` harmadik paramétere mondja meg, mi történjen küldéskor. Az `action` előtt az Angular elvégzi a rutinmunkát: minden mezőt `touched` állapotba tesz, hogy a hibák előjöjjenek, és ha bármelyik szabály sérül, az `action` **le sem fut**.

Az `action` kétféleképp végződhet:

- `undefined`: nincs mit jelenteni az űrlapnak.
- Egy hibaobjektum a `fieldTree`-vel: a szervernek egy konkrét mezővel van baja. A hiba a mező alatt jelenik meg, mintha helyi szabály lenne, és eltűnik, amint a felhasználó átírja a mezőt.

A szerver a foglalt nevet így jelzi: `{ "title": "Hibás adatok.", "errors": { "name": "Ilyen nevű tárgy már van a kamrában." } }`. A kiolvasásához a `describe-error.ts` bővül. Az `ApiError` kap egy sort:

```ts
interface ApiError {
  readonly title: string;
  readonly errors?: Record<string, string>;
}
```

A fájl végére pedig:

```ts
export function fieldError(error: unknown, field: string): string | undefined {
  return isRejected(error) ? (error.error as ApiError).errors?.[field] : undefined;
}
```

A **`?.`** csak akkor lép tovább, ha van mibe. Ha a válaszban nincs `errors`, az eredmény `undefined`, nem kivétel.

> **Saját ASP.NET Core API-t kötnél rá?**
>
> Ott az `errors` kulcsa alapból nagybetűs, az értéke pedig tömb: `"errors": { "Name": ["…"] }`. A fenti `fieldError` ezt nem találja meg. A [13. fejezetben](13-release.md) kap egy változatot, amely mindkét alakot érti.

A sablonban a `<form>` megkapja a **`[formRoot]`** kötést, az aljára pedig az üzenet és a gomb kerül:

```html
<form [formRoot]="itemForm" class="col-md-8 col-lg-6">
```

```html
@if (message(); as text) {
  <div class="alert alert-warning" role="alert">{{ text }}</div>
}

<button type="submit" class="btn btn-primary" [disabled]="itemForm().submitting()">
  Felveszem
</button>
```

A gomb csak küldés közben tiltott, hibás adatoknál **nem**. Egy szürke gomb nem mondja meg, mi a baj. Ha viszont rá lehet kattintani, a hiányzó mezők pirosak lesznek, és mindegyik alatt ott az ok.

> **Tipikus hiba: kattintásra újratöltődik az oldal**
>
> Ha a `[formRoot]` lemarad, a böngésző a saját szokása szerint küldi el az űrlapot: újratölti az oldalt, a mezők kiürülnek, a címsorba pedig ilyesmi kerül: `/items/new?ng.form0.name=…`. A fordító annyit jelez, hogy a `FormRoot` importot nem használod (`NG8113`). Érdemes elolvasni a figyelmeztetéseket is.

> **Miért nem az űrlaphoz tartozik a „nem érhető el” üzenet?**
>
> Visszaadhatnánk azt is hibaként, `fieldTree` nélkül. Akkor viszont az **egész űrlap** hibás lenne, és hibás űrlapot az Angular nem küld el. A szerver hiába indulna újra, a **Felveszem** gomb addig nem csinálna semmit, amíg a felhasználó át nem ír valamit. A hiba nem az adatokban van, ezért külön signalba kerül.

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Megnyitod az **Új tárgy** oldalt. | Semmi sem piros. |
| Belekattintasz a névbe, majd kilépsz belőle. | „Adj nevet a tárgynak.” |
| Beírod, hogy `ab`. | „A név legalább 3 betű legyen.” |
| Szerszámnál `1000` a kaució. | „Szerszámnál legalább 2000 Ft a kaució.” |
| A kaució `2000,5`. | „A kaució egész forint legyen.” |
| Visszaírod `1000`-re, és a kategóriát „Konyhára” váltod. | A hiba eltűnik. |
| A név „Gofrisütő”, és elküldöd. | „Ilyen nevű tárgy már van a kamrában.”, a terminálban `-> 400`. |
| Átírod a nevet, leállítod a szervert, és elküldöd. | „A kamra most nem érhető el…”, az adatok a helyükön maradnak. |
| Elindítod a szervert, és újra elküldöd. | Megnyílik az új tárgy adatlapja, a fejléc számlálója eggyel nőtt. |

## Összefoglalás

- Az űrlap adata egy signal, a `form` épít rá mezőket, a `[formField]` köti őket a HTML-elemekhez.
- A szabályok egy helyen vannak, a TypeScript-kódban. Saját szabály: `validate`, másik mező értéke: `valueOf`.
- Hibát akkor mutass, ha a mező `touched`, vagy ha a felhasználó már küldeni próbált.
- A `[formRoot]` küldéskor ellenőriz, és csak hibátlan űrlapnál futtatja az `action`-t.
- A szerver mezőhibája mehet vissza a mezőhöz. A hálózati hiba nem az űrlap hibája.
- A böngészőben futó ellenőrzés kényelem, a szerveré kötelező.

**Döntsd el:** hol kell ellenőrizni: a böngészőben, a szerveren vagy mindkettőben?

1. A név nem üres.
2. Ilyen nevű tárgy még nincs.
3. A felhasználónak joga van tárgyat felvenni.

**Gyakorló feladatok**

1. A leírás alatt jelenjen meg, hány betű maradt: „Még 164 betű”. Melyik signalból számolod?
2. Tedd elérhetővé a **Mégse** gombot, amely visszavisz a listára. Miért kell rá a `type="button"`?
3. Készíts `/items/:id/edit` oldalt, amely a meglévő adatokkal indul, és `PUT` kéréssel ment. A szerver ezt már tudja. Mennyi használható fel az `ItemForm`-ból?
4. Félig kitöltött űrlapról ne lehessen véletlenül elnavigálni. Nézz utána a `canDeactivate` útvonalőrnek és a mezők `dirty()` signaljának.

**Megoldás a „Döntsd el” részhez:** 1. mindkettőben, 2. a szerveren, mert csak ő látja az összes tárgyat, 3. a szerveren. A gombot a böngészőben is elrejtheted, de az nem védelem.

**Továbbolvasás:** [Forms with signals](https://angular.dev/essentials/signal-forms), [Validation](https://angular.dev/guide/forms/signals/validation), [Form submission](https://angular.dev/guide/forms/signals/form-submission) (angular.dev)

---

A második rész végére az alkalmazásod mindent tud, amit egy valódi webalkalmazástól elvárunk: több oldala van, szerverrel beszél, és kezeli, ha valami nem sikerül. Ami hiányzik, az a bizonyosság, hogy holnap, egy módosítás után is működik. A következő rész a tesztekkel kezdődik.
