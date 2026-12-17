namespace TravelMate.BLL.DTOs;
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
public record ScheduleDto(Guid Id, Guid UserId, string Mode, string Origin, string Destination, DateOnly Date, int Seats);
public record TransportBookingDto(Guid Id, Guid UserId, Guid ScheduleId, int Seat);
public record TourDto(Guid Id, Guid UserId, string Destination, DateOnly Date, int Capacity, int Booked);
public record TourBookingDto(Guid Id, Guid UserId, Guid TourId);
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
    DateTime CreatedAt = default);
public record TravelProposalDto(
    Guid Id,
    Guid UserId,
    Guid TravelRequestId,
    string Message,
    string Status,
    DateTime CreatedAt = default,
    DateTime? RespondedAt = null,
    Guid? TravelGroupId = null);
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
