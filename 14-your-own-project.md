# 14. Saját projekt

A Kölcsönkamrát végigvezették neked: mindig tudtad, mi a következő lépés. A saját projektnél ezt neked kell kitalálni. Ez nehezebb, mint a kód, és ezt tanítja meg a legtöbbet.

Ez a fejezet nem ad kész alkalmazást. Munkamenetet ad: hogyan lesz egy ötletből terv, a tervből néhány napnyi, sorban elvégezhető feladat, és honnan tudod, hogy kész.

**Ha iskolai feladatként készíted**, a tanárod követelményei az irányadók. Az itteni ellenőrzőlista segítség, nem pontozási útmutató.

## 14.1. Mekkora legyen?

A legtöbb saját projekt nem azért marad félbe, mert nehéz, hanem mert túl nagy. A jó méret:

- **egyféle dolog** a középpontban (tárgy, recept, időpont), legfeljebb egy második, amely hozzá tartozik,
- **két-három oldal**: lista, adatlap, űrlap,
- **egy web API**, amelyből olvas és amelybe ír,
- **egy érdekes szabály**, amitől nem csak egy táblázat szerkesztője. A Kölcsönkamrában ez az volt, hogy ugyanazt a tárgyat ketten nem vihetik el.

Három ötlet, ha nincs sajátod:

| Ötlet | Egy dolog | Az érdekes szabály |
|---|---|---|
| **Növényőrző**: ki locsolja a szomszéd virágait, amíg nyaral? | növény | Ma kell-e locsolni? Az utolsó locsolásból és a gyakoriságból számolódik. |
| **Társasest**: melyik játékot hozzuk elő ma? | társasjáték | A jelenlévők száma és a rendelkezésre álló idő szűri a listát. |
| **Kerékpárműhely**: hol tart a biciklim? | javítás | Az állapot csak előre léphet: felvéve, alatta, kész, elvitték. |

Írd le az ötletedet egyetlen mondatban: *„Az alkalmazással **ki** tudja **mit** megcsinálni?”* Ha a mondatban háromszor van „és”, túl nagy.

## 14.2. Terv, mielőtt kódolsz

Négy dolgot írj le, elég papírra. Példa a Növényőrzőhöz.

**1. Az oldalak.** Rajzold le őket, dobozokkal. Mindegyikhez írd oda a címét.

| Cím | Mi látszik? | Mit lehet csinálni? |
|---|---|---|
| `/` | növények, elöl a szomjasak | megjelölni, hogy meglocsoltam |
| `/plants/:id` | leírás, az eddigi locsolások | locsolás, törlés |
| `/plants/new` | űrlap | felvétel |

**2. Az adat.** Mielőtt bármit rajzolnál, legyen meg a típusa:

```ts
export interface Plant {
  readonly id: number;
  readonly name: string;
  readonly place: string;
  readonly intervalDays: number;
  readonly lastWatered: string | null;
}
```

Nézd át mezőnként: mi lehet `null`? Mi az, amit a szerver ad, és mi az, amit a felhasználó? És mi az, ami **nem** kell bele, mert kiszámolható? Az, hogy a növény szomjas-e, nem adat, hanem egy függvény eredménye.

**3. A végpontok.** Metódus, cím, mit vár, mit ad vissza, és mikor mond nemet.

| Kérés | Siker | Elutasítás |
|---|---|---|
| `GET /api/plants` | `200`, lista | – |
| `POST /api/plants` | `201`, az új növény | `400`, ha a név üres vagy foglalt |
| `POST /api/plants/3/watering` | `200`, a módosult növény | `409`, ha ma már meglocsolták |

**4. Az állapot helye.** Mi az, amit több oldal is használ? Az service-be megy. Mi az, amit egyetlen komponens? Az maradjon ott. A keresőszó például a listáé, a növények listája közös.

## 14.3. Frontend vagy backend?

A tervben szabályok is vannak: melyik növény szomjas, mikor nem lehet újra locsolni, milyen név fogadható el. A legtöbbjük mindkét oldalon megírható, Angularban is, a szerveren is. A kérdés ezért ritkán az, hogy hol **lehet**, inkább az, hogy hol **kell**. Három kérdés szinte mindig eldönti, ebben a sorrendben:

