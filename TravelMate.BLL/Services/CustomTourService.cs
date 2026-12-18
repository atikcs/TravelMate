using Microsoft.EntityFrameworkCore;
using TravelMate.BLL.DTOs.Tours;
using TravelMate.BLL.Mapping;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class CustomTourService(
    IRepository<CustomTourRequest> requests,
    IRepository<TourDestination> destinations,
    IRepository<TourCategory> categories) : ICustomTourService
{
    public async Task<CustomTourRequestDto> Create(Guid actor, CreateCustomTourRequestDto input)
    {
        var (destination, category) = await ValidateAsync(
            input.Title,
            input.DestinationId,
            input.CategoryId,
            input.StartDate,
            input.EndDate,
            input.ParticipantCount,
            input.EstimatedBudget);

        var item = new CustomTourRequest
        {
            UserId = actor,
            Title = input.Title.Trim(),
            DestinationId = input.DestinationId,
            Destination = destination,
            CustomDestinationName = Clean(input.CustomDestinationName),
            CategoryId = input.CategoryId,
            Category = category,
            StartDate = input.StartDate,
            EndDate = input.EndDate,
            ParticipantCount = input.ParticipantCount,
            EstimatedBudget = input.EstimatedBudget,
            ItineraryNotes = Clean(input.ItineraryNotes),
            Status = "Draft",
            SubmittedAt = null,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = null
        };
        requests.Add(item);
        await requests.Save();
        return item.ToDto();
    }

    public async Task<List<CustomTourRequestDto>> Mine(Guid actor)
    {
        var items = await requests.Query()
            .AsNoTracking()
            .Include(x => x.Destination)
            .Include(x => x.Category)
            .Where(x => x.UserId == actor)
            .OrderByDescending(x => x.CreatedAt)
            .ToListAsync();
        return items.Select(x => x.ToDto()).ToList();
    }

    public async Task<CustomTourRequestDto> GetById(Guid actor, bool isAdmin, Guid id)
    {
        var item = await requests.Query()
            .AsNoTracking()
            .Include(x => x.Destination)
            .Include(x => x.Category)
            .FirstOrDefaultAsync(x => x.Id == id) ?? throw Missing();
        if (item.UserId != actor && !isAdmin) throw new ServiceError(403, "Owner or admin only");
        return item.ToDto();
    }

    public async Task<CustomTourRequestDto> Update(Guid actor, Guid id, UpdateCustomTourRequestDto input)
    {
        var item = await requests.Query()
            .Include(x => x.Destination)
            .Include(x => x.Category)
            .FirstOrDefaultAsync(x => x.Id == id) ?? throw Missing();
        if (item.UserId != actor) throw new ServiceError(403, "Owner only");
        if (item.Status != "Draft") throw new ServiceError(400, "Only draft requests can be updated");

        var (destination, category) = await ValidateAsync(
            input.Title,
            input.DestinationId,
            input.CategoryId,
            input.StartDate,
            input.EndDate,
            input.ParticipantCount,
            input.EstimatedBudget);

        item.Title = input.Title.Trim();
        item.DestinationId = input.DestinationId;
        item.Destination = destination;
        item.CustomDestinationName = Clean(input.CustomDestinationName);
        item.CategoryId = input.CategoryId;
        item.Category = category;
        item.StartDate = input.StartDate;
        item.EndDate = input.EndDate;
        item.ParticipantCount = input.ParticipantCount;
        item.EstimatedBudget = input.EstimatedBudget;
        item.ItineraryNotes = Clean(input.ItineraryNotes);
        item.UpdatedAt = DateTime.UtcNow;
        await requests.Save();
        return item.ToDto();
    }

    public async Task<CustomTourRequestDto> Submit(Guid actor, Guid id)
    {
        var item = await requests.Query()
            .Include(x => x.Destination)
            .Include(x => x.Category)
            .FirstOrDefaultAsync(x => x.Id == id) ?? throw Missing();
        if (item.UserId != actor) throw new ServiceError(403, "Owner only");
        if (item.Status != "Draft") throw new ServiceError(400, "Only draft requests can be submitted");

        item.Status = "Submitted";
        item.SubmittedAt = DateTime.UtcNow;
        item.UpdatedAt = DateTime.UtcNow;
        await requests.Save();
        return item.ToDto();
    }

    private async Task<(TourDestination? Destination, TourCategory? Category)> ValidateAsync(
        string title,
        Guid? destinationId,
        Guid? categoryId,
        DateTime startDate,
        DateTime endDate,
        int participantCount,
        decimal estimatedBudget)
    {
        if (string.IsNullOrWhiteSpace(title))
            throw new ServiceError(400, "Title is required");
        if (endDate <= startDate)
            throw new ServiceError(400, "End date must be after start date");
        if (participantCount < 1)
            throw new ServiceError(400, "Participant count must be at least 1");
        if (estimatedBudget <= 0)
            throw new ServiceError(400, "Estimated budget must be greater than zero");

        TourDestination? destination = null;
        if (destinationId.HasValue)
            destination = await destinations.Get(x => x.Id == destinationId.Value)
                ?? throw new ServiceError(400, "Destination not found");

        TourCategory? category = null;
        if (categoryId.HasValue)
            category = await categories.Get(x => x.Id == categoryId.Value)
                ?? throw new ServiceError(400, "Category not found");

        return (destination, category);
    }

    private static string? Clean(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
