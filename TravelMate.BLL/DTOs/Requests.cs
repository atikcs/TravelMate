using System.ComponentModel.DataAnnotations;
namespace TravelMate.BLL.DTOs;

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
public record ScheduleInput([Required, RegularExpression("Bus|Train")] string Mode,
    [Required, MaxLength(100)] string Origin, [Required, MaxLength(100)] string Destination,
    DateOnly Date, [Range(1, 1000)] int Seats);
public record SeatInput([Range(1, 1000)] int Seat);
public record TourInput([Required, MaxLength(100)] string Destination, DateOnly Date,
    [Range(1, 100)] int Capacity);
public record RequestInput(
    [Required, MaxLength(100)] string Destination,
    DateOnly Date,
    [Range(2, 100)] int MaxMembers,
    DateOnly? EndDate = null,
    [Range(0, 100000000)] decimal? Budget = null,
    [MaxLength(1000)] string? Description = null);
public record ProposalInput([Required, MaxLength(500)] string Message);
public record DecisionInput([Required, RegularExpression("Accepted|Rejected")] string Status);
