# 13. Kiadás

Az alkalmazás kész, de csak nálad fut, az `ng serve` ablakában. Az `ng serve` fejlesztésre való: a memóriában fordít, figyeli a fájljaidat, és nem arra készült, hogy idegenek használják. Ebben a fejezetben az alkalmazásból néhány sima fájl lesz, amelyet bármelyik webszerver ki tud adni.

![Fejlesztés közben két szerver, kiadás után egy](img/release.svg)

**Ismétlés, ha kell:**

- mi az eredet (*origin*), és miért véd: [Cross-Origin Resource Sharing (CORS)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) (MDN)
- a 13.4. részhez: [Static files in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/static-files) (Microsoft Learn)
- ebből a jegyzetből: proxy ([7. fejezet](07-loading-data.md)), hibaüzenetek ([8.](08-saving-data.md) és [9. fejezet](09-forms.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **kiadási build** (production build) | A felhasználóknak szánt, tömörített változat. Az `ng build` készíti. |
| **statikus fájl** | Amit a szerver változtatás nélkül ad ki: HTML, CSS, JavaScript, kép. |
| **fallback** | Tartalék válasz: ha a cím nem fájl, az `index.html` megy ki. |
| **CORS** | Szabály, amellyel egy szerver megmondja, melyik másik webhely olvashatja a válaszait. |

## 13.1. Mit készít az `ng build`?

```text
ng build
```

Az eredmény a `dist/share-shed/browser` mappában van:

| Fájl | Mi van benne? |
|---|---|
| `index.html` | az egyetlen HTML-oldal, üres `<app-root>` elemmel |
| `main-….js`, `chunk-….js` | az alkalmazás és az Angular, tömörítve |
| `styles-….css` | a Bootstrap és a saját stílusaid |
| `favicon.ico` | ami a `public` mappában volt |

A nevekben lévő betűsor a fájl tartalmából készül. Ha a tartalom változik, a név is, így a látogató böngészője sosem használ véletlenül régi kódot az új mellé.

Nézd meg, mi **nincs** benne: a sablonjaid és a TypeScript-kódod, a tesztek, a `node_modules`, a gyakorló szerver és a proxy. Ez utóbbi okozza a legtöbb meglepetést: a `proxy.conf.json` csak az `ng serve`-re vonatkozik.

> **Tipikus hiba: dupla kattintás az `index.html`-re**
>
> Az oldal üres marad. A konzolban: `Access to script at 'file:///main-….js' from origin 'null' has been blocked by CORS policy`. A böngésző a lemezről nyitott oldalnak nem engedi a modulok betöltését. Az Angular-alkalmazáshoz mindig webszerver kell, akkor is, ha nincs mögötte API.

## 13.2. Egy szerver mindenre

A legegyszerűbb felállás, ha ugyanaz a szerver adja a fájlokat és az API-t. Akkor nincs szükség proxyra, és a böngésző szemében minden egy helyről jön. A gyakorló szerver ezt is tudja:

```text
node server/server.mjs --auth --app dist/share-shed/browser
```

Állítsd le az `ng serve`-et, és nyisd meg a `http://localhost:3000` címet. Ez már a kiadott változat, fejlesztői eszközök nélkül.

(Ha a `server.mjs` korábbi példányod nem ismeri az `--app` kapcsolót, másold be újra a [friss fájlt](server/server.mjs).)

## 13.3. Miért ad 404-et a frissítés?

Ezzel a hibával szinte mindenki találkozik az első kiadáskor: a főoldal megy, a menü megy, de ha egy adatlapon frissít, `404` fogadja.

Amikor a menüre kattintasz, a szerver nem tud róla. A router átírja a címsort, és kicseréli a komponenst. Frissítéskor viszont a böngésző tényleg elkéri a szervertől az `/items/3` címet, ilyen **fájl** pedig nincs.

A megoldás a fallback: ha a kért cím nem fájl, a szerver az `index.html`-t adja, `200`-as kóddal. Az elindul, a router ránéz a címre, és megnyitja a jó oldalt. A `server.mjs`-ben ez egyetlen feltétel:

```js
const path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
const isPage = extname(path) === '';
const file = join(APP_ROOT, isPage ? 'index.html' : path);
```

Aminek van kiterjesztése (`main-….js`), az fájl, és ha nincs meg, maradjon `404`. Aminek nincs, az az Angular egyik oldala.

Próbáld ki nélküle: írd át az `isPage ? 'index.html' : path` részt `path === '/' ? 'index.html' : path`-ra, indítsd újra a szervert, és frissíts egy adatlapon.

Minden webszervernek megvan erre a maga beállítása. A keresőszó: *SPA fallback*.

## 13.4. Ugyanez ASP.NET Core mögött

*Ez a rész annak szól, aki C#-ban is ír szervert. Ha nem te vagy az, ugorj a 13.6. részre.*

A jegyzet mellé jár egy kész ASP.NET Core Web API, amely ugyanazt tudja, mint a `server.mjs`: [`samples/ShareShedApi`](samples/ShareShedApi). Másold a `share-shed` mappa **mellé**, hogy szomszédok legyenek:

```text
share-shed/
ShareShedApi/
```

Futtatásához .NET 10 SDK vagy újabb kell. A 3000-es porton indul, ugyanott, ahol a gyakorló szerver, ezért fejlesztés közben a proxyhoz nem kell nyúlni: állítsd le a `server.mjs`-t, és a `ShareShedApi` mappában `dotnet run`.

Kiadáskor az Angular fájljainak az ASP.NET Core `wwwroot` mappájában a helye. Az `angular.json` `"build"` részében az `"options"` elejére:

```json
"outputPath": {
  "base": "../ShareShedApi/wwwroot",
  "browser": ""
},
```

Az `ng build` innentől oda dolgozik. **Előtte kiüríti a mappát**, ezért a `wwwroot`-ba kézzel ne tegyél semmit: ami kell bele, annak a `public` mappában a helye. (A 13.2. rész parancsa ezután ezzel az útvonallal működik: `--app ../ShareShedApi/wwwroot`.)

A `Program.cs` vége adja ki a fájlokat:

```csharp
app.UseStatusCodePages();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthorization();

app.MapControllers();
app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");
```

| Sor | Mit csinál? |
|---|---|
| `UseDefaultFiles`, `UseStaticFiles` | A `/` címre az `index.html`-t adja, a többi fájlt név szerint. |
| `MapControllers` | A controllerek végpontjai. |
| `MapFallback("/api/{**path}", …)` | Elírt API-címre `404` a válasz. E sor nélkül az `index.html` jönne vissza `200`-zal, és az Angular HTML-t próbálna JSON-ként olvasni. |
| `MapFallbackToFile("index.html")` | Minden más, ami nem fájl: az Angular oldalai. |

Két parancs, és egy címen fut minden:

```text
ng build
dotnet run
```

Az elsőt a `share-shed`, a másodikat a `ShareShedApi` mappában add ki. Az oldal a `http://localhost:3000` címen nyílik meg. Élesbe a `dotnet publish -c Release` kimenete megy, abban a `wwwroot` is benne van. Ha azt indítod el (`dotnet ShareShedApi.dll`), az **5000-es** porton figyel, mert a 3000-est a `launchSettings.json` csak a `dotnet run`-nak írja elő. Másik portot így kérhetsz: `dotnet ShareShedApi.dll --urls http://localhost:3000`.

Egy különbség a gyakorló szerverhez képest: itt a token egy óráig él, és a szerver újraindítását is túléli. A 12. fejezet „újraindítod a szervert” próbája ezért csak a `server.mjs`-sel mutatja a kiléptetést.

## 13.5. Ahol a két világ összeér

Egy saját API-nál ezek szoktak eltérni attól, amit az Angular vár:

| Mi? | ASP.NET Core alapból | Mit tegyél? |
|---|---|---|
| tulajdonságnevek | `BorrowedUntil` → `borrowedUntil` | Semmit, magától kisbetűsít. |
| `enum` | szám: `0` | `JsonStringEnumConverter`, `CamelCase` névvel, és `"tool"` lesz belőle. |
| `401`, `403` | üres válasz | `AddProblemDetails()` és `UseStatusCodePages()`, így lesz `title` mezője. |
| a `title` szövege | angol: `Not Found`, `One or more validation errors occurred.` | A `CustomizeProblemDetails` átírja. |
| mezőhibák | `"errors": { "Name": ["…"] }` | Az Angular oldalán, lásd alább. |

Az első négyhez a megoldás ott van a `ShareShedApi` `Program.cs` fájljában. Az utolsót nem érdemes a szerveren átalakítani, mert ez az ASP.NET Core szokásos alakja. A `describe-error.ts` értse meg mindkettőt:

```ts
interface ApiError {
  readonly title: string;
  readonly errors?: Record<string, string | readonly string[]>;
}
```

```ts
export function fieldError(error: unknown, field: string): string | undefined {
  const errors = isRejected(error) ? ((error.error as ApiError).errors ?? {}) : {};
  const key = Object.keys(errors).find((name) => name.toLowerCase() === field.toLowerCase());

  return key === undefined ? undefined : [errors[key]].flat().at(0);
}
```

A `find` kis- és nagybetűtől függetlenül keresi a mezőt. A `[…].flat()` egy szövegből és egy tömbből is egyszintű tömböt csinál, az `at(0)` pedig az első hibát adja. Két formátum, egy függvény: pont ilyenhez jó az egységteszt. A `describe-error.spec.ts`:

```ts
import { HttpErrorResponse } from '@angular/common/http';
import { fieldError } from './describe-error';

describe('fieldError', () => {
  function reject(errors: unknown): HttpErrorResponse {
    return new HttpErrorResponse({ status: 400, error: { title: 'Hibás adatok.', errors } });
  }

  it('megtalálja a gyakorló szerver hibáját', () => {
    expect(fieldError(reject({ name: 'Foglalt.' }), 'name')).toBe('Foglalt.');
  });

  it('megtalálja az ASP.NET Core hibáját', () => {
    expect(fieldError(reject({ Name: ['Foglalt.', 'Rövid.'] }), 'name')).toBe('Foglalt.');
  });

  it('más mező hibájára nem felel', () => {
    expect(fieldError(reject({ Deposit: ['Negatív.'] }), 'name')).toBeUndefined();
    expect(fieldError(reject(undefined), 'name')).toBeUndefined();
  });
});
```

És honnan tudod, hogy az új szerverrel **minden** működik? Kilenc böngészős teszted van. Nekik mindegy, miben írták a szervert. Készíts hozzájuk egy második beállítást, `playwright.release.config.ts`:

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
});
```

Ez nem indít szervert, hanem a már futót vizsgálja:

```text
npx playwright test --config playwright.release.config.ts
```

Ugyanaz a kilenc teszt a `server.mjs`-sel és az ASP.NET Core-ral is zöld. A két szerver felcserélhető.

## 13.6. Ha a két szerver külön marad: CORS

Van, hogy az API máshol lakik, például `api.example.com`, az alkalmazás pedig az `app.example.com` címen. Nyisd meg a Kölcsönkamrát az `ng serve`-vel, és írd be a böngésző konzoljába:

```js
await fetch('http://localhost:3000/api/items');
```

```text
Access to fetch at 'http://localhost:3000/api/items' from origin 'http://localhost:4200'
has been blocked by CORS policy: No 'Access-Control-Allow-Origin' header is present
on the requested resource.
```

Más port, tehát más **eredet**. A böngésző elküldi a kérést, de a választ nem adja oda az oldalnak, mert a szerver nem mondta, hogy szabad. `DELETE`, `PUT` és JSON-t küldő `POST` előtt még óvatosabb: előbb egy `OPTIONS` kéréssel engedélyt kér (*preflight*), és ha nem kapja meg, az eredeti kérés el sem indul. A **Network** fülön ilyenkor ezt az `OPTIONS` sort keresd. Ez a felhasználót védi: egy idegen webhely ne olvashassa ki a levelezését csak azért, mert egy másik lapon be van lépve.

Engedélyt mindig a **szerver** ad, az Angular oldalán nincs mit javítani. ASP.NET Core-ban:

```csharp
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins("https://app.example.com")
    .AllowAnyHeader()
    .AllowAnyMethod()));
