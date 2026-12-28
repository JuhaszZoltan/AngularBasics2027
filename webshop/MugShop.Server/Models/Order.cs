namespace MugShop.Server.Models;

public class Order
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }

    public string CustomerName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PostalCode { get; set; } = "";
    public string City { get; set; } = "";
    public string Address { get; set; } = "";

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
    public int UnitPrice { get; set; }

    public int OrderId { get; set; }
    public Order Order { get; set; } = null!;

    public int ProductId { get; set; }
    public Product Product { get; set; } = null!;
}
