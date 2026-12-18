using System.ComponentModel.DataAnnotations;

namespace TravelMate.BLL.DTOs.Tours;

public record CustomTourRequestDto(
    Guid Id,
    Guid UserId,
    string Title,
    Guid? DestinationId,
    string? DestinationName,
    string? CustomDestinationName,
    Guid? CategoryId,
    string? CategoryName,
    DateTime StartDate,
    DateTime EndDate,
    int ParticipantCount,
    decimal EstimatedBudget,
    string? ItineraryNotes,
    string Status,
    DateTime? SubmittedAt,
    DateTime CreatedAt,
    DateTime? UpdatedAt);

public record CreateCustomTourRequestDto(
    [Required, MaxLength(200)] string Title,
    Guid? DestinationId = null,
    [MaxLength(150)] string? CustomDestinationName = null,
    Guid? CategoryId = null,
    DateTime StartDate = default,
    DateTime EndDate = default,
    int ParticipantCount = 1,
    decimal EstimatedBudget = 0,
    [MaxLength(3000)] string? ItineraryNotes = null);

public record UpdateCustomTourRequestDto(
    [Required, MaxLength(200)] string Title,
    Guid? DestinationId = null,
    [MaxLength(150)] string? CustomDestinationName = null,
    Guid? CategoryId = null,
    DateTime StartDate = default,
    DateTime EndDate = default,
    int ParticipantCount = 1,
    decimal EstimatedBudget = 0,
    [MaxLength(3000)] string? ItineraryNotes = null);
