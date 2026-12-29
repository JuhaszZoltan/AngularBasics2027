# 11. Teszt igazi böngészőben

Az előző fejezet tesztjei gyorsak, de volt bennük valami hamis: a szerver, a tároló, maga az oldal is. Előfordulhat, hogy minden alkatrész jó, az egész mégsem működik, mert például a proxy rossz helyre mutat.

Ebben a fejezetben egy program nyitja meg a Kölcsönkamrát egy igazi böngészőben: kattint, gépel, és megnézi, mi történt. Ugyanazt csinálja, mint te eddig az „Ellenőrizd” táblázatokkal.

![Elbukott teszt visszajátszása: a kattintás megtörtént, de a gomb nem változott meg](img/ch11.png)

**Ismétlés, ha kell:**

- `async` és `await`: [How to use promises](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Async_JS/Promises) (MDN)
- a HTML-elemek szerepe: [ARIA roles](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles) (MDN)
- ebből a jegyzetből: egységteszt és integrációs teszt ([10. fejezet](10-unit-tests.md)), a `409`-es ütközés ([8. fejezet](08-saving-data.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **végponttól végpontig tartó teszt** (end-to-end, *e2e*) | Az egész rendszert vizsgálja a felhasználó szemével: böngésző, alkalmazás, szerver. |
| **Playwright** | A Microsoft böngészővezérlő és tesztfuttató eszköze. |
| **lokátor** (locator) | Leírás arról, hogyan található meg egy elem az oldalon. |
| **trace** | A teszt felvétele: minden lépés, képpel és hálózati forgalommal. |
| **WebDriver** | Szabványos felület, amelyen át egy program böngészőt vezérelhet. A Selenium erre épül. |

## 11.1. Beüzemelés

A `share-shed` mappában:

```text
npm install --save-dev @playwright/test
npx playwright install chromium
```

A második parancs letölt egy saját böngészőt. Ez eltarthat egy ideig, és kb. 1 GB helyet foglal. A Playwright nem a gépeden lévő Chrome-ot használja, így mindenkinél ugyanaz a verzió fut.

A `playwright.config.ts` a projekt gyökerébe kerül, a `package.json` mellé:

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'node server/server.mjs',
      url: 'http://localhost:3000/api/items',
      reuseExistingServer: true,
    },
    {
      command: 'npm start',
      url: 'http://localhost:4200',
      reuseExistingServer: true,
    },
  ],
});
```

A `webServer` indítja el a két szervert, és megvárja, amíg válaszolnak. Ha már futnak, a `reuseExistingServer` miatt azokat használja. A `trace: 'retain-on-failure'` minden elbukott tesztről felvételt hagy.

A `package.json` `"scripts"` részébe:

```json
"e2e": "playwright test"
```

A `.gitignore` végére pedig, mert a jelentések nem valók a repóba:

```text
/playwright-report
/test-results
```

## 11.2. Az első teszt

Hozz létre egy `e2e` mappát a gyökérben, benne a `borrowing.spec.ts` fájlt:

```ts
import { expect, test } from '@playwright/test';

