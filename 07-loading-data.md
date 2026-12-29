# 7. Adatok a szerverről

A tárgyak listája eddig a programkódban volt. Ha a kamrába új sátor érkezik, újra kellene fordítani az alkalmazást, és mindenki csak a saját böngészőjének kölcsönzéseit látja. Mostantól egy szerver tartja nyilván a tárgyakat, az Angular-alkalmazás pedig tőle kéri el őket.

A hálózat új helyzeteket hoz: az adat nem azonnal érkezik, és az is lehet, hogy soha. A jó felület mindhárom állapotot megmutatja: **tölt**, **megjött**, **nem sikerült**.

![Ha a szerver nem elérhető, a felhasználó erről is tud](img/ch07.png)

**Ismétlés, ha kell:**

- mi az a REST API: [Web API design](https://learn.microsoft.com/en-us/azure/architecture/best-practices/api-design) (Microsoft Learn), elég az eleje
- HTTP-állapotkódok: [HTTP response status codes](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) (MDN)
- `fetch` és a JSON: [Using the Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) (MDN)
- ebből a jegyzetből: `ItemStore` ([5. fejezet](05-services.md)), útvonal-paraméter ([6. fejezet](06-routing.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **`httpResource`** | Lekérés, amelynek az állapota (tölt, kész, hiba) és az eredménye is signal. |
| **proxy** | Közvetítő: a fejlesztői szerver továbbadja az API-nak szóló kéréseket. |
| **`@let`** | Név egy értéknek a sablonon belül. |

## 7.1. A gyakorló szerver

Az API ehhez a jegyzethez készen jár, egyetlen fájl: [server/server.mjs](server/server.mjs). A `share-shed` mappában hozz létre egy `server` mappát, és másold bele. Telepíteni nem kell semmit, a Node.js futtatja:

```text
node server/server.mjs
```

```text
A szerver fut: http://localhost:3000/api/items
```

Nyisd meg ezt a címet a böngészőben: ott a nyolc tárgy JSON-ként. A szerver a terminálba kiírja, milyen kérés érkezett, és mit válaszolt rá. Ezt érdemes figyelni a fejezet során.

| Kérés | Mit csinál? |
|---|---|
| `GET /api/items` | az összes tárgy |
| `GET /api/items/3` | egy tárgy, vagy `404`, ha nincs ilyen |
| `POST /api/items` | új tárgy felvétele |
| `PUT /api/items/3` | tárgy módosítása |
| `DELETE /api/items/3` | tárgy törlése |
| `POST /api/items/3/loan` | kölcsönvétel |
| `DELETE /api/items/3/loan` | visszahozás |

Ebben a fejezetben csak a két `GET`-et használjuk.

Két dolgot tudj róla. Csak a memóriában tárol, ezért leállítás után minden visszaáll. Gyakorláshoz ez kényelmes. A válaszokat pedig szándékosan késlelteti 0,4 másodperccel, hogy a töltés állapota látszódjon.

> **Van már saját backended?** Ha írtál ASP.NET Core Web API-t vagy más szervert, a végén arra is átállhatsz. Az Angular-alkalmazásnak mindegy, miben íródott az API, csak a címek és a JSON szerkezete számít.

## 7.2. Proxy: egy cím a kettő helyett

Fejlesztés közben két szerver fut: az `ng serve` a 4200-as, az API a 3000-es porton. A böngésző szemében ez két külön webhely, és biztonsági okból nem engedi, hogy az egyik oldala csak úgy olvasson a másikról. (Ennek a neve **CORS**, a 13. fejezetben foglalkozunk vele.)

A legegyszerűbb megoldás, ha a böngésző nem is tud a második szerverről. Az `ng serve` továbbadja neki az `/api` kezdetű kéréseket:

![A kérés útja fejlesztés közben](img/proxy.svg)

Hozd létre az `src/proxy.conf.json` fájlt:

```json
{
  "/api": {
    "target": "http://localhost:3000"
  }
}
```

Az `angular.json`-ban keresd meg a `"serve"` részt, és a `"builder"` sora alá vedd fel az `"options"` blokkot:

```json
"serve": {
  "builder": "@angular/build:dev-server",
  "options": {
    "proxyConfig": "src/proxy.conf.json"
  },
```

Az `angular.json` módosítása után az `ng serve`-et **újra kell indítani**. Innentől két terminál fut egymás mellett: az egyikben a szerver, a másikban az `ng serve`. A VS Code-ban a terminál jobb felső sarkában a **+** gomb nyit újat.

Próba: a `http://localhost:4200/api/items` címen is a JSON jelenik meg.

## 7.3. A lista a szerverről jön

Az `item-store.ts` nagyot változik. Kikerül belőle a kezdőadat, a `localStorage` és az `effect`, bekerül a lekérés:

```ts
import { httpResource } from '@angular/common/http';
import { computed, Service } from '@angular/core';
import { Item } from './item';

const LOAN_DAYS = 14;

@Service()
export class ItemStore {
  private readonly itemsResource = httpResource<readonly Item[]>(() => '/api/items', {
    defaultValue: [],
  });

  readonly items = computed(() =>
    this.itemsResource.hasValue() ? this.itemsResource.value() : [],
  );
  readonly loading = this.itemsResource.isLoading;
  readonly error = this.itemsResource.error;
  readonly availableCount = computed(
    () => this.items().filter((item) => item.borrowedUntil === null).length,
  );

  reload(): void {
    this.itemsResource.reload();
  }
```

A `borrow` és a `giveBack` marad, ahogy volt. A `setBorrowedUntil` most a letöltött listát módosítja. Vele véget ér az osztály, az alatta lévő `loadItems` függvényre már nincs szükség:

```ts
  private setBorrowedUntil(id: number, borrowedUntil: string | null): void {
    this.itemsResource.value.update((items) =>
      items.map((item) => (item.id === id ? { ...item, borrowedUntil } : item)),
    );
  }
}
```

Az egész fájl egyben: [`samples/ch07/src/app/item-store.ts`](samples/ch07/src/app/item-store.ts). A `seed-items.ts` fájlra már nincs szükség, törölheted.

A **`httpResource`** elküldi a kérést, és az eredményt signalokban adja vissza:

| Signal | Mit mond meg? |
|---|---|
| `value()` | a megérkezett adat |
| `isLoading()` | épp úton van-e egy kérés |
| `error()` | a hiba, ha volt |
| `statusCode()` | a szerver állapotkódja, például `404` |
| `hasValue()` | van-e használható adat |

A cím helyén **függvény** áll, `() => '/api/items'`. A 7.5. részből kiderül, miért. A `defaultValue` az, amit a `value()` az első válaszig ad.

> **Miért kell a `hasValue()`?**
>
> Hibás lekérés után a `value()` nem üres listát ad vissza, hanem **hibát dob**: `ResourceValueError: Resource is currently in an error state`. Így nem lehet összekeverni azt, hogy „üres a kamra”, azzal, hogy „nem tudjuk, mi van benne”. A `hasValue()` ellenőrzés után a `value()` biztonságos.

A `<readonly Item[]>` típust a fordító elhiszi, de a szerver válaszát **nem ellenőrzi**. Ha a szerver `name` helyett `title` néven küldené a nevet, a program lefordulna, és a kártyán üres lenne a cím. Ha egy lista rejtélyesen hiányos, a **Network** fülön nézd meg, mi érkezett valójában.

## 7.4. Három állapot a sablonban

Az `item-list.html`-ben a szűrő alatti rész három ágra bomlik:

```html
@if (store.loading()) {
  <p role="status">
    <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
    Töltöm a listát…
  </p>
} @else if (store.error()) {
  <div class="alert alert-danger" role="alert">
    <p>A kamra most nem érhető el. Próbáld meg egy perc múlva.</p>
    <button type="button" class="btn btn-outline-danger" (click)="store.reload()">Újra</button>
  </div>
} @else {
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
}
```

A hibaüzenet a felhasználónak szól, ezért nem állapotkód van benne, hanem teendő. A `role="status"` és a `role="alert"` miatt a képernyőolvasó is bemondja a változást.

A fejlécben töltés közben „0 / 0” állna, ami nem igaz. A `navbar.html`-ben a számláló csak akkor jelenjen meg, ha van mit számolni:

```html
@if (store.items().length > 0) {
  <span class="badge text-bg-light">
    Elvihető: {{ store.availableCount() }} / {{ store.items().length }}
  </span>
}
```

Most rontsd el szándékosan! Állítsd le a szervert (**Ctrl+C** a termináljában), és frissítsd az oldalt. Megjelenik a hibaüzenet. Indítsd újra a szervert, és kattints az **Újra** gombra.

> **Tipikus hiba: HTML jön JSON helyett**
>
> Ha a szerver fut, mégis a hibaüzenetet látod, nézd meg a **Network** fülön az `items` kérés válaszát. Ha `200`-as kóddal az `index.html` tartalma jött vissza, akkor a proxy nem működik: kimaradt a `proxyConfig`, vagy nem indítottad újra az `ng serve`-et. Az `ng serve` minden ismeretlen címre az alkalmazás kezdőlapját adja, ezért nem `404` a válasz.

## 7.5. Az adatlap: lekérés, amely követi a címet

Az adatlap eddig a teljes listából kereste ki a maga tárgyát. Most közvetlenül elkéri azt az egyet. Az `item-detail.ts`:

```ts
import { DatePipe, DecimalPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORY_LABELS, Item } from '../item';

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  selector: 'app-item-detail',
  styleUrl: './item-detail.css',
  templateUrl: './item-detail.html',
})
export class ItemDetail {
  readonly id = input.required<string>();

  protected readonly itemResource = httpResource<Item>(() => `/api/items/${this.id()}`);
  protected readonly categoryLabels = CATEGORY_LABELS;
}
```

Itt értelmet nyer a függvény. A `httpResource` megjegyzi, hogy a cím kiszámításához az `id` signalt olvasta, akárcsak a `computed`. Ha az `id` megváltozik, mert a felhasználó egyik adatlapról a másikra lép, **magától új kérést küld**. Ha közben az előző még úton volt, azt megszakítja, így egy elkésett régi válasz nem írhatja felül az újat.

A `numberAttribute` átalakítás kikerült. A cím úgyis szöveg, az ellenőrzés pedig a szerver dolga: ő dönti el, van-e ilyen tárgy.

Az `item-detail.html`-ben négy eset van:

```html
<a routerLink="/">Vissza a listához</a>

@if (itemResource.isLoading()) {
  <p role="status">Töltöm az adatlapot…</p>
} @else if (itemResource.hasValue()) {
  @let item = itemResource.value();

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
} @else if (itemResource.statusCode() === 404) {
  <h1 class="mt-3">Nincs ilyen tárgy</h1>
  <p>Lehet, hogy elírtad a címet, vagy a tárgy már nincs a kamrában.</p>
} @else {
  <h1 class="mt-3">Az adatlap most nem érhető el</h1>
  <button type="button" class="btn btn-outline-danger" (click)="itemResource.reload()">Újra</button>
}
```

A **`@let`** nevet ad egy értéknek, hogy ne kelljen mindenhová kiírni az `itemResource.value()` hívást. A név csak azon a blokkon belül él, amelyikben létrehoztad.

A „nincs ilyen” és a „nem érhető el” két külön üzenet. Az elsőnél hiába próbálkozik újra a felhasználó, a másodiknál van értelme.

## 7.6. Miért ír ki figyelmeztetést az `ng build`?

Ha most lefuttatod az `ng build` parancsot, ez fogad: `bundle initial exceeded maximum budget`. Nem rontottál el semmit. Az Angular figyeli, mekkora az induláskor letöltött kód, és 500 kB fölött szól. A miénk most lépte át, majdnem a fele a Bootstrap stíluslapja. Tömörítve ebből kb. 105 kB megy át a hálózaton.

A keret az `angular.json`-ban van, a `"budgets"` alatt. Emeld a figyelmeztetés határát 800 kB-ra:

```json
"maximumWarning": "800kB",
```

A figyelmeztetés célja, hogy észrevedd, ha egy új csomagtól hirtelen megugrik a méret. Ne kapcsold ki, csak igazítsd a projekthez.

## 7.7. Valami nem stimmel

Vedd kölcsön a gofrisütőt. A kártya elszürkül, a számláló csökken. Most nyisd meg az adatlapját: **Elvihető**. Lépj vissza: a kártyán foglalt. Frissíts: megint szabad.

A `borrow` csak a böngészőben lévő **másolatot** írta át (a `value.update` sorral), a szerver nem tud a kölcsönzésről. Két igazság van, és a szerveré számít. A következő fejezetben neki is szólunk.

**A fejezet kész kódja:** [`samples/ch07`](samples/ch07), a szerverrel együtt. Két terminál kell hozzá: `node server/server.mjs` és `npm start`.

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Frissíted a listát. | Fél másodpercig „Töltöm a listát…”, utána megjönnek a kártyák. |
| Megnyitod az `/items/99` címet. | „Nincs ilyen tárgy”, a szerver termináljában `-> 404`. |
| Leállítod a szervert, és megnyitod az `/items/3` címet. | „Az adatlap most nem érhető el” |
| Újraindítod, és az **Újra** gombra kattintasz. | Megjelenik az adatlap. |
| A `server.mjs`-ben átírod a `DELAY_MS` értékét `3000`-re, és újraindítod a szervert. | Három másodpercig tölt. Így látja az alkalmazásodat, akinek lassú a netje. |

## Összefoglalás

- A `httpResource` lekér, és signalokban adja az állapotot. A címet függvény adja meg, és ha a benne olvasott signal változik, újra lekér.
- Minden lekérésnek három kimenetele van: tölt, megjött, nem sikerült. Mindhármat meg kell mutatni.
- A `value()` előtt `hasValue()`, mert hiba után a `value()` kivételt dob.
- A szerver válaszának típusát a fordító elhiszi, nem ellenőrzi.
- A `httpResource` olvasásra való. Módosításra a következő fejezet eszköze kell.

**Döntsd el:** melyik üzenet illik hozzá, a „nincs ilyen”, a „most nem érhető el” vagy az „üres a kamra”?

1. `200`, a válasz `[]`
2. `404`
3. `500`
4. kihúzták a hálózati kábelt

**Gyakorló feladatok**

1. Kerüljön a lista fölé egy **Frissítés** gomb. Hányszor kell az `ItemStore`-hoz nyúlni?
2. Az adatlap aljára kerüljön **Előző** és **Következő** hivatkozás. Figyeld a szerver termináljában a kéréseket. Mi történik a nyolcadik tárgy után?
3. A szerver kategóriára is tud szűrni: `/api/items?category=kitchen`. Készíts egy `/category/:category` oldalt, amely így kér. A függvény objektumot is visszaadhat: `() => ({ url: '/api/items', params: { category: this.category() } })`.
4. A `httpResource` beállításai között van egy `parse` függvény, amely megkapja a nyers választ. Ellenőrizd benne, hogy valóban tömb érkezett-e, és minden elemének van-e szöveges `name` mezője. Ha nem, dobj hibát. Próbáld ki úgy, hogy a `server.mjs`-ben az egyik tárgynál átírod a `name` nevét `title`-re.

**Megoldás a „Döntsd el” részhez:** 1. üres a kamra, 2. nincs ilyen, 3. és 4. most nem érhető el.

**Továbbolvasás:** [Reactive data fetching with httpResource](https://angular.dev/guide/http/http-resource), [Serving Angular apps for development](https://angular.dev/tools/cli/serve) (angular.dev)
