# 3. Sablon és állapot

Ebben a fejezetben életre kel az oldal. Kártyákon jelennek meg a tárgyak, gombnyomásra kölcsönözhetők, van kereső és kategóriaszűrő. Közben megtanulod az Angular lényegét: **az állapotot írod át, a felület követi.**

![A 3. fejezet végén](img/ch03.png)

**Ismétlés, ha kell:**

- `map`, `filter` tömbökön: [Array.prototype.map()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/map), [Array.prototype.filter()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/filter) (MDN)
- események a böngészőben: [DOM scripting introduction](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/DOM_scripting) (MDN)
- Bootstrap: [Cards](https://getbootstrap.com/docs/5.3/components/card/), [Grid system](https://getbootstrap.com/docs/5.3/layout/grid/), [Button group](https://getbootstrap.com/docs/5.3/components/button-group/)
- ebből a jegyzetből: uniótípus, `readonly`, másolat módosítva ([2. fejezet](02-typescript.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **állapot** (state) | Az adatok, amelyektől a felület függ. Signalokban tároljuk. |
| **adatkötés** (data binding) | Az osztály adata és a sablon összekapcsolása. |
| **`computed`** | Más signalokból kiszámolt érték. Magától frissül. |
| **pipe** | Formázó a sablonban: `{{ item.deposit \| number }}`. |
| **`@if`, `@for`** | Elágazás és ciklus a sablonban. |

## 3.1. Lista a tárgyakból

Kell néhány tárgy. Hozd létre az `src/app/seed-items.ts` fájlt:

```ts
import { Item } from './item';

export const SEED_ITEMS: readonly Item[] = [
  { id: 1, name: 'Ütvefúró', category: 'tool', deposit: 8000, borrowedUntil: null },
  {
    id: 2,
    name: 'Kihúzható létra',
    category: 'tool',
    deposit: 6000,
    borrowedUntil: '2027-01-08T12:00:00Z',
  },
  { id: 3, name: 'Gofrisütő', category: 'kitchen', deposit: 3000, borrowedUntil: null },
  {
    id: 4,
    name: 'Óriásfazék (30 literes)',
    category: 'kitchen',
    deposit: 2500,
    borrowedUntil: null,
  },
  {
    id: 5,
    name: 'Négyszemélyes sátor',
    category: 'leisure',
    deposit: 12000,
    borrowedUntil: '2027-01-04T12:00:00Z',
  },
  { id: 6, name: 'Szánkó', category: 'leisure', deposit: 2000, borrowedUntil: null },
  { id: 7, name: 'Projektor vászonnal', category: 'party', deposit: 15000, borrowedUntil: null },
  { id: 8, name: 'Mosható poharak (50 db)', category: 'party', deposit: 1500, borrowedUntil: null },
];
```

A két kölcsönadott tárgynál írj a mainál későbbi dátumot, különben lejárt kölcsönzést látsz majd.

Az `app.ts` ezt teszi egy signalba. A korábbi `itemCount` kikerül, a darabszámot innentől a lista adja:

```ts
import { Component, signal } from '@angular/core';
import { Item } from './item';
import { SEED_ITEMS } from './seed-items';

@Component({
  imports: [],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('Kölcsönkamra');
  protected readonly items = signal<readonly Item[]>(SEED_ITEMS);
}
```

Az `app.html`:

```html
<main class="container py-4">
  <h1>{{ title() }}</h1>
  <p class="lead">Amit évente egyszer használsz, azt nem kell megvenned.</p>

  <div class="row row-cols-1 row-cols-md-2 row-cols-lg-4 g-3">
    @for (item of items(); track item.id) {
      <div class="col">
        <div class="card h-100">
          <div class="card-body">
            <h2 class="card-title h5">{{ item.name }}</h2>
          </div>
        </div>
      </div>
    } @empty {
      <p class="col">Ilyen tárgy nincs a kamrában.</p>
    }
  </div>
</main>
```

A `@for` a sablon ciklusa. A kapcsos zárójelek közötti rész annyiszor kerül az oldalra, ahány elem van. A `@empty` rész akkor látszik, ha a lista üres; most nem, de a keresőnél szükség lesz rá.

A **`track item.id`** kötelező. Azt mondja meg, miről ismerhető fel egy elem. Ha a lista változik, az Angular ebből tudja, melyik kártya maradt meg, melyik új, és melyik tűnt el, így csak a szükséges részt rajzolja újra. Ha van egyedi azonosító, mindig azt add meg.

## 3.2. Számok, dátumok: a pipe

A kártyára kerüljön rá a kategória és a kaució. Az osztálynak ehhez elérhetővé kell tennie a feliratokat, mert a sablon csak a saját osztályának tagjait látja. Vedd fel az `App` osztályba:

```ts
protected readonly categoryLabels = CATEGORY_LABELS;
```

A `CATEGORY_LABELS` importját a VS Code felajánlja (**Ctrl+.**). A sablonban a tárgy neve alá:

```html
<p class="card-subtitle text-body-secondary mb-2">
  {{ categoryLabels[item.category] }}
</p>
<p class="card-text">Kaució: {{ item.deposit | number }} Ft</p>
```

A `|` jel mögött egy **pipe** áll: átveszi az értéket, és formázva adja tovább. A `number` ezres tagolást tesz a számba. A pipe is importálandó, mint minden, amit a sablon használ:

```ts
import { DecimalPipe } from '@angular/common';
```

```ts
imports: [DecimalPipe],
```

Az oldalon viszont ez jelenik meg: **8,000 Ft**. Ez az amerikai írásmód, mert az Angular alapnyelve az angol. A magyart az `src/app/app.config.ts` fájlban állítjuk be, amely az egész alkalmazás beállításait tartalmazza:

```ts
import '@angular/common/locales/global/hu';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: LOCALE_ID, useValue: 'hu' },
  ],
};
```

Az első sor betölti a magyar szabályokat, a `LOCALE_ID` sora pedig alapértelmezetté teszi őket. A kaució most már **8 000 Ft**.

## 3.3. Foglalt vagy szabad: `@if` és osztálykötés

A foglalt tárgynál látszódjon, mikor hozzák vissza, a szabadnál pedig gomb legyen. A kaució sora alá:

```html
@if (item.borrowedUntil) {
  <p>
    Visszahozzák:
    <span class="text-nowrap">{{ item.borrowedUntil | date: 'mediumDate' }}</span>
  </p>
  <button type="button" class="btn btn-outline-secondary">Visszahozták</button>
} @else {
  <button type="button" class="btn btn-primary">Kölcsönveszem</button>
}
```

A `date` pipe-nak paramétert is adtunk a kettőspont után. A `mediumDate` magyarul így fest: *2027. jan. 8.* Az importba a `DatePipe` is kell:

```ts
imports: [DatePipe, DecimalPipe],
```

A foglalt kártya legyen szürke is. A kártya `div` elemét egészítsd ki:

```html
<div class="card h-100" [class.bg-body-secondary]="item.borrowedUntil !== null">
```

A szögletes zárójel **kötést** jelent. Ami az idézőjelek között áll, az nem szöveg, hanem kifejezés. A `[class.valami]` akkor teszi rá az elemre a `valami` osztályt, ha a kifejezés igaz.

Ugyanígy köthető az elem bármely más tulajdonsága: `[disabled]="…"`, `[src]="…"`, `[value]="…"`.

| Írásmód | Mi történik? |
|---|---|
| `title="item.name"` | a buborékszöveg betű szerint ez lesz: *item.name* |
| `[title]="item.name"` | a buborékszöveg a tárgy neve lesz: *Gofrisütő* |

## 3.4. Kattintás: az állapot megváltozik

A kerek zárójel **eseményt** köt. A két gomb a sablonban:

```html
<button type="button" class="btn btn-outline-secondary" (click)="giveBack(item.id)">
  Visszahozták
</button>
```

```html
<button type="button" class="btn btn-primary" (click)="borrow(item.id)">
  Kölcsönveszem
</button>
```

A `borrow` és a `giveBack` az osztály metódusai. A kölcsönzés 14 napra szól, ezt egy konstans rögzíti az `app.ts` elején, az importok alatt:

```ts
const LOAN_DAYS = 14;
```

Az `App` osztály végére pedig:

```ts
protected borrow(id: number): void {
  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + LOAN_DAYS);

  this.setBorrowedUntil(id, dueDate.toISOString());
}

protected giveBack(id: number): void {
  this.setBorrowedUntil(id, null);
}

private setBorrowedUntil(id: number, borrowedUntil: string | null): void {
  this.items.update((items) =>
    items.map((item) => (item.id === id ? { ...item, borrowedUntil } : item)),
  );
}
```

Próbáld ki. A **Kölcsönveszem** gombra a kártya elszürkül, megjelenik a dátum, a gomb felirata kicserélődik. Egyikről sincs szó a metódusokban.

A fejezet legfontosabb sora az `update`. Fejtsük ki belülről kifelé:

1. A `{ ...item, borrowedUntil }` másolat a tárgyról, új dátummal. A `borrowedUntil` egymagában a `borrowedUntil: borrowedUntil` rövidítése.
2. A `map` végigmegy a tárgyakon. A keresettet a másolatra cseréli, a többit változatlanul hagyja. Az eredmény egy **új tömb**.
3. Az `update` megkapja a signal jelenlegi értékét, és eltárolja azt, amit visszaadsz.

Signalt így lehet módosítani:

| Hívás | Mikor használd? |
|---|---|
| `category.set('tool')` | ha az új érték nem függ a régitől |
| `count.update((n) => n + 1)` | ha az új érték a régiből készül |

A `borrow` és a `giveBack` láthatósága `protected`, mert a sablon hívja őket. A `setBorrowedUntil` belső segédmetódus, ezért `private`.

## 3.5. Kiszámolt érték: `computed`

A cím alatt jelenjen meg, hány tárgy vihető el. Csábító volna felvenni egy új signalt, és minden kölcsönzésnél csökkenteni. Csakhogy ezzel visszajutnánk a 0. fejezet problémájához: két helyen tárolnánk ugyanazt, és előbb-utóbb eltérnének.

A darabszám **következik** a listából. Ami következik valamiből, azt nem tároljuk, hanem kiszámoljuk:

```ts
protected readonly availableCount = computed(
  () => this.items().filter((item) => item.borrowedUntil === null).length,
);
```

A `computed` importját is a `signal` mellé kell felvenni (**Ctrl+.**). A sablonba a bevezető mondat alá:

```html
<p>Elvihető: {{ availableCount() }} / {{ items().length }}</p>
```

A `computed` függvényt kap. Az Angular lefuttatja, közben megjegyzi, milyen signalokat olvasott ki, és ha valamelyik megváltozik, legközelebb újraszámolja. Ha egyik sem változott, a megjegyzett eredményt adja.

A `computed` csak olvasható: az `availableCount.set(3)` sort a fordító elutasítja (`Property 'set' does not exist on type 'Signal<number>'`).

![Az adat útja](img/data-cycle.svg)

> **Tipikus hiba: módosítás másolás helyett**
>
> A listát másolás nélkül, egyenesen a tárgyba írva is módosíthatnánk. Kísérletképpen töröld ki az `item.ts`-ben a `borrowedUntil` elől a `readonly` szót, és cseréld ki a `setBorrowedUntil` törzsét erre:
>
> ```ts
> const item = this.items().find((candidate) => candidate.id === id);
>
> if (item !== undefined) {
>   item.borrowedUntil = borrowedUntil;
> }
> ```
>
> A kártya elszürkül, megjelenik a dátum, minden jónak látszik. A számláló viszont **6 / 8** marad. A signal ugyanazt a tömböt tartalmazza, mint eddig, tehát szerinte nem történt semmi, és az `availableCount` sem számolódik újra.
>
> Az ilyen félig működő kód a legrosszabb fajta hiba. A `readonly` pontosan ettől véd: visszaírva a fordító el sem engedi idáig. Állítsd is vissza mindkét fájlt.

## 3.6. Kereső

A keresőmező szövege is állapot, ezért signal lesz:

```ts
protected readonly query = signal('');
```

A lista fölé kerül a beviteli mező:

```html
<div class="row g-3 mb-4">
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
</div>
```

Itt mindkét irány megvan:

- A `[value]="query()"` az **adatból a mezőbe** visz: ha a `query` megváltozik, a mező is.
- Az `(input)="…"` a **mezőből az adatba**: minden leütésnél lefut.
- A `#searchBox` nevet ad az elemnek, így a sablonban máshol is hivatkozhatsz rá. A `searchBox.value` a mező aktuális szövege.

A szűrt lista ismét olyasmi, ami **következik** a meglévő adatokból:

```ts
protected readonly visibleItems = computed(() => {
  const query = this.query().trim().toLocaleLowerCase('hu');

  return this.items().filter((item) => item.name.toLocaleLowerCase('hu').includes(query));
});
```

Már csak a ciklust kell átállítani, hogy ezt járja be:

```html
@for (item of visibleItems(); track item.id) {
```

Gépelj be annyit, hogy *sá*, aztán annyit, hogy *xyz*. Az utóbbinál a `@empty` szövege jelenik meg. Az üres keresőszó minden tárgyra illik, mert minden szöveg tartalmazza az üres szöveget, külön eset tehát nem kell rá.

Figyeld meg: a `computed` két signalból dolgozik, a `query`-ből és az `items`-ből. Ha keresés közben kölcsönzöl ki valamit, a szűrt lista is a friss adatot mutatja.

## 3.7. Kategóriaszűrő

A kiválasztott kategória egy `Category`, vagy `null`, ha mindet látni akarjuk. Az osztályba:

```ts
protected readonly categories = CATEGORIES;
protected readonly category = signal<Category | null>(null);
```

Itt a típust ki kellett írni. A `signal(null)` alapján a fordító azt gondolná, hogy ebben csak `null` lehet.

A kereső oszlopa után, még a `row` elemen belül:

```html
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
```

A gombok nem egyenként vannak beírva, a kategóriák tömbjéből készülnek. Itt nincs `id`, de a szövegek egyediek, ezért a `track option` is jó.

A `visibleItems` végleges alakja mindkét feltételt figyeli:

```ts
protected readonly visibleItems = computed(() => {
  const query = this.query().trim().toLocaleLowerCase('hu');
  const category = this.category();

  return this.items().filter(
    (item) =>
      item.name.toLocaleLowerCase('hu').includes(query) &&
      (category === null || item.category === category),
  );
});
```

**A fejezet kész kódja:** [`samples/ch03`](samples/ch03).

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Megnyitod az oldalt. | 8 kártya, kettő szürke; a számláló **6 / 8**. |
| Az ütvefúrón a **Kölcsönveszem** gombra kattintasz. | A kártya elszürkül, 14 nappal későbbi dátum jelenik meg, a számláló **5 / 8**. |
| A **Visszahozták** gombra kattintasz ugyanott. | Minden visszaáll. |
| A keresőbe azt írod: `LÉTRA`. | Egy kártya marad: *Kihúzható létra*. A kis- és nagybetű nem számít. |
| Törlöd a keresést, és az **Ünnep** gombra kattintasz. | Két kártya: a projektor és a poharak. A gomb kékre vált. |
| Az **Ünnep** mellett beírod: `létra`. | *Ilyen tárgy nincs a kamrában.* |
| Frissíted az oldalt. | A kölcsönzések elvesznek. Ezt az 5. fejezet oldja meg. |

## Összefoglalás

| Írásmód | Neve | Iránya |
|---|---|---|
| `{{ érték }}` | interpoláció | adat → oldal |
| `[tulajdonság]="kifejezés"` | tulajdonságkötés (property binding) | adat → oldal |
| `(esemény)="művelet"` | eseménykötés (event binding) | oldal → adat |

- Az alapadat `signal`, a belőle következő érték `computed`. Ugyanazt ne tárold két helyen.
- Signalban lévő objektumot és tömböt nem módosítunk, hanem módosított másolatra cserélünk.
- Amit a sablon használ (pipe, komponens), azt az `imports` listába is fel kell venni.

**Gyakorló feladatok**

1. Kerüljön a szűrők közé egy „Csak ami elvihető” jelölőnégyzet. A `checked` tulajdonság és a `(change)` esemény kell hozzá.
2. Legyen egy **Szűrés törlése** gomb, amely csak akkor látszik, ha van mit törölni.
3. A cím alatt jelenjen meg, mennyi kauciót őriz most a kamra, vagyis a foglalt tárgyak kauciójának összege. Induláskor 18 000 Ft.
4. Rendezd a listát név szerint, magyar ábécérendben. A `localeCompare` második paramétere a nyelv. Vigyázz: a `sort` helyben rendez, vagyis az eredeti tömböt írná át. Előbb másold le: `[...lista].sort(…)`.

**Továbbolvasás:** [Signals](https://angular.dev/guide/signals), [Control flow](https://angular.dev/guide/templates/control-flow), [Pipes](https://angular.dev/guide/templates/pipes) (angular.dev)
