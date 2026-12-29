using MugShop.Server.Models;
using MugShop.Server.Services;

namespace MugShop.Tests;

public class PriceCalculatorTests
{
    private static readonly DateOnly Today = new(2027, 1, 15);

    // Saját kupon, hogy a teszt ne függjön a bolt aktuális ajánlatától.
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

    // A határ két oldala és maga a határ: a >= és a > közti különbség csak így derül ki.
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

    // 16 000 Ft ingyen szállítást érne, de a kupon után csak 14 400 marad.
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

    // Az utolsó nap még beleszámít, a következő teszt a rákövetkező napot nézi.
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
