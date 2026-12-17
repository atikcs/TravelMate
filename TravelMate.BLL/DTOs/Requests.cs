using System.ComponentModel.DataAnnotations;
namespace TravelMate.BLL.DTOs;

public record Credentials([Required, EmailAddress, MaxLength(254)] string Email,
    [Required, StringLength(128, MinimumLength = 8)] string Password);
public record PreferenceInput([Required, MaxLength(100)] string Destination);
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
