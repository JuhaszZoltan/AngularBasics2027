# 5. Közös adat: service és függőséginjektálás

A kölcsönzések most az `App` komponensben élnek, és frissítéskor elvesznek. Mindkettőn változtatunk. Az adatok saját osztályba költöznek, amelyet bármelyik komponens elkérhet, és a böngésző megjegyzi őket.

![A Kölcsönkamra az 5. fejezet végén](img/ch05.png)

Az oldal tetejére fejléc is kerül, benne a számlálóval. Ez elsőre apróság, pedig épp ez mutatja meg, mire jó a service: a fejléc és a lista két külön komponens, mégis ugyanazt az adatot látja.

**Ismétlés, ha kell:**

- függőséginjektálás .NET-ben, ha ott már találkoztál vele: [Dependency injection](https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection/overview) (Microsoft Learn)
- `localStorage`: [Window: localStorage property](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) (MDN)
- JSON: [JSON.stringify()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify) (MDN)
- Bootstrap: [Navbar](https://getbootstrap.com/docs/5.3/components/navbar/)

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **service** (szolgáltatás) | Osztály felület nélkül: adat és logika, amelyet több komponens használ. |
| **függőséginjektálás** (dependency injection, DI) | Az osztály nem maga hozza létre, amire szüksége van, hanem elkéri. |
| **`inject`** | Ezzel kéred el a service-t. |
| **`effect`** | Művelet, amely lefut, ha a benne olvasott signalok változnak. |

## 5.1. Mi a baj a mostani felállással?

A fejlécnek tudnia kell, hány tárgy vihető el. Az adat az `App`-ban van, átadhatnánk egy `input`-tal. Egy szinten ez rendben is van. Csakhogy a 6. fejezetben több oldal lesz, azokon belül további komponensek, és mindegyiknek kell a lista. Az adat öt komponensen utazna át úgy, hogy háromnak semmi köze hozzá.

A másik baj, hogy az `App` két dolgot csinál. Összerakja az oldalt, **és** ismeri a kölcsönzés szabályait. Az utóbbinak nincs köze ahhoz, hogy néz ki a felület.

## 5.2. Az `ItemStore`

```text
ng generate service item-store
```

Egyetlen fájl keletkezik, az `src/app/item-store.ts`. Költöztesd át bele az `App`-ból az adatot és a hozzá tartozó logikát:

```ts
import { computed, Service, signal } from '@angular/core';
import { Item } from './item';
import { SEED_ITEMS } from './seed-items';

const LOAN_DAYS = 14;

@Service()
export class ItemStore {
  private readonly itemList = signal<readonly Item[]>(SEED_ITEMS);

  readonly items = this.itemList.asReadonly();
  readonly availableCount = computed(
    () => this.items().filter((item) => item.borrowedUntil === null).length,
  );

  borrow(id: number): void {
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + LOAN_DAYS);

    this.setBorrowedUntil(id, dueDate.toISOString());
  }

  giveBack(id: number): void {
    this.setBorrowedUntil(id, null);
  }

  private setBorrowedUntil(id: number, borrowedUntil: string | null): void {
    this.itemList.update((items) =>
      items.map((item) => (item.id === id ? { ...item, borrowedUntil } : item)),
    );
  }
}
```

A metódusok ismerősek, szinte szó szerint jöttek át. Ami új:

- A **`@Service()`** dekorátor jelzi, hogy ezt az osztályt el lehet kérni. Az Angular az első kéréskor létrehozza, és utána mindenkinek **ugyanazt a példányt** adja.
- Az írható signal (`itemList`) `private`. Kifelé az `items` látszik, amely az `asReadonly()` miatt csak olvasható. Így a listát egyetlen módon lehet megváltoztatni: a `borrow` és a `giveBack` metóduson át. Ez a jól ismert egységbezárás (encapsulation).
- A `borrow` és a `giveBack` nem `protected`, hiszen más osztályok hívják.

> **Régebbi kódban** a `@Service()` helyett ezt látod: `@Injectable({ providedIn: 'root' })`. A jelentése ugyanaz, a rövidebb alak a 22-es változattal érkezett.

## 5.3. Elkérjük: `inject`

Az `app.ts` jóval rövidebb lett:

```ts
import { Component, computed, inject, signal } from '@angular/core';
import { Category } from './item';
import { ItemCard } from './item-card/item-card';
import { ItemFilter } from './item-filter/item-filter';
import { ItemStore } from './item-store';

@Component({
  imports: [ItemCard, ItemFilter],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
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

Az `inject(ItemStore)` annyit mond: *szükségem van egy `ItemStore`-ra*. Azt nem mondja meg, honnan és hogyan. Nincs `new`, és ez a lényeg:

- Ha mindenki `new ItemStore()`-t írna, mindenkinek **saját** listája lenne, és a fejléc nem tudna a kölcsönzésről.
- Ha később a service-nek is szüksége lesz valamire (a 7. fejezetben a HTTP-kliensre), a komponensekhez nem kell nyúlni.
- Tesztben a helyére tehető egy másik, amely nem beszél igazi szerverrel. Ezt használja ki a 10. fejezet.

Ha ASP.NET Core-ban vagy Springben már láttál függőséginjektálást, ez ugyanaz, csak a konstruktor paramétere helyett függvényhívással. A `@Service()` a .NET `AddSingleton` regisztrációjának felel meg.

A keresőszó és a kategória maradt az `App`-ban. Ezek nem a kamra adatai, hanem ennek az oldalnak a pillanatnyi állapota.

A cím és az „Elvihető” sor a fejlécbe költözik, ezért az `app.html`-ből most vedd ki mindkettőt:

```html
<h1>{{ title() }}</h1>
```

```html
<p>Elvihető: {{ availableCount() }} / {{ items().length }}</p>
```

A lista kártyái pedig már a store-t hívják:

```html
<app-item-card
  [item]="item"
  (borrowed)="store.borrow($event)"
  (returned)="store.giveBack($event)"
/>
```

> **Tipikus hiba: `inject` rossz helyen**
>
> Az `inject` csak akkor hívható, amikor az Angular épp létrehozza az osztályt: mező kezdőértékében vagy a konstruktorban. Ha egy metódusban próbálod meg, például kattintáskor, a konzolon ez jelenik meg: `NG0203: The ItemStore token injection failed.` A megoldás: kérd el egy mezőbe, és a metódusban a mezőt használd.

## 5.4. A fejléc

```text
ng g c navbar
```

A `navbar.ts`:

```ts
import { Component, inject } from '@angular/core';
import { ItemStore } from '../item-store';

@Component({
  imports: [],
  selector: 'app-navbar',
  styleUrl: './navbar.css',
  templateUrl: './navbar.html',
})
export class Navbar {
  protected readonly store = inject(ItemStore);
}
```

A `navbar.html`:

```html
<nav class="navbar text-bg-primary">
  <div class="container">
    <span class="navbar-brand text-reset">Kölcsönkamra</span>
    <span class="badge text-bg-light">
      Elvihető: {{ store.availableCount() }} / {{ store.items().length }}
    </span>
  </div>
</nav>
```

Az `app.ts`-ben vedd fel a `Navbar`-t az `imports` listába. A `title` signalra és a régi számlálóra már nincs szükség, az `app.html` végleges alakja:

```html
<app-navbar />

<main class="container py-4">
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
</main>
```

Kölcsönözz ki valamit, és figyeld a fejlécet. A szám változik, pedig a `Navbar` és az `App` egyetlen sort sem váltott egymással. Az `<app-navbar />` nem kap adatot, és nem is jelez.

![Egy service, több komponens](img/shared-service.svg)

## 5.5. Emlékezzen a böngésző!

A `localStorage` kulcs–szöveg párokat tárol a böngészőben, és bezárás után is megmaradnak. Két dolog kell: induláskor beolvasni, változáskor elmenteni.

Az `item-store.ts` elejére új konstans kerül:

```ts
const STORAGE_KEY = 'share-shed-items';
```

A fájl végére, az osztályon **kívülre**, egy beolvasó függvény:

```ts
function loadItems(): readonly Item[] {
  const saved = localStorage.getItem(STORAGE_KEY);

  return saved === null ? SEED_ITEMS : (JSON.parse(saved) as readonly Item[]);
}
```

A legelső indításkor még nincs mentés, ilyenkor a kezdőadatok jönnek. A signal ezzel indul:

```ts
private readonly itemList = signal<readonly Item[]>(loadItems());
```

Az **`as`** kijelentés a fordítónak: hidd el, hogy ez ilyen típusú. Nem alakít át és nem ellenőriz semmit. A `JSON.parse` eredményéről a fordító nem tudhatja, mi van benne, mi viszont tudjuk, mert mi mentettük.

A mentéshez az osztályba konstruktor kerül, benne egy **`effect`**:

```ts
constructor() {
  effect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items()));
  });
}
```

Az `effect` a `computed` rokona: ez is megjegyzi, milyen signalokat olvasott, és újra lefut, ha változnak. A különbség az, hogy nem értéket számol, hanem **csinál** valamit a külvilágban. Az importlistában a `computed` mellé vedd fel az `effect`-et is.

Innentől a böngésző mentése az elsődleges. Ha átírod a `seed-items.ts` fájlt, az oldalon nem látszik, amíg a mentés megvan: töröld a kulcsot a böngészőben (**F12**, **Application** fül, **Local storage**).

Miért nem a `borrow` végére írtuk a mentést? Mert akkor a `giveBack` végére is kellene, és minden későbbi metóduséra. Az `effect` az adathoz kötődik, nem a művelethez, így nem lehet kifelejteni.

> **Mikor ne használj `effect`-et?** Ha egy signalból egy másik signal értékét akarod előállítani. Arra a `computed` való. Az `effect` akkor jó, ha a változásnak az Angularon kívülre kell eljutnia: tárolóba, naplóba, a böngészőfül címébe.

## 5.6. Hol van itt az MVC?

A felületek felépítéséről szólva sokszor előkerül a **modell–nézet–vezérlő** (Model–View–Controller, MVC) minta. A gondolata egyszerű: az adat, a megjelenítés és a kettőt összekötő vezérlés ne keveredjen egymással. Az Angular nem szó szerint MVC, de ugyanezt a szétválasztást követi:

| MVC | Feladata | Nálunk |
|---|---|---|
| modell | az adatok és a szabályaik | `Item`, `ItemStore` |
| nézet | amit a felhasználó lát | a sablonok: `app.html`, `item-card.html` |
| vezérlő | fogadja a műveleteket, összeköti a másik kettőt | a komponensosztályok: `App`, `ItemCard` |

A nagy különbség, hogy a hagyományos MVC-ben a vezérlőnek kell szólnia a nézetnek, ha az adat változott. Itt ezt a kötések elintézik. Ezért az ilyen felépítést gyakran inkább MVVM-nek (Model–View–ViewModel) nevezik, WPF-ben és .NET MAUI-ban ezzel a névvel találkozol.

**A fejezet kész kódja:** [`samples/ch05`](samples/ch05).

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Kölcsönveszed a gofrisütőt. | A kártya elszürkül, **és** a fejlécben is csökken a szám. |
| Frissíted az oldalt, majd bezárod és újra megnyitod a böngészőt. | A gofrisütő továbbra is foglalt. |
| **F12**, **Application** fül, **Local storage**. | A `share-shed-items` kulcs alatt ott a lista JSON-ként. |
| Törlöd ezt a kulcsot, és frissítesz. | Visszaáll a kezdőállapot. |
| Kitörlöd a `@Service()` sort. | Lefordul, de az oldal üres. A konzolon: `NG0201: No provider found for ItemStore`. |

## Összefoglalás

- A service felület nélküli osztály, egyetlen példányban. Itt laknak a közös adatok és a szabályok.
- Az `inject` elkéri, nem létrehozza. Mező kezdőértékében vagy konstruktorban hívható.
- Az írható signal maradjon `private`, kifelé `asReadonly()` és metódusok menjenek.
- A `computed` értéket ad, az `effect` cselekszik.

**Döntsd el:** hová való, a service-be vagy a komponensbe?

1. a kiválasztott kategória gombja
2. a szabály, hogy egy kölcsönzés 14 napos
3. az, hogy egy lenyíló panel nyitva van-e
4. a bejelentkezett felhasználó neve

**Gyakorló feladatok**

1. Kerüljön a fejlécbe egy **Alaphelyzet** gomb, amely visszaállítja a kezdőadatokat. Melyik fájlba kerül a `reset` metódus?
2. A böngészőfül címe mutassa a foglalt tárgyak számát: „Kölcsönkamra (2)”. Az `effect` és a `document.title` kell hozzá.
3. Jegyezze meg a böngésző a kiválasztott kategóriát is, saját kulcs alatt.
4. Mi történik, ha a `localStorage`-ban elrontott JSON van? Próbáld ki az **Application** fülön, aztán védd ki: hibás mentésnél induljon a kezdőadatokkal.

**Megoldás a „Döntsd el” részhez:** 1. komponens, 2. service, 3. komponens, 4. service, mert a fejléc, az űrlapok és az oldalvédelem is használja.

**Továbbolvasás:** [Dependency injection](https://angular.dev/essentials/dependency-injection), [Signals](https://angular.dev/guide/signals) (angular.dev)

---

Ezzel az első rész végére értél. Van egy alkalmazásod, amely komponensekből áll, közös adattal dolgozik, és emlékszik a változásokra. A következő rész valódi alkalmazást farag belőle: több oldallal és szerverrel.
