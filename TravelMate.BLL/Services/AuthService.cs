using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using TravelMate.BLL.Configurations;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using TravelMate.BLL.Security;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;

namespace TravelMate.BLL.Services;

public class AuthService(
    IRepository<User> users,
    IRepository<Role> roles,
    IRepository<UserRole> userRoles,
    IRepository<RefreshToken> refreshTokens,
    IRepository<PasswordResetToken> resetTokens,
    IRepository<TravelPreference> preferences,
    IPasswordHasher<User> hasher,
    JwtTokenService tokenService,
    IOptions<JwtSettings> jwtOptions) : IAuthService
{
    public const string GenericResetMessage = "If an account exists with that email, a reset token has been generated.";
    private const int ResetTokenMinutes = 20;
    private readonly JwtSettings _jwt = jwtOptions.Value;

    public async Task<AuthResponse> RegisterAsync(RegisterRequest input, string roleName = AppRoles.Traveler)
    {
        PasswordRules.Validate(input.Password);
        var fullName = input.FullName.Trim();
        if (string.IsNullOrWhiteSpace(fullName))
            throw new ServiceError(400, "Full name is required.");

        var email = NormalizeEmail(input.Email);
        var existing = await users.Get(x => x.Email == email);
        if (existing != null)
            throw new ServiceError(409, "A user with this email already exists.");

        var role = await roles.Get(x => x.Name == roleName);
        if (role == null)
            throw new ServiceError(500, $"Role '{roleName}' is not configured.");

        var now = DateTime.UtcNow;
        var user = new User
        {
            FullName = fullName,
            Email = email,
            PhoneNumber = CleanOptional(input.PhoneNumber),
            IsActive = true,
            CreatedAt = now
        };
        user.PasswordHash = hasher.HashPassword(user, input.Password);

        users.Add(user);
        userRoles.Add(new UserRole { UserId = user.Id, RoleId = role.Id, AssignedAt = now });
        preferences.Add(new TravelPreference { UserId = user.Id, UpdatedAt = now });
        await users.Save();

        return await IssueAuthResponseAsync(user, [role.Name], now);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest input)
    {
        var email = NormalizeEmail(input.Email);
        var user = await users.Get(x => x.Email == email);
        if (user == null)
            throw new ServiceError(401, "Invalid email or password.");
        if (!user.IsActive)
            throw new ServiceError(401, "This account is inactive.");

        var verification = hasher.VerifyHashedPassword(user, user.PasswordHash, input.Password);
        if (verification == PasswordVerificationResult.Failed)
            throw new ServiceError(401, "Invalid email or password.");

        var roleNames = await GetRoleNamesAsync(user.Id);
        return await IssueAuthResponseAsync(user, roleNames, DateTime.UtcNow);
    }

    public async Task<AuthResponse> RefreshTokenAsync(string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken))
            throw new ServiceError(401, "Refresh token is required.");

        var tokenHash = HashToken(refreshToken.Trim());
        var existing = await refreshTokens.Get(x => x.TokenHash == tokenHash);
        var now = DateTime.UtcNow;
        if (existing == null || existing.RevokedAt != null || existing.ExpiresAt <= now)
            throw new ServiceError(401, "Invalid or expired refresh token.");

        var user = await users.Get(x => x.Id == existing.UserId);
        if (user == null || !user.IsActive)
            throw new ServiceError(401, "Invalid or expired refresh token.");

        var roleNames = await GetRoleNamesAsync(user.Id);
        var newRefreshToken = GenerateToken();
        var newTokenHash = HashToken(newRefreshToken);

        existing.RevokedAt = now;
        existing.ReplacedByTokenHash = newTokenHash;

        var (accessToken, expiresAt) = tokenService.CreateAccessToken(user, roleNames);
        refreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = newTokenHash,
            ExpiresAt = now.AddDays(RefreshTokenDays),
            CreatedAt = now
        });
        await refreshTokens.Save();

        return new AuthResponse(accessToken, expiresAt, newRefreshToken, user.ToProfile(roleNames));
    }

    public async Task<string> LogoutAsync(Guid? userId, string? refreshToken)
    {
        var now = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(refreshToken))
        {
            var tokenHash = HashToken(refreshToken.Trim());
            var token = await refreshTokens.Get(x => x.TokenHash == tokenHash);
            if (token != null && token.RevokedAt == null)
            {
                if (userId.HasValue && token.UserId != userId.Value)
                    throw new ServiceError(403, "You can only revoke your own refresh token.");

                token.RevokedAt = now;
                await refreshTokens.Save();
            }
            return "Logged out successfully.";
        }

        if (!userId.HasValue)
            throw new ServiceError(401, "Authentication or a refresh token is required.");

        var activeTokens = await refreshTokens.ListTracked(x =>
            x.UserId == userId.Value && x.RevokedAt == null && x.ExpiresAt > now);
        if (activeTokens.Count > 0)
        {
            foreach (var token in activeTokens)
                token.RevokedAt = now;
            await refreshTokens.Save();
        }
        return "Logged out successfully.";
    }

    public async Task<ForgotPasswordResult> ForgotPasswordAsync(string email)
    {
        var user = await users.Get(x => x.Email == NormalizeEmail(email));
        if (user == null || !user.IsActive)
            return new ForgotPasswordResult(GenericResetMessage, null, null);

        var now = DateTime.UtcNow;
        var previousTokens = await resetTokens.ListTracked(x => x.UserId == user.Id && !x.IsUsed);
        foreach (var oldToken in previousTokens)
            oldToken.IsUsed = true;

        var rawToken = GenerateToken();
        var expiresAt = now.AddMinutes(ResetTokenMinutes);
        resetTokens.Add(new PasswordResetToken
        {
            UserId = user.Id,
            TokenHash = HashToken(rawToken),
            ExpiresAt = expiresAt,
            CreatedAt = now
        });
        await resetTokens.Save();

        return new ForgotPasswordResult(GenericResetMessage, rawToken, expiresAt);
    }

    public async Task<string> ResetPasswordAsync(ResetPasswordRequest input)
    {
        if (input.NewPassword != input.ConfirmPassword)
            throw new ServiceError(400, "New password and confirm password do not match.");
        PasswordRules.Validate(input.NewPassword);

        var tokenHash = HashToken(input.Token.Trim());
        var token = await resetTokens.Get(x => x.TokenHash == tokenHash);
        var now = DateTime.UtcNow;
        if (token == null || token.IsUsed || token.ExpiresAt <= now)
            throw new ServiceError(400, "Invalid or expired reset token.");

        var user = await users.Get(x => x.Id == token.UserId);
        if (user == null || !user.IsActive)
            throw new ServiceError(400, "Invalid or expired reset token.");

        if (!string.IsNullOrWhiteSpace(input.Email) &&
            NormalizeEmail(input.Email) != user.Email)
            throw new ServiceError(400, "Invalid or expired reset token.");

        user.PasswordHash = hasher.HashPassword(user, input.NewPassword);
        user.UpdatedAt = now;
        token.IsUsed = true;

        var activeTokens = await refreshTokens.ListTracked(x =>
            x.UserId == user.Id && x.RevokedAt == null && x.ExpiresAt > now);
        foreach (var refreshToken in activeTokens)
            refreshToken.RevokedAt = now;

        // All repositories share the same scoped AppDbContext, so one Save persists user, token and refresh tokens.
        await users.Save();
        return "Password has been reset successfully.";
    }

    private async Task<AuthResponse> IssueAuthResponseAsync(User user, List<string> roleNames, DateTime now)
    {
        var (accessToken, expiresAt) = tokenService.CreateAccessToken(user, roleNames);
        var rawRefreshToken = GenerateToken();
        refreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = HashToken(rawRefreshToken),
            ExpiresAt = now.AddDays(RefreshTokenDays),
            CreatedAt = now
        });
        await refreshTokens.Save();
        return new AuthResponse(accessToken, expiresAt, rawRefreshToken, user.ToProfile(roleNames));
    }

    private async Task<List<string>> GetRoleNamesAsync(Guid userId)
    {
        var links = await userRoles.List(x => x.UserId == userId);
        if (links.Count == 0)
            return [];

        var roleIds = links.Select(x => x.RoleId).Distinct().ToList();
        var items = await roles.List(x => roleIds.Contains(x.Id));
        return items.Select(x => x.Name).OrderBy(x => x).ToList();
    }

    private int RefreshTokenDays => _jwt.RefreshTokenDays > 0 ? _jwt.RefreshTokenDays : 7;

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    private static string? CleanOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string GenerateToken() =>
        Convert.ToHexString(RandomNumberGenerator.GetBytes(32));

    private static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