1. **Baj lesz belőle, ha valaki megkerüli?** Akkor a szerveren a helye. Ami a böngészőben fut, azt a felhasználó átírhatja ([12.7. rész](12-login.md)).
2. **Kell hozzá olyasmi, ami a böngészőben nincs meg?** Ilyen a többi felhasználó adata, a pillanatnyi állapot vagy egy titkos kulcs. Ez is a szerver dolga.
3. **Csak az változik tőle, amit ez az egy felhasználó lát?** Szűrés, rendezés, kinyitott panel: maradjon a böngészőben. Azonnal reagál, és nem kell hozzá kérés.

Ha ezek után is kétséges, válaszd a szervert. Ha egyszer mobilapp is készül ugyanahhoz az API-hoz, a szabályt nem kell újra megírni.

A Kölcsönkamrában ez így alakult:

| Logika | Hol van? | Miért ott? |
|---|---|---|
| szűrés kategóriára, keresés | böngésző | a tárgyak már ott vannak, csak a látvány változik |
| „Elvihető: 6 / 8” | böngésző | a betöltött listából kiszámolható |
| elvihető-e még a tárgy | mindkettő | a böngésző elrejti a gombot, de csak a szerver tudja, hogy közben más elvitte-e |
| meddig szól a kölcsönzés | szerver | különben bárki adhatna magának egy évet |
| van-e már ilyen nevű tárgy | szerver | az ellenőrzés és a mentés között más is felvehet egyet |
| a név legalább 3 betű | mindkettő | a böngésző segít, a szerver véd |
| ki törölhet | mindkettő | a böngésző elrejti a gombot, a szerver dönt |

**A „mindkettő” nem fölösleges ismétlés.** A két ellenőrzésnek más a feladata. Az űrlapé az, hogy a felhasználó rögtön megtudja, mit javítson. A szerveré az, hogy hibás adat semmilyen úton ne kerüljön be. Ha csak az egyikre van időd, a szerveré legyen az.

A 8. fejezetben a 14 napos szabályt mégis kivettük a böngészőből. Ott a böngésző **döntött** volna, itt csak előre szól. Ára ennek is van: ha a 2000 forintos alsó határból 3000 lesz, két helyen kell átírni.

**A válasz az adat mennyiségétől is függ.** Nyolc tárgyat letöltesz, és a böngészőben szűrsz. Tízezret már nem töltesz le: ott a szűrés és a lapozás is a szerverre kerül, például `GET /api/items?category=tool&page=2` formában. A logika ugyanaz, csak a helye más. (A gyakorló szerver a `category` szűrést már tudja, a lapozást nem.)

### Próbáld ki: egy szabály rossz helyen

A 9. fejezet szerint szerszámot csak legalább 2000 forint kaucióval lehet felvenni. Ezt azonban csak az űrlap tudja. Indítsd el a szervert belépés nélkül (`node server/server.mjs`), mellette az `ng serve`-et, nyisd meg a Kölcsönkamrát, és másold be a böngésző konzoljába. Ha a konzol nem engedi a beillesztést, előbb a saját üzenete szerint engedélyezd.

```js
const response = await fetch('/api/items', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Ingyen fúró', description: '', category: 'tool', deposit: 0 }),
});
await response.json();
```

A válasz az új tárgy, saját azonosítóval. Frissítsd az oldalt: a nulla forintos fúró ott van a polcon, pedig az űrlap sosem engedte volna.

Az első kérdés szerint ez a szabály a szerverre való. A `server.mjs` `validate` függvényében a kaució ellenőrzése után írd be:

```js
if (data?.category === 'tool' && data.deposit < 2000) {
  errors.deposit = 'Szerszámnál legalább 2000 Ft a kaució.';
}
```

