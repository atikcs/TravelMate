using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.DependencyInjection;
using TravelMate.BLL.Security;
using TravelMate.DAL;
using TravelMate.DAL.Model;
using TravelMate.BLL.Services;

namespace TravelMate.BLL;

public static class DependencyInjection
{
    public static IServiceCollection AddBusinessLogic(this IServiceCollection services, string connectionString)
    {
        services.AddDataAccess(connectionString);
        services.AddScoped<IPasswordHasher<User>, PasswordHasher<User>>();
        services.AddScoped<JwtTokenService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<ITransportService, TransportService>();
        services.AddScoped<ITourService, TourService>();
        services.AddScoped<ICompanionService, CompanionService>();
        return services;
    }
}
