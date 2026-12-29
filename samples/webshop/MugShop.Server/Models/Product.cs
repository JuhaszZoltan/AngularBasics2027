namespace MugShop.Server.Models;

public class Product
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string Volume { get; set; } = "";
    // Egész forint, ezért int. Törtrészes pénznemnél decimal kellene.
    public int Price { get; set; }
    public int Stock { get; set; }
    public string Image { get; set; } = "";

    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;
}
