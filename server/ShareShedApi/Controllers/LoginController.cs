using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.BearerToken;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using ShareShedApi.Models;
using System.Security.Claims;

namespace ShareShedApi.Controllers;

[ApiController]
[Route("api/login")]
public class LoginController(IOptionsMonitor<BearerTokenOptions> options) : ControllerBase
{
    public const string CaretakerRole = "caretaker";
    private const string Scheme = BearerTokenDefaults.AuthenticationScheme;

    // Csak gyakorláshoz! Valódi alkalmazásban a jelszónak csak a hashét tároljuk, adatbázisban.
    private static readonly (string UserName, string Password, string Role)[] users =
    [
        ("gondnok", "kamra123", CaretakerRole),
        ("lakó", "lakas123", "member"),
    ];

    [HttpPost]
    public ActionResult<LoginResult> LogIn(LoginInput input)
    {
        foreach ((string userName, string password, string role) in users)
        {
            if (userName == input.UserName && password == input.Password)
            {
                return new LoginResult(CreateToken(userName, role), userName, role);
            }
        }

        return Problem(title: "Hibás felhasználónév vagy jelszó.", statusCode: 401);
    }

    private string CreateToken(string userName, string role)
    {
        ClaimsIdentity identity = new(
            [new Claim(ClaimTypes.Name, userName), new Claim(ClaimTypes.Role, role)],
            Scheme);
        AuthenticationProperties properties = new() { ExpiresUtc = DateTimeOffset.UtcNow.AddHours(1) };
        AuthenticationTicket ticket = new(new ClaimsPrincipal(identity), properties, Scheme);

        return options.Get(Scheme).BearerTokenProtector.Protect(ticket);
    }
}
