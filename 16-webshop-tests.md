# 16. A webshop tesztelése

A Bögrebolt működik, legalábbis akkor, amikor te kattintgatsz benne. De jó-e a szállítási díj pontosan 15 000 forintnál? Mi történik, ha valaki az űrlapot megkerülve rendel? És három hét múlva, egy átírt szabály után, ki kattintja végig újra az egészet?

Ebben a fejezetben három eszközt kapsz, mindegyik másra való:

| Eszköz | Mit vizsgál? | Mi kell hozzá? | Mennyi idő? |
|---|---|---|---|
| **xUnit** | egy számítást, egy szabályt | semmi, se szerver, se böngésző | másodpercek |
| **Endpoints Explorer** és `.http` fájl | egy végpontot, kézzel | futó szerver | amíg elolvasod a választ |
| **Selenium** | a teljes vásárlást, a vevő szemével | futó szerver, Angular, böngésző | tesztenként 1-2 másodperc |

A sorrend nem véletlen. Egy hibát annál olcsóbb megtalálni, minél közelebb vagy hozzá.

**Ismétlés, ha kell:**

- xUnit: [Unit testing C# with xUnit](https://learn.microsoft.com/en-us/dotnet/core/testing/unit-testing-csharp-with-xunit) (Microsoft Learn)
- ebből a jegyzetből: egységteszt ([10.](10-unit-tests.md)), böngészős teszt és Selenium ([11.](11-browser-tests.md)), a Bögrebolt ([15.](15-webshop.md))

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **határérték** (boundary value) | Az a pont, ahol egy szabály átbillen. A hibák többsége itt lakik. |
| **`[Fact]`, `[Theory]`** | Egy teszt, illetve egy teszt több bemenettel (`[InlineData]`). |
| **Endpoints Explorer** | A Visual Studio ablaka, amely felsorolja a Web API végpontjait, és kérést készít hozzájuk. |
| **`.http` fájl** | Szövegfájl, benne HTTP-kérések. A Visual Studio soronként el tudja küldeni őket. |
| **integrációs teszt** (integration test) | Több rész együttműködését vizsgálja. A Selenium-teszt ennek a legteljesebb formája: böngésző, Angular, szerver és adatbázis együtt. Más néven végponttól végpontig tartó teszt. |

## 16.1. xUnit: jól számol a bolt?

A Solution Explorerben a megoldáson: **Add → New Project… → xUnit Test Project**. A neve `MugShop.Tests`, a keretrendszer **.NET 10.0**. Utána a tesztprojekten **Add → Project Reference…**, és pipáld be a `MugShop.Server` projektet.

A sablon üres tesztfájlját (`UnitTest1.cs`) töröld, a helyére a [webshop](webshop) mappa `MugShop.Tests` mappájából másold be a két fájlt. A hozzájuk tartozó `using` sorok is bennük vannak, a fejezet csak a lényeget mutatja.

A `PriceCalculator` nem ismer sem adatbázist, sem HTTP-t, még a dátumot is paraméterként kapja. A teszt ezért mindössze ennyi:

```csharp
public class PriceCalculatorTests
{
    private static readonly DateOnly Today = new(2027, 1, 15);

    private static Coupon CreateCoupon() =>
        new() { Code = "TEA10", Percent = 10, MinSubtotal = 8000, ValidUntil = new DateOnly(2027, 1, 31) };

    [Fact]
    public void Calculate_WithoutCoupon_AddsShippingFee()
    {
        Quote quote = PriceCalculator.Calculate(3490, coupon: null, Today);

        Assert.Equal(0, quote.Discount);
        Assert.Equal(1490, quote.Shipping);
        Assert.Equal(4980, quote.Total);
    }

    [Theory]
    [InlineData(14999, 1490)]
    [InlineData(15000, 0)]
    [InlineData(15001, 0)]
    public void Calculate_FromFreeShippingLimit_ShippingIsFree(int subtotal, int expectedShipping)
    {
        Quote quote = PriceCalculator.Calculate(subtotal, coupon: null, Today);

        Assert.Equal(expectedShipping, quote.Shipping);
    }

    [Fact]
    public void Calculate_WithCoupon_SubtractsDiscount()
    {
        Quote quote = PriceCalculator.Calculate(13970, CreateCoupon(), Today);

        Assert.Equal(1397, quote.Discount);
        Assert.Equal(14063, quote.Total);
    }

    [Fact]
    public void Calculate_WhenDiscountDropsBelowLimit_ShippingIsNotFree()
    {
        Quote quote = PriceCalculator.Calculate(16000, CreateCoupon(), Today);

        Assert.Equal(1490, quote.Shipping);
    }

    [Theory]
    [InlineData(7999, 0)]
    [InlineData(8000, 10)]
    public void Calculate_BelowMinimum_CouponIsNotUsed(int subtotal, int expectedPercent)
    {
        Quote quote = PriceCalculator.Calculate(subtotal, CreateCoupon(), Today);

        Assert.Equal(expectedPercent, quote.DiscountPercent);
    }

    [Fact]
    public void Calculate_OnLastDay_CouponIsStillValid()
    {
        Quote quote = PriceCalculator.Calculate(10000, CreateCoupon(), new DateOnly(2027, 1, 31));

        Assert.Null(quote.CouponProblem);
        Assert.Equal(1000, quote.Discount);
    }

    [Fact]
    public void Calculate_AfterLastDay_ReportsExpiredCoupon()
    {
        Quote quote = PriceCalculator.Calculate(10000, CreateCoupon(), new DateOnly(2027, 2, 1));

        Assert.Equal("Ez a kupon már lejárt.", quote.CouponProblem);
        Assert.Equal(0, quote.Discount);
    }
}
```

Három dolgot nézz meg benne.

**A határok.** A 14 999, 15 000, 15 001 hármas nem véletlen. Ha a kódban `>=` helyett `>` lenne, a 14 999-es és a 15 001-es teszt akkor is zöld volna, csak a középső bukna el.

**A két szabály találkozása.** A `WhenDiscountDropsBelowLimit` esetben a 16 000 forintos kosár ingyen szállítást érne, de a kupon után csak 14 400 marad. Fizetni kell a szállítást, vagy sem? Ezt a tervben senki nem mondta ki, a teszt írásakor derül ki, hogy döntést igényel. Mi úgy döntöttünk: a ténylegesen fizetett összeg számít.

**A saját kupon.** A teszt nem az adatbázis `TEA10` kuponját használja, hanem készít egyet, saját lejárattal. Így akkor is zöld marad, ha a boltban lecserélik a kupont.

Futtatás: **Test → Run All Tests**. A zöld eredmény önmagában még keveset ér, ezért rontsd el szándékosan: írd át a `PriceCalculator`-ban a `>=` jelet `>`-ra, és futtasd újra. Pontosan egy tesztnek kell elbuknia.

## 16.2. xUnit adatbázissal: a készlet

A készletet nem egy függvény, hanem az adatbázis egyik utasítása védi. Ha az adatbázist kihagynánk a tesztből, pont a lényeg maradna ki. Az SQLite szerencsére memóriában is fut: minden teszt saját, friss adatbázist kap, és a végén eltűnik.

```csharp
public sealed class OrderServiceTests : IDisposable
{
    private const int CatMugId = 6; // 4590 Ft, egyetlen darab van belőle

    private readonly SqliteConnection connection = new("Data Source=:memory:");
    private readonly ShopContext context;
    private readonly OrderService service;

    public OrderServiceTests()
    {
        connection.Open();
        context = new ShopContext(new DbContextOptionsBuilder<ShopContext>().UseSqlite(connection).Options);
        context.Database.EnsureCreated();
        service = new OrderService(context, TimeProvider.System);
    }

    public void Dispose()
    {
        context.Dispose();
        connection.Dispose();
    }
```

Az xUnit minden teszthez új példányt készít az osztályból, ezért a konstruktor minden teszt előtt lefut, a `Dispose` pedig utána. A `:memory:` adatbázis addig él, amíg a kapcsolat nyitva van, ezért nyitjuk meg kézzel.

A két legfontosabb teszt (a `CreateOrder` és a `GetStockAsync` segédmetódus a `webshop` mappában van):

```csharp
[Fact]
public async Task PlaceAsync_WhenSoldOut_RejectsSecondOrder()
{
    await service.PlaceAsync(CreateOrder(CatMugId, 1, expectedTotal: 6080));

    OrderResult second = await service.PlaceAsync(CreateOrder(CatMugId, 1, expectedTotal: 6080));

    Assert.Equal("Közben elfogyott: Macskafüles bögre.", second.Problem);
    Assert.Equal(1, await context.Orders.CountAsync());
}
```

```csharp
[Fact]
public async Task PlaceAsync_WhenSecondItemIsMissing_KeepsStockOfFirst()
{
    OrderInput order = CreateOrder(1, 2, expectedTotal: 3490 * 2 + 4590 * 2);
    order.Items.Add(new CartItemInput { ProductId = CatMugId, Quantity = 2 });

    OrderResult result = await service.PlaceAsync(order);

    Assert.Null(result.Order);
    Assert.Equal(12, await GetStockAsync(1));
}
```

A második a tranzakciót őrzi: a kosárban két pöttyös bögre volt, amelyből van elég, és két macskás, amelyből nincs. A rendelés nem jött létre, tehát a pöttyösök száma sem csökkenhetett.

## 16.3. Endpoints Explorer: megkerüljük az űrlapot

Az űrlapod nem enged át háromjegyű irányítószámot. De a szerver? Ezt a böngészőből nehéz kideríteni, mert az űrlap útban van.

Nyisd meg: **View → Other Windows → Endpoints Explorer**. A végpontok listája a controllerekből készül. Jobb gomb az egyiken, **Generate Request**: a kérés bekerül a szerverprojekt `MugShop.Server.http` fájljába. Indítsd el a szervert, és kattints a kérés fölötti **Send request** feliratra. A válasz jobb oldalon jelenik meg.

![Az öt végpont az Endpoints Explorerben](img/ch16-endpoints.png)

![A negatív darabszám: a kérés és a válasz egymás mellett](img/ch16-send-request.png)

A piros kör nem azt jelenti, hogy valamit elrontottál. A Visual Studio a `400`-as választ hibának jelöli, itt viszont pont azt vártuk.

A generált kérés csak váz, a törzsét neked kell kitölteni. A 15. fejezetben átmásolt `MugShop.Server.http` fájlban kilenc kész kérés van. Három közülük:

```http
@MugShop.Server_HostAddress = https://localhost:7032

### Árajánlat kuponnal
POST {{MugShop.Server_HostAddress}}/api/quotes
Content-Type: application/json

{
  "items": [{ "productId": 1, "quantity": 2 }, { "productId": 7, "quantity": 1 }],
  "couponCode": "TEA10"
}

### Negatív darabszám: 400
POST {{MugShop.Server_HostAddress}}/api/quotes
Content-Type: application/json

{
  "items": [{ "productId": 1, "quantity": -5 }]
}

### Hiányos űrlap: 400, mezőnként egy üzenettel
POST {{MugShop.Server_HostAddress}}/api/orders
Content-Type: application/json

{
  "items": [{ "productId": 1, "quantity": 1 }],
  "postalCode": "310",
  "email": "teri"
}
```

Az első sorban a saját portodnak kell állnia: a `MugShop.Server` projekt `Properties/launchSettings.json` fájljában a `https` profilé. A többi kérés fölött is ott az elvárt eredmény. Ezeket küldd el mindenképp:

| Kérés | Elvárt válasz |
|---|---|
| `GET /api/products/99` | `404` |
| árajánlat a `NYAR20` kuponnal | `200`, `"discount": 0`, `"couponProblem": "Ez a kupon már lejárt."` |
| rendelés, `"expectedTotal": 1` | `409`, „Közben változott az ár.” |
| rendelés a macskás bögréből, kétszer egymás után | `201`, majd `409`, „Közben elfogyott” |

A negatív darabszám a legtanulságosabb: ha a szerver elfogadná, a mínusz öt bögre csökkentené a végösszeget. Az Angular-kosárba ilyen szám nem kerülhet, ide viszont bármit beírhatsz. Egy támadó pont ezt teszi.

> **Mire jó a kézi próba, ha úgyis van teszt?**
>
> Arra, hogy megnézd, amit még nem ismersz: hogy néz ki pontosan a válasz, mi a mezők neve. De a `.http` fájl nem mondja meg, hogy a válasz **jó**-e, azt te döntöd el. Amit egyszer kipróbáltál, és fontos, abból legyen automatikus teszt. A végpontokhoz erre a `WebApplicationFactory` való: [Integration tests in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/test/integration-tests) (Microsoft Learn).

## 16.4. Selenium: egy vásárlás elejétől a végéig

A 11. fejezetben a Playwright volt a főszereplő, a Selenium csak egy rövid példát kapott. Itt C#-ban írjuk a böngészős tesztet is, xUnittal, hogy minden egy megoldásban legyen.

Új projekt: **xUnit Test Project**, a neve `MugShop.UiTests`. Azért külön, mert lassabb, és futó alkalmazás kell hozzá: nem akarod minden apró változtatás után lefuttatni. Két NuGet-csomag kell bele: `Selenium.WebDriver` és `Selenium.Support`. A `UnitTest1.cs` helyére itt a `ShopTests.cs` kerül, szintén a `webshop` mappából.

A teszt az Edge-et vezérli, mert az minden Windowson ott van. A hozzá illő vezérlőprogramot a Selenium az első futáskor magától letölti.

```csharp
public sealed class ShopTests : IDisposable
{
    private static readonly string BaseUrl =
        Environment.GetEnvironmentVariable("SHOP_URL") ?? "https://localhost:56187";

    private readonly EdgeDriver driver;
    private readonly WebDriverWait wait;
```

```csharp
public ShopTests()
{
    EdgeOptions options = new() { AcceptInsecureCertificates = true };
    options.AddArgument("--force-prefers-reduced-motion");
    driver = new EdgeDriver(options);
    driver.Manage().Window.Size = new System.Drawing.Size(1280, 1000);
    wait = new WebDriverWait(driver, TimeSpan.FromSeconds(10));
    wait.IgnoreExceptionTypes(typeof(StaleElementReferenceException));
    driver.Navigate().GoToUrl(BaseUrl);
}
```

```csharp
    public void Dispose() => driver.Dispose();
```

A `BaseUrl` az **Angular** címe, nem az API-é. A portot írd át a sajátodra, az `angular.json`-ben találod. Az `AcceptInsecureCertificates` a fejlesztői tanúsítvány miatt kell. A `Dispose` akkor is bezárja a böngészőt, ha a teszt elbukik.

A Selenium magától nem vár. Az oldal viszont a szervertől kapja a bögréket, tehát az első pillanatban még üres. Két segédmetódus oldja meg ezt mindenhol:

```csharp
private IWebElement Find(By by) => wait.Until(browser =>
    browser.FindElements(by).FirstOrDefault(element => element.Displayed && element.Enabled))!;
```

```csharp
private void WaitForText(By by, string expected) =>
    wait.Until(browser => browser.FindElements(by).Any(element => element.Text == expected));
```

A `wait.Until` addig próbálkozik, amíg igaz értéket vagy egy elemet nem kap, legfeljebb tíz másodpercig. `Thread.Sleep` sehol nincs: az vagy túl rövid, vagy fölöslegesen hosszú.

A teljes vásárlás:

```csharp
[Fact]
public void Purchase_WithCoupon_ShowsOrder()
{
    AddToCart("Pöttyös zománcbögre");
    AddToCart("Fedeles utazóbögre");
    GoToCheckout();

    Find(By.Id("coupon")).SendKeys("tea10" + Keys.Enter);
    WaitForText(By.Id("total"), "10 922 Ft");

    Find(By.Id("customerName")).SendKeys("Teás Teri");
    Find(By.Id("email")).SendKeys("teri@example.com");
    Find(By.Id("postalCode")).SendKeys("3100");
    Find(By.Id("city")).SendKeys("Salgótarján");
    Find(By.Id("address")).SendKeys("Forrás út 4.");
    Find(By.CssSelector("button[type='submit']")).Click();

    WaitForText(By.TagName("h1"), "Köszönjük a rendelést!");
    Assert.Matches("^[A-Z2-9]{4}-[A-Z2-9]{4}$", Find(By.Id("order-code")).Text);
    Assert.EndsWith(driver.FindElement(By.Id("order-code")).Text, driver.Url);
}
```

Olvasd végig úgy, mintha egy vevő mesélné. A **Test Explorer**ben ez a teszt zöld, ha az Angular, a proxy, a controller, az árszámítás és az adatbázis is jól működik. Ha bármelyik hibás, piros.

### Így keress elemet

| Módszer | Példa | Mikor? |
|---|---|---|
| `By.Id` | `By.Id("postalCode")` | Ha van azonosítója, ez a legbiztosabb. Az űrlap mezőinél a címke miatt úgyis van. |
| `By.LinkText` | `By.LinkText("Tovább a pénztárhoz")` | Hivatkozáshoz, a látható szövege alapján. |
| `By.CssSelector` | `By.CssSelector("app-navbar .badge")` | Ha a hely számít: „a menüben lévő jelvény”. |
| `By.XPath` | `By.XPath("//app-product-card[contains(., 'Pöttyös')]//button")` | Ha a szomszédja alapján találod meg: „a pöttyös bögre kártyáján lévő gomb”. |

### Így használd

| Művelet | Kód |
|---|---|
| kattintás | `element.Click()` |
| gépelés | `element.SendKeys("3100")` |
| billentyű | `element.SendKeys(Keys.Enter)`, `Keys.Tab` |
| a mező teljes átírása | `SendKeys(Keys.Control + "a")`, utána az új érték |
| látható szöveg | `element.Text` |
| a mező aktuális értéke | `element.GetDomProperty("value")` |
| frissítés | `driver.Navigate().Refresh()` |

Az érvényesítést is így lehet vizsgálni. Az üzenet csak akkor jelenik meg, ha a mezőt elhagyták, ezért kell a szöveg után egy `Tab`:

```csharp
[Fact]
public void Checkout_InvalidPostalCode_ShowsMessage()
{
    AddToCart("Pöttyös zománcbögre");
    GoToCheckout();

    Find(By.Id("postalCode")).SendKeys("310" + Keys.Tab);

    WaitForText(By.CssSelector("app-field-errors p"), "Négy számjegy legyen.");
}
```

A másik két teszt a `webshop` mappában van: a keresés gépelés közben szűkíti a listát, és a kosár megmarad frissítés után.

**Futtatás.** Indítsd el a megoldást hibakeresés nélkül (**Ctrl+F5**), várd meg, amíg a bolt megnyílik, majd a Test Explorerben futtasd a `MugShop.UiTests` tesztjeit. Négy böngészőablak villan fel egymás után, és magától vásárol.

Ha a szerver kódját is átírod, előbb állítsd le a futó alkalmazást. Amíg fut, a Windows nem engedi felülírni az `.exe` fájlját, és a fordítás `MSB3027`-tel elakad: *The file is locked by: "MugShop.Server"*.

> **Tipikus hiba: `ElementClickInterceptedException`**
>
> A Bootstrap finom görgetést állít be. A Selenium odagördít a gombhoz, de az oldal még mozog, amikor kattintana, és mellényúl. A hiba szeszélyes: hol előjön, hol nem. A megoldás a konstruktorban lévő `--force-prefers-reduced-motion`: ezzel a böngésző azt mondja, hogy a felhasználó nem kér animációt, és a Bootstrap kikapcsolja a finom görgetést.

> **Tipikus hiba: `StaleElementReferenceException`**
>
> A 11. fejezetből ismerős: a megtalált elemet az Angular közben kicserélte. A pénztárnál ez minden árszámításkor megtörténik. Az `IgnoreExceptionTypes` miatt a `wait.Until` ilyenkor nem bukik el, hanem újra megkeresi az elemet.

> **A kilencedik futás piros**
>
> Minden futás vesz egy fedeles utazóbögrét, és nyolc van készleten. Ez nem a teszt hibája, valóban elfogyott. Állítsd le a szervert, töröld a szerverprojekt mappájából a `shop.db`-t (és ha van, a `shop.db-shm`-et és a `shop.db-wal`-t is), majd indítsd újra: friss adatbázis készül. A többi teszt nem rendel, a kosaras pedig csíkos bögrét választ, amelyet a vásárlás nem fogyaszt. Egy nagyobb projektben a teszt saját adatbázist kap, vagy maga veszi fel, amit megvásárol, ahogy a 11. fejezetben láttad.

## 16.5. Melyikből mennyi?

A szállítási díj határát Seleniummal is ki lehetne próbálni: összerakni egy 14 999 és egy 15 000 forintos kosarat, és megnézni a pénztárt. Lassú volna, és ha pirosra vált, nem tudnád, hol a hiba.

| Mit akarsz tudni? | Eszköz |
|---|---|
| Jól számol minden határon? | xUnit, sok bemenettel |
| Visszaáll-e a készlet, ha a rendelés meghiúsul? | xUnit, memóriában futó adatbázissal |
| Mit válaszol a végpont egy furcsa kérésre? | `.http` fájl, utána automatikus teszt |
| Végig lehet menni a boltban? | Selenium, egy-két teszt |

Sok gyors teszt alul, kevés lassú felül. Ezt nevezik **tesztpiramisnak**.

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| Lefuttatod a `MugShop.Tests` tesztjeit. | 15 zöld teszt. |
| A `PriceCalculator`-ban `>=` helyett `>`. | Egy piros, a 15 000-es. Írd vissza. |
| A `PlaceAsync`-ből kitörlöd a `product.Stock >= item.Quantity` feltételt. | Két piros a készletes tesztek közül. Írd vissza. |
| Elküldöd a negatív darabszámú kérést. | `400`, „Egy bögréből 1 és 10 közötti darabot kérhetsz.” |
| Futó alkalmazás mellett lefuttatod a `MugShop.UiTests` tesztjeit. | 4 zöld teszt. |
| A `proxy.conf.js`-ben `/api` helyett `/apii`, és újraindítod az Angulart. | A Selenium-tesztek pirosak, a 15 xUnit-teszt zöld marad. |

## Összefoglalás

- Ami számol, az ne tudjon az adatbázisról és a dátumról: akkor egy sorban tesztelhető.
- A határértékeknél keresd a hibát, és rontsd el szándékosan a kódot, hogy lásd, a teszt észreveszi-e.
- A szerver szabályait az űrlap nélkül próbáld ki, `.http` fájlból.
- Selenium-tesztből kevés kell, a legfontosabb útra. Mindig arra várj, aminek látszódnia kell.

**Döntsd el:** xUnit, `.http` fájl vagy Selenium?

1. a kupon a lejárat napján még érvényes
2. a kosár jelvénye eltűnik a sikeres rendelés után
3. milyen nevű mezőben érkezik a hibaüzenet
4. a 10%-os kedvezmény 1005 forintnál lefelé kerekít

**Gyakorló feladatok**

1. Írj `[Theory]` tesztet a kerekítésre: 1005, 1009 és 1010 forintos részösszeg, 10% kedvezmény, alsó határ nélküli kuponnal.
2. Írj Selenium-tesztet az üres kosárra: a `/checkout` cím megnyitása után a Kosár oldalnak kell látszania.
3. Írj Selenium-tesztet arra, hogy a lejárt kupon üzenete megjelenik, és a végösszeg nem változik.
4. A 15. fejezet feladatai közül amelyiket megoldottad, ahhoz írj tesztet. Melyik szinten érdemes?

**Megoldás a „Döntsd el” részhez:** 1. xUnit, 2. Selenium, 3. `.http` fájl, 4. xUnit.

**Továbbolvasás:** [Use .http files in Visual Studio](https://learn.microsoft.com/en-us/aspnet/core/test/http-files) (Microsoft Learn), [WebDriver](https://www.selenium.dev/documentation/webdriver/) (selenium.dev), [Testing against your production database system](https://learn.microsoft.com/en-us/ef/core/testing/testing-with-the-database) (Microsoft Learn)
