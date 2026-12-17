using TravelMate.BLL.DTOs;
namespace TravelMate.BLL.Services;

public interface IUserService
{
    Task<UserDto> Register(Credentials input);
    Task<UserDto> Login(Credentials input);
    Task<UserDto> Me(Guid actor);
    Task<TravelPreferenceDto> SetPreference(Guid actor, PreferenceInput input);
}
