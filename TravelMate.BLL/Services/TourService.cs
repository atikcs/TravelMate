using Microsoft.EntityFrameworkCore;
using TravelMate.BLL.DTOs.Tours;
using TravelMate.BLL.Mapping;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class TourService(
    IRepository<Tour> tours,
    IRepository<TourBooking> bookings,
    IRepository<TourDestination> destinations,
    IRepository<TourCategory> categories) : ITourService
{
    private static readonly string[] Statuses = ["Draft", "Published", "Cancelled", "Completed"];

    public async Task<List<TourDto>> List(TourFilterDto filter)
    {
        var query = tours.Query().AsNoTracking()
            .Include(x => x.Destination)
            .Include(x => x.Category)
            .Where(x => x.Status == "Published");

        if (filter.DestinationId.HasValue)
            query = query.Where(x => x.DestinationId == filter.DestinationId.Value);
        if (filter.CategoryId.HasValue)
            query = query.Where(x => x.CategoryId == filter.CategoryId.Value);
        if (filter.MinPrice.HasValue)
            query = query.Where(x => x.PricePerPerson >= filter.MinPrice.Value);
        if (filter.MaxPrice.HasValue)
            query = query.Where(x => x.PricePerPerson <= filter.MaxPrice.Value);
        if (filter.StartDate.HasValue)
            query = query.Where(x => x.StartDate >= filter.StartDate.Value);
        if (!string.IsNullOrWhiteSpace(filter.Search))
        {
            var term = filter.Search.Trim().ToLower();
            query = query.Where(x =>
                x.Title.ToLower().Contains(term) ||
                x.Description.ToLower().Contains(term) ||
                x.Destination.Name.ToLower().Contains(term) ||
                (x.Destination.City != null && x.Destination.City.ToLower().Contains(term)) ||
                x.Destination.Country.ToLower().Contains(term));
        }

        var items = await query.OrderBy(x => x.StartDate).ToListAsync();
        return items.Select(x => x.ToDto()).ToList();
    }

    public async Task<TourDetailDto> GetById(Guid id)
    {
        var item = await tours.Query().AsNoTracking()
            .Include(x => x.Destination)
            .Include(x => x.Category)
            .Include(x => x.ItineraryItems)
            .FirstOrDefaultAsync(x => x.Id == id) ?? throw Missing();
        return item.ToDetailDto();
    }

    public async Task<TourDetailDto> Create(Guid actor, CreateTourDto input)
    {
        await Validate(input.Title, input.Description, input.DestinationId, input.CategoryId,
            input.PricePerPerson, input.StartDate, input.EndDate, input.MaxParticipants, input.MinParticipants);
        var item = new Tour
        {
            Title = input.Title.Trim(),
            Description = input.Description.Trim(),
            DestinationId = input.DestinationId,
            CategoryId = input.CategoryId,
            PricePerPerson = input.PricePerPerson,
            StartDate = input.StartDate,
            EndDate = input.EndDate,
            MaxParticipants = input.MaxParticipants,
            MinParticipants = input.MinParticipants,
            CurrentParticipants = 0,
            Status = ResolveStatus(input.Status, "Published"),
            CreatedByUserId = actor,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = null
        };
        tours.Add(item);
        await tours.Save();
        return await GetById(item.Id);
    }

    public async Task<TourDetailDto> Update(Guid id, UpdateTourDto input)
    {
        var item = await tours.Get(x => x.Id == id) ?? throw Missing();
        await Validate(input.Title, input.Description, input.DestinationId, input.CategoryId,
            input.PricePerPerson, input.StartDate, input.EndDate, input.MaxParticipants, input.MinParticipants);
        if (input.MaxParticipants < item.CurrentParticipants)
            throw new ServiceError(400, "MaxParticipants cannot be less than current participants");

        item.Title = input.Title.Trim();
        item.Description = input.Description.Trim();
        item.DestinationId = input.DestinationId;
        item.CategoryId = input.CategoryId;
        item.PricePerPerson = input.PricePerPerson;
        item.StartDate = input.StartDate;
        item.EndDate = input.EndDate;
        item.MaxParticipants = input.MaxParticipants;
        item.MinParticipants = input.MinParticipants;
        item.Status = ResolveStatus(input.Status, item.Status);
        item.UpdatedAt = DateTime.UtcNow;
        await tours.Save();
        return await GetById(item.Id);
    }

    public async Task<bool> Delete(Guid id)
    {
        var item = await tours.Get(x => x.Id == id) ?? throw Missing();
        var existing = await bookings.List(x => x.TourId == id);
        if (existing.Any(x => x.BookingStatus == "Confirmed"))
            throw new ServiceError(400, "Tour has confirmed bookings");
        if (existing.Count > 0)
        {
            item.Status = "Cancelled";
            item.UpdatedAt = DateTime.UtcNow;
            await tours.Save();
            return true;
        }
        tours.Remove(item);
        await tours.Save();
        return false;
    }

    private async Task Validate(
        string title,
        string description,
        Guid destinationId,
        Guid categoryId,
        decimal pricePerPerson,
        DateTime startDate,
        DateTime endDate,
        int maxParticipants,
        int minParticipants)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ServiceError(400, "Title is required");
        if (string.IsNullOrWhiteSpace(description))
            throw new ServiceError(400, "Description is required");
        if (endDate <= startDate)
            throw new ServiceError(400, "End date must be after start date");
        if (pricePerPerson <= 0)
            throw new ServiceError(400, "Price must be greater than zero");
        if (maxParticipants < 1)
            throw new ServiceError(400, "Max participants must be at least 1");
        if (minParticipants < 1)
            throw new ServiceError(400, "Min participants must be at least 1");
        if (minParticipants > maxParticipants)
            throw new ServiceError(400, "Min participants cannot exceed max participants");
        if (await destinations.Get(x => x.Id == destinationId) == null)
            throw new ServiceError(400, "Destination not found");
        if (await categories.Get(x => x.Id == categoryId) == null)
            throw new ServiceError(400, "Category not found");
    }

    private static string ResolveStatus(string? status, string fallback)
    {
        if (string.IsNullOrWhiteSpace(status)) return fallback;
        var value = status.Trim();
        if (!Statuses.Contains(value))
            throw new ServiceError(400, "Invalid status");
        return value;
    }
}
