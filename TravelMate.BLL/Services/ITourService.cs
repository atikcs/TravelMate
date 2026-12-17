using TravelMate.BLL.DTOs;
namespace TravelMate.BLL.Services;

public interface ITourService
{
    Task<TourDto> Create(Guid actor, TourInput input);
    Task<List<TourDto>> List();
    Task<TourBookingDto> Book(Guid actor, Guid id);
    Task<List<TourBookingDto>> Mine(Guid actor);
}