test('a kölcsönzés frissítés után is megmarad', async ({ page }) => {
  await page.goto('/');

  const card = page.locator('app-item-card').filter({ hasText: 'Gofrisütő' });
  await card.getByRole('button', { name: 'Kölcsönveszem' }).click();
  await expect(card.getByRole('button', { name: 'Visszahozták' })).toBeVisible();

  await page.reload();
  await expect(card.getByRole('button', { name: 'Visszahozták' })).toBeVisible();
});
```

Futtasd: `npm run e2e`. A böngésző alapból láthatatlanul fut. Ha nézni is szeretnéd: `npx playwright test --ui`. Itt lépésenként visszatekerhető, mi látszott az oldalon.

Nézd meg, mi **hiányzik** a kódból: nincs benne várakozás. A szerver 0,4 másodpercet késik, a teszt mégsem kapkodja el. A Playwright kattintás előtt megvárja, hogy a gomb megjelenjen és kattintható legyen. A `toBeVisible` öt másodpercig újra és újra próbálkozik, mielőtt feladja.

A `card` ezért nem egy elem, hanem **lokátor**: leírás, amelyet minden használatkor újra megkeres. Frissítés után az összes régi elem eltűnt az oldalról, a `card` mégis tovább használható.

### Hogyan keress elemet?

| Lokátor | Mit talál meg? |
|---|---|
| `getByRole('button', { name: 'Újra' })` | gombot, hivatkozást, címsort a szerepe és a felirata alapján |
| `getByLabel('Név')` | beviteli mezőt a címkéje alapján |
| `getByText('Nincs ilyen tárgy')` | bármilyen szöveget |
| `locator('app-item-card')` | CSS-szelektor, ha más nem segít |

Az első három azt keresi, amit a **felhasználó** is lát. Ha holnap a `btn-primary` osztályból `btn-success` lesz, ezek a tesztek nem vesznek össze vele. És ha a `getByLabel` nem talál meg egy mezőt, a képernyőolvasó sem fogja: ilyenkor a HTML a hibás, nem a teszt.

## 11.3. Másodszorra elbukik

Indítsd el a szervert külön terminálban, ahogy fejlesztés közben szoktad, és futtasd a tesztet kétszer. Az első zöld. A második:

```text
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('app-item-card').filter({ hasText: 'Gofrisütő' }).getByRole('button', { name: 'Kölcsönveszem' })
```

A gofrisütőt az első futás már elvitte. A teszt olyan adatra épített, amelyet maga változtat meg. A megoldás: **minden teszt a saját adatát hozza.** Az `e2e/create-item.ts` közvetlenül az API-n át vesz fel egy tárgyat, egyedi névvel:

```ts
import { APIRequestContext } from '@playwright/test';

export async function createItem(request: APIRequestContext, label: string): Promise<string> {
  const name = `${label} ${crypto.randomUUID()}`;

  const response = await request.post('/api/items', {
    data: { name, description: 'Tesztadat', category: 'leisure', deposit: 1000 },
  });
  if (!response.ok()) {
    throw new Error(`Nem sikerült felvenni a tesztadatot: ${response.status()}`);
  }

  return name;
}
```

A teszt eleje így változik:

```ts
import { expect, test } from '@playwright/test';
import { createItem } from './create-item';

test('a kölcsönzés frissítés után is megmarad', async ({ page, request }) => {
  const name = await createItem(request, 'Tollasütő');
  await page.goto('/');

  const card = page.locator('app-item-card').filter({ hasText: name });
```

Most már akárhányszor lefut, és akkor sem zavarja a többit, ha a Playwright több tesztet futtat egyszerre. Márpedig alapból így tesz.

## 11.4. Amit kézzel nehéz: két ablak és egy döglött szerver

Az ütközés teszteléséhez a 8. fejezetben két ablakot nyitottál. A `borrowing.spec.ts` folytatása:

```ts
test('ha valaki gyorsabb volt, a második üzenetet kap', async ({ browser, request }) => {
  const name = await createItem(request, 'Fűnyíró');
  const firstPage = await browser.newPage();
  const secondPage = await browser.newPage();
  await firstPage.goto('/');
  await secondPage.goto('/');

  const firstCard = firstPage.locator('app-item-card').filter({ hasText: name });
  const secondCard = secondPage.locator('app-item-card').filter({ hasText: name });
  await expect(secondCard).toBeVisible();

  await firstCard.getByRole('button', { name: 'Kölcsönveszem' }).click();
  await expect(firstCard.getByRole('button', { name: 'Visszahozták' })).toBeVisible();
  await secondCard.getByRole('button', { name: 'Kölcsönveszem' }).click();

  await expect(secondPage.getByRole('alert')).toContainText('közben más elvitte');
  await expect(secondCard.getByRole('button', { name: 'Visszahozták' })).toBeVisible();
});
```

A leállt szervert nem kell tényleg leállítani. A **`page.route`** elkapja a kérést, mielőtt kimenne, és azt válaszol, amit akarsz:

```ts
test('leállt szervernél hibaüzenet és Újra gomb látszik', async ({ page }) => {
  await page.route('/api/items', (route) => route.fulfill({ status: 500 }));
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('nem érhető el');

  await page.unroute('/api/items');
  await page.getByRole('button', { name: 'Újra' }).click();

  await expect(page.getByRole('link', { name: 'Gofrisütő' })).toBeVisible();
});
```

## 11.5. Űrlap: gépelés, választás, hibák

Az `e2e/item-form.spec.ts`:

```ts
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Új tárgy' }).click();
  // Az űrlap akkor kész, amikor a kezdőértéke is látszik.
  await expect(page.getByLabel('Kaució (Ft)')).toHaveValue('2000');
});

