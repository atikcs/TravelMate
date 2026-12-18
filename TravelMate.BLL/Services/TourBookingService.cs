using Microsoft.EntityFrameworkCore;
using TravelMate.BLL.DTOs.Tours;
using TravelMate.BLL.Mapping;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class TourBookingService(
    IRepository<Tour> tours,
    IRepository<TourBooking> bookings) : ITourBookingService
{
    public async Task<TourBookingDto> Create(Guid actor, CreateTourBookingDto input)
    {
        if (input.NumberOfParticipants < 1)
            throw new ServiceError(400, "Number of participants must be at least 1");

        var tour = await tours.Query()
            .Include(x => x.Destination)
            .FirstOrDefaultAsync(x => x.Id == input.TourId) ?? throw Missing();

        if (tour.Status != "Published")
            throw new ServiceError(400, "Tour is not published");
        if (tour.StartDate <= DateTime.UtcNow)
            throw new ServiceError(400, "Tour has already started");
        if (tour.CurrentParticipants + input.NumberOfParticipants > tour.MaxParticipants)
            throw new ServiceError(400, "Not enough available seats");

        var item = new TourBooking
        {
            TourId = tour.Id,
            Tour = tour,
            UserId = actor,
            NumberOfParticipants = input.NumberOfParticipants,
            TotalPrice = tour.PricePerPerson * input.NumberOfParticipants,
            BookingStatus = "Confirmed",
            BookingDate = DateTime.UtcNow,
            SpecialRequests = string.IsNullOrWhiteSpace(input.SpecialRequests)
                ? null
                : input.SpecialRequests.Trim()
        };
        tour.CurrentParticipants += input.NumberOfParticipants;
        bookings.Add(item);
        await bookings.Save();
        return item.ToDto();
    }

    public async Task<List<TourBookingDto>> Mine(Guid actor)
    {
        var items = await bookings.Query()
            .AsNoTracking()
            .Include(x => x.Tour)
            .ThenInclude(x => x.Destination)
            .Where(x => x.UserId == actor)
            .OrderByDescending(x => x.BookingDate)
            .ToListAsync();
        return items.Select(x => x.ToDto()).ToList();
    }
}
