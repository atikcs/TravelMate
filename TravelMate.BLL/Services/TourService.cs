using Microsoft.AspNetCore.Identity;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class TourService(IRepository<Tour> tours, IRepository<TourBooking> bookings) : ITourService
{
    public async Task<TourDto> Create(Guid actor, TourInput input)
    {
        CheckDate(input.Date);
        var item = new Tour { UserId = actor, Destination = input.Destination.Trim(),
            Date = input.Date, Capacity = input.Capacity };
        tours.Add(item);
        await tours.Save();
        return item.ToDto();
    }

    public async Task<List<TourDto>> List()
    {
        return (await tours.List(x => true)).Select(x => x.ToDto()).ToList();
    }

    public async Task<TourBookingDto> Book(Guid actor, Guid id)
    {
        var trip = await tours.Get(x => x.Id == id) ?? throw Missing();
        CheckDate(trip.Date);
        if (trip.Booked >= trip.Capacity) throw new ServiceError(409, "Tour full");
        trip.Booked++;
        var item = new TourBooking { UserId = actor, TourId = id };
        bookings.Add(item);
        await bookings.Save();
        return item.ToDto();
    }

    public async Task<List<TourBookingDto>> Mine(Guid actor)
    {
        return (await bookings.List(x => x.UserId == actor)).Select(x => x.ToDto()).ToList();
    }

}
