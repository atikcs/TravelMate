namespace TravelMate.BLL.DTOs;
public record UserDto(Guid Id, string Email, string Role);
public record TravelPreferenceDto(Guid Id, Guid UserId, string Destination);
public record ScheduleDto(Guid Id, Guid UserId, string Mode, string Origin, string Destination, DateOnly Date, int Seats);
public record TransportBookingDto(Guid Id, Guid UserId, Guid ScheduleId, int Seat);
public record TourDto(Guid Id, Guid UserId, string Destination, DateOnly Date, int Capacity, int Booked);
public record TourBookingDto(Guid Id, Guid UserId, Guid TourId);
public record TravelRequestDto(Guid Id, Guid UserId, string Destination, DateOnly Date, int MaxMembers, int Members);
public record TravelProposalDto(Guid Id, Guid UserId, Guid TravelRequestId, string Message, string Status);
