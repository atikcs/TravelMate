using System.ComponentModel.DataAnnotations;
namespace TravelMate.BLL.DTOs;

// Member 1 — Auth & User Management
public record RegisterRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [Required, EmailAddress, MaxLength(150)] string Email,
    [Required, StringLength(128, MinimumLength = 8)] string Password,
    [MaxLength(20)] string? PhoneNumber = null);

public record LoginRequest(
    [Required, EmailAddress, MaxLength(150)] string Email,
    [Required] string Password);

public record RefreshTokenRequest([Required] string RefreshToken);
public record LogoutRequest(string? RefreshToken = null);
public record ForgotPasswordRequest([Required, EmailAddress, MaxLength(150)] string Email);

public record ResetPasswordRequest(
    [Required] string Token,
    [Required, StringLength(128, MinimumLength = 8)] string NewPassword,
    [Required] string ConfirmPassword,
    [EmailAddress, MaxLength(150)] string? Email = null);

public record UpdateProfileRequest(
    [Required, StringLength(100, MinimumLength = 2)] string FullName,
    [MaxLength(20)] string? PhoneNumber = null,
    [MaxLength(500)] string? ProfileImageUrl = null);

public record ChangePasswordRequest(
    [Required] string CurrentPassword,
    [Required, StringLength(128, MinimumLength = 8)] string NewPassword,
    [Required] string ConfirmPassword);

public record TravelPreferenceRequest(
    [MaxLength(50)] string? PreferredSeatType = null,
    [MaxLength(50)] string? PreferredBusType = null,
    [MaxLength(50)] string? BudgetRange = null,
    [MaxLength(50)] string? TravelStyle = null,
    [MaxLength(50)] string? PreferredDepartureTime = null,
    bool ReceivePromotions = false,
    [MaxLength(100)] string? Destination = null);

// Member 2 — Bus & Train Ticket Booking
public record TransportInput(
    [Required, MaxLength(150)] string Name,
    [Required, RegularExpression("Bus|Train")] string Mode,
    [Range(1, 1000)] int TotalSeats,
    [MaxLength(50)] string? Code = null,
    [MaxLength(150)] string? OperatorName = null,
    bool IsActive = true);
public record RouteInput(
    [Required, MaxLength(100)] string Origin,
    [Required, MaxLength(100)] string Destination,
    [Range(1, 20000)] int? DistanceKm = null,
    [Range(1, 10000)] int? EstimatedMinutes = null);
public record ScheduleInput(
    [RegularExpression("Bus|Train")] string? Mode = null,
    [MaxLength(100)] string? Origin = null,
    [MaxLength(100)] string? Destination = null,
    DateOnly Date = default,
    [Range(0, 1000)] int Seats = 0,
    Guid? TransportId = null,
    Guid? RouteId = null,
    TimeOnly? DepartureTime = null,
    [Range(0, 1000000)] decimal Price = 0);
public record SeatInput([Range(1, 1000)] int Seat);
public record BookingInput(
    Guid ScheduleId,
    [Range(1, 1000)] int? Seat = null,
    List<int>? Seats = null,
    bool HoldOnly = false);

// Member 3 — Tour Planning & Group Packages
public record TourInput(
    [Required, MaxLength(100)] string Destination,
    DateOnly Date,
    [Range(1, 100)] int Capacity,
    [MaxLength(150)] string? Title = null,
    [MaxLength(2000)] string? Description = null,
    DateOnly? EndDate = null,
    [Range(0, 10000000)] decimal Price = 0,
    [MaxLength(100)] string? Category = null,
    [RegularExpression("Published|Draft|Cancelled")] string? Status = null);
public record ItineraryItemInput(
    [Range(1, 365)] int DayNumber,
    [Required, MaxLength(150)] string Title,
    [MaxLength(1000)] string? Description = null,
    [MaxLength(150)] string? Location = null,
    TimeOnly? StartTime = null,
    TimeOnly? EndTime = null,
    [Range(0, 1000)] int SortOrder = 0);
public record CustomTourInput(
    [Required, MaxLength(150)] string Title,
    [Required, MaxLength(100)] string Destination,
    DateOnly StartDate,
    [Range(1, 100)] int Participants,
    DateOnly? EndDate = null,
    [Range(0, 100000000)] decimal? Budget = null,
    [MaxLength(100)] string? Category = null,
    [MaxLength(2000)] string? ItineraryNotes = null);
public record TourBookingInput(
    Guid TourId,
    [Range(1, 50)] int Participants = 1);

// Member 4 — Travel Companion Matching & Proposal System
public record RequestInput(
    [Required, MaxLength(100)] string Destination,
    DateOnly Date,
    [Range(2, 100)] int MaxMembers,
    DateOnly? EndDate = null,
    [Range(0, 100000000)] decimal? Budget = null,
    [MaxLength(1000)] string? Description = null);
public record ProposalInput([Required, MaxLength(500)] string Message);
public record DecisionInput([Required, RegularExpression("Accepted|Rejected")] string Status);
public record ChatMessageInput([Required, StringLength(1000, MinimumLength = 1)] string Content);