```

A `UseAuthorization` elé pedig:

```csharp
app.UseCors();
```

A `WithOrigins` az **alkalmazás** címét várja, nem az API-ét, és perjel nélkül a végén. Az `AllowAnyOrigin` kényelmesebbnek látszik, de azzal bármelyik webhely használhatja az API-dat a látogatói böngészőjéből.

> **A Postmanben működik, a böngészőben nem?**
>
> A CORS-szabályt a böngésző tartatja be. A Postman, a `curl` és egy másik szerver nem foglalkozik vele. Ebből az is következik, hogy a CORS **nem védi az API-t**, csak a böngészőben ülő felhasználót. Az API-t a 12. fejezet eszközei védik.

## 13.7. Hová kerüljön?

| Felállás | Mikor jó? | Mire figyelj? |
|---|---|---|
| Egy szerver ad mindent (13.2., 13.4.) | Saját API-val ez a legegyszerűbb. | Fallback az `index.html`-re. |
| Fájlok az egyik, API a másik címen | Ha az API-t más alkalmazás is használja. | CORS, és az alkalmazásnak tudnia kell az API teljes címét. |
| Csak statikus tárhely (például GitHub Pages) | Ha nincs saját szerver, legfeljebb nyilvános API. | A cím gyakran almappa: `ng build --base-href /repo-nev/`. A fallbackre itt trükk kell. |

Bármelyiket választod, belépéssel csak **HTTPS**-en menjen ki. Anélkül a jelszó és a token is olvashatóan utazik a hálózaton.

Kiadás előtt fuss végig ezen:

- [ ] `ng test` és `npm run e2e` zöld.
- [ ] Az `ng build` figyelmeztetés nélkül lefut.
- [ ] A kiadott változatot is megnyitottad, nem csak az `ng serve`-et.
- [ ] Egy belső oldalon frissítve is működik.
- [ ] Nincs a kódban jelszó, kulcs, `localhost` cím.
- [ ] Ha nyitott oldal mellett leáll a szerver, értelmes üzenetet ad.
- [ ] Telefonon is használható.

**A fejezet kész kódja:** [`samples/ch13`](samples/ch13).

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| `ng build`, majd a szerver `--app` kapcsolóval, és megnyitod a 3000-es portot. | A Kölcsönkamra, `ng serve` nélkül. |
| Egy adatlapon frissítesz. | Az adatlap marad. |
| Megnyitod a `/nincs-ilyen` címet. | Az Angular „Nincs ilyen oldal” oldala. |
| Megnyitod az `/api/nincs-ilyen` címet. | JSON, `404`-es kóddal. |
| `npx playwright test --config playwright.release.config.ts` | 9 zöld teszt. |

## Összefoglalás

- Az `ng build` sima fájlokat készít, bármelyik webszerver kiadhatja őket.
- A szervernek egy dolgot kell tudnia: ismeretlen oldalcímre az `index.html`-t adja. Az `/api` címekre viszont ne.
- A proxy csak fejlesztéskor létezik. Kiadva vagy egy címen van minden, vagy az API-nak kell CORS-engedélyt adnia.
- A CORS a felhasználót védi, nem az API-t.
- A böngészős tesztek a kiadott változaton is lefuttathatók, akármiben írták a szervert.

**Döntsd el:** hol a hiba, az Angular-kódban, a webszerver beállításában vagy az API-ban?

1. Az `/about` oldal kattintásra megnyílik, frissítve `404`.
2. A lista helyén hibaüzenet, a konzolban `No 'Access-Control-Allow-Origin' header`.
3. Kiadás után a lista helyén „A kamra most nem érhető el”, a **Network** fülön az `/api/items` válasza a `<!doctype html>` sorral kezdődik.
4. Az oldal hibátlan, de a kártyákon a kategória helyén nincs semmi.

**Gyakorló feladatok**

1. A **Network** fülön, kikapcsolt gyorsítótárral hasonlítsd össze, mennyi adat jön le `ng serve` és a kiadott változat esetén. Melyik fájl a legnagyobb?
2. A kiadott alkalmazás fejlécében jelenjen meg a verziószám. Honnan vennéd, hogy ne kelljen két helyen átírni?
3. Az `index.html`-t a böngésző eltárolhatja, és akkor a látogató a régi változatot kapja. Állítsd be a szerveren, hogy erre az egy fájlra `Cache-Control: no-cache` fejléc menjen. A többi miért maradhat meg akár egy évig?
4. Ha van saját Web API-d egy korábbi feladatból, készíts hozzá egyoldalas Angular-felületet, és add ki a `wwwroot`-ból.

**Megoldás a „Döntsd el” részhez:** 1. webszerver, hiányzik a fallback. 2. API, hiányzik az engedély. 3. webszerver: az `/api` kérés nem jut el az API-hoz, a fallback válaszol helyette. 4. a kettő határán: az API valószínűleg számot küld az `enum` neve helyett.

**Továbbolvasás:** [Deployment](https://angular.dev/tools/cli/deployment) (angular.dev), [Enable CORS in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/security/cors) (Microsoft Learn)
