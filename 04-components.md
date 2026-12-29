# 4. Komponensek egymás között

Az `app.html` mostanra hetven sor, és minden benne van: fejléc, kereső, szűrő, kártya. Egy valódi alkalmazásban ez hamar ezer sor lenne. Ebben a fejezetben felbontjuk: külön komponens lesz a kártya és a szűrő. Az oldal ugyanígy fog kinézni, de a kódja átlátható lesz, és a kártyát máshol is felhasználhatod.

Közben megtanulod a szabályt, amelyre minden Angular-alkalmazás épül: **az adat lefelé megy, a jelzés fölfelé.**

![Lefelé adat, fölfelé esemény](img/component-tree.svg)

**Ismétlés, ha kell:**

- modulok, `import` és `export`: [JavaScript modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules) (MDN)
- függvény paramétere, visszatérési értéke, láthatóság: a C#-os vagy javás tudásod elég
- ebből a jegyzetből: `signal`, `computed`, kötések ([3. fejezet](03-templates-and-state.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **szülő, gyerek** (parent, child) | Ha az `App` sablonjában ott van az `<app-item-card>`, akkor az `App` a szülő, a kártya a gyerek. |
| **`input`** | A komponens bemenete: adat, amelyet a szülő ad át. |
| **`output`** | A komponens saját eseménye, amellyel a szülőnek szól. |
| **`model`** | Kétirányú kapcsolat: a szülő is, a gyerek is átírhatja. |

## 4.1. Mikor érdemes új komponenst készíteni?

Három jó ok van rá:

- **Ismétlődik.** A kártya nyolcszor szerepel az oldalon.
- **Önálló feladata van.** A szűrő egy dolgot tud, és a neve megmondja, mit.
- **Túl hosszú lett a sablon**, és nehéz megtalálni benne valamit.

Rossz ok, hogy „minél kisebb, annál jobb”. Ha egy gombból és egy feliratból külön komponens lesz, több lesz az átadás, mint a tartalom.

## 4.2. A kártya

A CLI létrehozza a fájlokat:

```text
ng generate component item-card
```

Röviden: `ng g c item-card`. Az `src/app/item-card` mappában három fájl keletkezik, a `.ts` tartalma ismerős:

```ts
import { Component } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-item-card',
  styleUrl: './item-card.css',
  templateUrl: './item-card.html',
})
export class ItemCard {}
```

A kártyának két dolga van. Meg kell mutatnia egy tárgyat, amelyet **kap**, és **szólnia** kell, ha valaki rákattint a gombjára. Az `item-card.ts` teljes tartalma:

```ts
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { CATEGORY_LABELS, Item } from '../item';

@Component({
  imports: [DatePipe, DecimalPipe],
  selector: 'app-item-card',
  styleUrl: './item-card.css',
  templateUrl: './item-card.html',
})
export class ItemCard {
  readonly item = input.required<Item>();
  readonly borrowed = output<number>();
  readonly returned = output<number>();

  protected readonly categoryLabel = computed(() => CATEGORY_LABELS[this.item().category]);
}
```

- Az **`input.required<Item>()`** kötelező bemenet. Ha a szülő kifelejti, a program le sem fordul. A bemenet is signal, tehát `this.item()` alakban olvasod, és `computed`-ben is használható.
- Az **`output<number>()`** esemény, amely egy számot visz magával: a tárgy azonosítóját.
- A két `output` és az `input` előtt nincs `protected`, mert ezeket a szülő használja. Ezek adják a komponens nyilvános felületét.

A sablon a régi kártya, két eltéréssel. Az `item` most signal, ezért mindenhol `item()` áll. A gombok pedig nem maguk intézik a kölcsönzést, csak jeleznek az `emit` hívással:

```html
<div class="card h-100" [class.bg-body-secondary]="item().borrowedUntil !== null">
  <div class="card-body">
    <h2 class="card-title h5">{{ item().name }}</h2>
    <p class="card-subtitle text-body-secondary mb-2">{{ categoryLabel() }}</p>
    <p class="card-text">Kaució: {{ item().deposit | number }} Ft</p>

    @if (item().borrowedUntil; as dueDate) {
      <p>
        Visszahozzák: <span class="text-nowrap">{{ dueDate | date: 'mediumDate' }}</span>
      </p>
      <button type="button" class="btn btn-outline-secondary" (click)="returned.emit(item().id)">
        Visszahozták
      </button>
    } @else {
      <button type="button" class="btn btn-primary" (click)="borrowed.emit(item().id)">
        Kölcsönveszem
      </button>
    }
  </div>
</div>
```

Az `@if (…; as dueDate)` nevet ad a feltétel értékének. Az ágon belül a `dueDate` már biztosan nem `null`.

### Beillesztés a szülőbe

Az `app.html` ciklusában a teljes `<div class="col">` elem (benne a kártyával) helyére ez kerül:

```html
<div class="col">
  <app-item-card [item]="item" (borrowed)="borrow($event)" (returned)="giveBack($event)" />
</div>
```

Nézd meg, mennyire hasonlít egy sima HTML-elem használatára. A szögletes zárójel adatot ad át, a kerek eseményre figyel, pontosan úgy, mint az `<input [value]="…" (input)="…">` esetében. A különbség csak annyi, hogy ezt az elemet te találtad ki.

A **`$event`** az, amit az `emit` zárójelébe tettél, nálunk az azonosító.

Végül az `app.ts`-ben az `imports` listába a pipe-ok helyére a komponens kerül, mert a sablon innentől ezt használja:

```ts
imports: [ItemCard],
```

> **Tipikus hiba: lemarad az `imports`**
>
> Ha az `ItemCard` nincs az `imports` listában, az Angular ismeretlen HTML-elemnek nézi, és egyszerre több hibát ír ki. Köztük ez az, amelyik a lényegről szól: `NG8001: 'app-item-card' is not a known element`. A többi (például hogy az `Event` nem `number`) ennek a következménye. Sok hibánál mindig ezt az egyet keresd, és azzal kezdd.

## 4.3. Miért nem kölcsönöz a kártya saját maga?

Megtehetné, hogy a kattintásra átírja a tárgyat. Az `input` azonban szándékosan csak olvasható, a `this.item.set(…)` sort a fordító elutasítja.

Ha minden kártya maga módosítaná az adatát, a lista, a számláló és a szűrő nem tudna róla. Az adatnak egy gazdája van, nálunk az `App`. A gyerek szól: „ezt itt elvinnék”. Hogy mi történjen ilyenkor, azt a gazda dönti el. Például elutasíthatja, mert már három tárgy van az illetőnél.

Van egy másik haszna is. A kártya így semmit nem tud a kölcsönzés szabályairól, tehát egy másik oldalon, más szabályokkal is használható.

## 4.4. A szűrő: kétirányú kapcsolat

```text
ng g c item-filter
```

A szűrő nem csak megmutatja a keresőszót, hanem át is írja, és az `App`-nak is tudnia kell róla. Kellene hozzá egy `input` és egy `output`, amelyek együtt mozognak. Ez olyan gyakori, hogy van rá egy közös eszköz, a **`model`**:

```ts
import { Component, model } from '@angular/core';
import { CATEGORIES, Category, CATEGORY_LABELS } from '../item';

@Component({
  imports: [],
  selector: 'app-item-filter',
  styleUrl: './item-filter.css',
  templateUrl: './item-filter.html',
})
export class ItemFilter {
  readonly query = model('');
  readonly category = model<Category | null>(null);

  protected readonly categories = CATEGORIES;
  protected readonly categoryLabels = CATEGORY_LABELS;
}
```

A `model` belülről úgy viselkedik, mint egy `signal`: olvasható és írható. A sablon ezért **változtatás nélkül** átköltözhet. Vágd ki az `app.html`-ből a kereső teljes `<div class="row g-3 mb-4">` elemét, és illeszd be az `item-filter.html`-be. Az `mb-4` osztályt hagyd el róla: hogy mekkora hely legyen alatta, azt a szülő fogja eldönteni.

```html
<div class="row g-3">
  <div class="col-md-5">
    <input
      #searchBox
      type="search"
      class="form-control"
      placeholder="Mit keresel?"
      aria-label="Keresés"
      [value]="query()"
      (input)="query.set(searchBox.value)"
    />
  </div>
  <div class="col-md-7">
    <div class="btn-group flex-wrap" role="group" aria-label="Szűrés kategóriára">
      <button
        type="button"
        class="btn btn-outline-primary"
        [class.active]="category() === null"
        (click)="category.set(null)"
      >
        Mind
      </button>
      @for (option of categories; track option) {
        <button
          type="button"
          class="btn btn-outline-primary"
          [class.active]="category() === option"
          (click)="category.set(option)"
        >
          {{ categoryLabels[option] }}
        </button>
      }
    </div>
  </div>
</div>
```

A helyére az `app.html`-ben egyetlen sor kerül:

```html
<app-item-filter class="d-block mb-4" [(query)]="query" [(category)]="category" />
```

A **`[( )]`** a két ismert jel együtt: szögletes zárójel befelé, kerek kifelé. Ez a **kétirányú kötés** (two-way binding). Itt magát a signalt adjuk át, ezért nincs utána `()`: a szűrőnek nem az értékre van szüksége, hanem arra, hogy írni is tudja.

> **Hogy ne keverd össze:** a szögletes van kívül, a kerek belül. Az angol nyelvű anyagokban *banana in a box* néven emlegetik: banán a dobozban.

## 4.5. A megmaradt `App`

Az `app.html` ennyi maradt:

```html
<main class="container py-4">
  <h1>{{ title() }}</h1>
  <p class="lead">Amit évente egyszer használsz, azt nem kell megvenned.</p>
  <p>Elvihető: {{ availableCount() }} / {{ items().length }}</p>

  <app-item-filter class="d-block mb-4" [(query)]="query" [(category)]="category" />

  <div class="row row-cols-1 row-cols-md-2 row-cols-lg-4 g-3">
    @for (item of visibleItems(); track item.id) {
      <div class="col">
        <app-item-card [item]="item" (borrowed)="borrow($event)" (returned)="giveBack($event)" />
      </div>
    } @empty {
      <p class="col">Ilyen tárgy nincs a kamrában.</p>
    }
  </div>
</main>
```

Ezt fél perc alatt végigolvasod, és tudod, miből áll az oldal. Az `app.ts`-ből kikerülhet a `categories`, a `categoryLabels` és a két pipe, az `imports` pedig ez lesz:

```ts
imports: [ItemCard, ItemFilter],
```

Az állapot (`items`, `query`, `category`), a két `computed` és a kölcsönzés metódusai maradnak.

## 4.6. A komponens saját stílusa

Az `item-card.css` csak a kártyára érvényes. Írd bele:

```css
:host {
  display: block;
  height: 100%;
}

.card {
  transition: transform 150ms;
}

.card:hover {
  transform: translateY(-3px);
}
```

A `.card` szabály hiába ilyen általános, más komponensek kártyáit nem érinti. Az Angular fordításkor minden komponens elemeit megjelöli, és a stílusokat ehhez a jelöléshez köti. Így két komponensben lehet ugyanolyan nevű osztály, és nem zavarják egymást.

A **`:host`** maga az `<app-item-card>` elem. A böngésző nem ismeri, ezért alapból úgy kezeli, mint egy szövegdarabot (`inline`). A `display: block` rendes dobozzá teszi, a `height: 100%` pedig kitölti vele az oszlopot. Hagyd el az utóbbit, és nézd meg, mi történik: a szabad tárgyak kártyái alacsonyabbak lesznek, mint a foglaltaké.

**A fejezet kész kódja:** [`samples/ch04`](samples/ch04).

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Végigpróbálod a 3. fejezet ellenőrző tábláját. | Minden ugyanúgy működik. Az átalakításnak ez a mércéje. |
| Egy kártya fölé viszed az egeret. | Kicsit megemelkedik. |
| Az `app.html`-ben kitörlöd az `[item]="item"` részt. | `NG8008: Required input 'item' from component ItemCard must be specified.` |
| Az `[item]="item"` helyére `[item]="item.name"` kerül. | `Type 'string' is not assignable to type 'Item'.` A sablonban is van típusellenőrzés. |

## Összefoglalás

| Eszköz | Irány | A gyerekben | A szülő sablonjában |
|---|---|---|---|
| `input` | szülő → gyerek | `item = input.required<Item>()` | `[item]="item"` |
| `output` | gyerek → szülő | `borrowed = output<number>()` | `(borrowed)="borrow($event)"` |
| `model` | mindkettő | `query = model('')` | `[(query)]="query"` |

- Az adatnak egy gazdája van. A gyerek kap belőle, és szól, ha változtatni kellene.
- A saját komponens is bekerül a szülő `imports` listájába.
- A komponens CSS-e csak rá érvényes, a `:host` a komponens saját eleme.

**Gyakorló feladatok**

1. Emeld ki az „Elvihető: 6 / 8” sort egy `StockCounter` komponensbe, két bemenettel: `available` és `total`. Ha semmi nem vihető el, írja ki: „Üres a polc”.
2. A kártya kapjon egy nem kötelező `compact` bemenetet: `input(false)`. Ha igaz, a kaució ne látszódjon. Próbáld ki `[compact]="true"` értékkel.
3. Legyen a kártyán egy szív gomb, amellyel kedvencnek jelölhető a tárgy. Hol a helye a kedvencek listájának: a kártyában vagy az `App`-ban? Indokold meg, mielőtt megírod.
4. Az `App` ne engedjen háromnál több foglalt tárgyat egyszerre. Hány fájlhoz kellett nyúlnod?

**Továbbolvasás:** [Accepting data with input properties](https://angular.dev/guide/components/inputs), [Custom events with outputs](https://angular.dev/guide/components/outputs) (angular.dev)
