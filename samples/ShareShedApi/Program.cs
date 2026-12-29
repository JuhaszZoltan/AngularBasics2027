using Microsoft.AspNetCore.Authentication.BearerToken;
using ShareShedApi;
using System.Text.Json;
using System.Text.Json.Serialization;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

// Egyetlen példány az egész alkalmazásnak: ez őrzi a tárgyakat.
builder.Services.AddSingleton<ItemStore>();
builder.Services.AddAuthentication(BearerTokenDefaults.AuthenticationScheme).AddBearerToken();
builder.Services.AddAuthorization();
// A kategória szövegként utazik ("tool"), nem számként: az Angular is így ismeri.
builder.Services
    .AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(
        new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));

// Magyar cím minden hibaválaszhoz. Az Angular ezt írja ki a felhasználónak.
builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
{
    context.ProblemDetails.Title = context.ProblemDetails switch
    {
        HttpValidationProblemDetails => "Hibás adatok.",
        { Status: 401 } when !context.HttpContext.Request.Path.StartsWithSegments("/api/login")
            => "Ehhez be kell lépned.",
        { Status: 403 } => "Ezt csak a gondnok teheti meg.",
        { Status: 404 } when context.HttpContext.Request.Path.StartsWithSegments("/api/items")
            => "Nincs ilyen tárgy.",
        _ => context.ProblemDetails.Title,
    };
});

WebApplication app = builder.Build();

// Az üres 401-es, 403-as és 404-es válasz is kap törzset.
app.UseStatusCodePages();
// Az Angular kész fájljai a wwwroot mappából.
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthorization();

app.MapControllers();
// Elírt API-címre 404 jár, minden más ismeretlen címet az Angular routere kezel.
app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");

app.Run();
