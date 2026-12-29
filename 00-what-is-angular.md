# 0. Mi az az Angular?

Az Angular egy keretrendszer (framework) webalkalmazások készítéséhez. Kész megoldást ad azokra a feladatokra, amelyeket sima JavaScripttel minden projektben újra meg kellene írnod: a felület frissítésére, az oldalak közti navigációra, az űrlapokra, a szerverrel való kommunikációra. A Google fejleszti, ingyenes és nyílt forráskódú.

Ebben a fejezetben semmit nem kell telepítened. A cél az, hogy mire az első parancsot begépeled, tudd, mire való az egész. Akkor is olvasd el, ha még soha nem használtál frontend keretrendszert: pont neked szól.

## 0.1. Oldal vagy alkalmazás?

Egy étterem honlapja leginkább **oldal**: megnyitod, elolvasod az étlapot, bezárod. A tartalma attól nem változik, hogy nézed. Ehhez elég a HTML és a CSS, legfeljebb egy kevés JavaScript a képgalériához.

A levelező, az online naptár vagy a banki felület viszont **alkalmazás**, csak épp böngészőben fut. Kattintasz, gépelsz, szűrsz, és közben folyamatosan változik, amit látsz. Ha elolvasol egy levelet, a listában már nem vastag betűs, a sarokban eggyel kevesebb az olvasatlan, a lap címe is átíródik. Egy kattintás, három változás.

Az Angular az alkalmazásokhoz készült. Egy étlaphoz fölösleges.

## 0.2. Hol fáj a sima JavaScript?

Vegyünk egy apró feladatot. Két kölcsönözhető tárgy van a listában, és fölöttük egy számláló mutatja, hány vihető el. Az **Elviszem** gombra a tárgy elkel: a gomb eltűnik, a számláló csökken.

Sima JavaScripttel, a már ismert DOM-műveletekkel így néz ki (kipróbálhatod: [`samples/ch00/index.html`](samples/ch00/index.html) a böngészőben megnyitva):

```js
const items = [
  { name: 'Gofrisütő', free: true },
  { name: 'Szánkó', free: true },
];

const count = document.querySelector('#count');
const list = document.querySelector('#list');

function updateCount() {
  count.textContent = items.filter((item) => item.free).length;
}

for (const item of items) {
  const row = document.createElement('li');
  const button = document.createElement('button');

  button.textContent = 'Elviszem';
  button.addEventListener('click', () => {
    item.free = false;
    button.remove();
    updateCount();
  });

  row.append(item.name, ' ', button);
  list.append(row);
}

updateCount();
```

Működik, és ekkora feladatnál nincs is vele baj. Nézd meg viszont a kattintás kezelőjét. Három sora van, és mind a három ugyanarról szól: a tárgy elkelt. Átírjuk az adatot, eltüntetjük a gombot, frissítjük a számlálót.

Most képzeld el, hogy a feladat nő. Az elvitt tárgy legyen szürke. Legyen kereső. Legyen „Visszahozták” gomb. Jelenjen meg fent, hány tárgy van nálad. Minden új elem minden meglévő kattintáskezelőbe hoz egy új sort, és ha egyet kifelejtesz, a program nem áll le hibával. Csak annyi történik, hogy a számláló 5-öt mutat, miközben 4 tárgy van a polcon.

Az ilyen hibát nehéz megtalálni, mert a kód minden sora jó. Az a sor hiányzik, amelyik nincs ott.

## 0.3. Az ötlet: csak az adatot írod át

A keretrendszerek ezt fordítják meg. Nem azt írod le, **hogyan változzon** a felület egy kattintásra, hanem azt, **hogyan nézzen ki** egy adott állapotban. Az **állapot** (state) az összes adat, amitől a felület függ: nálunk a két tárgy, és hogy melyik szabad.

![Kézi frissítés és állapotból rajzolt felület](img/manual-vs-state.svg)

Ugyanaz a feladat Angularban két részből áll. Az első a **sablon** (template), vagyis a felület leírása. HTML, néhány kiegészítéssel:

