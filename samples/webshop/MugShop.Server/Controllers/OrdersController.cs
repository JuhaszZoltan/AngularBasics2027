using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MugShop.Server.Data;
using MugShop.Server.Models;
using MugShop.Server.Services;

namespace MugShop.Server.Controllers;

[ApiController]
[Route("api")]
public class OrdersController(ShopContext context, OrderService service) : ControllerBase
{
    // Csak számol, nem ment semmit. Azért POST, mert a kosár a kérés törzsében érkezik.
    [HttpPost("quotes")]
    public async Task<ActionResult<Quote>> GetQuote(QuoteInput input)
    {
        Quote? quote = await service.GetQuoteAsync(input);
        return quote is null
            ? Problem(title: "A kosárban olyan bögre van, amelyet már nem árulunk.", statusCode: 409)
            : quote;
    }

    // 201 és az új rendelés címe, vagy 409 és az elutasítás oka.
    [HttpPost("orders")]
    public async Task<ActionResult<OrderDto>> Place(OrderInput input)
    {
        OrderResult result = await service.PlaceAsync(input);
        return result.Order is null
            ? Problem(title: result.Problem, statusCode: 409)
            : CreatedAtAction(nameof(GetOne), new { code = result.Order.Code }, await FindAsync(result.Order.Code));
    }

    [HttpGet("orders/{code}")]
    public async Task<ActionResult<OrderDto>> GetOne(string code)
    {
        OrderDto? order = await FindAsync(code);
        return order is null ? NotFound() : order;
    }

    // A nevet és a címet szándékosan nem adja vissza: a linket bárki megnyithatja, akihez eljut.
    private Task<OrderDto?> FindAsync(string code) => context.Orders
        .Where(order => order.Code == code)
        .Select(order => new OrderDto(
            order.Code,
            order.CreatedAt,
            order.Items.Select(item => new OrderItemDto(item.Product.Name, item.Quantity, item.UnitPrice)).ToList(),
            order.Discount,
            order.Shipping,
            order.Subtotal - order.Discount + order.Shipping))
        .SingleOrDefaultAsync();
}
