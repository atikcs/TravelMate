using TravelMate.BLL.DTOs.Tours;

namespace TravelMate.BLL.Services;

public interface ITourBookingService
{
    Task<TourBookingDto> Create(Guid actor, CreateTourBookingDto input);
    Task<List<TourBookingDto>> Mine(Guid actor);
}
