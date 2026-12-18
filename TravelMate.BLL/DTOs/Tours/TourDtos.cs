using System.ComponentModel.DataAnnotations;

namespace TravelMate.BLL.DTOs.Tours;

public record TourDestinationDto(Guid Id, string Name, string Country, string? City, string? Description);
public record TourCategoryDto(Guid Id, string Name, string? Description);
public record TourDto(
    Guid Id,
    string Title,
    string Description,
    Guid DestinationId,
    string DestinationName,
    string Country,
    string? City,
    Guid CategoryId,
    string CategoryName,
    decimal PricePerPerson,
    DateTime StartDate,
    DateTime EndDate,
    int MaxParticipants,
    int MinParticipants,
    int CurrentParticipants,
    int AvailableSeats,
    string Status,
    Guid CreatedByUserId,
    DateTime CreatedAt,
    DateTime? UpdatedAt);
public record TourDetailDto(
    Guid Id,
    string Title,
    string Description,
    Guid DestinationId,
    string DestinationName,
    string Country,
    string? City,
    Guid CategoryId,
    string CategoryName,
    decimal PricePerPerson,
    DateTime StartDate,
    DateTime EndDate,
    int MaxParticipants,
    int MinParticipants,
    int CurrentParticipants,
    int AvailableSeats,
    string Status,
    Guid CreatedByUserId,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    TourDestinationDto Destination,
    TourCategoryDto Category,
    List<TourItineraryItemDto> ItineraryItems);
public record CreateTourDto(
    [Required, MaxLength(200)] string Title,
    [Required, MaxLength(2000)] string Description,
    Guid DestinationId,
    Guid CategoryId,
    decimal PricePerPerson,
    DateTime StartDate,
    DateTime EndDate,
    int MaxParticipants,
    int MinParticipants,
    [RegularExpression("Draft|Published|Cancelled|Completed")] string? Status = null);
public record UpdateTourDto(
    [Required, MaxLength(200)] string Title,
    [Required, MaxLength(2000)] string Description,
    Guid DestinationId,
    Guid CategoryId,
    decimal PricePerPerson,
    DateTime StartDate,
    DateTime EndDate,
    int MaxParticipants,
    int MinParticipants,
    [RegularExpression("Draft|Published|Cancelled|Completed")] string? Status = null);
public record TourFilterDto(
    Guid? DestinationId = null,
    Guid? CategoryId = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    DateTime? StartDate = null,
    string? Search = null);
