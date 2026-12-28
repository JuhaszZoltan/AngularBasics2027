namespace ShareShedApi.Models;

public enum ItemCategory
{
    Tool,
    Kitchen,
    Leisure,
    Party,
}

public class Item
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public ItemCategory Category { get; set; }
    public int Deposit { get; set; }
    public DateTime? BorrowedUntil { get; set; }
}
