namespace MugShop.Server.Models;

public class Coupon
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public int Percent { get; set; }
    public int MinSubtotal { get; set; }
    // Az utolsó nap, amikor még használható.
    public DateOnly ValidUntil { get; set; }
}
