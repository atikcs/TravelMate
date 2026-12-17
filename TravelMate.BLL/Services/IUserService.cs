using TravelMate.BLL.DTOs;

namespace TravelMate.BLL.Services;

public interface IUserService
{
    Task<UserProfileDto> GetMeAsync(Guid userId);
    Task<UserProfileDto> UpdateMeAsync(Guid userId, UpdateProfileRequest input);
    Task<string> ChangePasswordAsync(Guid userId, ChangePasswordRequest input);
    Task<UserProfileDto> GetByIdAsync(Guid actorId, bool isAdmin, Guid targetId);
    Task<TravelPreferenceDto> GetTravelPreferencesAsync(Guid userId);
    Task<TravelPreferenceDto> UpdateTravelPreferencesAsync(Guid userId, TravelPreferenceRequest input);
}
