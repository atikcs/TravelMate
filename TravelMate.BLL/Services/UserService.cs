using Microsoft.AspNetCore.Identity;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class UserService(IRepository<User> users, IRepository<TravelPreference> prefs, IPasswordHasher<User> hasher) : IUserService
{
    public async Task<UserDto> Register(Credentials input)
    {
        var user = input.ToModel();
        user.PasswordHash = hasher.HashPassword(user, input.Password);
        users.Add(user);
        await users.Save();
        return user.ToDto();
    }

    public async Task<UserDto> Login(Credentials input)
    {
        var email = input.ToModel().Email;
        var user = await users.Get(x => x.Email == email);
        if (user == null || hasher.VerifyHashedPassword(user, user.PasswordHash, input.Password) == PasswordVerificationResult.Failed)
            throw new ServiceError(401, "Invalid credentials");
        return user.ToDto();
    }

    public async Task<UserDto> Me(Guid actor)
    {
        return (await users.Get(x => x.Id == actor) ?? throw Missing()).ToDto();
    }

    public async Task<TravelPreferenceDto> SetPreference(Guid actor, PreferenceInput input)
    {
        var item = await prefs.Get(x => x.UserId == actor);
        if (item == null)
        {
            item = new TravelPreference { UserId = actor };
            prefs.Add(item);
        }
        item.Destination = input.Destination.Trim();
        await prefs.Save();
        return item.ToDto();
    }

}
