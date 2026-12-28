using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using ShareShedApi.Models;

namespace ShareShedApi.Controllers;

[ApiController]
[Route("api/items")]
public class ItemsController(ItemStore store) : ControllerBase
{
    [HttpGet]
    public IReadOnlyList<Item> GetAll(ItemCategory? category) => store.GetAll(category);

    [HttpGet("{id:int}")]
    public ActionResult<Item> GetOne(int id) => store.Find(id) is Item item ? item : NotFound();

    [HttpPost]
    [Authorize(Roles = LoginController.CaretakerRole)]
    public ActionResult<Item> Add(ItemInput input)
    {
        Item? item = store.Add(input);
        return item is null
            ? NameTaken()
            : CreatedAtAction(nameof(GetOne), new { id = item.Id }, item);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = LoginController.CaretakerRole)]
    public ActionResult<Item> Update(int id, ItemInput input)
    {
        if (store.Find(id) is not Item item)
        {
            return NotFound();
        }

        return store.TryUpdate(item, input) ? item : NameTaken();
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = LoginController.CaretakerRole)]
    public IActionResult Remove(int id)
    {
        if (store.Find(id) is not Item item)
        {
            return NotFound();
        }

        return store.TryRemove(item)
            ? NoContent()
            : Problem(title: "Kölcsönadott tárgyat nem lehet törölni.", statusCode: 409);
    }

    [HttpPost("{id:int}/loan")]
    public ActionResult<Item> Borrow(int id)
    {
        if (store.Find(id) is not Item item)
        {
            return NotFound();
        }

        return store.TryBorrow(item)
            ? item
            : Problem(title: "Ezt a tárgyat közben más elvitte.", statusCode: 409);
    }

    [HttpDelete("{id:int}/loan")]
    public ActionResult<Item> GiveBack(int id)
    {
        if (store.Find(id) is not Item item)
        {
            return NotFound();
        }

        store.GiveBack(item);
        return item;
    }

    private ActionResult NameTaken()
    {
        ModelState.AddModelError(nameof(ItemInput.Name), "Ilyen nevű tárgy már van a kamrában.");
        return ValidationProblem();
    }
}
