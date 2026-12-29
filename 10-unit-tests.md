# 10. Tesztek

Az alkalmazás működik. Honnan tudod? Végigkattintottad. És holnap, ha a keresőn igazítasz egyet, újra végigkattintod az egészet, két ablakkal, leállított szerverrel, rossz adatokkal? Első nap talán. A harmadik héten biztosan nem.

A teszt egy kis program, amely ezt helyetted elvégzi. Egyszer írod meg, utána minden módosításnál lefut, és két másodperc alatt megmondja, elrontottál-e valamit.

![Három szint: mit fog meg és mennyibe kerül](img/test-levels.svg)

**Ismétlés, ha kell:**

- mire jó az egységteszt: [Unit testing best practices](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-best-practices) (Microsoft Learn). C#-példákkal, de az elvek itt is ugyanazok
- elemek keresése JavaScriptből: [querySelector()](https://developer.mozilla.org/en-US/docs/Web/API/Document/querySelector) (MDN)
- ebből a jegyzetből: `ItemStore` ([8. fejezet](08-saving-data.md)), bemenet és kimenet ([4. fejezet](04-components.md)), dependency injection ([5. fejezet](05-services.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **egységteszt** (unit test) | Egyetlen kis darabot vizsgál, a többi nélkül. |
| **integrációs teszt** (integration test) | Több darab együttműködését vizsgálja. |
| **Vitest** | A program, amely megkeresi és lefuttatja a teszteket. Az Angular ezt használja. |
| **TestBed** | Az Angular tesztkörnyezete: service-t és komponenst hoz létre, igazi alkalmazás nélkül. |
| **helyettesítő** (test double, *mock*) | Hamis alkatrész az igazi helyén, például egy szerver, amely azt válaszolja, amit te mondasz. |

## 10.1. Mit érdemes tesztelni?

Nem mindent. A teszt is kód, azt is karban kell tartani. Ott éri meg, ahol **döntés** van: feltétel, számítás, hibaág. Azt fölösleges tesztelni, hogy a Bootstrap kékre festi-e a gombot.

| Mit? | Szint | Hol? |
|---|---|---|
| a szűrés szabálya | egységteszt | 10.3. |
| az `ItemStore` jól beszél-e a szerverrel | egységteszt, hamis szerverrel | 10.4. |
| egy kártya jól rajzolódik-e ki, és szól-e kattintásra | egységteszt | 10.5. |
| a lista, a kártyák és a szűrő együtt | integrációs teszt, hamis tárolóval | 10.6. |
| az egész, böngészővel és szerverrel | végponttól végpontig | [11. fejezet](11-browser-tests.md) |

Az egység és az integráció között nincs éles határ. A hasznos kérdés mindig az: **ha ez a teszt elbukik, tudom-e, hol keressem a hibát?** Minél kevesebb darab van benne, annál inkább.

## 10.2. Beüzemelés

Az 1. fejezetben a `--skip-tests` kapcsolóval kihagytuk a tesztkörnyezetet, most pótoljuk. A `share-shed` mappában:

```text
npm install --save-dev vitest jsdom
```

A **jsdom** egy böngésző nélküli HTML-oldal. A komponensek ebbe rajzolnak a teszt alatt, ezért olyan gyors az egész.

Az `angular.json`-ban a `"serve"` blokk **után** kell egy új (a `"serve"` záró kapcsos zárójele mögé vesszőt tegyél):

```json
"test": {
  "builder": "@angular/build:unit-test"
}
```

A `tsconfig.json` végén a `"references"` lista kap egy második elemet. Ebből tudja a szerkesztő, hogy a tesztfájlokban a `describe` és a társai léteznek:

```json
"references": [
  {
    "path": "./tsconfig.app.json"
  },
  {
    "path": "./tsconfig.spec.json"
  }
]
```

A `tsconfig.spec.json` fájl már megvan, azt a CLI létrehozta. Két parancs kell:

| Parancs | Mit csinál? |
|---|---|
| `ng test` | Lefuttatja a teszteket, majd figyel, és minden mentés után újra futtatja őket. Kilépés: **q**. |
| `ng test --no-watch` | Egyszer futtat, és kilép. |

A teszt mindig annak a fájlnak a szomszédja, amelyet vizsgál, és `.spec.ts` a vége. Az éles alkalmazásba ezek nem kerülnek bele.

## 10.3. Az első teszt: a szűrés

A szűrés most az `ItemList` egyik `computed` signaljában lakik. A teszteléséhez komponens, tároló és szerver kellene, pedig a kérdés egyszerű: ebből a listából, erre a szóra, mi marad? Legyen belőle önálló függvény, `filter-items.ts`:

```ts
import { Category, Item } from './item';

export function filterItems(
  items: readonly Item[],
  query: string,
  category: Category | null,
): readonly Item[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('hu');

  return items.filter(
    (item) =>
      item.name.toLocaleLowerCase('hu').includes(normalizedQuery) &&
      (category === null || item.category === category),
  );
}
```

Az `item-list.ts`-ben a `visibleItems` helyére ez kerül, az importok közé pedig a `filterItems`:

```ts
protected readonly visibleItems = computed(() =>
  filterItems(this.store.items(), this.query(), this.category()),
);
```

Gyakori tapasztalat: amit nehéz tesztelni, az többnyire túl sok mindent csinál egy helyen. A teszt miatt a kód is jobb lett.

A tesztekhez tárgyak kellenek. Hogy ne kelljen mindig mind a hat tulajdonságot kiírni, készíts egy segédfüggvényt, `test-items.ts`:

```ts
import { Item } from './item';

export function createItem(changes: Partial<Item> = {}): Item {
  return {
    id: 1,
    name: 'Létra',
    description: 'Hat méteres.',
    category: 'tool',
    deposit: 5000,
    borrowedUntil: null,
    ...changes,
  };
}
```

A **`Partial<Item>`** olyan `Item`, amelynek bármelyik tulajdonsága hiányozhat. A tesztben így csak az látszik, ami ott számít.

És a teszt, `filter-items.spec.ts`:

```ts
import { filterItems } from './filter-items';
import { createItem } from './test-items';

describe('filterItems', () => {
  const ladder = createItem({ id: 1, name: 'Létra', category: 'tool' });
  const pot = createItem({ id: 2, name: 'Óriásfazék', category: 'kitchen' });
  const items = [ladder, pot];

  it('üres keresésre mindent visszaad', () => {
    const result = filterItems(items, '', null);

    expect(result).toEqual([ladder, pot]);
  });

  it('a kategóriára is szűr', () => {
    const result = filterItems(items, '', 'kitchen');

    expect(result).toEqual([pot]);
  });
});
```

- A `describe` összefogja az egy témához tartozó teszteket, az `it` egyetlen állítás. A neve **mondat**: ha elbukik, ebből kell kiderülnie, mi nem igaz.
- Az `expect(…).toEqual(…)` tartalmat hasonlít, a `toBe` azonosságot (mint a `===`). Tömbhöz, objektumhoz `toEqual` kell.
- Minden teszt három lépés: **előkészítés, művelet, ellenőrzés** (*arrange, act, assert*). Itt az előkészítés közös, azért van fölül.

Futtasd: `ng test`.

```text
Test Files  1 passed (1)
     Tests  2 passed (2)
```

### Tud-e pirosat mutatni?

Egy teszt, amely sosem bukik el, nem ér semmit. Rontsd el szándékosan: a `filterItems`-ben az `&&` helyére írj `||` jelet, és mentsd el.

```text
 FAIL  |share-shed| src/app/filter-items.spec.ts > filterItems > a kategóriára is szűr
AssertionError: expected [ Array(2) ] to deeply equal [ { id: 2, name: 'Óriásfazék', …(4) } ]

- Expected
+ Received
```

Az első sor megmondja, melyik állítás dőlt meg, a második, hogy mi jött a várt helyett: két elem egy helyett. Alatta a különbség soronként, és a hely a tesztfájlban.

Figyeld meg: az „üres keresésre mindent visszaad” teszt **zöld maradt**. Ha csak az lenne, a hiba észrevétlen marad. Egy szabályhoz ezért több eset kell, főleg olyan, amelyben valaminek ki **kell** maradnia.

Állítsd vissza az `&&` jelet, és vedd fel a többi esetet:

```ts
it('a kategóriának és a keresőszónak egyszerre kell teljesülnie', () => {
  const result = filterItems(items, 'létra', 'kitchen');

  expect(result).toEqual([]);
});

it.each(['óriás', 'ÓRIÁS', '  fazék  '])('megtalálja erre: "%s"', (query) => {
  expect(filterItems(items, query, null)).toEqual([pot]);
});
```

Az **`it.each`** ugyanazt a tesztet több adattal futtatja le, és külön számolja őket.

## 10.4. A tároló, hamis szerverrel

Az `ItemStore` kéréseket küld. A tesztben nem akarunk igazi szervert: lassú lenne, és hogyan vennénk rá, hogy pont most legyen `409`? Az Angular ad helyette egyet, amelynek mi diktáljuk a válaszait. Az `item-store.spec.ts`:

```ts
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ItemStore } from './item-store';
import { createItem } from './test-items';

describe('ItemStore', () => {
  let server: HttpTestingController;
  let store: ItemStore;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClientTesting()] });
    server = TestBed.inject(HttpTestingController);
    store = TestBed.inject(ItemStore);

    TestBed.tick();
    server.expectOne('/api/items').flush([createItem({ id: 1 }), createItem({ id: 2 })]);
    await TestBed.inject(ApplicationRef).whenStable();
  });

  afterEach(() => server.verify());
```

A `beforeEach` minden teszt előtt lefut, így mindegyik **friss** tárolót kap. Az egyik teszt nem ronthatja el a másikat.

| Sor | Mit csinál? |
|---|---|
| `provideHttpClientTesting()` | Az igazi hálózat helyére a hamis szervert teszi. |
| `TestBed.inject(ItemStore)` | Mint az `inject` egy komponensben: elkéri a service-t. |
| `TestBed.tick()` | Lefuttatja az Angular esedékes dolgait. A `httpResource` ekkor küldi el a kérését. |
| `expectOne(cím)` | Ellenőrzi, hogy pontosan egy ilyen kérés várakozik, és a kezedbe adja. |
| `flush(adat)` | Válaszol rá. |
| `whenStable()` | Megvárja, amíg az Angular feldolgozza. |
| `server.verify()` | Elbuktatja a tesztet, ha maradt olyan kérés, amelyre nem számítottál. |

Az első két teszt a rendes működést nézi:

```ts
it('induláskor letölti a listát', () => {
  expect(store.items().length).toBe(2);
  expect(store.availableCount()).toBe(2);
});

it('kölcsönzéskor szól a szervernek, és átveszi a válaszát', async () => {
  const borrowing = store.borrow(1);

  const request = server.expectOne('/api/items/1/loan');
  expect(request.request.method).toBe('POST');
  request.flush(createItem({ id: 1, borrowedUntil: '2030-01-15T12:00:00Z' }));
  await borrowing;

  expect(store.availableCount()).toBe(1);
});
```

A kölcsönzésnél az `await` szándékosan **később** jön. Előbb elindítjuk (`const borrowing = …`), aztán a szerver válaszol, és csak utána várjuk meg. Ha rögtön az első sorban állna az `await`, a teszt örökké várna egy válaszra, amelyet a következő sorban adnánk meg.

A harmadik azt, amit kézzel nehéz előidézni:

```ts
  it('ha a szerver elutasítja, a lista nem változik', async () => {
    const borrowing = store.borrow(1);

    server
      .expectOne('/api/items/1/loan')
      .flush(
        { title: 'Ezt a tárgyat közben más elvitte.' },
        { status: 409, statusText: 'Conflict' },
      );

    await expect(borrowing).rejects.toThrow();
    expect(store.availableCount()).toBe(2);
  });
});
```

> **Tipikus hiba: `Expected one matching request…, found none`**
>
> A kimaradt `TestBed.tick()` jele. A teszt előbb keresi a kérést, mint ahogy az Angular elküldte volna. Ha a `tick()` ott van, nézd meg a címet: betűre egyeznie kell.

## 10.5. Egy komponens: kattintás és kimenet

A kártya kap egy tárgyat, kirajzolja, és kattintásra szól. Mindhármat meg tudjuk nézni. Az `item-card.spec.ts` az `item-card` mappában:

```ts
import { ApplicationRef, inputBinding, outputBinding, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { createItem } from '../test-items';
import { ItemCard } from './item-card';

describe('ItemCard', () => {
  const item = signal(createItem());
  const borrowed = vi.fn();
  let card: HTMLElement;

  beforeEach(async () => {
    item.set(createItem({ id: 7, name: 'Projektor' }));
    borrowed.mockClear();

    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ItemCard, {
      bindings: [inputBinding('item', item), outputBinding('borrowed', borrowed)],
    });
    await fixture.whenStable();
    card = fixture.nativeElement;
  });
```

- A `createComponent` létrehozza a kártyát, a `bindings` pedig ugyanaz, mint sablonban az `[item]="…"` és a `(borrowed)="…"`.
- A **`vi.fn()`** egy függvény, amely nem csinál semmit, csak megjegyzi, hogyan hívták. Utána megkérdezhető: hányszor, mivel?
- A `nativeElement` a kirajzolt HTML. Innentől ugyanaz a `querySelector`, mint bármelyik weboldalon.
- A `provideRouter([])` a `routerLink` miatt kell. Nélküle ez fogad: `NG0201: No provider found for ActivatedRoute`.

A három teszt:

```ts
  it('kiírja a tárgy nevét', () => {
    expect(card.querySelector('h2')?.textContent).toContain('Projektor');
  });

  it('kattintásra elküldi a tárgy azonosítóját', () => {
    card.querySelector('button')?.click();

    expect(borrowed).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('kölcsönadott tárgynál a visszahozás gombja látszik', async () => {
    item.set(createItem({ borrowedUntil: '2030-01-15T12:00:00Z' }));
    await TestBed.inject(ApplicationRef).whenStable();

    expect(card.querySelector('button')?.textContent).toContain('Visszahozták');
  });
});
```

A harmadik teszt azt is megmutatja, hogy a kártya követi az adatot: a tárgy menet közben változik meg, nem új kártya készül.

## 10.6. Több komponens együtt, hamis tárolóval

A lista a szűrőből, a kártyákból és a tárolóból áll össze. Az első kettőt meghagyjuk igazinak, a tárolót lecseréljük. Itt fizet a dependency injection: az `ItemList` nem maga hozza létre az `ItemStore`-t, hanem kéri, tehát adhatunk neki mást. Az `item-list.spec.ts`:

```ts
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ItemStore } from '../item-store';
import { createItem } from '../test-items';
import { ItemList } from './item-list';

describe('ItemList', () => {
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
```

A `{ provide: ItemStore, useValue: store }` jelentése: ha valaki `ItemStore`-t kér, ezt az objektumot kapja. Elég annyit tudnia, amennyit a lista használ belőle.

A lista és a szűrő együtt:

```ts
it('minden tárgyhoz kirajzol egy kártyát', async () => {
  const { page } = await render();

  expect(page.querySelectorAll('app-item-card').length).toBe(2);
});

it('gépelésre szűkíti a listát', async () => {
  const { fixture, page } = await render();
  const searchBox = page.querySelector('input')!;

  searchBox.value = 'sát';
  searchBox.dispatchEvent(new Event('input'));
  await fixture.whenStable();

  expect(page.querySelectorAll('app-item-card').length).toBe(1);
});
```

A gépelésnél a `value` beállítása önmagában kevés. A felhasználó gépelésekor a böngésző `input` eseményt is küld, az Angular arra figyel. Ezt a tesztben nekünk kell pótolni.

Végül az ütközés:

```ts
  it('elutasított kölcsönzésnél üzen, és frissíti a listát', async () => {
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
```

A `mockRejectedValueOnce` a következő hívást hibával végződteti. Így egy `409`-es ütközés egyetlen sor, két böngészőablak helyett.

> **Vigyázz a hamis alkatrésszel!**
>
> A hamis tároló azt teszi, amit te gondolsz az igaziról. Ha az igazi `borrow` holnaptól mást csinál, ez a teszt zölden megy tovább. Ezért kell mellé az `ItemStore` saját tesztje, és néhány olyan is, amelyben **semmi** sem hamis. Az a következő fejezet.

**A fejezet kész kódja:** [`samples/ch10`](samples/ch10).

## Ellenőrizd

Az `ng test` végén 15 zöld teszt. Mindegyik rontást próbáld ki külön, utána állítsd vissza:

| Mit rontasz el? | Melyik teszt szól? |
|---|---|
| `filterItems`: `&&` helyett `\|\|` | a kategóriás és a keresős esetek, meg az `ItemList` gépelős tesztje |
| `ItemStore.borrow`: kiveszed a `this.replace(item)` sort | „kölcsönzéskor szól a szervernek, és átveszi a válaszát” |
| `item-card.html`: `borrowed.emit(0)` | „kattintásra elküldi a tárgy azonosítóját” |
| `ItemList.run`: kiveszed a `this.store.reload()` sort | „elutasított kölcsönzésnél üzen, és frissíti a listát” |

## Összefoglalás

- Döntést, számítást, hibaágat tesztelj. Amit nehéz tesztelni, azt érdemes kisebb darabokra szedni.
- Előkészítés, művelet, ellenőrzés. A teszt neve mondat, amely elbukáskor megmondja a bajt.
- Minden új tesztet láss egyszer pirosnak.
- A szerver helyére a `HttpTestingController`, egy service helyére a `useValue`, egy függvény helyére a `vi.fn()` állítható.
- A hamis alkatrész gyors és engedelmes, de nem bizonyítja, hogy az igazi is így viselkedik.

**Döntsd el:** egységteszt, integrációs teszt vagy inkább semmilyen?

1. a kaució szabálya: szerszámnál legalább 2000 Ft
2. a fejléc kék színe
3. felvétel után az új tárgy tényleg megjelenik a listában
4. a `describeError` `500`-as hibára általános szöveget ad

**Gyakorló feladatok**

1. Írj tesztet a `describeError` függvényhez: `409`, `500` és hálózati hiba (`status: 0`).
2. Teszteld az `ItemStore.remove` metódusát sikeres törlésre és `409`-es válaszra.
3. Az `ItemList` hibaállapotát még semmi sem vizsgálja. Állíts be a hamis tárolónak hibát, és ellenőrizd, hogy az **Újra** gomb meghívja a `reload`-ot.
4. Írj **előbb** tesztet, és csak utána kódot: a kereső a leírásban is keressen. Milyen adat kell ahhoz, hogy a teszt először piros legyen?

**Megoldás a „Döntsd el” részhez:** 1. egységteszt, 2. semmilyen, 3. integrációs vagy böngészős teszt, 4. egységteszt.

**Továbbolvasás:** [Testing](https://angular.dev/guide/testing), [Testing HTTP requests](https://angular.dev/guide/http/testing) (angular.dev), [Vitest](https://vitest.dev/guide/)
