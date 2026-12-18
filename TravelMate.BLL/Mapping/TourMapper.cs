using TravelMate.BLL.DTOs.Tours;
using TravelMate.DAL.Model;

namespace TravelMate.BLL.Mapping;

public static class TourMapper
{
    public static TourDestinationDto ToDto(this TourDestination x) =>
        new(x.Id, x.Name, x.Country, x.City, x.Description);

    public static TourCategoryDto ToDto(this TourCategory x) =>
        new(x.Id, x.Name, x.Description);

    public static TourItineraryItemDto ToDto(this TourItineraryItem x) =>
        new(x.Id, x.TourId, x.DayNumber, x.Title, x.Description, x.Location,
            x.StartTime, x.EndTime, x.OrderIndex);

    public static TourDto ToDto(this Tour x) =>
        new(x.Id, x.Title, x.Description, x.DestinationId, x.Destination?.Name ?? "",
            x.Destination?.Country ?? "", x.Destination?.City, x.CategoryId,
            x.Category?.Name ?? "", x.PricePerPerson, x.StartDate, x.EndDate,
            x.MaxParticipants, x.MinParticipants, x.CurrentParticipants,
            x.MaxParticipants - x.CurrentParticipants, x.Status, x.CreatedByUserId,
            x.CreatedAt, x.UpdatedAt);

    public static TourDetailDto ToDetailDto(this Tour x) =>
        new(x.Id, x.Title, x.Description, x.DestinationId, x.Destination.Name,
            x.Destination.Country, x.Destination.City, x.CategoryId, x.Category.Name,
            x.PricePerPerson, x.StartDate, x.EndDate, x.MaxParticipants,
            x.MinParticipants, x.CurrentParticipants,
            x.MaxParticipants - x.CurrentParticipants, x.Status, x.CreatedByUserId,
            x.CreatedAt, x.UpdatedAt, x.Destination.ToDto(), x.Category.ToDto(),
            x.ItineraryItems
                .OrderBy(i => i.DayNumber)
                .ThenBy(i => i.OrderIndex)
                .Select(i => i.ToDto())
                .ToList());
}
