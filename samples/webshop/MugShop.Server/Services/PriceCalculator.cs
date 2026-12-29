using MugShop.Server.Models;

namespace MugShop.Server.Services;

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
        // A ténylegesen fizetett összeg számít, nem a kedvezmény előtti.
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
