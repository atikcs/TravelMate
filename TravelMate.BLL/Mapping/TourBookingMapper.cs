using TravelMate.BLL.DTOs.Tours;
using TravelMate.DAL.Model;

namespace TravelMate.BLL.Mapping;

public static class TourBookingMapper
{
    public static CustomTourRequestDto ToDto(this CustomTourRequest x) =>
        new(x.Id,
            x.UserId,
            x.Title,
            x.DestinationId,
            x.Destination?.Name,
            x.CustomDestinationName,
            x.CategoryId,
            x.Category?.Name,
            x.StartDate,
            x.EndDate,
            x.ParticipantCount,
            x.EstimatedBudget,
            x.ItineraryNotes,
            x.Status,
            x.SubmittedAt,
            x.CreatedAt,
            x.UpdatedAt);

    public static TourBookingDto ToDto(this TourBooking x) =>
        new(x.Id,
            x.TourId,
            x.Tour.Title,
            x.Tour.StartDate,
            x.Tour.EndDate,
            x.Tour.Destination.Name,
            x.UserId,
            x.NumberOfParticipants,
            x.TotalPrice,
            x.BookingStatus,
            x.BookingDate,
            x.SpecialRequests);
}