Indítsd újra a szervert. Ilyenkor minden adat visszaáll, ezért a nulla forintos fúró eltűnik. Ismételd meg a kérést: a válaszban most ez áll: `"errors": { "deposit": "Szerszámnál legalább 2000 Ft a kaució." }`. Ha helyette a névre panaszkodik, a szerver még a régi. Az űrlapon a szabály maradhat, ott továbbra is hasznos.

**A saját tervedben** írd oda minden szabály mellé, melyik oldalra kerül. A Növényőrzőben például a szomjas növényeket a böngésző válogatja előre, azt viszont, hogy egy növényt ma már meglocsoltak-e, a szerver dönti el. Ezért van ott a végpontok táblázatában a `409`.

**Egy egész alkalmazáson** a [15. fejezet](15-webshop.md) viszi végig ugyanezt a három kérdést: egy webshop kosarán, kuponján és készletén, ASP.NET Core szerverrel.

## 14.4. Milyen sorrendben?

Ne réteg szerint haladj (előbb az összes oldal, utána az összes kérés), hanem **szeletenként**: minden lépés végén legyen valami, ami működik és megmutatható. Minden lépés egy commit.

| # | Szelet | Kész, ha… | Fejezet |
|---|---|---|---|
| 1 | Üres projekt, Bootstrap, repó | az üdvözlőszöveg látszik | [1.](01-first-app.md) |
| 2 | Típus és lista, beégetett adattal | öt növény látszik | [2.](02-typescript.md), [3.](03-templates-and-state.md) |
| 3 | Az érdekes szabály, egységteszttel | a szomjasak elöl vannak, a teszt zöld | [10.](10-unit-tests.md) |
| 4 | Kártya külön komponensben | a lista ugyanúgy néz ki | [4.](04-components.md) |
| 5 | A lista a szerverről jön | leállított szervernél hibaüzenet van | [5.](05-services.md), [7.](07-loading-data.md) |
| 6 | Az első módosítás | frissítés után is megmarad | [8.](08-saving-data.md) |
| 7 | Adatlap, menü, 404 | a cím begépelve is megnyitja | [6.](06-routing.md) |
| 8 | Űrlap | a szerver hibája a mező alatt látszik | [9.](09-forms.md) |
| 9 | Böngészős teszt a fő útra | kétszer egymás után is zöld | [11.](11-browser-tests.md) |
| 10 | Kiadás | `ng serve` nélkül is fut | [13.](13-release.md) |

A belépés szándékosan nincs a listában. Ha kell, a legvégére hagyd ([12. fejezet](12-login.md)): addig minden kipróbálás eggyel több lépés lenne.

A 3. lépés azért van ilyen elöl, mert az a projekt lelke, és tiszta függvényként fél óra alatt megvan. Ha elfogy az időd, inkább az űrlap maradjon ki, mint ez.

## 14.5. Honnan legyen API?

**Ha van saját backended**, azt használd, a [13.5. rész](13-release.md) táblázata megmutatja, hol szokott eltérni a két oldal. Először a végpontokat próbáld ki önmagukban, és csak utána kösd rá az Angulart. Különben minden hibánál két helyen kell keresned.

**Ha nincs**, a [server.mjs](server/server.mjs) átalakítható:

| Mit? | Hol? |
|---|---|
| a kezdőadatok | `let items = [ … ]` |
| az ellenőrzés | `validate` |
| a végpontok | `handle`, a `switch` ágai |
| a cím (`/api/items`) | `handle`, a `match` mintája és az előtte álló feltétel |

Az adatok leállításkor elvesznek. Bemutatóhoz ez akár előny is: mindig ugyanonnan indulsz.

## 14.6. Ha elakadsz

Előbb derítsd ki, **melyik oldalon** van a baj, és csak utána olvasd a kódot.

1. **Lefordul?** Ha nem, a terminál **első** hibáját olvasd el. A többi gyakran abból következik.
2. **Mit ír a konzol?** (**F12**, Console)
3. **Elment a kérés?** (Network) Ha nem, az Angular oldalán a hiba. Ha igen, nézd meg a választ.
4. **Jó a válasz?** Ha nem, a szerver a hibás. Ha igen, megint az Angular.