test('üresen elküldve megmondja, mi hiányzik', async ({ page }) => {
  await page.getByRole('button', { name: 'Felveszem' }).click();

  await expect(page.getByText('Adj nevet a tárgynak.')).toBeVisible();
  await expect(page).toHaveURL('/items/new');
});

test('felvétel után az új tárgy adatlapja nyílik meg', async ({ page }) => {
  const name = `Csocsóasztal ${crypto.randomUUID()}`;

  await page.getByLabel('Név').fill(name);
  await page.getByLabel('Kategória').selectOption('Ünnep');
  await page.getByLabel('Kaució (Ft)').fill('9000');
  await page.getByRole('button', { name: 'Felveszem' }).click();

  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByText('9 000 Ft')).toBeVisible();
});

test('foglalt névnél a mező alatt szól', async ({ page }) => {
  await page.getByLabel('Név').fill('Gofrisütő');
  await page.getByRole('button', { name: 'Felveszem' }).click();

  await expect(page.getByText('Ilyen nevű tárgy már van a kamrában.')).toBeVisible();
});
```

A teszt a menüből indul, nem az `/items/new` címről. Így azt is ellenőrzi, hogy a menüpont él.

A `beforeEach` utolsó sora nem felesleges. Kattintás után az Angular előbb kirajzolja az üres mezőket, és néhány ezredmásodperccel később írja beléjük a kezdőértéket. Egy ember ezt nem veszi észre, a Playwright viszont olyan gyors, hogy a kettő közé is be tud gépelni, és a szövege eltűnik. A teszt ilyenkor hol átmegy, hol elbukik.

Amire még gyakran szükség van:

| Mit? | Hogyan? |
|---|---|
| egy elem szövege | `await expect(lokátor).toHaveText('…')`, részlet: `toContainText('…')` |
| egy mező tartalma | `await expect(page.getByLabel('Kaució (Ft)')).toHaveValue('2000')` |
| egy attribútum | `await expect(lokátor).toHaveAttribute('aria-current', 'page')` |
| tiltott gomb | `await expect(lokátor).toBeDisabled()` |
| billentyű | `await page.getByLabel('Név').press('Enter')` |

Ezek a tesztek nem sorolják fel az űrlap minden szabályát. A szabályokat gyorsabb egységteszttel vizsgálni. Itt egy-egy **út** a kérdés: el lehet-e jutni a felvételig, és látszik-e, ha valami gond van.

## 11.6. Ha elbukik

Rontsd el szándékosan: az `ItemStore.borrow` metódusából vedd ki a `this.replace(item)` sort, és futtasd a teszteket. A terminál ezt írja:

```text
Error: expect(locator).toBeVisible() failed

