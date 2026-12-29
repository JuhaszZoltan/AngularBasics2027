# 8. Adatok a szerverre

Az előző fejezet végén két igazság volt: a böngésző szerint foglalt a gofrisütő, a szerver szerint szabad. Most a kölcsönzés eljut a szerverre, és onnantól mindenki ugyanazt látja.

Ezzel egy új helyzet is előáll. Ketten nézik ugyanazt a polcot, és mindketten a gofrisütőre kattintanak. A szerver csak egyiküknek adhatja oda, a másiknak nemet mond. A fejezet fele arról szól, mit kezdjünk ezzel a „nemmel”.

![Valaki gyorsabb volt](img/ch08.png)

**Ismétlés, ha kell:**

- `async`, `await`, `Promise`: [How to use promises](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Promises) (MDN); C#-ban ugyanez: [Asynchronous programming](https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/) (Microsoft Learn)
- `try`, `catch`, `finally`: [try...catch](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/try...catch) (MDN)
- HTTP-metódusok: [HTTP request methods](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods) (MDN)
- ebből a jegyzetből: a gyakorló szerver és a `httpResource` ([7. fejezet](07-loading-data.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **`HttpClient`** | Az Angular eszköze HTTP-kérések küldésére. |
| **`Observable`** | Az, amit a `HttpClient` visszaad: egy leírt, de még el nem küldött kérés. |
| **`firstValueFrom`** | Elküldi a kérést, és `Promise`-t ad, amelyre `await`-tel lehet várni. |
| **ütközés** (conflict) | A szerver azért utasít el, mert közben megváltozott az adat. Kódja `409`. |

## 8.1. Miért nem `httpResource`?

A `httpResource` magától küld kérést, amikor az oldalnak adat kell, és magától megismétli, ha valami változik. Olvasásnál ez kényelmes. Kölcsönzésnél viszont pont ezt nem szeretnéd: egy kattintás egyetlen kérés legyen, és akkor induljon, amikor **te** mondod.

| | Olvasás | Módosítás |
|---|---|---|
| Mikor fut? | magától, ha kell az adat | egy esemény hatására, egyszer |
| HTTP-metódus | `GET` | `POST`, `PUT`, `DELETE` |
| Eszköz | `httpResource` | `HttpClient` |

## 8.2. Az `ItemStore` szól a szervernek

Az `item-store.ts` nagy része kicserélődik, ezért elölről vesszük végig. Az eleje a `HttpClient`-tel bővül:

```ts
import { HttpClient, httpResource } from '@angular/common/http';
import { computed, inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Item } from './item';

@Service()
export class ItemStore {
  private readonly http = inject(HttpClient);
  private readonly itemsResource = httpResource<readonly Item[]>(() => '/api/items', {
    defaultValue: [],
  });

  readonly items = computed(() =>
    this.itemsResource.hasValue() ? this.itemsResource.value() : [],
  );
  readonly loading = computed(() => this.itemsResource.isLoading() && this.items().length === 0);
  readonly error = this.itemsResource.error;
  readonly availableCount = computed(
    () => this.items().filter((item) => item.borrowedUntil === null).length,
  );

  reload(): void {
    this.itemsResource.reload();
  }
```

A `loading` is változott egy kicsit. Csak akkor igaz, ha tölt, **és** még nincs mit mutatni. Így egy frissítés közben nem tűnik el a lista az oldalról.

A három művelet egy-egy kérés. A régi `borrow` és `giveBack` helyére:

```ts
async borrow(id: number): Promise<Item> {
  const item = await firstValueFrom(this.http.post<Item>(`/api/items/${id}/loan`, null));
  this.replace(item);

  return item;
}

async giveBack(id: number): Promise<Item> {
  const item = await firstValueFrom(this.http.delete<Item>(`/api/items/${id}/loan`));
  this.replace(item);

  return item;
}

async remove(id: number): Promise<void> {
  await firstValueFrom(this.http.delete<void>(`/api/items/${id}`));
  this.change((items) => items.filter((item) => item.id !== id));
}
```

Nézzük végig a `borrow` metódust:

1. A `this.http.post<Item>(cím, törzs)` leírja a kérést. A kölcsönzéshez nem kell adatot küldeni, minden benne van a címben, ezért a törzs `null`.
2. A `firstValueFrom` elküldi, az `await` megvárja a választ.
3. A szerver visszaküldi a tárgyat, már a visszahozás dátumával. Ezt cseréljük be a listában.

A 14 napos szabály eltűnt a kódból. A szerver tudja, meddig szól egy kölcsönzés, és nem jó, ha egy szabály két helyen él.

A listát két segédmetódus írja át, a `setBorrowedUntil` helyén:

```ts
  private replace(changed: Item): void {
    this.change((items) => items.map((item) => (item.id === changed.id ? changed : item)));
  }

  private change(update: (items: readonly Item[]) => readonly Item[]): void {
    if (this.items().length === 0) {
      this.reload();
      return;
    }

    this.itemsResource.value.update(update);
  }
}
```

A `replace` egyetlen tárgyat cserél ki. A `change` egy különleges esetre is figyel. Ha a lista még nem érkezett meg, nincs mit átírni benne, ilyenkor inkább az egészet újra lekéri.

Az egész fájl egyben: [`samples/ch08/src/app/item-store.ts`](samples/ch08/src/app/item-store.ts).

> **Tipikus hiba: a kérés, amely sosem indul el**
>
> ```ts
> this.http.post<Item>(`/api/items/${id}/loan`, null);
> ```
>
> Ez a sor önmagában **nem csinál semmit**. Nincs hibaüzenet, a szerver termináljában sem jelenik meg semmi. A `HttpClient` által visszaadott `Observable` olyan, mint egy kitöltött, de fel nem adott csekk. Csak akkor indul el, ha valaki várja az eredményt: a `firstValueFrom` vagy a `subscribe`. Ha egy gomb „nem működik”, először a szerver terminálját nézd meg: megérkezett egyáltalán a kérés?

> **Más kódokban** gyakran ezt látod: `this.http.post(…).subscribe((item) => …)`. Az `Observable` az RxJS nevű könyvtárból jön, és időben több értéket is tud adni. Egy HTTP-kérésnek egyetlen válasza van, ahhoz elég az ismerős `await`.

## 8.3. Ha a szerver nemet mond

Az `await` **kivételt dob**, ha a szerver hibakóddal válaszol, vagy ha el sem érhető. A kivétel típusa `HttpErrorResponse`. Két nagyon különböző eset tartozik ide:

| | `400`–`499` | minden más |
|---|---|---|
| Mi történt? | A szerver megértette a kérést, és elutasította. | A szerver hibázott, vagy el sem értük. |
| Példa | `409`: „Ezt a tárgyat közben más elvitte.” | `500`, `502`, nincs hálózat |
| Mit mondjunk? | Az okot, a szerver szövegével. | Hogy próbálja meg később. |
| Mit tegyünk? | Frissítsük az adatot, mert a miénk elavult. | Hagyjuk a felületet úgy, ahogy van. |

Ezt a döntést két komponens is használja majd, ezért saját fájlba kerül. Hozd létre az `src/app/describe-error.ts` fájlt:

```ts
import { HttpErrorResponse } from '@angular/common/http';

interface ApiError {
  readonly title: string;
}

export function isRejected(error: unknown): error is HttpErrorResponse {
  return error instanceof HttpErrorResponse && error.status >= 400 && error.status < 500;
}

export function describeError(error: unknown): string {
  return isRejected(error)
    ? (error.error as ApiError).title
    : 'A kamra most nem érhető el. Próbáld meg egy perc múlva.';
}
```

- A `catch` ágban a hiba típusa **`unknown`**, mert JavaScriptben bármit el lehet dobni. Addig nem használhatod, amíg meg nem nézted, mi az.
- Az **`error is HttpErrorResponse`** visszatérési típus a fordítónak szól: ha a függvény igazat ad, a hiba biztosan ilyen típusú. Ezért írhatod utána, hogy `error.error`.
- Az `error.error` a válasz törzse. A gyakorló szerver ilyet küld: `{ "title": "…", "status": 409 }`. Az ASP.NET Core is hasonló alakot használ, *problem details* néven.

## 8.4. A lista: foglalt gomb és üzenet

Amíg a kérés úton van, a gombot le kell tiltani, különben a türelmetlen felhasználó háromszor is rákattint. Az `item-card.ts` ezért kap egy nem kötelező bemenetet:

```ts
readonly item = input.required<Item>();
readonly busy = input(false);
```

Az `item-card.html`-ben mindkét gomb megkapja:

```html
[disabled]="busy()"
```

Az `item-list.ts` elejére új importok kellenek:

```ts
import { describeError, isRejected } from '../describe-error';
import { Category, Item } from '../item';
```

Az osztályba két új signal kerül, a `category` alá:

```ts
protected readonly busyId = signal<number | null>(null);
protected readonly message = signal<string | null>(null);
```

Az osztály végére pedig a műveletek:

```ts
protected borrow(id: number): Promise<void> {
  return this.run(id, () => this.store.borrow(id));
}

protected giveBack(id: number): Promise<void> {
  return this.run(id, () => this.store.giveBack(id));
}

private async run(id: number, action: () => Promise<Item>): Promise<void> {
  this.busyId.set(id);
  this.message.set(null);

  try {
    await action();
  } catch (error) {
    this.message.set(describeError(error));
    if (isRejected(error)) {
      this.store.reload();
    }
  } finally {
    this.busyId.set(null);
  }
}
```

A két művelet csak abban különbözik, mit hív meg. A körítés (gomb letiltása, üzenet, hibakezelés) közös, ezért a `run` paraméterként kapja magát a műveletet. A `finally` siker és hiba esetén is lefut, így a gomb semmiképp nem ragad letiltva.

Az `item-list.html`-ben a szűrő alá kerül az üzenet:

```html
@if (message(); as text) {
  <div class="alert alert-warning" role="alert">{{ text }}</div>
}
```

A kártya pedig már a komponens saját metódusait hívja:

```html
<app-item-card
  [item]="item"
  [busy]="busyId() === item.id"
  (borrowed)="borrow($event)"
  (returned)="giveBack($event)"
/>
```

Próbáld ki két böngészőablakkal egymás mellett! Az elsőben vedd kölcsön a gofrisütőt. A másodikban még szabadnak látszik. Kattints rá: „Ezt a tárgyat közben más elvitte.”, és egy pillanattal később a második ablak is a friss állapotot mutatja.

## 8.5. Az adatlap: kölcsönzés és törlés

Az adatlap ugyanezt tudja, plusz törölni is lehet róla. Az `item-detail.ts`:

```ts
import { DatePipe, DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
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

  readonly id = input.required<string>();

  protected readonly itemResource = httpResource<Item>(() => `/api/items/${this.id()}`);
  protected readonly categoryLabels = CATEGORY_LABELS;
  protected readonly busy = signal(false);
  protected readonly message = signal<string | null>(null);
```

Az adatlapnak saját lekérése van, ezért a szervertől kapott friss tárgyat ide is be kell tenni: `itemResource.set(…)`. A listát és a fejlécet az `ItemStore` már rendezte. A három művelet:

```ts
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
    await this.router.navigateByUrl('/');
  });
}
```

- Törlés után nincs mit mutatni, ezért kódból lépünk vissza a listára. Erre való a **`Router`** és a `navigateByUrl`.
- A `confirm` a böngésző beépített kérdése. Törlés előtt mindig kérdezz, vagy adj lehetőséget a visszavonásra.

A `run` ugyanazt a keretet adja köréjük, mint a listánál: foglalt gomb, üzenet, elutasításkor friss adat.

```ts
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
```

Az `item-detail.html`-ben a „Vissza a listához” hivatkozás alá:

```html
@if (message(); as text) {
  <div class="alert alert-warning mt-3" role="alert">{{ text }}</div>
}
```

A `</dl>` után pedig a gombok:

```html
<div class="d-flex gap-2">
  @if (item.borrowedUntil === null) {
    <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="borrow(item)">
      Kölcsönveszem
    </button>
    <button
      type="button"
      class="btn btn-outline-danger"
      [disabled]="busy()"
      (click)="remove(item)"
    >
      Törlés
    </button>
  } @else {
    <button
      type="button"
      class="btn btn-outline-secondary"
      [disabled]="busy()"
      (click)="giveBack(item)"
    >
      Visszahozták
    </button>
  }
</div>
```

Kölcsönadott tárgynál nincs **Törlés** gomb, mert a szerver úgysem engedné. A gomb elrejtése csak udvariasság: a szabályt a szerver tartatja be. A böngészőben futó kódot bárki átírhatja, és a szervernek kérést Angular nélkül is lehet küldeni.

**A fejezet kész kódja:** [`samples/ch08`](samples/ch08).

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Kölcsönveszed a gofrisütőt, majd frissítesz. | Foglalt marad. A szerver termináljában: `POST /api/items/3/loan -> 200`. |
| Közben megnyitod az adatlapját. | Ott is kölcsönadva látszik, ugyanazzal a dátummal. |
| Két ablakban ugyanarra a szabad tárgyra kattintasz. | A másodikban üzenet, majd friss lista. A terminálban `-> 409`. |
| Leállítod a szervert, és kölcsönvennél valamit. | „A kamra most nem érhető el…”, a lista a helyén marad. |
| Törölsz egy tárgyat az adatlapján. | Visszakerülsz a listára, és eggyel kevesebb kártya van. |
| Újraindítod a szervert. | Minden visszaáll, a törölt tárgy is. |

## Összefoglalás

- Olvasáshoz `httpResource`, módosításhoz `HttpClient`.
- A `HttpClient` kérése csak akkor indul el, ha valaki várja az eredményt. Nálunk ez a `firstValueFrom` dolga.
- A `4xx` hiba a kérésről szól, a szerver megmondja az okát. A többi hiba a szerverről vagy a hálózatról.
- Amíg a kérés úton van, a gomb legyen letiltva, és a `finally` engedje fel.
- A szabályokat a szerver tartatja be. A felület csak segít, hogy ne ütközzünk beléjük.

**Döntsd el:** melyik HTTP-metódus kell hozzá, és `httpResource` vagy `HttpClient`?

1. a tárgyak listájának megjelenítése
2. egy tárgy nevének javítása
3. a visszahozás rögzítése
4. egy tárgy adatlapja

**Gyakorló feladatok**

1. Sikeres kölcsönzés után jelenjen meg zöld üzenet: „Tiéd két hétre: Gofrisütő”. Hogyan különbözteted meg a figyelmeztetéstől?
2. Kattints gyorsan egymás után két kártyára, 3000-es `DELAY_MS` mellett. Mi a baj a `busyId`-val? Javítsd ki úgy, hogy egyszerre több azonosítót is tudjon.
3. Az `ItemList` és az `ItemDetail` `run` metódusa nagyon hasonlít. Hogyan lehetne közössé tenni? Megéri?
4. Írj az `ItemStore`-ba egy `update` metódust, amely `PUT` kéréssel módosítja a tárgy kaucióját, és tegyél az adatlapra egy „+500 Ft” gombot. A szerver a `name`, `description`, `category` és `deposit` mezőt várja.

**Megoldás a „Döntsd el” részhez:** 1. `GET`, `httpResource`. 2. `PUT`, `HttpClient`. 3. a mi API-nkban `DELETE` a kölcsönzésre, `HttpClient`. 4. `GET`, `httpResource`.

**Továbbolvasás:** [Making HTTP requests](https://angular.dev/guide/http/making-requests) (angular.dev)
