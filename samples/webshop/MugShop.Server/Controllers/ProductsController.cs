using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MugShop.Server.Data;
using MugShop.Server.Models;

namespace MugShop.Server.Controllers;

[ApiController]
[Route("api/products")]
public class ProductsController(ShopContext context) : ControllerBase
{
    [HttpGet]
    public Task<List<ProductDto>> GetAll() => ToDtos(context.Products).ToListAsync();

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> GetOne(int id)
    {
        ProductDto? product = await ToDtos(context.Products.Where(product => product.Id == id)).SingleOrDefaultAsync();
        return product is null ? NotFound() : product;
    }

    // Mindkét végpont ugyanazt az alakot adja. A szűrés a hívónál, a vetítés előtt van: utána az EF
    // már nem tudná SQL-re fordítani.
    private static IQueryable<ProductDto> ToDtos(IQueryable<Product> products) =>
        products.Select(product => new ProductDto(
            product.Id, product.Name, product.Description, product.Volume,
            product.Category.Name, product.Price, product.Stock, product.Image));
}
