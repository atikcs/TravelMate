using System.ComponentModel.DataAnnotations;

namespace TravelMate.BLL.DTOs.Tours;

public record TourItineraryItemDto(
    Guid Id,
    Guid TourId,
    int DayNumber,
    string Title,
    string? Description,
    string? Location,
    TimeSpan? StartTime,
    TimeSpan? EndTime,
    int OrderIndex);
public record CreateItineraryItemDto(
    int DayNumber,
    [Required, MaxLength(200)] string Title,
    [MaxLength(1500)] string? Description = null,
    [MaxLength(200)] string? Location = null,
    TimeSpan? StartTime = null,
    TimeSpan? EndTime = null,
    int OrderIndex = 0);
public record UpdateItineraryItemDto(
    int DayNumber,
    [Required, MaxLength(200)] string Title,
    [MaxLength(1500)] string? Description = null,
    [MaxLength(200)] string? Location = null,
    TimeSpan? StartTime = null,
    TimeSpan? EndTime = null,
    int OrderIndex = 0);
