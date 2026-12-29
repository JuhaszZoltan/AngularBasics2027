namespace MugShop.Server.Models;

public class Order
{
    public int Id { get; set; }
    // Ez kerül a linkbe. Az Id sorszám, abból a szomszéd rendelés kitalálható volna.
    public string Code { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }

    public string CustomerName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PostalCode { get; set; } = "";
    public string City { get; set; } = "";
    public string Address { get; set; } = "";

    // A rendeléskori összegek. Ha holnap drágul a bögre, a régi rendelés nem változhat.
    public int Subtotal { get; set; }
    public int Discount { get; set; }
    public int Shipping { get; set; }

    public int? CouponId { get; set; }
    public Coupon? Coupon { get; set; }

    public List<OrderItem> Items { get; set; } = [];
}

public class OrderItem
{
    public int Id { get; set; }
    public int Quantity { get; set; }
    // Az akkori egységár, nem a termék mostani ára.
    public int UnitPrice { get; set; }

    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
}
