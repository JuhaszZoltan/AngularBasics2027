using Microsoft.EntityFrameworkCore;
using MugShop.Server.Data;
using MugShop.Server.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();

builder.Services.AddDbContext<ShopContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Shop")));
builder.Services.AddScoped<OrderService>();
// Az óra is szolgáltatás: a tesztben másik adható helyette.
builder.Services.AddSingleton(TimeProvider.System);
// Az automatikus hibaválaszok címe magyarul.
builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
{
    context.ProblemDetails.Title = context.ProblemDetails switch
    {
        HttpValidationProblemDetails => "Hibás adatok.",
        { Status: 404 } => "Nem található.",
        _ => context.ProblemDetails.Title,
    };
});

var app = builder.Build();

// Első indításkor létrejön az adatbázis a mintaadatokkal. Éles projektben ennek a helyén migráció
// áll.
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<ShopContext>().Database.EnsureCreated();
}

app.UseDefaultFiles();
app.MapStaticAssets();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

// Ismeretlen API-címre 404 jár, nem az Angular kezdőlapja.
app.MapFallback("/api/{**path}", () => Results.Problem(statusCode: 404));
// Minden más címet az Angular routere kezel.
app.MapFallbackToFile("/index.html");

app.Run();
