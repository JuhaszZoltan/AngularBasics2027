# Angular alapok TypeScripttel

Magyar nyelvű jegyzet az Angular 22-höz, teljesen kezdőknek: olyanoknak, akik HTML-t, CSS-t és JavaScriptet már tanultak, de frontend keretrendszert még soha nem használtak. TypeScriptből nem kell előismeret.

A 0–14. fejezetben egyetlen alkalmazás épül, a **Kölcsönkamra**: egy ház közös polca, ahonnan létrát, gofrisütőt vagy sátrat lehet kölcsönözni. A 15–16. fejezet egy kis webshop, a **Bögrebolt**, ASP.NET Core szerverrel: annak szól, aki C#-ban is ír szervert.

![A Kölcsönkamra](img/ch05.png)

**Verzió:** [0.16.1](https://github.com/JuhaszZoltan/AngularBasics2027/releases/tag/v0.16.1) (lásd [CHANGELOG.md](CHANGELOG.md)) · **Licenc:** [CC BY-NC-SA 4.0](LICENSE)

Legfrissebb verzió: https://github.com/JuhaszZoltan/AngularBasics2027/releases/latest

A kiadás oldaláról letölthető:

- a teljes jegyzet PDF-ben (`AngularBasicsNotes…`),
- a mintakód és a gyakorló szerver egy zipben (`AngularBasicsFiles…`): a szerver a 7. fejezettől kell.

## Fejezetek

| # | Fejezet | Miről szól? | Állapot |
|---|---|---|---|
| 0 | [Mi az az Angular?](00-what-is-angular.md) | keretrendszer, állapot, egyoldalas alkalmazás, Angular és a többiek | lektorálásra vár |
| 1 | [Az első alkalmazás](01-first-app.md) | Node.js, npm, Angular CLI, az első komponens | lektorálásra vár |
| 2 | [TypeScript, ha a JavaScript már megy](02-typescript.md) | típusok, `interface`, uniótípus, `null`, generikusok | lektorálásra vár |
| 3 | [Sablon és állapot](03-templates-and-state.md) | signal, `computed`, kötések, `@if`, `@for`, pipe | lektorálásra vár |
| 4 | [Komponensek egymás között](04-components.md) | `input`, `output`, `model`, komponensstílus | lektorálásra vár |
| 5 | [Közös adat: service és függőséginjektálás](05-services.md) | service, `inject`, `effect`, `localStorage`, MVC | lektorálásra vár |
| 6 | [Több oldal: a router](06-routing.md) | útvonalak, paraméter, `routerLink`, lusta betöltés | lektorálásra vár |
| 7 | [Adatok a szerverről](07-loading-data.md) | gyakorló szerver, proxy, `httpResource`, töltés és hiba | lektorálásra vár |
| 8 | [Adatok a szerverre](08-saving-data.md) | `HttpClient`, `async`/`await`, elutasított kérés, ütközés | lektorálásra vár |
| 9 | [Űrlapok](09-forms.md) | Signal Forms, szabályok, hibaüzenetek, a szerver hibái | lektorálásra vár |
| 10 | [Tesztek](10-unit-tests.md) | Vitest, `TestBed`, hamis szerver, hamis service | lektorálásra vár |
| 11 | [Teszt igazi böngészőben](11-browser-tests.md) | Playwright, lokátorok, saját tesztadat, Selenium | lektorálásra vár |
| 12 | [Belépés](12-login.md) | token, interceptor, útvonalőr, `401` és `403` | lektorálásra vár |
| 13 | [Kiadás](13-release.md) | `ng build`, fallback, ASP.NET Core, CORS | lektorálásra vár |
| 14 | [Saját projekt](14-your-own-project.md) | terv, frontend vagy backend, sorrend, hibakeresés, ellenőrzőlista | lektorálásra vár |
| 15 | [Webshop: Angular és ASP.NET Core együtt](15-webshop.md) | oldaltérkép, drótváz, ERD, SQLite, kosár, rendelés, készlet | lektorálásra vár |
| 16 | [A webshop tesztelése](16-webshop-tests.md) | xUnit, Endpoints Explorer, Selenium | lektorálásra vár |

**Mintakód:** minden fejezet végállapota megvan teljes, megjegyzésekkel ellátott projektként a [samples](samples) mappában. A 15–16. fejezet webshopja a [samples/webshop](samples/webshop).

A 7. fejezettől egy kis gyakorló szerver is kell: [server/server.mjs](server/server.mjs). Telepíteni nem kell hozzá semmit. A 13. fejezethez ugyanez ASP.NET Core-ban is megvan: [samples/ShareShedApi](samples/ShareShedApi) (.NET 10).

A jegyzet az Angular **22.3**-as változatával készült. Minden kódrészlet lefordított, böngészőben kipróbált programból származik.

## Mappák

| Hely | Mi van benne? |
|---|---|
| `00-….md` – `16-….md` | a fejezetek |
| `img` | képernyőképek és ábrák |
| `samples` | mintakód: a fejezetek végállapota, a gyakorló szerver ASP.NET Core-ban (`ShareShedApi`) és a webshop |
| `server` | a gyakorló szerver (`server.mjs`) |
| `tools` | a PDF elkészítése |

## A PDF elkészítése

Kell hozzá: Python 3, [pandoc](https://pandoc.org/), Node.js és [Playwright](https://playwright.dev/) (Chromiummal), valamint az [Inter](https://rsms.me/inter/) és a [JetBrains Mono](https://www.jetbrains.com/lp/mono/) betűtípus.

```sh
sh tools/build.sh
```

Az eredmény az `angular-basics.pdf`: minden fejezet egy fájlban, borítóval.

## Verziószámozás

- **1.0:** minden fejezet kész és lektorált.
- **0.N:** N a legutolsó kész fejezet sorszáma. A 0.16 a 0–16. fejezetet tartalmazza.
- **0.N.x:** javítás a meglévő fejezetekben.

## Közreműködők

Összeállította: [Juhász Zoltán](https://www.linkedin.com/in/juhaszzoltan/).

## Licenc

[Creative Commons Nevezd meg! – Ne add el! – Így add tovább! 4.0 Nemzetközi](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.hu) (CC BY-NC-SA 4.0). A teljes szöveg a [LICENSE](LICENSE) fájlban van.
