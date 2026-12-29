# 2. TypeScript, ha a JavaScript már megy

A TypeScript JavaScript, amelyhez hozzáírod, minek mi a típusa. A fordító ebből még futtatás előtt megtalálja azokat a hibákat, amelyek JavaScriptben csak a felhasználónál derülnének ki.

Ez a fejezet nem teljes nyelvtanfolyam. Azt a részt tanítja meg, amelyre az Angularhoz szükséged lesz, sima konzolos példákon. A végén kész lesz a Kölcsönkamra adatainak a leírása, ezt a 3. fejezetben már használjuk.

**Ismétlés, ha kell:**

- JavaScript-alapok, tömbök, ciklusok: [Beginner's Series to: JavaScript](https://learn.microsoft.com/en-us/shows/beginners-series-to-javascript/) (Microsoft Learn, videók)
- nyílfüggvények: [Arrow function expressions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions) (MDN)
- sablonszöveg (`` `${…}` ``): [Template literals](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Template_literals) (MDN)
- szétterítés (`...`): [Spread syntax](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax) (MDN)

**Ha részletesebben érdekel:** [TypeScript for JavaScript Programmers](https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes.html), a nyelv hivatalos kézikönyvéből.

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **típusannotáció** (type annotation) | A név után kettősponttal írt típus: `deposit: number`. |
| **típuskikövetkeztetés** (type inference) | A fordító magától megállapítja a típust az értékből. |
| **`interface`** | Egy objektum alakjának leírása: milyen tulajdonságai vannak, milyen típussal. |
| **uniótípus** (union type) | „Vagy”: `string \| null` szöveg vagy `null`. |
| **szűkítés** (narrowing) | Egy `if` után a fordító pontosabban tudja, mi lehet a változóban. |
| **generikus** (generic) | Típus paraméterrel: `Record<Category, string>`. |

## 2.1. Egy hiba, amelyet a JavaScript nem vesz észre

Hozz létre a projektben (az `src` mellett) egy `playground` mappát, benne egy `deposit.js` fájlt. A kölcsönzött tárgyakért kaució jár, ezt adjuk össze:

```js
function totalDeposit(items) {
  let total = 0;

  for (const item of items) {
    total += item.deposit;
  }

  return total;
}

const items = [
  { name: 'Ütvefúró', deposit: 8000 },
  { name: 'Gofrisütő', deposit: '3000' },
  { name: 'Szánkó', depsit: 2000 },
];

console.log(totalDeposit(items));
```

Mielőtt futtatod, tippeld meg, mit ír ki. Aztán:

```text
node playground/deposit.js
```

```text
80003000undefined
```

Két elírás van az adatban. A gofrisütő kauciója szöveg, ezért a `+` onnantól nem összead, hanem összefűz. A szánkónál `depsit` áll `deposit` helyett, a nem létező tulajdonság értéke pedig `undefined`, ami szépen a szöveg végére kerül.

A JavaScript egyiket sem tartja hibának. Lefut, és ad egy eredményt. A kauciót űrlapról beolvasva az első hibát a legkönnyebb elkövetni, mert a beviteli mező értéke mindig szöveg.

## 2.2. Ugyanez típusokkal

Hozz létre egy új fájlt `playground/basics.ts` néven. A `.ts` a TypeScript kiterjesztése. Először írjuk le, milyen egy tárgy:

```ts
type Category = 'tool' | 'kitchen' | 'leisure' | 'party';

interface Item {
  readonly id: number;
  readonly name: string;
  readonly category: Category;
  readonly deposit: number;
  readonly borrowedUntil: string | null;
}
```

Sorban:

- Az **`interface`** egy alakot ír le: egy `Item` olyan objektum, amelynek van `id`, `name`, `category`, `deposit` és `borrowedUntil` tulajdonsága, ilyen típusokkal.
- A **`number`** egyaránt egész és tört szám. A `string` a szöveg, a `boolean` a logikai érték.
- A **`string | null`** uniótípus. A `borrowedUntil` a visszahozás dátuma szövegként, vagy `null`, ha a tárgy a polcon van.
- A **`Category`** is unió, csak épp konkrét szövegekből. Egy `Category` típusú változó értéke ez a négy szó egyike lehet, más nem. A C# és a Java ilyenkor `enum`-ot használna.
- A **`readonly`** megtiltja, hogy egy kész tárgy adatait átírjuk. Hogy ez miért hasznos, a 3. fejezetben derül ki.

Most jöhet az adat és a függvény:

```ts
const items: readonly Item[] = [
  { id: 1, name: 'Ütvefúró', category: 'tool', deposit: 8000, borrowedUntil: null },
  { id: 3, name: 'Gofrisütő', category: 'kitchen', deposit: 3000, borrowedUntil: null },
  { id: 5, name: 'Sátor', category: 'leisure', deposit: 12000, borrowedUntil: '2027-01-04' },
];

function totalDeposit(items: readonly Item[]): number {
  let total = 0;

  for (const item of items) {
    total += item.deposit;
  }

  return total;
}

console.log(totalDeposit(items));
```

Az `Item[]` a tárgyak tömbje, a `readonly` előtte azt jelenti, hogy a tömbhöz nem lehet hozzáadni és nem lehet belőle törölni. A függvény paraméterének típusa a neve után áll, a visszatérési típus a zárójel után.

A `let total = 0` sorban nincs típus, mégsem maradt le semmi. A fordító a nullából tudja, hogy `number`. Ahol az érték egyértelmű, ott a típust nem írjuk ki; a paramétereknél viszont mindig kell.

```text
node playground/basics.ts
```

```text
23000
```

### Rontsd el!

Írd át a gofrisütő kaucióját `'3000'`-re. A VS Code azonnal pirossal aláhúzza, és az üzenet pontosan megmondja a bajt: `Type 'string' is not assignable to type 'number'.` Ha a terminálban is látni szeretnéd:

```text
npx tsc --noEmit --ignoreConfig playground/basics.ts
```

A `tsc` a TypeScript fordítója, a projekttel együtt települt, az `npx` innen futtatja. A `--noEmit` szerint csak ellenőriz, nem ír ki fájlt.

Próbáld ki a többit is, egyesével:

| Mit rontasz el? | Mit mond a fordító? |
|---|---|
| `deposit` helyett `depsit` | `'depsit' does not exist in type 'Item'. Did you mean to write 'deposit'?` |
| a kategória `'sport'` | `Type '"sport"' is not assignable to type 'Category'.` |
| a fájl végén `items[0].deposit = 0;` | `Cannot assign to 'deposit' because it is a read-only property.` |
| a fájl végén `items.push(items[0]);` | `Property 'push' does not exist on type 'readonly Item[]'.` |
| a paraméter típusa lemarad: `function f(x)` | `Parameter 'x' implicitly has an 'any' type.` |

> **Tipikus hiba: „de hát lefutott!”**
>
> Az elrontott fájlt a `node` továbbra is lefuttatja, és rossz eredményt ír ki. A Node.js ugyanis nem ellenőrzi a típusokat, csak kihagyja őket, és ami marad, az JavaScript. Az ellenőrzés a VS Code és a `tsc` dolga. Angularban erre nem kell figyelned: az `ng serve` és az `ng build` hibás típusokkal nem engedi tovább.

## 2.3. Ami lehet, hogy nincs: a `null`

Írjunk egy függvényt, amely mondatot készít egy tárgyról. A foglaltaknál a dátumból csak a hónap és a nap kell, ezt a `slice(5)` vágja ki:

```ts
function describe(item: Item): string {
  return `${item.name}: ${item.borrowedUntil.slice(5)} után vihető el`;
}
```

A VS Code aláhúzza az `item.borrowedUntil` részt: `'item.borrowedUntil' is possibly 'null'.` Igaza van. Az ütvefúrónál `null` van benne, és a `null`-nak nincs `slice` metódusa. JavaScriptben ez futás közben derülne ki, a jól ismert „Cannot read properties of null” hibával.

A megoldás az, amit amúgy is illik megírni, a két eset szétválasztása:

```ts
function describe(item: Item): string {
  if (item.borrowedUntil === null) {
    return `${item.name}: elvihető`;
  }

  return `${item.name}: ${item.borrowedUntil.slice(5)} után vihető el`;
}
```

Az aláhúzás eltűnt. A fordító követi a gondolatmenetedet: az `if` után csak akkor járhatunk, ha a `borrowedUntil` nem `null`, tehát ott már `string`. Ez a **szűkítés**.

Két rövidítést is érdemes ismerni, ezek JavaScriptben is léteznek:

| Kifejezés | Jelentése |
|---|---|
| `item?.name` | ha az `item` `null` vagy `undefined`, az eredmény `undefined`; különben a név |
| `value ?? 'nincs'` | ha a `value` `null` vagy `undefined`, akkor `'nincs'`; különben a `value` |

A C# `?.` és `??` operátora ugyanígy működik.

## 2.4. Minden kategóriához felirat

A kategóriák neve a kódban angol, a felhasználónak viszont „Szerszám” kell. Ehhez egy szótárszerű objektum való:

```ts
const CATEGORY_LABELS: Record<Category, string> = {
  tool: 'Szerszám',
  kitchen: 'Konyha',
  leisure: 'Szabadidő',
  party: 'Ünnep',
};
```

A `Record<Category, string>` olyan objektum, amelynek **minden** `Category` értékhez van egy szövege. Töröld ki a `party` sort, és nézd meg a hibát: `Property 'party' is missing in type …`

Ez hosszú távon sokat ér. Ha fél év múlva felveszel egy ötödik kategóriát, a fordító megmutatja az összes helyet, ahol még hiányzik.

A `describe` most már a feliratot is kiírhatja. A teljes változat:

```ts
function describe(item: Item): string {
  const label = CATEGORY_LABELS[item.category];

  if (item.borrowedUntil === null) {
    return `${item.name} (${label}): elvihető`;
  }

  return `${item.name} (${label}): ${item.borrowedUntil.slice(5)} után vihető el`;
}

for (const item of items) {
  console.log(describe(item));
}
```

```text
Ütvefúró (Szerszám): elvihető
Gofrisütő (Konyha): elvihető
Sátor (Szabadidő): 01-04 után vihető el
```

## 2.5. Másolat módosítva

A `readonly` miatt a sátrat nem írhatjuk vissza elérhetőre. Új objektumot készítünk belőle, amelyben csak a `borrowedUntil` más:

```ts
const returned: Item = { ...items[2], borrowedUntil: null };

console.log(describe(returned));
console.log(describe(items[2]));
```

```text
Sátor (Szabadidő): elvihető
Sátor (Szabadidő): 01-04 után vihető el
```

A `...items[2]` átmásolja az összes tulajdonságot, az utána írt `borrowedUntil: null` pedig felülírja az egyiket. Az eredeti érintetlen maradt. Az Angularban szinte minden adatmódosítás így fog kinézni, úgyhogy ezt a sort érdemes alaposan megérteni.

## 2.6. Generikus függvény: ugyanaz bármilyen típusra

A `Record<…>` kacsacsőrei már generikus típust jelentettek. Saját függvény is lehet ilyen. Ez megkeresi az első elemet, amelyre igaz a feltétel:

```ts
function findFirst<T>(values: readonly T[], matches: (value: T) => boolean): T | null {
  for (const value of values) {
    if (matches(value)) {
      return value;
    }
  }

  return null;
}

const cheap = findFirst(items, (item) => item.deposit < 5000);

console.log(cheap?.name ?? 'nincs ilyen');
```

```text
Gofrisütő
```

A `T` egy később kiderülő típus helye. Ha `Item`-ek tömbjét adod át, a `T` helyére `Item` kerül, és a visszatérési típus `Item | null` lesz. A második paraméter típusa egy függvény: kap egy `T` értéket, és `boolean`-t ad vissza.

Saját generikus függvényt ritkán fogsz írni. Olvasni viszont tudni kell, mert az Angular tele van velük: a `signal<Category | null>(null)` olyan signal, amelyben kategória vagy `null` lehet.

> **És az `any`?** Van egy típus, amely minden ellenőrzést kikapcsol: az `any`. Néha csábító vele elhallgattatni egy hibaüzenetet, de ezzel a 2.1. rész világába kerülsz vissza. Ha tényleg nem tudod, mi érkezik, az `unknown` a jó típus: azzal semmit nem csinálhatsz, amíg meg nem vizsgáltad.

## 2.7. A Kölcsönkamra típusai

A játszótér után az igazi projekt. Hozd létre az `src/app/item.ts` fájlt:

```ts
export type Category = 'tool' | 'kitchen' | 'leisure' | 'party';

export const CATEGORIES: readonly Category[] = ['tool', 'kitchen', 'leisure', 'party'];

export const CATEGORY_LABELS: Record<Category, string> = {
  tool: 'Szerszám',
  kitchen: 'Konyha',
  leisure: 'Szabadidő',
  party: 'Ünnep',
};

export interface Item {
  readonly id: number;
  readonly name: string;
  readonly category: Category;
  readonly deposit: number;
  readonly borrowedUntil: string | null;
}
```

Az `export` miatt más fájlok is importálhatják. A `CATEGORIES` tömb azért kell, mert a típus futás közben már nem létezik: a fordítás után a `Category` eltűnik, tehát nem lehet rajta végigmenni egy ciklussal. A tömbön igen, és a 3. fejezet szűrőgombjai ebből készülnek.

> **Háttér: miért nem `enum`?**
>
> A TypeScriptben is van `enum`, régebbi Angular-projektekben sokszor látni. Az új kódban egyre inkább a szövegekből álló unió váltja fel. Az `enum` ugyanis a kevés kivétel egyike, amely nem egyszerűen típus: futó kódot is létrehoz. Ezért a Node.js sem tudja csak úgy kihagyni, és egy `enum`-ot tartalmazó fájlnál leáll: `TypeScript enum is not supported in strip-only mode`. A `'tool'` ráadásul JSON-ban is pontosan így érkezik a szervertől, nem kell átalakítani.

A `playground` mappára nincs többé szükség, de meg is tarthatod kísérletezni. Az alkalmazásba nem kerül bele, mert az `src` mappán kívül van.

**A fejezet kész kódja:** [`samples/ch02`](samples/ch02).

## Összefoglalás

- A típus a név után áll: `deposit: number`. Ahol az értékből kiderül, elhagyható, a paramétereknél kötelező.
- Az `interface` egy objektum alakját írja le, az unió több lehetőséget: `string | null`, `'tool' | 'party'`.
- A `null` lehetőségét a fordító nem engedi elfelejteni. Egy `if` szűkíti a típust.
- Módosítás helyett másolunk: `{ ...item, borrowedUntil: null }`.
- A típusok a fordítás után eltűnnek. Ami futás közben is kell, annak változó vagy konstans a helye.

**Mit gondol a fordító?** Döntsd el fejben, melyik sor hibás, és miért, aztán ellenőrizd a VS Code-ban.

```ts
const a: Category = 'Tool';
const b: string | null = null;
const c: Item[] = [];
const d: Item = { id: 9, name: 'Szánkó' };
const e = findFirst(items, (item) => item.name);
```

**Gyakorló feladatok**

1. Írj `availableItems(items: readonly Item[]): Item[]` függvényt, amely csak az elvihető tárgyakat adja vissza. Elég hozzá egyetlen `filter`.
2. Írj `borrow(item: Item, until: string): Item` függvényt. Az eredeti tárgy nem változhat meg; bizonyítsd be két `console.log`-gal.
3. Az `item.ts`-ben vegyél fel egy ötödik kategóriát a `Category` típusba (`garden`). Hol jelez hibát a fordító, és hol nem, pedig ott is bővíteni kellene? Ha megvan, állítsd vissza.

**Megoldás a „Mit gondol a fordító?” részhez:** az `a` hibás, mert a `'Tool'` nagybetűs, a típus csak a `'tool'` értéket engedi. A `b` és a `c` jó. A `d` hibás, három tulajdonság hiányzik belőle. Az `e` is hibás: a feltételnek `boolean`-t kellene visszaadnia, a név viszont `string`.
