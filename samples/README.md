# Mintakód

Minden fejezethez egy mappa: a teljes projekt, megjegyzésekkel, abban az állapotban, ahová a fejezet végén jutsz.

| Mappa | Mi van benne? | Így indul |
|---|---|---|
| `ch00` | az **Elviszem** gomb keretrendszer nélkül | nyisd meg az `index.html`-t a böngészőben |
| `ch01` | az első komponens | `npm start` |
| `ch02` | a `playground` mappa TypeScript-példái és a Kölcsönkamra típusai | `node playground/basics.ts` |
| `ch03` | egyetlen komponens: lista, kereső, szűrő, kölcsönzés | `npm start` |
| `ch04` | ugyanez komponensekre bontva | `npm start` |
| `ch05` | közös adat service-ben, mentés a böngészőbe | `npm start` |
| `ch06` | több oldal a routerrel | `npm start` |
| `ch07` | a lista és az adatlap a szerverről | `node server/server.mjs`, mellette `npm start` |
| `ch08` | kölcsönzés, visszahozás, törlés a szerveren | ugyanígy |
| `ch09` | űrlap az új tárgyhoz | ugyanígy |
| `ch10` | egységtesztek | ugyanígy; a tesztek: `npm test` |
| `ch11` | böngészős tesztek, és egy Selenium-példa a `selenium` mappában | ugyanígy; a tesztek: `npm run e2e` |
| `ch12` | belépés, jogosultság | `npm run server`, mellette `npm start` |
| `ch13` | kiadható változat | ugyanígy; az `npm run build` eredménye a szomszédos `ShareShedApi` mappába kerül |
| `ShareShedApi` | a gyakorló szerver ASP.NET Core-ban, a 13. fejezethez (.NET 10) | `dotnet run`, a `server.mjs` helyett |
| `webshop` | a 15–16. fejezet Bögreboltja, a tesztjeivel | [a saját leírása](webshop/README.md) szerint |

Az Angular-projekteknél először egyszer `npm install` kell a mappában. Ehhez és a futtatáshoz ugyanaz a Node.js-változat jó, amelyet az [1. fejezet](../01-first-app.md) telepít.

A böngészős tesztekhez (`ch11`-től) a böngészőt is le kell tölteni egyszer: `npx playwright install chromium`.
