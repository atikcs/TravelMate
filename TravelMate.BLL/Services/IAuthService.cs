using TravelMate.BLL.DTOs;
using TravelMate.BLL.Security;

namespace TravelMate.BLL.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest input, string roleName = AppRoles.Traveler);
    Task<AuthResponse> LoginAsync(LoginRequest input);
    Task<AuthResponse> RefreshTokenAsync(string refreshToken);
    Task<string> LogoutAsync(Guid? userId, string? refreshToken);
    Task<ForgotPasswordResult> ForgotPasswordAsync(string email);
    Task<string> ResetPasswordAsync(ResetPasswordRequest input);
}
