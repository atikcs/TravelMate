using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Services;
using TravelMate.Extensions;

namespace TravelMate.Controllers;

[ApiController, Route("api/auth")]
public class AuthController(IAuthService auth, IHostEnvironment environment, ILogger<AuthController> logger) : ControllerBase
{
    [AllowAnonymous, HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest input)
    {
        var result = await auth.RegisterAsync(input);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [AllowAnonymous, HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest input) =>
        Ok(await auth.LoginAsync(input));

    [AllowAnonymous, HttpPost("refresh-token")]
    public async Task<IActionResult> RefreshToken(RefreshTokenRequest input) =>
        Ok(await auth.RefreshTokenAsync(input.RefreshToken));

    [AllowAnonymous, HttpPost("logout")]
    public async Task<IActionResult> Logout(
        [FromBody(EmptyBodyBehavior = EmptyBodyBehavior.Allow)] LogoutRequest? input)
    {
        Guid? userId = User.Identity?.IsAuthenticated == true ? User.GetUserId() : null;
        var message = await auth.LogoutAsync(userId, input?.RefreshToken);
        return Ok(new MessageResponse(message));
    }

    [AllowAnonymous, HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest input)
    {
        var result = await auth.ForgotPasswordAsync(input.Email);

        // The raw token is only logged and returned in Development; production never exposes it.
        if (environment.IsDevelopment() && result.ResetToken != null)
        {
            logger.LogWarning("Password reset token for {Email}: {ResetToken} (expires {ExpiresAt:o})",
                input.Email, result.ResetToken, result.ExpiresAt);
            return Ok(result);
        }

        return Ok(new { message = result.Message });
    }

    [AllowAnonymous, HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest input) =>
        Ok(new MessageResponse(await auth.ResetPasswordAsync(input)));
}
