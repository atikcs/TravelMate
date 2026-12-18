using TravelMate.BLL.DTOs.Tours;

namespace TravelMate.BLL.Services;

public interface IItineraryService
{
    Task<List<TourItineraryItemDto>> List(Guid tourId);
    Task<TourItineraryItemDto> Add(Guid tourId, CreateItineraryItemDto input);
    Task<TourItineraryItemDto> Update(Guid id, UpdateItineraryItemDto input);
}
