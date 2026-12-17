using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.Services;
using TravelMate.BLL.DTOs;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api")]
public class UserController(IUserService service, TokenIssuer issuer) : ControllerBase
{
    private Guid Actor => Guid.Parse(User.FindFirst("sub")!.Value);

    [AllowAnonymous]
    [HttpPost("auth/register")]
    public async Task<IActionResult> Register(Credentials input)
    {
        var result = await service.Register(input);
        return Ok(result);
    }

    [AllowAnonymous]
    [HttpPost("auth/login")]
    public async Task<IActionResult> Login(Credentials input)
    {
        var result = await service.Login(input);
        return Ok(new { token = issuer.Create(result.Id, result.Role) });
    }

    [HttpGet("users/me")]
    public async Task<IActionResult> Me()
    {
        var result = await service.Me(Actor);
        return Ok(result);
    }

    [HttpPut("users/me/preference")]
    public async Task<IActionResult> SetPreference(PreferenceInput input)
    {
        var result = await service.SetPreference(Actor, input);
        return Ok(result);
    }
}
