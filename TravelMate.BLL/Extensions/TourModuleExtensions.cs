using Microsoft.Extensions.DependencyInjection;
using TravelMate.BLL.Services;

namespace TravelMate.BLL;

public static class TourModuleExtensions
{
    public static IServiceCollection AddTourModule(this IServiceCollection services)
    {
        services.AddScoped<ITourService, TourService>();
        services.AddScoped<IItineraryService, ItineraryService>();
        services.AddScoped<ICustomTourService, CustomTourService>();
        services.AddScoped<ITourBookingService, TourBookingService>();
        return services;
    }
}
