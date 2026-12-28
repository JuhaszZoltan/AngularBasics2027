using System.ComponentModel.DataAnnotations;

namespace MugShop.Server.Models;

public record ProductDto(
    int Id, string Name, string Description, string Volume, string Category, int Price, int Stock, string Image);

public record Quote(
    int Subtotal, int DiscountPercent, int Discount, int Shipping, int Total, int FreeShippingFrom, string? CouponProblem);

public record OrderItemDto(string Name, int Quantity, int UnitPrice);

public record OrderDto(
    string Code, DateTimeOffset CreatedAt, IReadOnlyList<OrderItemDto> Items, int Discount, int Shipping, int Total);

/// <summary>Azért struct, mert így a lista eleme nem lehet null.</summary>
public readonly record struct CartItemInput
{
    public int ProductId { get; init; }

    [Range(1, 10, ErrorMessage = "Egy bögréből 1 és 10 közötti darabot kérhetsz.")]
    public int Quantity { get; init; }
}

public class QuoteInput
{
    [MinLength(1, ErrorMessage = "Üres a kosár.")]
    public List<CartItemInput> Items { get; set; } = [];

    public string? CouponCode { get; set; }
}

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
