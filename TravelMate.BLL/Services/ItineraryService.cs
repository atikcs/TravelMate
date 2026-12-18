using TravelMate.BLL.DTOs.Tours;
using TravelMate.BLL.Mapping;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class ItineraryService(
    IRepository<TourItineraryItem> items,
    IRepository<Tour> tours) : IItineraryService
{
    public async Task<List<TourItineraryItemDto>> List(Guid tourId)
    {
        _ = await tours.Get(x => x.Id == tourId) ?? throw Missing();
        var list = await items.List(x => x.TourId == tourId);
        return list
            .OrderBy(x => x.DayNumber)
            .ThenBy(x => x.OrderIndex)
            .Select(x => x.ToDto())
            .ToList();
    }

    public async Task<TourItineraryItemDto> Add(Guid tourId, CreateItineraryItemDto input)
    {
        var tour = await tours.Get(x => x.Id == tourId) ?? throw Missing();
        EnsureDay(tour, input.DayNumber);
        var item = new TourItineraryItem
        {
            TourId = tourId,
            DayNumber = input.DayNumber,
            Title = CleanTitle(input.Title),
            Description = input.Description,
            Location = input.Location,
            StartTime = input.StartTime,
            EndTime = input.EndTime,
            OrderIndex = input.OrderIndex
        };
        items.Add(item);
        await items.Save();
        return item.ToDto();
    }

    public async Task<TourItineraryItemDto> Update(Guid id, UpdateItineraryItemDto input)
    {
        var item = await items.Get(x => x.Id == id) ?? throw Missing();
        var tour = await tours.Get(x => x.Id == item.TourId) ?? throw Missing();
        EnsureDay(tour, input.DayNumber);
        item.DayNumber = input.DayNumber;
        item.Title = CleanTitle(input.Title);
        item.Description = input.Description;
        item.Location = input.Location;
        item.StartTime = input.StartTime;
        item.EndTime = input.EndTime;
        item.OrderIndex = input.OrderIndex;
        await items.Save();
        return item.ToDto();
    }

    private static string CleanTitle(string title)
    {
        var value = title.Trim();
        if (string.IsNullOrWhiteSpace(value))
            throw new ServiceError(400, "Title is required");
        return value;
    }

    private static void EnsureDay(Tour tour, int dayNumber)
    {
        var days = (tour.EndDate.Date - tour.StartDate.Date).Days + 1;
        if (dayNumber < 1 || dayNumber > days)
            throw new ServiceError(400, $"Day number must be between 1 and {days}");
    }
}
