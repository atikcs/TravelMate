using Microsoft.AspNetCore.Identity;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class TransportService(IRepository<Schedule> schedules, IRepository<TransportBooking> bookings) : ITransportService
{
    public async Task<ScheduleDto> Publish(Guid actor, ScheduleInput input)
    {
        CheckDate(input.Date);
        if (input.Origin.Trim().Equals(input.Destination.Trim(), StringComparison.OrdinalIgnoreCase))
            throw new ServiceError(400, "Choose two different cities");
        var item = new Schedule { UserId = actor, Mode = input.Mode, Origin = input.Origin.Trim(),
            Destination = input.Destination.Trim(), Date = input.Date, Seats = input.Seats };
        schedules.Add(item);
        await schedules.Save();
        return item.ToDto();
    }

    public async Task<List<ScheduleDto>> List()
    {
        return (await schedules.List(x => true)).Select(x => x.ToDto()).ToList();
    }

    public async Task<TransportBookingDto> Reserve(Guid actor, Guid id, SeatInput input)
    {
        var trip = await schedules.Get(x => x.Id == id) ?? throw Missing();
        CheckDate(trip.Date);
        if (input.Seat > trip.Seats) throw new ServiceError(400, "Seat outside range");
        var item = new TransportBooking { UserId = actor, ScheduleId = id, Seat = input.Seat };
        bookings.Add(item);
        await bookings.Save();
        return item.ToDto();
    }

    public async Task<List<TransportBookingDto>> Mine(Guid actor)
    {
        return (await bookings.List(x => x.UserId == actor)).Select(x => x.ToDto()).ToList();
    }

}
