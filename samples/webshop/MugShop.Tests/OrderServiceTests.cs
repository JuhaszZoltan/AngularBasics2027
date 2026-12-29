using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using MugShop.Server.Data;
using MugShop.Server.Models;
using MugShop.Server.Services;

namespace MugShop.Tests;

public sealed class OrderServiceTests : IDisposable
{
    private const int CatMugId = 6; // 4590 Ft, egyetlen darab van belőle

    private readonly SqliteConnection connection = new("Data Source=:memory:");
    private readonly ShopContext context;
    private readonly OrderService service;

    public OrderServiceTests()
    {
        // A memóriában lévő adatbázis addig él, amíg a kapcsolat nyitva van.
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

    private static OrderInput CreateOrder(int productId, int quantity, int expectedTotal) => new()
    {
        Items = [new CartItemInput { ProductId = productId, Quantity = quantity }],
        ExpectedTotal = expectedTotal,
        CustomerName = "Teás Teri",
        Email = "teri@example.com",
        PostalCode = "3100",
        City = "Salgótarján",
        Address = "Forrás út 4.",
    };

    private Task<int> GetStockAsync(int productId) =>
        context.Products.Where(product => product.Id == productId).Select(product => product.Stock).SingleAsync();

    [Fact]
    public async Task PlaceAsync_WhenInStock_SavesOrderAndDecreasesStock()
    {
        OrderResult result = await service.PlaceAsync(CreateOrder(CatMugId, 1, expectedTotal: 6080));

        Assert.Null(result.Problem);
        Assert.Equal(4590, Assert.Single(result.Order!.Items).UnitPrice);
        Assert.Equal(0, await GetStockAsync(CatMugId));
    }

    [Fact]
    public async Task PlaceAsync_WhenSoldOut_RejectsSecondOrder()
    {
        await service.PlaceAsync(CreateOrder(CatMugId, 1, expectedTotal: 6080));

        OrderResult second = await service.PlaceAsync(CreateOrder(CatMugId, 1, expectedTotal: 6080));

        Assert.Equal("Közben elfogyott: Macskafüles bögre.", second.Problem);
        Assert.Equal(1, await context.Orders.CountAsync());
    }

    // A tranzakciót vizsgálja: a hibás rendelés az első bögréből sem vonhat le.
    [Fact]
    public async Task PlaceAsync_WhenSecondItemIsMissing_KeepsStockOfFirst()
    {
        OrderInput order = CreateOrder(1, 2, expectedTotal: 3490 * 2 + 4590 * 2);
        order.Items.Add(new CartItemInput { ProductId = CatMugId, Quantity = 2 });

        OrderResult result = await service.PlaceAsync(order);

        Assert.Null(result.Order);
        Assert.Equal(12, await GetStockAsync(1));
    }

    [Fact]
    public async Task PlaceAsync_WhenTotalIsTampered_RejectsOrder()
    {
        OrderResult result = await service.PlaceAsync(CreateOrder(CatMugId, 1, expectedTotal: 1));

        Assert.StartsWith("Közben változott az ár.", result.Problem);
        Assert.Equal(1, await GetStockAsync(CatMugId));
    }

    [Fact]
    public async Task GetQuoteAsync_UnknownCoupon_ReportsProblem()
    {
        QuoteInput input = new() { Items = [new() { ProductId = 1, Quantity = 1 }], CouponCode = "INGYEN" };

        Quote? quote = await service.GetQuoteAsync(input);

        Assert.Equal("Nincs ilyen kupon.", quote!.CouponProblem);
    }
}
