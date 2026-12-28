using Microsoft.AspNetCore.Authentication.BearerToken;
using ShareShedApi;
using System.Text.Json;
using System.Text.Json.Serialization;

WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.Services.AddSingleton<ItemStore>();
builder.Services.AddAuthentication(BearerTokenDefaults.AuthenticationScheme).AddBearerToken();
builder.Services.AddAuthorization();
builder.Services
    .AddControllers()
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(
        new JsonStringEnumConverter(JsonNamingPolicy.CamelCase)));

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

app.UseStatusCodePages();
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthorization();

app.MapControllers();
app.MapFallback("/api/{**path}", () => Results.NotFound());
app.MapFallbackToFile("index.html");

app.Run();
