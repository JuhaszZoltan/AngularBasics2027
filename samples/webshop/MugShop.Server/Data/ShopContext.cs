using Microsoft.EntityFrameworkCore;
using MugShop.Server.Models;

namespace MugShop.Server.Data;

public class ShopContext(DbContextOptions<ShopContext> options) : DbContext(options)
{
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Coupon> Coupons => Set<Coupon>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // Egyedi indexek: ezeket akkor is az adatbázis tartja be, ha a kódban hiba van.
        modelBuilder.Entity<Category>().HasIndex(category => category.Name).IsUnique();
        modelBuilder.Entity<Coupon>().HasIndex(coupon => coupon.Code).IsUnique();
        modelBuilder.Entity<Order>().HasIndex(order => order.Code).IsUnique();

        // Mintaadat, az EnsureCreated tölti be.
        modelBuilder.Entity<Category>().HasData(
            new Category { Id = 1, Name = "Zománc" },
            new Category { Id = 2, Name = "Kerámia" },
            new Category { Id = 3, Name = "Utazó" });

        modelBuilder.Entity<Product>().HasData(
            new Product { Id = 1, Name = "Pöttyös zománcbögre", CategoryId = 1, Price = 3490, Stock = 12, Volume = "3,5 dl", Image = "dotted.svg",
                Description = "Piros zománc, fehér pöttyökkel. Tábortűzre is tehető." },
            new Product { Id = 2, Name = "Kék peremű zománcbögre", CategoryId = 1, Price = 3290, Stock = 7, Volume = "3 dl", Image = "blue-rim.svg",
                Description = "Mint a nagymama konyhájában: fehér, kék peremmel." },
            new Product { Id = 3, Name = "Virágos kerámiabögre", CategoryId = 2, Price = 4190, Stock = 5, Volume = "3 dl", Image = "flower.svg",
                Description = "Kézzel festett virágok, minden darab kicsit más." },
            new Product { Id = 4, Name = "Csíkos kerámiabögre", CategoryId = 2, Price = 3990, Stock = 9, Volume = "3,2 dl", Image = "striped.svg",
                Description = "Vastag falú, sokáig melegen tartja a teát." },
            new Product { Id = 5, Name = "Hétfő reggeli óriásbögre", CategoryId = 2, Price = 4990, Stock = 3, Volume = "7 dl", Image = "giant.svg",
                Description = "Hét deci. Hétfőn ennyi kell." },
            new Product { Id = 6, Name = "Macskafüles bögre", CategoryId = 2, Price = 4590, Stock = 1, Volume = "3 dl", Image = "cat.svg",
                Description = "Két füle felül van, a harmadik oldalt." },
            new Product { Id = 7, Name = "Fedeles utazóbögre", CategoryId = 3, Price = 6990, Stock = 8, Volume = "4,5 dl", Image = "travel.svg",
                Description = "Csavaros fedéllel, a táskában sem folyik ki." },
            new Product { Id = 8, Name = "Összecsukható túrabögre", CategoryId = 3, Price = 4290, Stock = 0, Volume = "2,5 dl", Image = "folding.svg",
                Description = "Laposra nyomva elfér egy zsebben." });

        modelBuilder.Entity<Coupon>().HasData(
            new Coupon { Id = 1, Code = "TEA10", Percent = 10, MinSubtotal = 8000, ValidUntil = new DateOnly(2099, 12, 31) },
            new Coupon { Id = 2, Code = "NYAR20", Percent = 20, MinSubtotal = 0, ValidUntil = new DateOnly(2026, 8, 31) });
    }
}
