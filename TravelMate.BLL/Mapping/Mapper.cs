using TravelMate.BLL.DTOs;
using TravelMate.DAL.Model;
namespace TravelMate.BLL.Mapping;

public static class Mapper
{
    public static UserProfileDto ToProfile(this User x, List<string> roles) =>
        new(x.Id, x.FullName, x.Email, x.PhoneNumber, x.ProfileImageUrl, x.IsActive, roles, x.CreatedAt);
    public static TravelPreferenceDto ToDto(this TravelPreference x) =>
        new(x.Id, x.UserId, x.PreferredSeatType, x.PreferredBusType, x.BudgetRange,
            x.TravelStyle, x.PreferredDepartureTime, x.ReceivePromotions, x.UpdatedAt, x.Destination);
    public static ScheduleDto ToDto(this Schedule x) =>
        new(x.Id, x.UserId, x.Mode, x.Origin, x.Destination, x.Date, x.Seats);
    public static TransportBookingDto ToDto(this TransportBooking x) =>
        new(x.Id, x.UserId, x.ScheduleId, x.Seat);
    public static TourDto ToDto(this Tour x) =>
        new(x.Id, x.UserId, x.Destination, x.Date, x.Capacity, x.Booked);
    public static TourBookingDto ToDto(this TourBooking x) =>
        new(x.Id, x.UserId, x.TourId);
    public static TravelRequestDto ToDto(this TravelRequest x, Guid? travelGroupId = null) =>
        new(x.Id, x.UserId, x.Destination, x.Date, x.MaxMembers, x.Members,
            x.EndDate, x.Budget, x.Description, x.Status, travelGroupId, x.CreatedAt);
    public static TravelProposalDto ToDto(this TravelProposal x, Guid? travelGroupId = null) =>
        new(x.Id, x.UserId, x.TravelRequestId, x.Message, x.Status, x.CreatedAt, x.RespondedAt, travelGroupId);
}
