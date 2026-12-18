using System.ComponentModel.DataAnnotations;

namespace TravelMate.BLL.DTOs.Tours;

public record TourBookingDto(
    Guid Id,
    Guid TourId,
    string TourTitle,
    DateTime StartDate,
    DateTime EndDate,
    string DestinationName,
    Guid UserId,
    int NumberOfParticipants,
    decimal TotalPrice,
    string BookingStatus,
    DateTime BookingDate,
    string? SpecialRequests);

public record CreateTourBookingDto(
    Guid TourId,
    int NumberOfParticipants,
    [MaxLength(1000)] string? SpecialRequests = null);
