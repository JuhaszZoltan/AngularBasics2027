using ShareShedApi.Models;

namespace ShareShedApi;

/// <summary>
/// A tárgyak a memóriában. Valódi alkalmazásban adatbázis van a helyén.
/// </summary>
public class ItemStore
{
    private const int LoanDays = 14;

    private readonly Lock gate = new();
    private readonly List<Item> items =
    [
        new() { Id = 1, Name = "Ütvefúró", Category = ItemCategory.Tool, Deposit = 8000,
            Description = "Öt fúrószárral és oldalfogantyúval. A védőszemüveget hozd magaddal." },
        new() { Id = 2, Name = "Kihúzható létra", Category = ItemCategory.Tool, Deposit = 6000,
            Description = "Három részes alumíniumlétra, kihúzva hat méter.",
            BorrowedUntil = DateTime.UtcNow.AddDays(11) },
        new() { Id = 3, Name = "Gofrisütő", Category = ItemCategory.Kitchen, Deposit = 3000,
            Description = "Szív alakú gofrikat süt. Használat után csak nedves ruhával töröld át." },
        new() { Id = 4, Name = "Óriásfazék (30 literes)", Category = ItemCategory.Kitchen, Deposit = 2500,
            Description = "Fedővel és merőkanállal. Gulyáshoz, lekvárhoz, forró teához." },
        new() { Id = 5, Name = "Négyszemélyes sátor", Category = ItemCategory.Leisure, Deposit = 12000,
            Description = "Két hálófülke, közte előtér. A cövekek külön zsákban vannak.",
            BorrowedUntil = DateTime.UtcNow.AddDays(7) },
        new() { Id = 6, Name = "Szánkó", Category = ItemCategory.Leisure, Deposit = 2000,
            Description = "Kétszemélyes faszánkó, új kötéllel. Ha esik a hó, gyorsan elkel." },
        new() { Id = 7, Name = "Projektor vászonnal", Category = ItemCategory.Party, Deposit = 15000,
            Description = "Full HD projektor, két méter széles vászonnal. HDMI-kábel jár hozzá." },
        new() { Id = 8, Name = "Mosható poharak (50 db)", Category = ItemCategory.Party, Deposit = 1500,
            Description = "Félliteres, újrahasználható poharak ládában. Elmosva hozd vissza őket." },
    ];
    private int nextId = 9;

    public IReadOnlyList<Item> GetAll(ItemCategory? category)
    {
        lock (gate)
        {
            return items.Where(item => category is null || item.Category == category).ToList();
        }
    }

    public Item? Find(int id)
    {
        lock (gate)
        {
            return items.Find(item => item.Id == id);
        }
    }

    /// <summary>Felveszi a tárgyat. Ha a név foglalt, null az eredmény.</summary>
    public Item? Add(ItemInput input)
    {
        lock (gate)
        {
            string name = input.Name.Trim();
            if (IsNameTaken(name, ownId: null))
            {
                return null;
            }

            Item item = new()
            {
                Id = nextId++,
                Name = name,
                Description = input.Description.Trim(),
                Category = input.Category,
                Deposit = input.Deposit,
            };
            items.Add(item);
            return item;
        }
    }

    /// <summary>Átírja a tárgy adatait. Hamis, ha a név foglalt.</summary>
    public bool TryUpdate(Item item, ItemInput input)
    {
        lock (gate)
        {
            string name = input.Name.Trim();
            if (IsNameTaken(name, item.Id))
            {
                return false;
            }

            item.Name = name;
            item.Description = input.Description.Trim();
            item.Category = input.Category;
            item.Deposit = input.Deposit;
            return true;
        }
    }

    /// <summary>Kölcsönadja a tárgyat. Hamis, ha már kölcsön van adva.</summary>
    public bool TryBorrow(Item item)
    {
        lock (gate)
        {
            if (item.BorrowedUntil is not null)
            {
                return false;
            }

            item.BorrowedUntil = DateTime.UtcNow.AddDays(LoanDays);
            return true;
        }
    }

    public void GiveBack(Item item)
    {
        lock (gate)
        {
            item.BorrowedUntil = null;
        }
    }

    /// <summary>Törli a tárgyat. Hamis, ha kölcsön van adva.</summary>
    public bool TryRemove(Item item)
    {
        lock (gate)
        {
            return item.BorrowedUntil is null && items.Remove(item);
        }
    }

    private bool IsNameTaken(string name, int? ownId) => items.Exists(item =>
        item.Id != ownId && item.Name.Equals(name, StringComparison.CurrentCultureIgnoreCase));
}
