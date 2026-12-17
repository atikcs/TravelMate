using Microsoft.AspNetCore.Identity;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using TravelMate.BLL.Security;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;

namespace TravelMate.BLL.Services;

public class UserService(
    IRepository<User> users,
    IRepository<Role> roles,
    IRepository<UserRole> userRoles,
    IRepository<TravelPreference> preferences,
    IRepository<RefreshToken> refreshTokens,
    IPasswordHasher<User> hasher) : IUserService
{
    public async Task<UserProfileDto> GetMeAsync(Guid userId)
    {
        var user = await FindUserAsync(userId);
        return await BuildProfileAsync(user);
    }

    public async Task<UserProfileDto> UpdateMeAsync(Guid userId, UpdateProfileRequest input)
    {
        var user = await FindUserAsync(userId);
        var fullName = input.FullName.Trim();
        if (string.IsNullOrWhiteSpace(fullName))
            throw new ServiceError(400, "Full name is required.");

        user.FullName = fullName;
        user.PhoneNumber = CleanOptional(input.PhoneNumber);
        user.ProfileImageUrl = CleanOptional(input.ProfileImageUrl);
        user.UpdatedAt = DateTime.UtcNow;

        await users.Save();
        return await BuildProfileAsync(user);
    }

    public async Task<string> ChangePasswordAsync(Guid userId, ChangePasswordRequest input)
    {
        var user = await FindUserAsync(userId);
        var verification = hasher.VerifyHashedPassword(user, user.PasswordHash, input.CurrentPassword);
        if (verification == PasswordVerificationResult.Failed)
            throw new ServiceError(400, "Current password is incorrect.");

        if (input.NewPassword != input.ConfirmPassword)
            throw new ServiceError(400, "New password and confirm password do not match.");
        PasswordRules.Validate(input.NewPassword);

        var now = DateTime.UtcNow;
        user.PasswordHash = hasher.HashPassword(user, input.NewPassword);
        user.UpdatedAt = now;

        await RevokeActiveRefreshTokensAsync(user.Id, now);
        // All repositories share the same scoped AppDbContext, so one Save persists user and revoked tokens.
        await users.Save();
        return "Password changed successfully.";
    }

    public async Task<UserProfileDto> GetByIdAsync(Guid actorId, bool isAdmin, Guid targetId)
    {
        if (!isAdmin && actorId != targetId)
            throw new ServiceError(403, "You can only view your own profile.");

        var user = await FindUserAsync(targetId);
        return await BuildProfileAsync(user);
    }

    public async Task<TravelPreferenceDto> GetTravelPreferencesAsync(Guid userId)
    {
        var preference = await preferences.Get(x => x.UserId == userId);
        if (preference == null)
            return new TravelPreferenceDto(Guid.Empty, userId, null, null, null, null, null, false, default, "");

        return preference.ToDto();
    }

    public async Task<TravelPreferenceDto> UpdateTravelPreferencesAsync(Guid userId, TravelPreferenceRequest input)
    {
        await FindUserAsync(userId);

        var preference = await preferences.Get(x => x.UserId == userId);
        if (preference == null)
        {
            preference = new TravelPreference { UserId = userId };
            preferences.Add(preference);
        }

        preference.PreferredSeatType = CleanOptional(input.PreferredSeatType);
        preference.PreferredBusType = CleanOptional(input.PreferredBusType);
        preference.BudgetRange = CleanOptional(input.BudgetRange);
        preference.TravelStyle = CleanOptional(input.TravelStyle);
        preference.PreferredDepartureTime = CleanOptional(input.PreferredDepartureTime);
        preference.ReceivePromotions = input.ReceivePromotions;
        preference.Destination = CleanOptional(input.Destination) ?? "";
        preference.UpdatedAt = DateTime.UtcNow;

        await preferences.Save();
        return preference.ToDto();
    }

    private async Task<User> FindUserAsync(Guid userId) =>
        await users.Get(x => x.Id == userId) ?? throw new ServiceError(404, "User not found.");

    private async Task<UserProfileDto> BuildProfileAsync(User user)
    {
        var links = await userRoles.List(x => x.UserId == user.Id);
        var roleIds = links.Select(x => x.RoleId).Distinct().ToList();
        var roleNames = roleIds.Count == 0
            ? []
            : (await roles.List(x => roleIds.Contains(x.Id)))
                .Select(x => x.Name).OrderBy(x => x).ToList();
        return user.ToProfile(roleNames);
    }

    private async Task RevokeActiveRefreshTokensAsync(Guid userId, DateTime now)
    {
        var activeTokens = await refreshTokens.ListTracked(x =>
            x.UserId == userId && x.RevokedAt == null && x.ExpiresAt > now);
        foreach (var token in activeTokens)
            token.RevokedAt = now;
    }

    private static string? CleanOptional(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
