# 15. Webshop: Angular és ASP.NET Core együtt

A Kölcsönkamrában a szervert készen kaptad. Most mindkét oldalt te írod: az Angular-alkalmazást, a mögötte lévő ASP.NET Core Web API-t és az adatbázist is. A példa egy kis webshop, a **Bögrebolt**.

A webshop azért jó gyakorlóterep, mert szinte minden szabályánál felmerül a [14.3. rész](14-your-own-project.md) kérdése: ez a böngésző dolga vagy a szerveré? A szűrés, a kosár, a kupon, a készlet és a végösszeg mind máshová kerül, és mindegyiknek megvan az oka.

![A Bögrebolt kezdőoldala](img/ch15-shop.png)

*Ez a fejezet annak szól, aki C#-ban is ír szervert: a Web API és az Entity Framework Core alapjait ismertnek veszi. A tesztek a következő fejezetben jönnek.*

**Ismétlés, ha kell:**

- controllerek: [Create web APIs with ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/web-api/) (Microsoft Learn)
- adatbázis: [Entity Framework Core](https://learn.microsoft.com/en-us/ef/core/get-started/overview/first-app) (Microsoft Learn)
- ebből a jegyzetből: service és `effect` ([5.](05-services.md)), `httpResource` ([7.](07-loading-data.md)), elutasított kérés ([8.](08-saving-data.md)), űrlap ([9.](09-forms.md)), ASP.NET Core az Angular mögött ([13.](13-release.md))

**Kell hozzá:** Visual Studio 2026 az **ASP.NET and web development** összetevővel, a Node.js és az Angular CLI (az 1. fejezetből már megvan).

## Új fogalmak

| Fogalom | Mit jelent? |
|---|---|
| **oldaltérkép** (sitemap) | Az oldalak és a köztük vezető utak rajza. |
| **drótváz** (wireframe) | Az oldal váza: mi hol van rajta, színek és képek nélkül. |
| **látványterv** (mockup) | Az oldal képe úgy, ahogy a végén kinéz. Még nem működik. |
| **ERD** (entity-relationship diagram) | Az adatbázis tábláinak és kapcsolatainak rajza. |
| **code-first** | Az adatbázis a C#-osztályokból készül, nem fordítva. |
| **tranzakció** (transaction) | Több adatbázis-művelet, amelyből vagy mind megtörténik, vagy egyik sem. |
| **SPA proxy** | Az ASP.NET Core fejlesztői segédje: elindítja az Angular szerverét is. |

## 15.1. Négy rajz, mielőtt bármi elkészül

**1. Oldaltérkép.** Milyen oldalak lesznek, hogyan lehet köztük mozogni, és mit kér mindegyik a szervertől?

![Oldaltérkép: Termékek, Termék, Kosár, Pénztár, Visszaigazolás](img/ch15-sitemap.png)

Ebből két dolog már ki is derült: az `app.routes.ts` tartalma és a végpontok listája.

**2. Drótváz.** Szándékosan csúnya. Amíg nincsenek rajta színek, csak arról lehet beszélni, ami most számít: mi van az oldalon, és hol. A szaggatott keretek a leendő komponensek.

![Drótváz: a Bögrék és a Pénztár oldal, komponensekre bontva](img/ch15-wireframes.png)

**3. Látványterv.** Ugyanaz, színekkel és valódi szöveggel. Nézd meg a **Fizetendő** sort: innen látszik, hogy a szervernek nem egy számot kell visszaadnia, hanem a részösszeget, a kedvezményt és a szállítást is.

![Látványterv: a Pénztár oldal](img/ch15-mockup.png)

**4. ERD.** Az adatbázis.

![Az öt tábla: Categories, Products, Coupons, OrderItems, Orders](img/ch15-erd.png)

Az `OrderItems.UnitPrice` elsőre ismétlésnek látszik, hiszen az ár a `Products` táblában is ott van. Csakhogy az ott a **mai** ár. Ha a pöttyös bögre jövőre drágább lesz, a tavalyi rendelés végösszege nem változhat meg.

> **Mivel rajzolj?**
>
> A drótvázhoz papír és ceruza a leggyorsabb. A látványtervhez a [Figma](https://www.figma.com/) vagy a [Canva](https://www.canva.com/), az oldaltérképhez és az ERD-hez a [draw.io](https://www.drawio.com/) terjedt el. A jó terv nem attól jó, hogy szép, hanem attól, hogy kódolás **előtt** derül ki belőle, mi hiányzik.

## 15.2. Melyik szabály hová kerül?

Írd össze a szabályokat, és mindegyikre tedd fel a 14.3. rész három kérdését.

| Szabály | Hol van? | Miért ott? |
|---|---|---|
| keresés, szűrés, rendezés | böngésző | nyolc bögre már ott van, csak a látvány változik |
| a kosár tartalma | böngésző | amíg nem rendel, a kosár csak a vevőre tartozik |
| részösszeg a kosárban | böngésző | azonnal kövesse a darabszámot. Tájékoztat, nem dönt. |
| érvényes-e a kupon | szerver | a kuponok listája titok, a böngészőben bárki elolvasná |
| szállítási díj, végösszeg | szerver | pénzről szól, és egy helyen kell átírni, ha változik |
| van-e még készleten | mindkettő | a böngésző letiltja a gombot, de csak a szerver tudja, mit vettek meg mások az előbb |
| négy számjegyű irányítószám | mindkettő | a böngésző segít, a szerver véd |
| a rendelés azonosítója | szerver | egyedinek és kitalálhatatlannak kell lennie |

A legfontosabb sor a végösszegé. Kezdő webshopok jellegzetes hibája, hogy a böngésző elküldi, mennyit kell fizetni. A Bögrebolt kérésében **nincs is ár**, csak termékazonosító és darabszám. Amit a kliens nem tud elküldeni, azt meghamisítani sem tudja.

## 15.3. A projekt a Visual Studio sablonjából

**File → New → Project…**, és keresd meg az **Angular and ASP.NET Core** sablont. Van egy **Angular App** nevű is, abban nincs szerver, most nem az kell.

A név legyen `MugShop`. Az utolsó lapon maradjon a **.NET 10.0**, a **Configure for HTTPS** és a **Use controllers**, és pipáld be az **Enable OpenAPI support** sort is.

Létrehozáskor egy fekete ablak nyílik meg: a Visual Studio ugyanazt az `ng new` parancsot futtatja, amelyet az 1. fejezetben te is kiadtál. Az első alkalommal meg is állhat egy kérdésnél:

```text
Would you like to share pseudonymous usage data about this project with the Angular Team
at Google under Google's Privacy Policy at https://policies.google.com/privacy.
   (y/N)
```

Azt kérdezi, küldhet-e használati adatokat a Google-nek. Az Enter nemet jelent, a projekthez mindegy. **Amíg nem válaszolsz, a Visual Studio vár**, ezért ha a létrehozás nem akar véget érni, keresd meg ezt az ablakot.

### Két projekt, egy megoldás

| Projekt | Mi van benne? |
|---|---|
| `MugShop.Server` | az ASP.NET Core Web API |
| `mugshop.client` | az Angular-alkalmazás, ugyanazokkal a fájlokkal, mint a `share-shed` |

A `mugshop.client` projektet négy dolog köti a szerverhez:

| Hol? | Mit csinál? |
|---|---|
| `src/proxy.conf.js` | A 7. fejezet proxyja, JavaScriptben. A szerver címét a környezeti változókból olvassa ki. |
| `angular.json`, `"port"` | Az Angular fejlesztői szerverének címe, például `https://localhost:56187`. A szám nálad más. |
| `aspnetcore-https.js` | Az `npm start` előtt fut le, és átadja az Angularnak az ASP.NET Core fejlesztői tanúsítványát, ezért nyílhat meg `https` címen. |
| `MugShop.Server.csproj`, `SpaProxy…` sorok | Ha a szervert indítod, az Angular is elindul. |

Indítsd el (**F5**). A böngészőben ez fogad:

![A sablon oldala: a táblázatnak csak a fejléce látszik](img/ch15-template.png)

A cím megjelent, de a táblázat üres. Pedig a **Network** fülön ott a `weatherforecast` kérés, `200`-as válasszal és öt sornyi adattal. Nem te rontottad el: a sablon mintakódja lemaradt az Angulartól. Nyisd meg az `app.ts` fájlt:

```ts
public forecasts: WeatherForecast[] = [];
```

Ez egyszerű mező, nem signal. A 3. fejezetből tudod, hogy az Angular a signalok változását veszi észre, ezt tehát nem. Mivel úgyis lecseréljük, ne javítsd ki. A tanulság viszont maradjon meg: **a sablon kiindulópont, nem minta.** Ami jó benne, az a két projekt összekötése. Azt tartjuk meg.

### Ki a mintakóddal, be a bolttal

A Bögrebolt teljes, megjegyzésekkel ellátott kódja a jegyzet mintái között van: [`samples/webshop`](samples/webshop). Csak a saját fájljait tartalmazza, a sablonét nem. Gépelni is lehet őket a fejezet alapján, de az oldalak HTML-jét érdemes átvenni.

1. Állítsd le a futást.
2. A `MugShop.Server` projektből töröld a `WeatherForecast.cs` és a `Controllers/WeatherForecastController.cs` fájlt.
3. A `mugshop.client` projektből töröld az `src/app` mappából az `app-module.ts`, az `app-routing-module.ts` és az `app.spec.ts` fájlt, a gyökeréből pedig a `karma.conf.js`-t.
4. A Fájlkezelőben másold a `samples/webshop` mappából a `MugShop.Server` és a `mugshop.client` mappát a megoldás mappájába, a meglévők fölé. A Windows rákérdez a felülírásra: igen.
5. Az `angular.json` fájlból töröld a `"karmaConfig"` sort és a teljes `"schematics"` blokkot:

```json
"schematics": {
  "@schematics/angular:component": {
    "standalone": false
  },
  "@schematics/angular:directive": {
    "standalone": false
  },
  "@schematics/angular:pipe": {
    "standalone": false
  }
},
```

A sablon az Angular régi, modulos felépítését kéri: ettől készül `app-module.ts`, és ez a beállítás az `ng generate component` parancsot is arra kényszerítené. A jegyzet komponensei önállóak, nekik ez nem kell. A `karmaConfig` pedig egy régi tesztfuttatóé, az `ng test` ma már hibát ad rá: `Unknown option "karmaConfig"`.

6. Az `src/proxy.conf.js`-ben az időjárás helyére a saját végpontjaink kerülnek:

```js
context: [
  "/api",
],
```

7. Kell a Bootstrap is. A `mugshop.client` mappában megnyitott terminálban:

```text
npm install bootstrap
```

Az `angular.json`-höz a Bootstrap miatt nem kell nyúlni, mert az `src/styles.css` első sora betölti:

```css
@import 'bootstrap/dist/css/bootstrap.min.css';
```

A szerver még nem fordul le, hiányzik belőle az adatbázis csomagja. Ez a következő lépés. A kód tehát már a helyén van; a fejezet hátralévő része végigmegy rajta, és azt magyarázza el, mi miért oda került.

## 15.4. Az adatbázis

A szerverprojekt NuGet-csomagja (**Tools → NuGet Package Manager → Manage NuGet Packages for Solution…**, a 10.0-s változatból a legfrissebb):

- `Microsoft.EntityFrameworkCore.Sqlite`

Az SQLite egyetlen fájlban tárol mindent, nem kell mellé adatbázisszervert telepíteni. Az `appsettings.json` elejére:

```json
"ConnectionStrings": {
  "Shop": "Data Source=shop.db"
},
```

Az ERD minden táblájából egy osztály lesz a `Models` mappában. A termék és a rendelés tétele:

```csharp
public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string Volume { get; set; } = "";
    public int Price { get; set; }
    public int Stock { get; set; }
    public string Image { get; set; } = "";

    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;
}
```

```csharp
public class OrderItem
{
    public int Id { get; set; }
    public int Quantity { get; set; }
    public int UnitPrice { get; set; }

    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
}
```

A többi (`Category`, `Coupon`, `Order`) ugyanilyen. Az összeköttetésük a `Data/ShopContext.cs`:

```csharp
public class ShopContext(DbContextOptions<ShopContext> options) : DbContext(options)
{
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Coupon> Coupons => Set<Coupon>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Category>().HasIndex(category => category.Name).IsUnique();
        modelBuilder.Entity<Coupon>().HasIndex(coupon => coupon.Code).IsUnique();
        modelBuilder.Entity<Order>().HasIndex(order => order.Code).IsUnique();

        // … utána HasData-hívások: 3 kategória, 8 bögre, 2 kupon
    }
}
```

A `HasData` a kezdő adatokat adja meg.

Az átmásolt `Program.cs` ugyanaz, mint a sabloné, néhány sorral kiegészítve. A `builder.Build()` előtt a szolgáltatások:

```csharp
builder.Services.AddDbContext<ShopContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Shop")));
builder.Services.AddScoped<OrderService>();
builder.Services.AddSingleton(TimeProvider.System);
```

Az `OrderService` a rendelés logikája, a 15.7. résztől lesz szó róla. A `TimeProvider` a pontos idő: azért kívülről kapja, hogy a tesztben másik órát adhass neki. Alattuk az `AddProblemDetails` magyarítja a hibaválaszok címét, ahogy a [13.5. részben](13-release.md): `400` esetén „Hibás adatok.”, `404` esetén „Nem található.”

A `builder.Build()` után az adatbázis létrehozása:

```csharp
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<ShopContext>().Database.EnsureCreated();
}
```

Indítsd el (**F5**): megnyílik a bolt, nyolc bögrével. A szerverprojekt mappájában megjelent a `shop.db`. Ha minden adatot vissza akarsz állítani, állítsd le a szervert, és töröld ezt a fájlt: a következő indítás újra létrehozza.

> **`EnsureCreated` vagy migráció?**
>
> Az `EnsureCreated` csak akkor csinál bármit, ha még nincs adatbázis. Ha később új oszlopot veszel fel, a meglévő `shop.db`-n nem változtat, és `no such column` hibát kapsz. Gyakorláshoz ez rendben van: törlöd a fájlt. Éles adatbázist nem törölhetsz, ott migráció kell: [Migrations Overview](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/) (Microsoft Learn).

> **MySQL vagy MariaDB kell?**
>
> A modell és a lekérdezések maradnak. Három dolog változik: a csomag (`MySql.EntityFrameworkCore`), a kapcsolati szöveg (például `server=localhost;database=mugshop;user=root;password=`), és `UseSqlite(…)` helyett `UseMySQL(…)`, a kapcsolati szöveg után egy `!` jellel, mert ez a metódus nem fogad `null` értéket. Indítás előtt fusson az adatbázisszerver, például a XAMPP-ból.
>
> Egy buktató van: ez a csomag a `DateOnly` típust kiírja, de visszaolvasni nem tudja (`Unable to cast object of type 'System.DateTime' to type 'System.DateOnly'`). Az `OnModelCreating` elejére kell egy átalakítás:
>
> ```csharp
> modelBuilder.Entity<Coupon>().Property(coupon => coupon.ValidUntil).HasConversion(
>     date => date.ToDateTime(TimeOnly.MinValue), value => DateOnly.FromDateTime(value));
> ```

## 15.5. Bögrék: szűrés a böngészőben

A szerver a listát egyben adja oda, szűrés nélkül. A `Controllers/ProductsController.cs`:

```csharp
[ApiController]
[Route("api/products")]
public class ProductsController(ShopContext context) : ControllerBase
{
    [HttpGet]
    public Task<List<ProductDto>> GetAll() => ToDtos(context.Products).ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> GetOne(int id)
    {
        ProductDto? product = await ToDtos(context.Products.Where(product => product.Id == id)).SingleOrDefaultAsync();
        return product is null ? NotFound() : product;
    }

    private static IQueryable<ProductDto> ToDtos(IQueryable<Product> products) =>
        products.Select(product => new ProductDto(
            product.Id, product.Name, product.Description, product.Volume,
            product.Category.Name, product.Price, product.Stock, product.Image));
}
```

A `ProductDto` nem az adatbázis sora, hanem az, amit a kliensnek szánunk: a `CategoryId` helyett a kategória neve van benne. A DTO-k mind a `Models/Dtos.cs` fájlban vannak:

```csharp
public record ProductDto(
    int Id, string Name, string Description, string Volume, string Category, int Price, int Stock, string Image);
```

> **Tipikus hiba: szűrés a `ProductDto`-n**
>
> A `ToDtos(context.Products).SingleOrDefaultAsync(product => product.Id == id)` lefordul, futás közben mégis `500` a válasz: `The LINQ expression … could not be translated`. Az Entity Framework a kész DTO-ra nem tud SQL-feltételt írni. Előbb szűrj a táblán (`Where`), és csak utána alakítsd át.

Az Angular oldalán ez a 7. fejezet: egy `ProductStore` service, benne `httpResource`. A szűrés és a rendezés egyetlen függvény, a `select-products.ts`:

```ts
export type ProductOrder = 'name' | 'cheapest' | 'dearest';
```

```ts
const COMPARERS: Record<ProductOrder, (a: Product, b: Product) => number> = {
  name: (a, b) => a.name.localeCompare(b.name, 'hu'),
  cheapest: (a, b) => a.price - b.price,
  dearest: (a, b) => b.price - a.price,
};
```

```ts
export function selectProducts(
  products: readonly Product[],
  query: string,
  category: string | null,
  order: ProductOrder,
): readonly Product[] {
  const normalizedQuery = query.trim().toLocaleLowerCase('hu');

  return products
    .filter(
      (product) =>
        product.name.toLocaleLowerCase('hu').includes(normalizedQuery) &&
        (category === null || product.category === category),
    )
    .sort(COMPARERS[order]);
}
```

A magyar ábécéhez a `localeCompare` kap egy `'hu'` paramétert: nélküle a rendezés a böngésző nyelvétől függene. A kategóriák gombjait sem kell a szervertől kérni, a listából kiolvashatók. A `product-list.ts`:

```ts
protected readonly categories = computed(() => [
  ...new Set(this.store.products().map((product) => product.category)),
]);
protected readonly visibleProducts = computed(() =>
  selectProducts(this.store.products(), this.query(), this.category(), this.order()),
);
```

Hány bögréig jó ez? Néhány százig nyugodtan. Tízezernél a szűrésnek és a lapozásnak a szerveren a helye, ahogy a 14.3. részben láttad.

## 15.6. A kosár: marad a böngészőben

A kosár service, mert több oldal használja, és a `localStorage`-ba ment, hogy frissítés után is megmaradjon. Mindkettőt az 5. fejezetből ismered. Az újdonság az, **mit** tárol. A `cart.ts`:

```ts
export interface CartItem {
  readonly productId: number;
  readonly quantity: number;
}
```

Csak azonosítót és darabszámot, nevet és árat nem. Ami az oldalon látszik, az mindig a friss terméklistából számolódik:

```ts
readonly lines = computed<readonly CartLine[]>(() =>
  this.items().flatMap((item) => {
    const product = this.store.products().find(({ id }) => id === item.productId);
    return product === undefined ? [] : [{ product, quantity: item.quantity }];
  }),
);
```

```ts
readonly subtotal = computed(() =>
  this.lines().reduce((sum, line) => sum + line.product.price * line.quantity, 0),
);
```

Ha az árat is eltennénk, a jövő héten visszatérő vevő a múlt heti árat látná.

A darabszámot a készlethez igazítjuk. Ez csak segítség a vevőnek, a döntés a szerveré lesz:

```ts
setQuantity(product: Product, quantity: number): void {
  const allowed = Math.min(Math.max(Math.trunc(quantity), 1), this.maxQuantity(product));
  if (allowed < 1) {
    this.remove(product.id);
    return;
  }

  const item: CartItem = { productId: product.id, quantity: allowed };

  this.itemsSignal.update((items) =>
    items.some(({ productId }) => productId === product.id)
      ? items.map((old) => (old.productId === product.id ? item : old))
      : [...items, item],
  );
}
```

**Próbáld ki.** Tegyél egy fedeles utazóbögrét a kosárba, és a fejlesztői eszközök **Application** fülén, a **Local storage** alatt írd át a `mug-shop-cart` értékét erre: `[{"productId":7,"quantity":500}]`. Frissíts. A kosárban ötszáz bögre van, közel három és fél millió forintért. A böngészőben ezt senki sem akadályozza meg, és nem is baj: a pénztárnál a szerver árat sem ad, csak ennyit válaszol: „Egy bögréből 1 és 10 közötti darabot kérhetsz.”

Írd át a `productId` értékét is, `99`-re. Ilyen bögre nincs, olyan ez, mintha a vevő kosarában hetek óta várna valami, amit közben kivettél a kínálatból. A `lines` egyszerűen kihagyná, a vevő pedig nem értené, mit számol a jelvény. Ezért külön is számon tartjuk, és a kosár felajánlja, hogy kiveszi:

```ts
readonly discontinued = computed(() =>
  this.store.products().length === 0
    ? []
    : this.items().filter(
        (item) => !this.store.products().some(({ id }) => id === item.productId),
      ),
);
```

## 15.7. Az ár: a szerver számol

Az árszabályok egyetlen osztályba kerülnek, a `Services/PriceCalculator.cs` fájlba:

```csharp
/// <summary>Az árszabályok. Nem ismeri sem az adatbázist, sem a HTTP-t, ezért könnyű tesztelni.</summary>
public static class PriceCalculator
{
    public const int ShippingFee = 1490;
    public const int FreeShippingFrom = 15000;

    public static Quote Calculate(int subtotal, Coupon? coupon, DateOnly today)
    {
        string? problem = coupon is null ? null : FindProblem(coupon, subtotal, today);
        int percent = coupon is null || problem is not null ? 0 : coupon.Percent;

        int discount = subtotal * percent / 100;
        int shipping = subtotal - discount >= FreeShippingFrom ? 0 : ShippingFee;

        return new Quote(
            subtotal, percent, discount, shipping, subtotal - discount + shipping, FreeShippingFrom, problem);
    }

    private static string? FindProblem(Coupon coupon, int subtotal, DateOnly today)
    {
        if (today > coupon.ValidUntil)
        {
            return "Ez a kupon már lejárt.";
        }

        return subtotal < coupon.MinSubtotal
            ? $"Ez a kupon {coupon.MinSubtotal} Ft-tól használható."
            : null;
    }
}
```

Figyeld meg, mi **nincs** benne: adatbázis, HTTP, de még a mai dátum sem, azt is paraméterként kapja. Ettől lesz a következő fejezetben könnyű tesztelni.

Az összeget az `OrderService` kéri le, az adatbázisban lévő árakból:

```csharp
/// <summary>Kiszámolja az árat az adatbázisban lévő árakból. Ha valamelyik termék nem létezik, null.</summary>
public async Task<Quote?> GetQuoteAsync(QuoteInput input)
{
    Dictionary<int, int> prices = await GetPricesAsync(input);
    return input.Items.All(item => prices.ContainsKey(item.ProductId))
        ? Calculate(input, prices, await FindCouponAsync(input.CouponCode))
        : null;
}
```

```csharp
private Quote Calculate(QuoteInput input, Dictionary<int, int> prices, Coupon? coupon)
{
    int subtotal = input.Items.Sum(item => prices[item.ProductId] * item.Quantity);
    Quote quote = PriceCalculator.Calculate(subtotal, coupon, DateOnly.FromDateTime(clock.GetLocalNow().DateTime));

    bool unknownCoupon = coupon is null && !string.IsNullOrWhiteSpace(input.CouponCode);
    return unknownCoupon ? quote with { CouponProblem = "Nincs ilyen kupon." } : quote;
}
```

A `Quote` (árajánlat) az összes részeredményt tartalmazza, ahogy a látványterv kérte:

```csharp
public record Quote(
    int Subtotal, int DiscountPercent, int Discount, int Shipping, int Total, int FreeShippingFrom, string? CouponProblem);
```

A rossz kupon nem hiba, hanem egy megjegyzés: a válasz `200`, az ár érvényes, csak a `CouponProblem` mondja meg, miért nincs kedvezmény.

A kliensnek egyetlen dolga van: újra megkérdezi az árat, valahányszor változik a kosár vagy a kupon. Erre való a `httpResource`. Eddig csak címet adtál neki, de teljes kérést is kaphat. A `checkout.ts`:

```ts
private readonly basket = computed(() => ({
  items: this.cart.items(),
  couponCode: this.couponCode(),
}));
```

```ts
protected readonly quoteResource = httpResource<Quote>(() =>
  this.cart.count() > 0 ? { url: '/api/quotes', method: 'POST', body: this.basket() } : undefined,
);
```

```ts
protected readonly quote = computed(() =>
  this.quoteResource.hasValue() ? this.quoteResource.value() : undefined,
);
```

A `quoteResource` a `basket` signalt olvassa. Amint beváltasz egy kupont, a `basket` változik, a kérés magától újra elindul. Az `undefined` azt jelenti: üres kosárral ne kérdezz.

> **Miért `POST`, ha semmit sem ment?**
>
> A `httpResource` olvasásra való, és ez a kérés olvas: hányszor küldöd el, mindegy. Azért `POST`, mert a kosár a kérés törzsében utazik, és `GET` kérésnek nincs törzse. A rendelés leadását viszont **soha** ne tedd `httpResource`-ba: az magától is újraindulhat, és akkor kétszer rendelnél.

![A Pénztár: a kedvezményt és a szállítást a szerver számolta](img/ch15-checkout.png)

A „15 000 Ft-tól ingyen szállítunk” szám is a szervertől jön (`freeShippingFrom`). Ha a sablonba írnánk, két helyen kellene átírni.

## 15.8. A rendelés: mindkét oldal dolgozik

Az űrlap szabályai a 9. fejezet szerint készülnek:

```ts
(path) => {
  required(path.customerName, { message: 'Add meg a neved.' });
  required(path.email, { message: 'Add meg az e-mail-címed.' });
  email(path.email, { message: 'Ez nem e-mail-cím.' });
  required(path.postalCode, { message: 'Add meg az irányítószámot.' });
  pattern(path.postalCode, /^[1-9][0-9]{3}$/, { message: 'Négy számjegy legyen.' });
  required(path.city, { message: 'Add meg a települést.' });
  required(path.address, { message: 'Add meg az utcát és a házszámot.' });
},
```

A szerveren ugyanezek a szabályok attribútumok, a `Dtos.cs`-ben:

```csharp
public class OrderInput : QuoteInput
{
    [Required(ErrorMessage = "Add meg a neved.")]
    public string CustomerName { get; set; } = "";

    [Required(ErrorMessage = "Add meg az e-mail-címed.")]
    [EmailAddress(ErrorMessage = "Ez nem e-mail-cím.")]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "Add meg az irányítószámot.")]
    [RegularExpression("[1-9][0-9]{3}", ErrorMessage = "Négy számjegy legyen.")]
    public string PostalCode { get; set; } = "";

    [Required(ErrorMessage = "Add meg a települést.")]
    public string City { get; set; } = "";

    [Required(ErrorMessage = "Add meg az utcát és a házszámot.")]
    public string Address { get; set; } = "";

    /// <summary>Az összeg, amelyet a vevő a megrendeléskor látott.</summary>
    public int ExpectedTotal { get; set; }
}
```

Az `[ApiController]` miatt hibás adattal a metódusod meg sem hívódik, a válasz `400`, mezőnként egy üzenettel. (Az örökölt `QuoteInput`-ban a kosár van: legalább egy tétel, tételenként 1 és 10 közötti darabszámmal.)

Az `ExpectedTotal` elsőre ellentmond a 15.2. résznek: mégis küldünk összeget? Igen, de nem azért, hogy a szerver elhiggye. A kliens ezzel azt mondja: „a vevő **ezt** látta, amikor rányomott a gombra”. Ha közben drágult a bögre vagy lejárt a kupon, a két összeg eltér, és a szerver rákérdez, ahelyett hogy mást számlázna.

A rendelés lelke az `OrderService.PlaceAsync`. Az elején ellenőrzi az összeget:

```csharp
Quote quote = Calculate(input, prices, coupon);
```

```csharp
if (quote.Total != input.ExpectedTotal)
{
    return new OrderResult(null, "Közben változott az ár. Nézd át az új összeget, és rendeld meg újra.");
}
```

Utána jön a készlet:

```csharp
foreach (CartItemInput item in input.Items)
{
    int changedRows = await context.Products
        .Where(product => product.Id == item.ProductId && product.Stock >= item.Quantity)
        .ExecuteUpdateAsync(set => set.SetProperty(
            product => product.Stock, product => product.Stock - item.Quantity));

    if (changedRows == 0)
    {
        Product product = await context.Products.AsNoTracking().SingleAsync(p => p.Id == item.ProductId);
        return new OrderResult(null, product.Stock == 0
            ? $"Közben elfogyott: {product.Name}."
            : $"Ebből már csak {product.Stock} db van: {product.Name}.");
    }
}
```

Miért nem két lépés, egy lekérdezés és egy `if (product.Stock >= item.Quantity)`? Mert a kettő **között** másik vevő kérése is lefuthat. Mindketten látják az utolsó macskás bögrét, és mindketten megveszik. Az `ExecuteUpdateAsync` egyetlen SQL-utasítás: ellenőriz és csökkent, közben senki nem fér hozzá.

```sql
UPDATE Products SET Stock = Stock - 1 WHERE Id = 6 AND Stock >= 1
```

Ha nulla sort módosított, elfogyott. Az egész egy tranzakcióban fut (a metódus elején `BeginTransactionAsync`, a végén `CommitAsync`). Ha a kosár második bögréje elfogyott, a `return` a `CommitAsync` előtt kilép, és az első bögre készlete is visszaáll.

> **Nem elég ehhez maga a tranzakció?**
>
> SQLite-on elég lenne: az EF Core tranzakciója ott sorba állítja a vevőket, a második csak az első után kezdhet. MySQL-en és MariaDB-n nem. Ott két tranzakció egyszerre is olvashatja ugyanazt a készletet, mindkettő egyet lát, és a végén mínusz egy marad (MariaDB-n kipróbálva). Az egyetlen utasításból álló változat mindegyik adatbázisban jó, ezért ezt érdemes megszokni.

A controller a hibából `409`-et csinál:

```csharp
[HttpPost("orders")]
public async Task<ActionResult<OrderDto>> Place(OrderInput input)
{
    OrderResult result = await service.PlaceAsync(input);
    return result.Order is null
        ? Problem(title: result.Problem, statusCode: 409)
        : CreatedAtAction(nameof(GetOne), new { code = result.Order.Code }, await FindAsync(result.Order.Code));
}
```

A kliens elküldi a rendelést, és elutasításkor mindent újratölt, hogy a vevő a friss készletet és árat lássa. A `checkout.ts` `action` függvénye:

```ts
action: async (submitted) => {
  this.message.set(null);

  try {
    const order = await firstValueFrom(
      this.http.post<Order>('/api/orders', {
        ...this.basket(),
        ...this.customer(),
        expectedTotal: this.quote()?.total,
      }),
    );
    await this.router.navigate(['/orders', order.code]);
    this.cart.clear();
    this.store.reload();
    return undefined;
  } catch (error) {
    this.message.set(describeError(error));
    if (isRejected(error)) {
      this.quoteResource.reload();
      this.store.reload();
    }

    return FIELDS.flatMap((field) => {
      const message = fieldError(error, field);
      return message === undefined
        ? []
        : [{ kind: 'server', message, fieldTree: submitted[field] }];
    });
  }
},
```

**Próbáld ki.** A macskafüles bögréből egy van. Nyisd meg a boltot egy normál és egy inkognitóablakban, tedd a bögrét mindkettőben a kosárba, menj el a pénztárig, és rendeld meg mindkettőben.

![A második vevőt a szerver elutasítja: közben elfogyott](img/ch15-sold-out.png)

Mindkét böngésző jóhiszemű volt, mindkettő engedte a kosárba tenni. Dönteni csak az tudott, aki mindkettőjüket látja.

**És ha valaki csalni próbál?** Írd a böngésző konzoljába:

```js
const response = await fetch('/api/orders', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    items: [{ productId: 7, quantity: 1, price: 1 }],
    expectedTotal: 1,
    customerName: 'Ügyes Ubul', email: 'ubul@example.com',
    postalCode: '3100', city: 'Salgótarján', address: 'Forrás út 4.',
  }),
});
await response.json();
```

A `price: 1` nyomtalanul eltűnik, mert a szerveren nincs ilyen mező. Az `expectedTotal: 1` pedig nem egyezik: `409`, „Közben változott az ár.”

> **A rendelés oldala bárkinek megnyílik?**
>
> A Bögreboltban nincs belépés, ezért a visszaigazolást az láthatja, aki ismeri a címét. Két védelem van rajta. Az azonosító nem sorszám, hanem nyolc véletlen jel, így a szomszéd rendelését nem lehet eggyel nagyobb számmal kitalálni. A válasz pedig nem tartalmazza a nevet és a címet, csak a bögréket és az összeget. Valódi boltban belépés is kellene: [12. fejezet](12-login.md).

> **Miért ilyen hosszú a gomb felirata?**
>
> Magyarországon jogszabály írja elő, hogy a megrendelő gombon legyen ott a fizetési kötelezettség ([45/2014. (II. 26.) Korm. rendelet](https://njt.jog.gov.hu/jogszabaly/2014-45-20-22), 15. §). Egy valódi webshopnak ezen kívül is sok a jogi feladata: tájékoztatás, elállás, adatkezelés, számla. A Bögrebolt gyakorlófeladat, ne nyisd meg vele a boltodat.

## 15.9. Kiadás

Jobb gomb a `MugShop.Server` projekten, **Publish…**, a cél **Folder**. Ugyanez parancssorból, a megoldás mappájában:

```text
dotnet publish MugShop.Server -c Release -o publish
```

Itt fizet vissza a sablon. A 13.4. részben az `outputPath`-szal kellett az Angular kimenetét a szerverhez irányítani. Itt a szerverprojekt hivatkozik az Angular-projektre, ezért a `publish` magától lefuttatja az `ng build`-et, és az eredményt a `wwwroot` mappába teszi. Egyetlen program lett az egészből:

```text
cd publish
dotnet MugShop.Server.dll
```

A bolt a `http://localhost:5000` címen nyílik meg.

Közben megjelenik egy figyelmeztetés: `bundle initial exceeded maximum budget`. A sablon 500 kB-ban szabta meg a letöltendő fájlok méretét, a Bootstrappel együtt ez nagyjából 600 kB, tömörítve 123 kB. Nem hiba; a határ az `angular.json` `"budgets"` részében írható át.

Nincs külön Angular-szerver, nincs proxy: az oldal és az API ugyanazon a címen van, a `/cart` frissítése is működik. A `Program.cs` végén ez a két sor gondoskodik róla:

```csharp
app.MapFallback("/api/{**path}", () => Results.Problem(statusCode: 404));
app.MapFallbackToFile("/index.html");
```

A második a sablonból való, az elsőt mi tettük elé. Nélküle egy elgépelt `/api/product` címre az Angular `index.html`-je menne vissza, `200`-as kóddal, és nehéz lenne rájönni, mi a baj.

> **Hova lett az adatbázis?**
>
> A `shop.db` abban a mappában jön létre, **ahonnan** a programot indítod. A `publish` mappában tehát új, üres rendelésekkel. Éles helyen az útvonalát az `appsettings.Production.json`-ban add meg, a `publish` mappán kívül. Így egy új kiadás előtt a mappa nyugodtan kiüríthető, a rendelések nem vesznek el.

## Ellenőrizd

| Mit csinálsz? | Mi az elvárt eredmény? |
|---|---|
| A keresőbe `zománc`, majd **Drágák elöl**. | Két bögre, a pöttyös van elöl. A **Network** fülön nincs új kérés. |
| Két pöttyös és egy fedeles bögre a kosárba, frissítés. | A kosár megmaradt, a részösszeg 13 970 Ft. |
| A pénztárnál `tea10`, **Beváltom**. | Kedvezmény 1397 Ft, fizetendő 14 063 Ft. |
| `nyar20`, **Beváltom**. | „Ez a kupon már lejárt.”, a teljes ár látszik. |
| Üres kosárral megnyitod a `/checkout` címet. | A Kosár oldalra kerülsz. |
| Megrendeled, majd az új oldalon frissítesz. | A rendelés továbbra is látszik, a kosár üres. |
| Leállítod a szervert, és frissíted a listát. | „A bolt most nem érhető el”, és egy **Újra** gomb. |

## Összefoglalás

- Előbb rajzolj: az oldaltérképből útvonalak és végpontok, a drótvázból komponensek, az ERD-ből osztályok lesznek.
- A böngészőé az, ami csak a látványt vagy a saját kosarat érinti. A szerveré az, ami pénz, titok vagy közös.
- A kliens azt küldi el, **mit** szeretne a vevő, és nem azt, hogy az **mennyibe kerül**.
- Ha a böngésző már számolt valamit, a szerver ne elhiggye, hanem összehasonlítsa a sajátjával.
- Készletet egyetlen utasítással ellenőrizz és csökkents, tranzakcióban.

**Döntsd el:** böngésző, szerver vagy mindkettő?

1. „Még 1030 Ft, és ingyen szállítunk” felirat a pénztárnál
2. egy vevő egy kupont csak egyszer használhat
3. kedvencek megjelölése szívecskével, belépés nélkül
4. a megjegyzés rovat legfeljebb 200 betű
5. a rendelés összege euróban is látszódjon, tájékoztatásul

**Gyakorló feladatok**

1. Írd ki az 1. pont feliratát. Melyik adat jön a szervertől, és mit számolsz ki a kliensen?
2. A vevő választhasson: házhoz szállítás vagy átvétel az üzletben, díj nélkül. Kezdd az ERD-vel, és csak utána írj kódot. Átvételnél a címmezők szabályai se számítsanak: erre való a [`hidden`](https://angular.dev/guide/forms/signals/form-logic).
3. A kupon legyen egyszer használható: egy e-mail-címmel másodszor ne adjon kedvezményt. Hol a helye az ellenőrzésnek, és mi legyen a válasz?
4. A rendelést egy órán belül le lehessen mondani, `DELETE /api/orders/{code}` kéréssel. Mi történjen a készlettel? Mi a válasz egy óra után?

**Megoldás a „Döntsd el” részhez:** 1. böngésző: a határ és az összeg már ott van, de a határt a szerver küldi. 2. szerver: a többi rendelést csak ő látja. 3. böngésző. 4. mindkettő. 5. böngésző, amíg csak tájékoztat; az árfolyamot a szerver adja.

**Továbbolvasás:** [Reactive data fetching with httpResource](https://angular.dev/guide/http/http-resource) (angular.dev), [ExecuteUpdate and ExecuteDelete](https://learn.microsoft.com/en-us/ef/core/saving/execute-insert-update-delete) (Microsoft Learn), [Using Transactions](https://learn.microsoft.com/en-us/ef/core/saving/transactions) (Microsoft Learn)