Locator: locator('app-item-card').filter({ hasText: 'Tollasütő ea91787d-…' }).getByRole('button', { name: 'Visszahozták' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found
```

A teszt végén megnyílik a jelentés (később: `npx playwright show-report`). Az elbukott teszt mellett ott a **View Trace** hivatkozás. A fejezet elején ezt a képet látod: balra a lépések, középen az oldal abban a pillanatban, lent a hálózati forgalom a **Network** fülön. A `POST …/loan` kérésre `200` jött, a gomb mégsem változott meg. A hiba tehát a válasz **után** van, a böngészőben.

> **Tipikus hiba: néha zöld, néha piros**
>
> Az ilyen teszt neve *flaky*, és rosszabb a semminél, mert megszokod, hogy nem kell rá figyelni. Az oka szinte mindig ez a kettő: közös adat más tesztekkel, vagy olyan ellenőrzés, amely nem vár. Az `await expect(lokátor).toBeVisible()` vár, az `expect(await lokátor.isVisible()).toBe(true)` egyetlen pillanatot néz meg. A `waitForTimeout(2000)` nem megoldás, csak ritkábban bukik el, és mindig lassú.

## 11.7. Selenium: ugyanez, más eszközzel

A másik eszköz, amellyel biztosan találkozol, a **Selenium WebDriver**. Jóval régebbi, több programnyelven használható (Java, C#, Python, JavaScript), és sok cég erre építette a tesztjeit. A képzési anyagok is gyakran ezt nevezik meg. Ugyanez a kölcsönzés Seleniummal, `borrowing.mjs`:

```js
import { Builder, By, until } from 'selenium-webdriver';

const card = "//app-item-card[contains(., 'Gofrisütő')]";
const borrowButton = By.xpath(`${card}//button[contains(., 'Kölcsönveszem')]`);
const returnButton = By.xpath(`${card}//button[contains(., 'Visszahozták')]`);

const driver = await new Builder().forBrowser('chrome').build();
try {
  await driver.manage().window().setRect({ width: 1200, height: 900 });
  await driver.get('http://localhost:4200');

  const button = await driver.wait(until.elementLocated(borrowButton), 5000);
  await button.click();

  await driver.wait(until.elementLocated(returnButton), 5000);
} finally {
  await driver.quit();
}
```

Ha kipróbálnád: `npm install --save-dev selenium-webdriver`, majd futó alkalmazás mellett `node borrowing.mjs`. Ha nem ír ki semmit, sikerült.

| | Playwright | Selenium |
|---|---|---|
| Mi az „elem”? | leírás, minden használatkor újra megkeresi | hivatkozás egy konkrét, már megtalált elemre |
| Várakozás | magától, minden műveletnél | neked kell megírni: `driver.wait(…)` |
| Gépelés, billentyű | `fill('…')`, `press('Enter')` | `sendKeys('…', Key.ENTER)` |
| Szöveg, attribútum | `toHaveText`, `toHaveAttribute` | `getText()`, `getAttribute('…')`, az összehasonlítás a tiéd |
| Tesztfuttató, jelentés | benne van | külön eszköz kell hozzá |
| Böngésző | a sajátját tölti le | a gépeden lévőt vezérli |

Az első sor különbsége okozza a Selenium leghíresebb hibáját. Ha a megtalált gombot eltárolod, és az Angular közben újrarajzolja a kártyát, a következő műveletnél `StaleElementReferenceError` a válasz: a hivatkozásod egy olyan elemre mutat, amely már nincs az oldalon. A védekezés: változás után mindig keresd meg újra, ahogy a fenti kód a `returnButton`-nal teszi.

**A fejezet kész kódja:** [`samples/ch11`](samples/ch11).

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| `npm run e2e` | 6 zöld teszt. |
| Még egyszer, közben futó szerverrel. | Megint 6 zöld. |
| `npx playwright test --ui`, és rákattintasz egy tesztre. | Lépésenként látod, mi történt az oldalon. |
| A `proxy.conf.json`-ban átírod a portot `3001`-re, és újraindítod az `ng serve`-et. | Az e2e tesztekből öt elbukik, az `ng test` mind a 15 tesztje zöld marad. |

Az utolsó sor mutatja meg, miért kell mindkettő.

## Összefoglalás

- A végponttól végpontig tartó teszt azt vizsgálja, amit a felhasználó lát. Kevés kell belőle, a legfontosabb utakra.
- Elemet szerep, címke, szöveg alapján keress, CSS-osztály alapján csak végszükségben.
- Minden teszt hozza a saját adatát, és ne függjön a többitől.
- Fix idejű várakozás helyett arra várj, aminek látszódnia kell.
- A Playwright lokátora mindig újra keres, a Selenium eleme viszont elavulhat.

**Döntsd el:** `ng test` vagy `npm run e2e`?

1. a kereső tűri a szóközöket és a nagybetűket, húsz különböző szóra
2. a menüből el lehet jutni az új tárgy felvételéig
3. a proxy jó helyre küldi a kéréseket
4. a `describeError` szövegei

**Gyakorló feladatok**

1. Írj tesztet a törlésre. A Playwright a `confirm` ablakot alapból elutasítja, ezért előtte kell: `page.on('dialog', (dialog) => dialog.accept())`.
2. Írj tesztet a nem létező adatlapra (`/items/99999`) és az ismeretlen oldalra (`/nincs-ilyen`).
3. Az `npx playwright codegen http://localhost:4200` felveszi, amit csinálsz, és kódot ír belőle. Vegyél fel vele egy keresést, majd nézd át: melyik sort írnád másképp?
4. Teszteld keskeny kijelzőn is a listát: `test.use({ viewport: { width: 375, height: 700 } })`.

**Megoldás a „Döntsd el” részhez:** 1. `ng test`, 2. e2e, 3. e2e, 4. `ng test`.

**Továbbolvasás:** [Writing tests](https://playwright.dev/docs/writing-tests), [Locators](https://playwright.dev/docs/locators), [Trace viewer](https://playwright.dev/docs/trace-viewer) (playwright.dev), [WebDriver](https://www.selenium.dev/documentation/webdriver/) (selenium.dev)