```html
<p>Elvihető: {{ count() }}</p>

<ul>
  @for (item of items(); track item.name) {
    <li>
      {{ item.name }}
      @if (item.free) {
        <button (click)="take(item.name)">Elviszem</button>
      }
    </li>
  }
</ul>
```

A részleteket a 3. fejezet tanítja meg, de magyarázat nélkül is olvasható: *minden* tárgyhoz tartozik egy sor, és *ha* a tárgy szabad, van benne gomb. A dupla kapcsos zárójel helyére érték kerül.

A második rész egy TypeScript-osztály, amely az adatot és a műveleteket tartalmazza. Ennek a kattintásra lefutó metódusa:

```ts
protected take(name: string): void {
  this.items.update((items) =>
    items.map((item) => (item.name === name ? { ...item, free: false } : item)),
  );
}
```

Ez egyetlen dolgot csinál: a megadott nevű tárgyat szabadról foglaltra állítja. A gombról és a számlálóról szó sincs benne. Azokat az Angular igazítja az új adathoz, mert tudja, hogy a sablon melyik része függ tőle.

Ha holnap szürke háttér kell az elvitt tárgynak, egy sort írsz a sablonba. A `take` metódushoz nem nyúlsz.

> **A `{ ...item, free: false }` ismerős?** A három pont a szétterítés (spread): lemásolja a tárgyat, a másolatban pedig átírja a `free` értékét. Ha régen láttad, a [0.8. rész](#08-mit-kell-tudnod-előre) táblázatában ott a link az ismétléshez.

## 0.4. Keretrendszer vagy könyvtár?

A két szót gyakran keverik, pedig van köztük egy jól megfogható különbség.

- A **könyvtár** (library) kódját te hívod. Ha dátumot kell formáznod, meghívod a függvényét, és folytatod a munkádat.
- A **keretrendszer** hívja a te kódodat. Az Angular indítja el az alkalmazást, ő hozza létre az osztályaidat, és ő hívja meg a metódusodat, amikor valaki kattint.

Ezért adnak a keretrendszerek szabályokat is: hova kerüljön a fájl, minek mi legyen a szerepe. Ez eleinte kötöttségnek tűnik. Cserébe ha egy idegen Angular-projektet nyitsz meg, tudni fogod, hol keresd, amit keresel.

Az Angular a teljesebb fajtából való, a legtöbb feladatra van saját, a többivel összehangolt része:

| Mire kell? | Mit ad az Angular? | Hol tanuljuk? |
|---|---|---|
| a projekt létrehozása, futtatása, kiadása | Angular CLI, az `ng` parancs | 1. fejezet |
| a felület felépítése darabokból | komponens (component) | 1. és 4. fejezet |
| a felület az adatot követi | sablon, signal, adatkötés | 3. fejezet |
| közös adat és logika | service, függőséginjektálás | 5. fejezet |
| több oldal, címsor, vissza gomb | router | 6. fejezet |
| adatok a szerverről és a szerverre | HTTP-kliens | 7. és 8. fejezet |
| űrlapok, ellenőrzés | Signal Forms | 9. fejezet |
| automatikus tesztek | tesztkörnyezet Vitesttel | 10. fejezet |

## 0.5. Egyetlen oldal, amely soknak látszik

Hagyományos webhelyen minden kattintás új oldalt kér a szervertől. A böngésző eldobja a régit, letölti az újat, és mindent elölről rajzol.

Az Angularral általában **egyoldalas alkalmazás** (single-page application, SPA) készül. A böngésző egyszer tölt le egy majdnem üres HTML-oldalt és a hozzá tartozó JavaScriptet. Innentől az alkalmazás a böngészőben dolgozik: ha másik „oldalra” lépsz, a JavaScript kicseréli a tartalmat, a szervertől pedig csak adatot kér, jellemzően JSON-t, ugyanolyan REST API-tól, amilyet `fetch`-csel már hívtál.

| Mit nyersz vele? | Mit fizetsz érte? |
|---|---|
| Gyors váltás az oldalak között, villanás nélkül. | Az első megnyitáskor le kell tölteni a programot. A jegyzet 5. fejezetének végén ez tömörítve kb. 90 kB. |
| A begépelt szöveg, a szűrő, a görgetés nem vész el. | JavaScript nélkül üres az oldal. |
| A szerver csak adatot ad, így ugyanazt az API-t egy mobilapp is használhatja. | Két programot írsz: a klienst és a szervert. |

Hírportálnál, blognál, webshop terméklapjánál fontos, hogy a kereső és a lassú telefon is azonnal kész HTML-t kapjon. Erre az Angularnak is van megoldása (szerveroldali renderelés, SSR), de ebben a jegyzetben nem lesz rá szükség.

## 0.6. Angular, React, Vue

A frontend világában ez a három név fordul elő a leggyakrabban, negyediknek többnyire a Svelte. Mind ugyanazt az alapötletet valósítja meg: az állapotból lesz a felület. Aki az egyiket érti, a másikat már jóval könnyebben tanulja meg.

| | Ki fejleszti? | Mi ez? | Jellemzője |
|---|---|---|---|
| **Angular** | Google | teljes keretrendszer | minden egy csomagban, TypeScriptre épül, kötött szerkezet |
| **React** | a Meta indította, 2026 óta a React Foundation | könyvtár a felülethez | a legelterjedtebb; a routert, az űrlapkezelést te választod hozzá |
| **Vue** | Evan You és csapata | fokozatosan bővíthető keretrendszer | könnyen beilleszthető meglévő oldalba is |
| **Svelte** | Rich Harris indította | fordító és keretrendszer | a kódot már fordításkor alakítja sima JavaScripttá |

**Miért pont Angular?** Ha C#-ban vagy Javában tanultál programozni, ismerős terepre érkezel: osztályok, típusok, függőséginjektálás, külön fájlban a felület és a logika. Kevés a döntés, amit az elején neked kell meghoznod, hiszen a router és az űrlapkezelés eleve adott.

**Mi szól ellene?** Több a kezdeti tanulnivaló, és a Reactot többen használják, ezért kérdésekre is több választ találsz hozzá. Az állásokról nem adunk általános tanácsot: nézd meg, a környékeden mit keresnek.

## 0.7. TypeScript, és egy figyelmeztetés a keresőhöz

Az Angular-alkalmazás nyelve a **TypeScript**: JavaScript, amelyben a változóknak és a paramétereknek típusa van. Minden, amit JavaScriptből tudsz, érvényes marad. A böngésző továbbra is JavaScriptet futtat, a TypeScriptet előtte lefordítjuk. A különbséget a 2. fejezet mutatja meg.

A figyelmeztetés: az Angularról rengeteg elavult anyag van a neten, mert sokat változott. Ha ilyet látsz, régi megoldást olvasol:

| Amit látsz | Mi ez? | Ma mit írunk helyette? |
|---|---|---|
| AngularJS, `$scope`, `ng-controller` | az Angular elődje, **másik keretrendszer**, a támogatása megszűnt | – |
| `@NgModule`, `app.module.ts` | a komponensek régi csoportosítása | `imports` a komponensben |
| `*ngIf`, `*ngFor` | régi elágazás és ciklus a sablonban | `@if`, `@for` |
| `@Input()`, `@Output()` | a komponens régi be- és kimenete | `input()`, `output()` |
| `app.component.ts` | régi fájlnév | `app.ts` |

A középső három ma is lefordul, és munkahelyen találkozni fogsz velük, de újat már nem így írunk. A biztos forrás mindig az [angular.dev](https://angular.dev/overview).

> **Háttér: egy név, két keretrendszer**
>
> Az első változat 2010-ben jelent meg, és JavaScriptben készült. Olyan népszerű lett, hogy a határait is hamar elérte, ezért a csapat nem javítgatta tovább, hanem elölről kezdte. Az Angular 2 2016. szeptember 14-én jelent meg, TypeScriptben, és nem lehetett rá egyszerűen átállni. A két változatot azóta névvel különböztetik meg: az AngularJS az 1.x, az Angular minden, ami a 2-essel kezdődött. Ez a jegyzet a 22-essel készült.

## 0.8. Mit kell tudnod előre?

A jegyzet arra épít, amit a frontend keretrendszerek előtt tanulni szokás. Ezeket nem tanítjuk újra, de minden fejezet elején ott lesznek az aktuális ismétlő linkek. A nagy lista:

| Témakör | Mi kell belőle? | Ismétlés |
|---|---|---|
| HTML, CSS | elemek, attribútumok, űrlapelemek, osztályok | [Build your First HTML Webpage](https://learn.microsoft.com/en-us/training/modules/build-first-html-webpage/) (Microsoft Learn), [Core learning modules](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core) (MDN) |
| Bootstrap | rács, kártya, gombok | [Grid system](https://getbootstrap.com/docs/5.3/layout/grid/), [Cards](https://getbootstrap.com/docs/5.3/components/card/) |
| JavaScript-alapok | változók, függvények, tömbök, objektumok | [Beginner's Series to: JavaScript](https://learn.microsoft.com/en-us/shows/beginners-series-to-javascript/) (Microsoft Learn, videók) |
| Újabb JavaScript-elemek | nyílfüggvény, `map`, `filter`, szétterítés, modulok | [Arrow functions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Arrow_functions), [Spread](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Spread_syntax), [Modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules) (MDN) |
| DOM és események | mit csinál a `querySelector` és az `addEventListener` | [DOM scripting introduction](https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Scripting/DOM_scripting) (MDN) |
| Aszinkron kód, REST | `async`/`await`, `fetch`, JSON, HTTP-metódusok | a 7. fejezettől kell |
| Objektumorientált alapok | osztály, példány, konstruktor, láthatóság | a C#-os vagy javás tudásod elég |
| Parancssor, Git | mappaváltás, parancs futtatása, commit | [Get started with web development using Visual Studio Code](https://learn.microsoft.com/en-us/training/modules/get-started-with-web-development/) (Microsoft Learn) |

TypeScriptet, Node.js-t és npm-et nem kell ismerned, azokat itt tanulod meg.

## 0.9. Amit felépítünk

A jegyzet végéig egyetlen alkalmazáson dolgozunk, amely fejezetről fejezetre nő. A **Kölcsönkamra** egy ház vagy utca közös polca: létra, ütvefúró, gofrisütő, sátor, vagyis minden, amit évente egyszer használsz, és kár külön megvenni.

![A Kölcsönkamra az 5. fejezet végén](img/ch05.png)

Az 5. fejezet végére kereshető, szűrhető lista lesz, amely emlékszik a kölcsönzésekre. Utána kap több oldalt, igazi szervert, űrlapokat, teszteket és bejelentkezést.

## Összefoglalás

- Keretrendszer nélkül minden változásnál neked kell frissítened a felület összes érintett részét. Angularban az állapotot írod át, a felület követi.
- A **sablon** azt írja le, hogyan nézzen ki az oldal egy adott állapotban.
- A könyvtárat te hívod, a keretrendszer téged.
- Az Angularral egyoldalas alkalmazás készül: a program a böngészőben fut, a szerver adatot ad.
- Az AngularJS és az Angular két külön keretrendszer.

**Ellenőrizd magad!**

1. Egy barátod pizzériájának kell weboldal: étlap, nyitvatartás, térkép. Ajánlanád hozzá az Angulart?
2. A 0.2. rész kódjában hány helyen kellene módosítanod, ha az elvitt tárgy neve legyen áthúzva? És a 0.3. rész megoldásában?
3. Találsz egy cikket, amelyben `*ngFor` szerepel. AngularJS-ről vagy Angularról szól? Használnád új kódban?

**Válaszok:** 1. Nem, ez oldal, nem alkalmazás; HTML és CSS elég. 2. Az elsőben a kattintás kezelőjében, és ha lesz „Visszahozták” gomb, ott is. A másodikban csak a sablonban. 3. Angularról, de régebbi változatról; ma `@for` van helyette.
