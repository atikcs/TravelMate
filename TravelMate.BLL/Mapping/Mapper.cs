using TravelMate.BLL.DTOs;
using TravelMate.DAL.Model;
namespace TravelMate.BLL.Mapping;

public static class Mapper
{
    // Member 1
    public static UserProfileDto ToProfile(this User x, List<string> roles) =>
        new(x.Id, x.FullName, x.Email, x.PhoneNumber, x.ProfileImageUrl, x.IsActive, roles, x.CreatedAt);
    public static TravelPreferenceDto ToDto(this TravelPreference x) =>
        new(x.Id, x.UserId, x.PreferredSeatType, x.PreferredBusType, x.BudgetRange,
            x.TravelStyle, x.PreferredDepartureTime, x.ReceivePromotions, x.UpdatedAt, x.Destination);

    // Member 2
    public static TransportDto ToDto(this Transport x, string operatorName = "") =>
        new(x.Id, x.UserId, x.OperatorId, operatorName, x.Name, x.Code, x.Mode, x.TotalSeats, x.IsActive, x.CreatedAt);
    public static RouteDto ToDto(this TransportRoute x) =>
        new(x.Id, x.UserId, x.Origin, x.Destination, x.DistanceKm, x.EstimatedMinutes, x.CreatedAt);
    public static ScheduleDto ToDto(this Schedule x, int? availableSeats = null, string transportName = "") =>
        new(x.Id, x.UserId, x.Mode, x.Origin, x.Destination, x.Date, x.Seats,
            x.TransportId, x.RouteId, x.DepartureTime, x.Price, x.Status, availableSeats ?? x.Seats, transportName);
    public static SeatDto ToDto(this Seat x, string? effectiveStatus = null) =>
        new(x.Id, x.ScheduleId, x.SeatNumber, x.SeatCode, x.Class, effectiveStatus ?? x.Status,
            (effectiveStatus ?? x.Status) == "Held" ? x.HeldUntil : null);
    public static TransportBookingDto ToDto(
        this TransportBooking x,
        List<int>? seats = null,
        Guid? ticketId = null,
        string origin = "",
        string destination = "",
        DateOnly? travelDate = null,
        string mode = "",
        string transportName = "") =>
        new(x.Id, x.UserId, x.ScheduleId, x.Seat, x.BookingReference, x.Status, x.SeatCount,
            x.TotalAmount, seats ?? [x.Seat], ticketId, x.ExpiresAt, x.CreatedAt, x.CancelledAt,
            origin, destination, travelDate, mode, transportName);
    public static TicketDto ToDto(this Ticket x) =>
        new(x.Id, x.TransportBookingId, x.UserId, x.ScheduleId, x.TicketNumber, x.PassengerEmail,
            x.Origin, x.Destination, x.TravelDate, x.Mode, x.SeatsSummary, x.TotalAmount, x.Status, x.IssuedAt);

    // Member 3
    public static TourDto ToDto(this Tour x) =>
        new(x.Id, x.UserId, x.Destination, x.Date, x.Capacity, x.Booked,
            x.Title, x.Description, x.EndDate, x.Price, x.Category, x.Status, x.DestinationId, x.CategoryId, x.CreatedAt);
    public static TourItineraryItemDto ToDto(this TourItineraryItem x) =>
        new(x.Id, x.TourId, x.DayNumber, x.Title, x.Description, x.Location, x.StartTime, x.EndTime, x.SortOrder);
    public static CustomTourRequestDto ToDto(this CustomTourRequest x) =>
        new(x.Id, x.UserId, x.Title, x.Destination, x.Category, x.StartDate, x.EndDate, x.Participants,
            x.Budget, x.ItineraryNotes, x.Status, x.DestinationId, x.CategoryId, x.CreatedAt, x.SubmittedAt);
    public static TourBookingDto ToDto(this TourBooking x) =>
        new(x.Id, x.UserId, x.TourId, x.Participants, x.TotalPrice, x.Status, x.BookedAt);

    // Member 4
    public static TravelRequestDto ToDto(this TravelRequest x, Guid? travelGroupId = null, string hostName = "") =>
        new(x.Id, x.UserId, x.Destination, x.Date, x.MaxMembers, x.Members,
            x.EndDate, x.Budget, x.Description, x.Status, travelGroupId, x.CreatedAt, hostName);
    public static TravelProposalDto ToDto(
        this TravelProposal x,
        Guid? travelGroupId = null,
        string applicantName = "",
        string tripDestination = "") =>
        new(x.Id, x.UserId, x.TravelRequestId, x.Message, x.Status, x.CreatedAt, x.RespondedAt, travelGroupId, applicantName, tripDestination);
}
