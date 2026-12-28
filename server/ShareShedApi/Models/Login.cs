namespace ShareShedApi.Models;

public record LoginInput(string UserName, string Password);

public record LoginResult(string Token, string UserName, string Role);
