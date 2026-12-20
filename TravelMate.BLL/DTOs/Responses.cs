namespace TravelMate.BLL.DTOs;

// Member 1 — Auth & User Management
public record UserProfileDto(
    Guid Id,
    string FullName,
    string Email,
    string? PhoneNumber,
    string? ProfileImageUrl,
    bool IsActive,
    List<string> Roles,
    DateTime CreatedAt);
public record AuthResponse(
    string AccessToken,
    DateTime ExpiresAt,
    string RefreshToken,
    UserProfileDto User);
public record ForgotPasswordResult(string Message, string? ResetToken, DateTime? ExpiresAt);
public record MessageResponse(string Message);
public record TravelPreferenceDto(
    Guid Id,
    Guid UserId,
    string? PreferredSeatType,
    string? PreferredBusType,
    string? BudgetRange,
    string? TravelStyle,
    string? PreferredDepartureTime,
    bool ReceivePromotions,
    DateTime UpdatedAt,
    string Destination);

// Member 2 — Bus & Train Ticket Booking
public record TransportDto(
    Guid Id,
    Guid UserId,
    Guid OperatorId,
    string OperatorName,
    string Name,
    string Code,
    string Mode,
    int TotalSeats,
    bool IsActive,
    DateTime CreatedAt);
public record RouteDto(
    Guid Id,
    Guid UserId,
    string Origin,
    string Destination,
    int? DistanceKm,
    int? EstimatedMinutes,
    DateTime CreatedAt);
public record ScheduleDto(
    Guid Id,
    Guid UserId,
    string Mode,
    string Origin,
    string Destination,
    DateOnly Date,
    int Seats,
    Guid? TransportId = null,
    Guid? RouteId = null,
    TimeOnly? DepartureTime = null,
    decimal Price = 0,
    string Status = "Scheduled",
    int AvailableSeats = 0,
    string TransportName = "");
public record SeatDto(
    Guid Id,
    Guid ScheduleId,
    int SeatNumber,
    string SeatCode,
    string Class,
    string Status,
    DateTime? HeldUntil = null);
public record TransportBookingDto(
    Guid Id,
    Guid UserId,
    Guid ScheduleId,
    int Seat,
    string BookingReference = "",
    string Status = "Confirmed",
    int SeatCount = 1,
    decimal TotalAmount = 0,
    List<int>? Seats = null,
    Guid? TicketId = null,
    DateTime? ExpiresAt = null,
    DateTime CreatedAt = default,
    DateTime? CancelledAt = null,
    string Origin = "",
    string Destination = "",
    DateOnly? TravelDate = null,
    string Mode = "",
    string TransportName = "");
public record TicketDto(
    Guid Id,
    Guid TransportBookingId,
    Guid UserId,
    Guid ScheduleId,
    string TicketNumber,
    string PassengerEmail,
    string Origin,
    string Destination,
    DateOnly TravelDate,
    string Mode,
    string SeatsSummary,
    decimal TotalAmount,
    string Status,
    DateTime IssuedAt);
public record TicketDownloadResult(string FileName, string ContentType, byte[] Content);

// Member 3 — Tour Planning & Group Packages
public record TourDto(
    Guid Id,
    Guid UserId,
    string Destination,
    DateOnly Date,
    int Capacity,
    int Booked,
    string Title = "",
    string Description = "",
    DateOnly? EndDate = null,
    decimal Price = 0,
    string Category = "General",
    string Status = "Published",
    Guid? DestinationId = null,
    Guid? CategoryId = null,
    DateTime CreatedAt = default);
public record TourItineraryItemDto(
    Guid Id,
    Guid TourId,
    int DayNumber,
    string Title,
    string Description,
    string Location,
    TimeOnly? StartTime,
    TimeOnly? EndTime,
    int SortOrder);
public record CustomTourRequestDto(
    Guid Id,
    Guid UserId,
    string Title,
    string Destination,
    string Category,
    DateOnly StartDate,
    DateOnly? EndDate,
    int Participants,
    decimal? Budget,
    string ItineraryNotes,
    string Status,
    Guid? DestinationId,
    Guid? CategoryId,
    DateTime CreatedAt,
    DateTime? SubmittedAt);
public record TourBookingDto(
    Guid Id,
    Guid UserId,
    Guid TourId,
    int Participants = 1,
    decimal TotalPrice = 0,
    string Status = "Confirmed",
    DateTime BookedAt = default);

// Member 4 — Travel Companion Matching & Proposal System
public record TravelRequestDto(
    Guid Id,
    Guid UserId,
    string Destination,
    DateOnly Date,
    int MaxMembers,
    int Members,
    DateOnly? EndDate = null,
    decimal? Budget = null,
    string Description = "",
    string Status = "Open",
    Guid? TravelGroupId = null,
    DateTime CreatedAt = default,
    string HostName = "");
public record TravelProposalDto(
    Guid Id,
    Guid UserId,
    Guid TravelRequestId,
    string Message,
    string Status,
    DateTime CreatedAt = default,
    DateTime? RespondedAt = null,
    Guid? TravelGroupId = null,
    string ApplicantName = "",
    string TripDestination = "");
public record TravelMatchDto(
    Guid Id,
    Guid UserId,
    string Destination,
    DateOnly Date,
    DateOnly? EndDate,
    decimal? Budget,
    string Description,
    int MaxMembers,
    int Members,
    string Status,
    Guid? TravelGroupId,
    int MatchScore,
    string MatchReason);
public record TravelGroupMemberDto(
    Guid Id,
    Guid TravelGroupId,
    Guid UserId,
    string Email,
    string Role,
    DateTime JoinedAt);
public record TravelGroupDto(
    Guid Id,
    Guid TravelRequestId,
    Guid OwnerId,
    string Destination,
    DateOnly Date,
    int MaxMembers,
    int MemberCount,
    DateTime CreatedAt,
    List<TravelGroupMemberDto> Members);
public record TravelGroupMessageDto(
    Guid Id,
    Guid TravelGroupId,
    Guid UserId,
    string SenderName,
    string Content,
    DateTime CreatedAt);
