using TravelMate.BLL.DTOs;
namespace TravelMate.BLL.Services;

public interface ITourService
{
    Task<TourDto> Create(Guid actor, TourInput input);
    Task<List<TourDto>> List(string? destination = null, string? category = null, DateOnly? date = null, decimal? maxPrice = null);
    Task<TourDto> GetById(Guid id);
    Task<TourDto> Update(Guid actor, string role, Guid id, TourInput input);
    Task Delete(Guid actor, string role, Guid id);

    Task<List<TourItineraryItemDto>> GetItinerary(Guid tourId);
    Task<TourItineraryItemDto> AddItineraryItem(Guid actor, string role, Guid tourId, ItineraryItemInput input);
    Task<TourItineraryItemDto> UpdateItineraryItem(Guid actor, string role, Guid itemId, ItineraryItemInput input);

    Task<CustomTourRequestDto> CreateCustomTour(Guid actor, CustomTourInput input);
    Task<List<CustomTourRequestDto>> MyCustomTours(Guid actor);
    Task<CustomTourRequestDto> GetCustomTour(Guid actor, string role, Guid id);
    Task<CustomTourRequestDto> UpdateCustomTour(Guid actor, Guid id, CustomTourInput input);
    Task<CustomTourRequestDto> SubmitCustomTour(Guid actor, Guid id);

    Task<TourBookingDto> Book(Guid actor, Guid id);
    Task<TourBookingDto> Book(Guid actor, TourBookingInput input);
    Task<List<TourBookingDto>> Mine(Guid actor);
}
