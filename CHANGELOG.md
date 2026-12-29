# Változások

A formátum a [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) mintáját követi. A verziószám második tagja a legutolsó kész fejezet sorszáma.

## [Kiadatlan]

## [0.16.1] – 2026-12-29

A teljes kódok a jegyzetből a repó `samples` mappájába kerültek, a szövegben csak az éppen magyarázott rész maradt. Új tananyag nincs.

### Új

- `samples` mappa: az 1–13. fejezet végállapota teljes, elindítható, megjegyzésekkel ellátott projektként (és a 0. fejezet példája). Minden fejezet a végén hivatkozik a sajátjára

### Változott

- Hosszú kód magyarázott darabokra bontva: 7.3, 8.2, 8.5, 10.4, 10.5, 10.6, 12.2, 12.4, 12.8
- Megismételt teljes kód helyett csak az új rész, és hivatkozás az egészre: 6.2, 9.5, 16.1
- A `webshop` mappa új helye `samples/webshop` (15.3, 16.1, 16.2, 16.4), a `ShareShedApi` mappáé `samples/ShareShedApi` (13.4)
- A PDF hivatkozásai a mintakódra a kiadás saját címkéjére mutatnak, ezért később sem csúsznak el
- A letölthető zipben a teljes `samples` mappa is benne van

### Javítva

- 8.2: kikerült egy hivatkozás egy nem létező függelékre
- 9.4: a hibaüzenetek komponense már itt bekerül az űrlap `imports` listájába, nem csak a 9.5-ben, ezért a program a rész végén is lefordul
- 11.5, 12.8, 16.4: az űrlap tesztjei megvárják a kezdőértéket. Enélkül a teszt néha előbb gépelt, mint hogy az űrlap elkészült, és elbukott
- 9. és 15. fejezet: két gyakorló feladat megmondja, melyik eszköz kell hozzá, mert a jegyzet nem tanítja

## [0.16.0] – 2026-12-28

Két új fejezet egy webshopról. A fejezetek lektorálásra várnak.

### Új

- 14.3. Frontend vagy backend? Három kérdés, amely eldönti, melyik oldalra való egy szabály, és egy kipróbálható példa
- 15. Webshop: Angular és ASP.NET Core Web API egy projektben, a Visual Studio sablonjából; oldaltérkép, drótváz, látványterv, ERD, SQLite, és minden szabálynál a döntés, hogy a böngészőben vagy a szerveren van-e a helye
- 16. A webshop tesztelése: xUnit, Endpoints Explorer és `.http` fájl, Selenium
- `webshop` mappa: a két fejezet fájljai

## [0.14.0] – 2026-12-28

Az első kiadás: a teljes jegyzet, a 0–14. fejezet. A fejezetek lektorálásra várnak.

### Új

- 0–2. Mi az az Angular?, az első alkalmazás, TypeScript JavaScript-tudásra építve
- 3–6. Sablon és állapot, komponensek, közös adat service-ben, több oldal a routerrel
- 7–9. Adatok a szerverről és a szerverre, űrlapok
- 10–11. Egységtesztek (Vitest) és böngészős tesztek (Playwright)
- 12–14. Belépés, kiadás, saját projekt
- Gyakorló szerver a 7. fejezettől: `server.mjs` (Node.js, telepíteni nem kell hozzá semmit), és ugyanez ASP.NET Core-ban (`ShareShedApi`, .NET 10)

[Kiadatlan]: https://github.com/JuhaszZoltan/AngularBasics2027/compare/v0.16.1...main
[0.16.1]: https://github.com/JuhaszZoltan/AngularBasics2027/compare/v0.16.0...v0.16.1
[0.16.0]: https://github.com/JuhaszZoltan/AngularBasics2027/compare/v0.14.0...v0.16.0
[0.14.0]: https://github.com/JuhaszZoltan/AngularBasics2027/releases/tag/v0.14.0
