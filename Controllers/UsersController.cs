using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Security;
using TravelMate.BLL.Services;
using TravelMate.Extensions;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api/users")]
public class UsersController(IUserService users) : ControllerBase
{
    [HttpGet("me")]
    public async Task<IActionResult> GetMe() =>
        Ok(await users.GetMeAsync(User.GetUserId()));

    [HttpPut("me")]
    public async Task<IActionResult> UpdateMe(UpdateProfileRequest input) =>
        Ok(await users.UpdateMeAsync(User.GetUserId(), input));

    [HttpPut("me/password")]
    public async Task<IActionResult> ChangePassword(ChangePasswordRequest input) =>
        Ok(new MessageResponse(await users.ChangePasswordAsync(User.GetUserId(), input)));

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id) =>
        Ok(await users.GetByIdAsync(User.GetUserId(), User.IsInRole(AppRoles.Admin), id));

    [HttpGet("me/travel-preferences")]
    public async Task<IActionResult> GetTravelPreferences() =>
        Ok(await users.GetTravelPreferencesAsync(User.GetUserId()));

    // The second route keeps the existing companion demo collection working.
    [HttpPut("me/travel-preferences")]
    [HttpPut("me/preference")]
    public async Task<IActionResult> UpdateTravelPreferences(TravelPreferenceRequest input) =>
        Ok(await users.UpdateTravelPreferencesAsync(User.GetUserId(), input));
}