| Tünet | Gyakori ok | Hol van róla szó? |
|---|---|---|
| `'app-…' is not a known element` | kimaradt az `imports` listából | [4. fejezet](04-components.md) |
| Kattintásra megváltozik az adat, a felület nem | az objektumot írtad át, nem új készült | [3. fejezet](03-templates-and-state.md) |
| Nem történik semmi, kérés sincs | hiányzik a `firstValueFrom` vagy a `RouterLink` | [8.](08-saving-data.md), [6. fejezet](06-routing.md) |
| HTML jön JSON helyett | proxy vagy fallback | [7.](07-loading-data.md), [13. fejezet](13-release.md) |
| Küldéskor újratölt az oldal | hiányzik a `[formRoot]` | [9. fejezet](09-forms.md) |
| Frissítés után minden eltűnik | csak a böngészőben mentettél | [7.7. rész](07-loading-data.md) |

Ha így sem megy, készíts egy új, üres komponenst, és tedd bele a hibás rész lehető legkisebb változatát. Az esetek felében közben meglesz a hiba. A többiben lesz egy húszsoros kódod, amellyel már lehet segítséget kérni.

## 14.7. Kész van?

**Működik**

- [ ] Minden oldal megnyílik a címsorba írva és frissítve is.
- [ ] Amit a felhasználó rögzít, az frissítés után is megvan.
- [ ] Ha menet közben leáll a szerver, minden oldal értelmes üzenetet ad, és van **Újra** gomb.
- [ ] Az üres lista is mond valamit.
- [ ] Küldés közben nem lehet kétszer kattintani.
- [ ] Amelyik szabály megkerüléséből baj lehet, az a szerveren is megvan.

**Használható**

- [ ] Minden mezőnek van címkéje, a hibaüzenetből kiderül a teendő.
- [ ] Egér nélkül, a **Tab** billentyűvel is végig lehet menni rajta.
- [ ] 375 képpont szélesen sem kell oldalra görgetni.

**Átvehető**

- [ ] Az `ng build` és az `ng test` hiba nélkül lefut.
- [ ] Az érdekes szabálynak van egységtesztje, a fő útnak böngészős tesztje.
- [ ] Nincs a kódban `any`, kikommentezett rész, otthagyott `console.log`.
- [ ] A `node_modules` és a `dist` nincs a repóban.
- [ ] A README-ből valaki más is el tudja indítani. Próbáld ki: klónozd egy másik mappába, és csak azt csináld, ami le van írva.

Az utolsó pont a legszigorúbb teszt. Szinte mindig kiderül belőle valami.

### Ha be kell mutatnod

Három perc elég, ebben a sorrendben: kinek és mire jó, a fő út élőben, az érdekes szabály a kódban, egy hiba kezelése (állítsd le a szervert), végül mit csinálnál másképp. Az utolsót ne hagyd ki. Aki tudja, mi gyenge a munkájában, az érti a munkáját.

## 14.8. Hogyan tovább?

| Merre? | Mikor érdemes? |
|---|---|
| [15. fejezet: webshop](15-webshop.md) | Ha a szervert is te írod, C#-ban. |
| [Angular tutorials](https://angular.dev/tutorials) | Ha más feladaton is kipróbálnád ugyanezt. |
| **RxJS** | Ha egy meglévő projektben dolgozol. Régebbi Angular-kódban mindenhol ott van. |
| **Angular Material**, **CDK** | Ha a Bootstrap helyett Angularhoz készült komponenseket szeretnél (párbeszédablak, dátumválasztó). |
| **SSR** (szerveroldali kirajzolás) | Ha nyilvános oldalt készítesz, amelynek a keresőkben is szerepelnie kell. |
| **React**, **Vue** | Ha a munkahelyed azt használja. A komponens, az állapot, a router ott is ugyanaz, csak a szavak mások. |

Az Angular a 22-es változat óta évente ad ki új főverziót. A frissítés parancsa `ng update`, a teendőket az [Update Guide](https://angular.dev/update-guide) sorolja fel. Előtte commitolj, utána futtasd le a teszteket. Most már van mit.
