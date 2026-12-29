# 1. Az első alkalmazás

Ebben a fejezetben feltelepíted, ami kell, létrehozol egy projektet, és átírod az első oldalát. A végén egy futó Angular-alkalmazásod lesz, amely mentéskor magától frissül a böngészőben.

![Az első oldal](img/first-page.png)

**Ismétlés, ha kell:**

- parancssor és VS Code: [Get started with web development using Visual Studio Code](https://learn.microsoft.com/en-us/training/modules/get-started-with-web-development/) (Microsoft Learn)
- JavaScript-modulok, `import` és `export`: [JavaScript modules](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules) (MDN)
- osztályok JavaScriptben: [Using classes](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_classes) (MDN)
- Bootstrap-konténer és rács: [Grid system](https://getbootstrap.com/docs/5.3/layout/grid/)

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **Node.js** | JavaScript-futtató a böngészőn kívül. A fejlesztőeszközök futnak rajta, a kész alkalmazásnak nem kell. |
| **csomagkezelő** (package manager) | Letölti és nyilvántartja a projekt külső kódjait. A Node.js-szel az **npm** érkezik. |
| **Angular CLI** | Az `ng` parancs: projektet hoz létre, futtat, fordít. |
| **komponens** (component) | A felület egy darabja: osztály, sablon és stílus együtt. |
| **sablon** (template) | A komponens HTML-je, Angular-kiegészítésekkel. |
| **signal** | Érték, amelynek a változását az Angular észreveszi. |

## 1.1. Telepítés

Három dologra van szükség.

1. **Node.js.** A [nodejs.org](https://nodejs.org/en) oldalról az **LTS** jelölésű változatot töltsd le. Az LTS a hosszan támogatott kiadás. Az Angular 22-höz legalább 22.22.3-as, 24.15-ös vagy 26-os Node.js kell.
2. **Visual Studio Code**, benne az **Angular Language Service** bővítmény. Ettől a sablonokban is működik a kódkiegészítés és a hibajelzés.
3. **Angular CLI.** Nyiss egy új terminált, és írd be:

```text
node --version
npm install -g @angular/cli
ng version
```

Az első parancs a Node.js változatát írja ki. A második letölti az Angular CLI-t; a `-g` (global) miatt bármelyik mappából elérhető lesz. A harmadik kiírja, mit telepítettél. A jegyzet a **22.3**-as változattal készült.

> **Tipikus hiba: „running scripts is disabled on this system”**
>
> A Windows PowerShell alapból nem futtat szkripteket, az `npm` és az `ng` pedig az. Engedélyezd a saját felhasználódnak:
>
> `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned`
>
> Iskolai vagy céges gépen ezt a rendszergazda letilthatja. Ilyenkor a hagyományos **Command Prompt** ablakban a parancsok többnyire enélkül is működnek.

## 1.2. Új projekt

Lépj abba a mappába, ahol a projektjeidet tartod, és add ki a parancsot:

```text
ng new share-shed --skip-tests
```

A `share-shed` a projekt neve. A `--skip-tests` azt kéri, hogy a CLI ne tegyen tesztfájlt minden új komponens mellé: a tesztelés a 10. fejezet témája, addig csak zavarna.

A CLI kérdez néhányat. Mindre jó az alapválasz, elég az **Enter**:

| Kérdés | Válasz | Miért? |
|---|---|---|
| Which stylesheet system would you like to use? | **CSS** | ezt ismered |
| Do you want to enable Server-Side Rendering (SSR)…? | **No** | a böngészőben futó változat kell |
| Which AI tools should Angular integrate with? | **None** | nem kell hozzá külön beállítófájl |

A legelső használatkor két további kérdés is jöhet: kéred-e a parancsok automatikus kiegészítését, és küldhet-e a CLI névtelenített használati adatokat a Google-nek. Mindkettő szabadon eldönthető.

Ezután az npm letölti a csomagokat. Ez egy-két percig is eltarthat. A végén az újabb npm ilyesmit is kiír: `npm warn install-scripts … not yet covered by allowScripts`. Ez nem hiba, nincs vele teendő. Ha kész, nyisd meg a mappát a VS Code-ban, és indítsd el az alkalmazást:

```text
cd share-shed
code .
ng serve --open
```

A böngészőben megnyílik a `http://localhost:4200` cím, rajta az Angular üdvözlőoldala. Az `ng serve` fejlesztői szervert indít, és figyeli a fájljaidat. Hagyd futni, a leállítása **Ctrl+C**.

## 1.3. Mi micsoda a projektben?

Elsőre sok a fájl, de a munkád szinte teljesen az `src/app` mappában zajlik.

| Fájl, mappa | Mire való? | Hozzányúlsz? |
|---|---|---|
| `src/app/` | az alkalmazás kódja | **itt dolgozol** |
| `src/index.html` | az egyetlen HTML-oldal, amelyet a böngésző letölt | ritkán |
| `src/main.ts` | innen indul a program | szinte soha |
| `src/styles.css` | az egész alkalmazásra érvényes stílusok | néha |
| `public/` | képek, ikonok | néha |
| `package.json` | a projekt csomagjainak listája és a parancsai | az npm írja |
| `package-lock.json` | a pontosan telepített változatok | soha |
| `node_modules/` | a letöltött csomagok, több száz megabájt | **soha** |
| `angular.json`, `tsconfig*.json` | a fordítás beállításai | ritkán |

A `node_modules` nem kerül a Gitbe, a `.gitignore` kihagyja. Ha leklónozol egy Angular-projektet, ezért az első parancsod mindig ez:

```text
npm install
```

Ez a `package.json` alapján mindent újra letölt.

### Hogyan indul el?

![Az indulás útja](img/startup.svg)

Nyisd meg az `src/index.html` fájlt. A törzsében egyetlen, ismeretlen elem van:

```html
<body>
  <app-root></app-root>
</body>
```

Ilyen HTML-elem nem létezik. Az Angular keresi meg, és a helyére rajzolja az **App** komponenst. Erről az `src/main.ts` utolsó sora gondoskodik:

```ts
bootstrapApplication(App, appConfig).catch((err) => console.error(err));
```

Magyarul: indítsd el az alkalmazást az `App` komponenssel és az `appConfig` beállításaival, és ha nem sikerül, írd ki a hibát a konzolra.

## 1.4. Az első komponens

A komponens három fájl az `src/app` mappában: `app.ts` az osztály, `app.html` a sablon, `app.css` a stílus.

1. Nyisd meg az `app.html` fájlt, és **törölj ki belőle mindent**. Ez csak az üdvözlőoldal.
2. Írd be helyette:

```html
<main class="container py-4">
  <h1>{{ title() }}</h1>
  <p class="lead">Amit évente egyszer használsz, azt nem kell megvenned.</p>
  <p>Jelenleg {{ itemCount() }} tárgy közül választhatsz.</p>
</main>
```

3. Az `app.ts` tartalma legyen ez:

```ts
import { Component, signal } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('Kölcsönkamra');
  protected readonly itemCount = signal(8);
}
```

Mentsd el mindkettőt. A böngésző magától frissül.

**Mit látsz az `app.ts`-ben?**

- A `@Component({ … })` egy **dekorátor** (decorator): kiegészítő információ az osztályhoz. A C# `[…]` attribútumaira vagy a Java annotációira hasonlít. Ettől lesz az osztályból komponens.
- A `selector` az az elem, amelynek a helyére a komponens kerül. Innen ismerős az `<app-root>`.
- A `templateUrl` és a `styleUrl` a sablon és a stílus fájlja.
- Az `imports` azokat a komponenseket sorolja fel, amelyeket a sablon használ. Most egy sincs. A generált fájlban a `RouterOutlet` állt itt, az a 6. fejezetben tér vissza.
- A `signal('Kölcsönkamra')` egy értéket csomagol be úgy, hogy az Angular észrevegye, ha megváltozik.
- A `readonly` miatt a `title` mindig ugyanaz a signal marad. A **benne lévő** érték ettől még cserélhető, a 3. fejezet erről szól.
- A `protected` azt jelenti, hogy a tagot az osztály és a sablonja használja, más nem.

**És a sablonban?** A `{{ title() }}` az **interpoláció** (interpolation): a két kapcsos zárójel közötti kifejezés értéke kerül az oldalra. A zárójelpár a név után azért kell, mert a signalt ki kell olvasni, és ezt függvényhívással tesszük.

> **Tipikus hiba: lemarad a `()`**
>
> Ha azt írod, hogy `{{ title }}`, a program elindul, de a cím helyén ez áll: `[Signal (title): Kölcsönkamra]`. Magát a signalt írtad ki, nem a benne lévő értéket. A terminál figyelmeztet is: `NG8109: title is a function and should be invoked: title()`. Ha valami nem úgy néz ki, ahogy vártad, először mindig a terminált nézd meg.

## 1.5. Magyar oldal, Bootstrappel

1. Az `src/index.html` elején állítsd be a nyelvet, és írd át a böngészőfül címét:

```html
<html lang="hu">
```

```html
<title>Kölcsönkamra</title>
```

2. A Bootstrapet eddig valószínűleg `<link>` elemmel húztad be. Itt csomagként telepítjük. Állítsd le a fejlesztői szervert (**Ctrl+C**), majd:

```text
npm install bootstrap
```

3. Az `src/styles.css` fájlba írd be:

```css
@import 'bootstrap/dist/css/bootstrap.min.css';
```

4. Indítsd újra: `ng serve`.

Az oldal kapott margót és új betűtípust. Nézd meg a `package.json` fájlt is: a `dependencies` részben megjelent a `bootstrap`. Aki legközelebb `npm install`-t futtat a projektedben, a Bootstrapet is megkapja.

> **Miért jobb ez a `<link>`-nél?** A verzió benne van a projektben, internet nélkül is működik, és a kiadáskor az Angular összecsomagolja a többi stílussal.

## 1.6. A kiadható változat

Az `ng serve` csak fejlesztésre való. A kész alkalmazást ez a parancs állítja elő:

```text
ng build
```

A kimenetének a lényege:

```text
Initial chunk files | Names         |  Raw size | Estimated transfer size
styles-SGRBCBMC.css | styles        | 231.10 kB |                22.68 kB
main-W4Q6QMNG.js    | main          | 192.88 kB |                52.65 kB

                    | Initial total | 423.98 kB |                75.33 kB
```

Az eredmény a `dist` mappába kerül: HTML, CSS és JavaScript, TypeScript már nincs benne. Ezt teszed fel majd egy webszerverre a 13. fejezetben. Az utolsó oszlop mutatja, mennyit tölt le a látogató tömörítve: nagyjából egy kisebb fénykép méretét.

**A fejezet kész kódja:** [`samples/ch01`](samples/ch01). A többi fejezethez is jár egy ilyen mappa: a teljes projekt megjegyzésekkel, abban az állapotban, ahová a fejezet végén jutsz.

- **Ha nálad valami nem működik**, vesd össze a kettőt.
- **Ha kihagynál egy fejezetet**, az előző mappájából folytathatod.
- **Ha csak kipróbálnád**, a mappájában add ki az `npm install`, majd az `npm start` parancsot.

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Az `itemCount` értékét átírod 12-re, és mentesz. | Az oldalon azonnal 12 szerepel, frissítés nélkül. |
| A `{{ itemCount() }}` helyére `{{ itemCount() * 2 }}` kerül. | A szám kétszerese látszik: a zárójelek között kifejezés is állhat. |
| A `title()` helyett `titel()` áll a sablonban. | Az oldalon hibaüzenet jelenik meg, amely a sorra mutat, és felajánlja a `title` nevet. |
| A böngészőben megnézed az oldal forrását (**Ctrl+U**). | Csak az üres `<app-root>` látszik. A tartalmat a JavaScript rajzolja ki. |

## Összefoglalás

- Az `ng new` létrehozza, az `ng serve` futtatja, az `ng build` kiadja a projektet.
- Klónozás után az első parancs az `npm install`; a `node_modules` nem kerül a Gitbe.
- A komponens osztályból, sablonból és stílusból áll, a `selector` elem helyére rajzolódik ki.
- A signalt a neve után írt `()` olvassa ki.

**Gyakorló feladatok**

1. Vegyél fel egy `city` nevű signalt a lakóhelyeddel, és jelenjen meg a cím alatt: „Kölcsönkamra – Szeged”.
2. Írd ki, hány éve működik a kamra. Az alapítás éve legyen signal, az aktuális év a `new Date().getFullYear()`. A `new Date()` a sablonban nem használható, tehát az osztályban a helye.
3. Töröld a `node_modules` mappát, próbáld elindítani a projektet, olvasd el a hibát, aztán állítsd helyre.
