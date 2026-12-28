# 6. Több oldal: a router

A Kölcsönkamra eddig egyetlen oldalból állt. Ebben a fejezetben minden tárgy saját adatlapot kap, lesz névjegyoldal, és aki elírja a címet, érthető üzenetet lát. Mindezt úgy, hogy a böngésző egyszer sem tölti újra az oldalt.

![Egy tárgy adatlapja](img/ch06.png)

**Ismétlés, ha kell:**

- hogyan épül fel egy webcím: [What is a URL?](https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_URL) (MDN)
- Bootstrap: [Navs and tabs](https://getbootstrap.com/docs/5.3/components/navs-tabs/), ezen belül az *Underline* változat
- ebből a jegyzetből: egyoldalas alkalmazás ([0. fejezet](00-what-is-angular.md)), `input` ([4. fejezet](04-components.md)), service ([5. fejezet](05-services.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **router** | Az Angular része, amely a címsor alapján eldönti, melyik komponens látszódjon. |
| **útvonal** (route) | Egy cím és egy komponens párja. |
| **`<router-outlet />`** | A hely a sablonban, ahová a kiválasztott komponens kerül. |
| **útvonal-paraméter** (route parameter) | A cím változó része, például az `items/3` címben a `3`. |
| **lusta betöltés** (lazy loading) | Egy oldal kódja csak akkor töltődik le, amikor megnyitják. |

## 6.1. Mit csinál a router?

Egy hagyományos webhelyen minden cím mögött külön oldal van a szerveren. Kattintáskor a böngésző eldobja a régit, és letölti az újat. Az egyoldalas alkalmazásban nincs másik oldal, ezért a kattintást a **router** kapja el. Átírja a címsort, és kicseréli az oldal közepét egy másik komponensre.

![A cím dönti el, melyik komponens látszik](img/router-outlet.svg)

A felhasználó ebből annyit lát, hogy minden úgy működik, ahogy megszokta: a **Vissza** gomb visszavisz, a címet el lehet küldeni másnak, és könyvjelzőbe is tehető.

## 6.2. A lista saját oldalt kap

Az `App` most egyszerre a keret és a lista. A lista átköltözik egy új komponensbe:

```text
ng g c item-list
```

Az `item-list.html`-be kerül minden, ami eddig az `app.html` `<main>` elemén **belül** volt:

```html
<h1>Mit vinnél el?</h1>
<p class="lead">Amit évente egyszer használsz, azt nem kell megvenned.</p>

<app-item-filter class="d-block mb-4" [(query)]="query" [(category)]="category" />

<div class="row row-cols-1 row-cols-md-2 row-cols-lg-4 g-3">
  @for (item of visibleItems(); track item.id) {
    <div class="col">
      <app-item-card
        [item]="item"
        (borrowed)="store.borrow($event)"
        (returned)="store.giveBack($event)"
      />
    </div>
  } @empty {
    <p class="col">Ilyen tárgy nincs a kamrában.</p>
  }
</div>
```

Az `item-list.ts` pedig megkapja az `App` osztály teljes tartalmát. Egy mappával lejjebb vagyunk, ezért az importok két ponttal kezdődnek:

```ts
import { Component, computed, inject, signal } from '@angular/core';
import { Category } from '../item';
import { ItemCard } from '../item-card/item-card';
import { ItemFilter } from '../item-filter/item-filter';
import { ItemStore } from '../item-store';

@Component({
  imports: [ItemCard, ItemFilter],
  selector: 'app-item-list',
  styleUrl: './item-list.css',
  templateUrl: './item-list.html',
})
export class ItemList {
  protected readonly store = inject(ItemStore);

  protected readonly query = signal('');
  protected readonly category = signal<Category | null>(null);

  protected readonly visibleItems = computed(() => {
    const query = this.query().trim().toLocaleLowerCase('hu');
    const category = this.category();

    return this.store
      .items()
      .filter(
        (item) =>
          item.name.toLocaleLowerCase('hu').includes(query) &&
          (category === null || item.category === category),
      );
  });
}
```

Az `App`-ban csak a keret marad. Az `app.html`:

```html
<app-navbar />

<main class="container py-4">
  <router-outlet />
</main>
```

Az `app.ts`:

```ts
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './navbar/navbar';

@Component({
  imports: [Navbar, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
```

Már csak az hiányzik, hogy a router tudja, mit hová tegyen. Az `src/app/app.routes.ts` a projekt létrehozása óta ott van, üresen. Írd bele az első útvonalat:

```ts
import { Routes } from '@angular/router';
import { ItemList } from './item-list/item-list';

export const routes: Routes = [{ path: '', component: ItemList, title: 'Kölcsönkamra' }];
```

A `path` a cím a gyökér után, perjel nélkül. Az üres szöveg a kezdőoldal. A `title` a böngészőfül felirata.

Indítsd el, és nézd meg: minden pont úgy fest, mint előtte. Most jön, amiért megérte.

## 6.3. Leírás a tárgyakhoz

Az adatlapnak legyen mit mutatnia, amit a kártya nem mutat. Az `item.ts`-ben az `Item` kap egy új tulajdonságot a `name` után:

```ts
  readonly description: string;
```

Mentsd el, és figyeld a terminált. A fordító felsorolja a `seed-items.ts` összes elemét, mert mindegyikből hiányzik a leírás. Egyet sem lehet kifelejteni. Írj mindegyikhez egy-két mondatot, például:

```ts
{
  id: 3,
  name: 'Gofrisütő',
  description: 'Szív alakú gofrikat süt. Használat után csak nedves ruhával töröld át.',
  category: 'kitchen',
  deposit: 3000,
  borrowedUntil: null,
},
```

> **Amit a fordító nem lát**
>
> A böngésződben ott van az előző fejezet mentése, amelyben még nincs leírás. A `loadItems` ezt olvassa be, és az `as readonly Item[]` miatt a fordító elhiszi, hogy jó. Az adatlapon üres lenne a leírás helye, hibaüzenet nélkül. Ha egy mentett adat szerkezete megváltozik, a régi mentéssel kezdeni kell valamit. A legegyszerűbb megoldás új kulcsot használni az `item-store.ts`-ben:
>
> ```ts
> const STORAGE_KEY = 'share-shed-items-2';
> ```

## 6.4. Az adatlap: útvonal-paraméter

```text
ng g c item-detail
```

Nyolc tárgyhoz nem írunk nyolc útvonalat. Az `app.routes.ts`-ben a **kettőspont** jelöli a cím változó részét:

```ts
{ path: 'items/:id', component: ItemDetail, title: 'Adatlap – Kölcsönkamra' },
```

(Az `ItemDetail` importját a VS Code felajánlja: állj a nevére, és nyomj **Ctrl+.**-ot.)

Az `/items/3` címnél az `id` értéke `'3'` lesz. Hogy jut el ez a komponensig? Bemenetként, ugyanúgy, mintha egy szülő adná át. Ezt az `app.config.ts`-ben kell bekapcsolni:

```ts
import { provideRouter, withComponentInputBinding } from '@angular/router';
```

```ts
provideRouter(routes, withComponentInputBinding()),
```

Az `item-detail.ts`:

```ts
import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, input, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS } from '../item';
import { ItemStore } from '../item-store';

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-item-detail',
  styleUrl: './item-detail.css',
  templateUrl: './item-detail.html',
})
export class ItemDetail {
  private readonly store = inject(ItemStore);

  readonly id = input.required({ transform: numberAttribute });

  protected readonly item = computed(() =>
    this.store.items().find((item) => item.id === this.id()),
  );
  protected readonly categoryLabels = CATEGORY_LABELS;
}
```

- Az `id` neve egyezik az útvonalban a kettőspont utáni névvel. Ez köti össze őket.
- A címsorban minden szöveg, a tárgyak azonosítója viszont szám. A `transform: numberAttribute` átalakítja a bemenetet, mielőtt a komponens megkapja. Ha nem szám érkezik, `NaN` lesz belőle.
- A `find` eredménye `Item | undefined`, hiszen a címbe bármit be lehet írni. A sablonban kezelni kell azt az esetet is, amikor nincs találat.

Az `item-detail.html`:

```html
<a routerLink="/">Vissza a listához</a>

@if (item(); as item) {
  <h1 class="mt-3">{{ item.name }}</h1>
  <p class="lead">{{ item.description }}</p>

  <dl class="row">
    <dt class="col-sm-3">Kategória</dt>
    <dd class="col-sm-9">{{ categoryLabels[item.category] }}</dd>
    <dt class="col-sm-3">Kaució</dt>
    <dd class="col-sm-9">{{ item.deposit | number }} Ft</dd>
    <dt class="col-sm-3">Állapot</dt>
    <dd class="col-sm-9">
      @if (item.borrowedUntil; as dueDate) {
        Kölcsönadva, visszahozzák: {{ dueDate | date: 'mediumDate' }}
      } @else {
        Elvihető
      }
    </dd>
  </dl>
} @else {
  <h1 class="mt-3">Nincs ilyen tárgy</h1>
  <p>Lehet, hogy elírtad a címet, vagy a tárgy már nincs a kamrában.</p>
}
```

Próbáld ki: írd a címsorba, hogy `http://localhost:4200/items/3`.

> **Tipikus hiba: kimarad a `withComponentInputBinding()`**
>
> A program lefordul, az adatlapon viszont csak a „Vissza a listához” hivatkozás látszik. A konzolon ez áll: `NG0950: Input "id" is required but no value is available yet.` Az `input.required` itt jól jött: nélküle csendben `undefined` lenne az azonosító.

## 6.5. Hivatkozás: `routerLink`

A kártyán a tárgy neve legyen kattintható. Az `item-card.html`-ben:

```html
<h2 class="card-title h5">
  <a [routerLink]="['/items', item().id]">{{ item().name }}</a>
</h2>
```

A `routerLink` egy darabokból álló tömböt is elfogad, és összerakja belőle a címet. Ha a cím állandó, elég a sima szöveg: `routerLink="/"`. Az `item-card.ts`-ben kell hozzá az import:

```ts
import { RouterLink } from '@angular/router';
```

```ts
imports: [DatePipe, DecimalPipe, RouterLink],
```

> **Miért nem `href`?** Mert azzal is működne, csak rosszul. A `href` a böngészőnek szól, amely mindent eldob, és újra letölti az egész alkalmazást. A `routerLink` ugyanolyan igazi hivatkozás (jobb gombbal új lapon is megnyitható), de a kattintást a router kezeli. Nézd meg a különbséget: **F12**, **Network** fül. `routerLink` esetén kattintáskor nem töltődik újra az oldal.

## 6.6. Menü, névjegy, eltévedt látogatók

Két egyszerű oldal készül:

```text
ng g c about
ng g c not-found
```

Az `about.html`:

```html
<h1>A kamráról</h1>
<p class="lead">Egy polc a ház földszintjén, amelyen közös tárgyak várnak.</p>
<p>
  A kölcsönzés két hétre szól. A kauciót akkor kapod vissza, amikor a tárgyat épen és tisztán
  visszahozod.
</p>
```

A `not-found.html` (a `not-found.ts`-ben a `RouterLink` kerüljön az `imports` listába):

```html
<h1>Nincs ilyen oldal</h1>
<p>A cím, amelyet megnyitottál, nem létezik. <a routerLink="/">Vissza a kamrához</a></p>
```

Az `app.routes.ts` végleges alakja:

```ts
import { Routes } from '@angular/router';
import { ItemDetail } from './item-detail/item-detail';
import { ItemList } from './item-list/item-list';
import { NotFound } from './not-found/not-found';

export const routes: Routes = [
  { path: '', component: ItemList, title: 'Kölcsönkamra' },
  { path: 'items/:id', component: ItemDetail, title: 'Adatlap – Kölcsönkamra' },
  {
    path: 'about',
    loadComponent: () => import('./about/about').then((module) => module.About),
    title: 'A kamráról – Kölcsönkamra',
  },
  { path: '**', component: NotFound, title: 'Nincs ilyen oldal – Kölcsönkamra' },
];
```

Két újdonság van benne.

**A `**` mindenre illik.** A router fentről lefelé halad, és az **első** találatnál megáll. Ezért a `**` mindig az utolsó. Ha legfelülre kerülne, a kezdőoldal is „Nincs ilyen oldal” lenne.

**A `loadComponent` lustán tölt.** Az `about` nem szerepel a fájl elején az importok között. A kódja külön fájlba kerül, és csak akkor töltődik le, ha valaki megnyitja az oldalt. Az `ng build` ki is írja, a **Lazy chunk files** címszó alatt. Ekkora oldalnál nincs jelentősége, húsz oldalnál viszont ettől indul gyorsan az alkalmazás: a látogató csak azt tölti le, amit használ.

Végül a menü. A `navbar.html`:

```html
<nav class="navbar text-bg-primary">
  <div class="container">
    <a class="navbar-brand text-reset" routerLink="/">Kölcsönkamra</a>
    <ul class="nav nav-underline me-auto">
      <li class="nav-item">
        <a
          class="nav-link text-reset"
          routerLink="/"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          [routerLinkActiveOptions]="{ exact: true }"
        >
          Tárgyak
        </a>
      </li>
      <li class="nav-item">
        <a
          class="nav-link text-reset"
          routerLink="/about"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
        >
          A kamráról
        </a>
      </li>
    </ul>
    <span class="badge text-bg-light">
      Elvihető: {{ store.availableCount() }} / {{ store.items().length }}
    </span>
  </div>
</nav>
```

A `navbar.ts`-ben:

```ts
import { RouterLink, RouterLinkActive } from '@angular/router';
```

```ts
imports: [RouterLink, RouterLinkActive],
```

- A `routerLinkActive="active"` ráteszi az `active` osztályt arra a menüpontra, amelynek az oldalán éppen jársz.
- Az `ariaCurrentWhenActive` ugyanezt a képernyőolvasónak is megmondja.
- Az `exact: true` azért kell, mert minden cím a `/` jellel kezdődik. Nélküle a **Tárgyak** mindig aktív lenne.

> **Tipikus hiba: halott menüpont**
>
> Ha a `navbar.html` már kész, de a `navbar.ts`-ben még egyik import sincs ott, a fordító szól: `NG8002: Can't bind to 'routerLinkActiveOptions' since it isn't a known property of 'a'`. Alattomosabb, ha csak a `RouterLink` marad ki az `imports` listából: ilyenkor **nem kapsz hibaüzenetet**. A `routerLink="/about"` szögletes zárójel nélkül az Angular szemében egy közönséges HTML-attribútum, amelyről nem tud semmit. A menüpont ott van, de kattintásra nem történik semmi. Ha egy hivatkozás nem működik, először az `imports` listát nézd meg.

## 6.7. Hová lett a keresőszó?

Keress rá a sátorra, nyisd meg az adatlapját, aztán lépj vissza. A kereső üres.

Ez nem hiba, hanem következmény. Amikor elhagysz egy oldalt, a router megszünteti a komponensét, visszatéréskor pedig újat hoz létre. Az `ItemList` signaljai ilyenkor a kezdőértékről indulnak. A kölcsönzések azért maradnak meg, mert az `ItemStore` nem a laphoz tartozik: az alkalmazás teljes élete alatt ugyanaz az egy példány van belőle.

Ebből jól használható szabály adódik:

| Meddig éljen az adat? | Hol a helye? |
|---|---|
| amíg az oldal látszik | a komponensben |
| amíg az alkalmazás fut | service-ben |
| legyen elküldhető, könyvjelzőzhető | a címben |
| bezárás után is | `localStorage` vagy szerver |

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Rákattintasz a „Gofrisütő” névre. | A cím `/items/3`, a fül felirata „Adatlap – Kölcsönkamra”. |
| Az adatlapon frissítesz. | Ugyanaz az adatlap jelenik meg. |
| **Vissza** gomb a böngészőben. | Újra a lista látszik. |
| `/items/99` és `/items/abc` a címsorban | „Nincs ilyen tárgy” |
| `/akarmi` a címsorban | „Nincs ilyen oldal” |
| Megnyitod **A kamráról** oldalt, közben a **Network** fület figyeled. | Egy kis `.js` fájl ekkor töltődik le. |

## Összefoglalás

- Az útvonal egy címet és egy komponenst köt össze. A komponens a `<router-outlet />` helyére kerül.
- A sorrend számít: az első találat nyer, a `**` az utolsó.
- A cím változó része kettősponttal kezdődik, és `input`-ként érkezik meg.
- Oldalon belül `routerLink`, nem `href`.
- Oldalváltáskor a komponens megszűnik, a service megmarad.

**Döntsd el:** mi történik? Az útvonalak sorrendje: `''`, `'items/:id'`, `'about'`, `'**'`.

1. `/about/us`
2. `/items`
3. `/items/7`
4. `/items/7/edit`

**Gyakorló feladatok**

1. Tedd az adatlapra is a **Kölcsönveszem** és a **Visszahozták** gombot. Mit kell átírni az `ItemStore`-ban?
2. A keresőszó és a kategória maradjon meg oldalváltáskor. Hová költözteted a két signalt?
3. Az adatlap alján legyen „Hasonló tárgyak” lista: az azonos kategóriájú többi tárgy neve, hivatkozással. Kattints végig néhányat. Létrejön ilyenkor új `ItemDetail`, vagy ugyanaz marad? Tegyél `console.log` hívást a konstruktorba, és nézd meg.
4. Az adatlap is töltődjön lustán. Hasonlítsd össze az `ng build` kimenetét előtte és utána.

**Megoldás a „Döntsd el” részhez:** 1. „Nincs ilyen oldal”, mert az `about` a teljes címre illik, nem az elejére. 2. „Nincs ilyen oldal”, hiányzik a paraméter. 3. a projektor adatlapja. 4. „Nincs ilyen oldal”.

**Továbbolvasás:** [Define routes](https://angular.dev/guide/routing/define-routes), [Navigate to routes](https://angular.dev/guide/routing/navigate-to-routes), [Read route state](https://angular.dev/guide/routing/read-route-state) (angular.dev)
