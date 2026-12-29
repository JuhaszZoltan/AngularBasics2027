using System.Security.Cryptography;
using Microsoft.EntityFrameworkCore;
using MugShop.Server.Data;
using MugShop.Server.Models;

namespace MugShop.Server.Services;

/// <summary>A rendelés vagy a hiba oka. A kettő közül mindig pontosan az egyik van megadva.</summary>
public record OrderResult(Order? Order, string? Problem);

public class OrderService(ShopContext context, TimeProvider clock)
{
    /// <summary>Kiszámolja az árat az adatbázisban lévő árakból. Ha valamelyik termék nem létezik, null.</summary>
    public async Task<Quote?> GetQuoteAsync(QuoteInput input)
    {
        Dictionary<int, int> prices = await GetPricesAsync(input);
        return input.Items.All(item => prices.ContainsKey(item.ProductId))
            ? Calculate(input, prices, await FindCouponAsync(input.CouponCode))
            : null;
    }

    public async Task<OrderResult> PlaceAsync(OrderInput input)
    {
        // Vagy minden megtörténik, vagy semmi: ha a második bögre elfogyott, az első készlete is
        // visszaáll.
        await using var transaction = await context.Database.BeginTransactionAsync();

        Dictionary<int, int> prices = await GetPricesAsync(input);
        if (!input.Items.All(item => prices.ContainsKey(item.ProductId)))
        {
            return new OrderResult(null, "A kosárban olyan bögre van, amelyet már nem árulunk.");
        }

        Coupon? coupon = await FindCouponAsync(input.CouponCode);
        Quote quote = Calculate(input, prices, coupon);
        // A vevő azt fizeti, amit látott. Ha közben más lett az összeg, újra rá kell bólintania.
        if (quote.Total != input.ExpectedTotal)
        {
            return new OrderResult(null, "Közben változott az ár. Nézd át az új összeget, és rendeld meg újra.");
        }

        foreach (CartItemInput item in input.Items)
        {
            // Az ellenőrzés és a levonás egyetlen SQL-utasítás: két vevő nem viheti el ugyanazt a
            // bögrét.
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

        Order order = new()
        {
            Code = CreateCode(),
            CreatedAt = clock.GetUtcNow(),
            CustomerName = input.CustomerName.Trim(),
            Email = input.Email.Trim(),
            PostalCode = input.PostalCode,
            City = input.City.Trim(),
            Address = input.Address.Trim(),
            Subtotal = quote.Subtotal,
            Discount = quote.Discount,
            Shipping = quote.Shipping,
            CouponId = quote.Discount > 0 ? coupon?.Id : null,
            Items = input.Items
                .Select(item => new OrderItem
                {
                    ProductId = item.ProductId,
                    Quantity = item.Quantity,
                    // Az ár az adatbázisból jön, a kérésben nincs is ár.
                    UnitPrice = prices[item.ProductId],
                })
                .ToList(),
        };
        context.Orders.Add(order);

        await context.SaveChangesAsync();
        await transaction.CommitAsync();
        return new OrderResult(order, null);
    }

    private Task<Dictionary<int, int>> GetPricesAsync(QuoteInput input)
    {
        List<int> ids = input.Items.Select(item => item.ProductId).ToList();
        return context.Products
            .Where(product => ids.Contains(product.Id))
            .ToDictionaryAsync(product => product.Id, product => product.Price);
    }

    private async Task<Coupon?> FindCouponAsync(string? code)
    {
        string normalized = code?.Trim().ToUpperInvariant() ?? "";
        return await context.Coupons.SingleOrDefaultAsync(coupon => coupon.Code == normalized);
    }

    private Quote Calculate(QuoteInput input, Dictionary<int, int> prices, Coupon? coupon)
    {
        int subtotal = input.Items.Sum(item => prices[item.ProductId] * item.Quantity);
        Quote quote = PriceCalculator.Calculate(subtotal, coupon, DateOnly.FromDateTime(clock.GetLocalNow().DateTime));

        bool unknownCoupon = coupon is null && !string.IsNullOrWhiteSpace(input.CouponCode);
        return unknownCoupon ? quote with { CouponProblem = "Nincs ilyen kupon." } : quote;
    }

    // Félreolvasható jelek (0 és O, 1 és I) nélkül, véletlenszerűen: a következő rendelés azonosítója nem kitalálható.
    private static string CreateCode()
    {
        string code = RandomNumberGenerator.GetString("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", 8);
        return $"{code[..4]}-{code[4..]}";
    }
}
