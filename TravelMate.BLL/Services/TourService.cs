using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using TravelMate.BLL.Security;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class TourService(
    IRepository<Tour> tours,
    IRepository<TourBooking> bookings,
    IRepository<TourItineraryItem> itineraryItems,
    IRepository<CustomTourRequest> customTours,
    IRepository<TourDestination> destinations,
    IRepository<TourCategory> categories) : ITourService
{
    public async Task<TourDto> Create(Guid actor, TourInput input)
    {
        var (destination, title, description, categoryName, status) = ValidateTourInput(input);
        var destEntity = await EnsureDestinationAsync(destination);
        var catEntity = await EnsureCategoryAsync(categoryName);

        var item = new Tour
        {
            UserId = actor,
            DestinationId = destEntity.Id,
            CategoryId = catEntity.Id,
            Title = title,
            Description = description,
            Destination = destEntity.Name,
            Category = catEntity.Name,
            Date = input.Date,
            EndDate = input.EndDate,
            Price = input.Price,
            Capacity = input.Capacity,
            Booked = 0,
            Status = status
        };
        tours.Add(item);
        await tours.Save();
        return item.ToDto();
    }

    public async Task<List<TourDto>> List(
        string? destination = null,
        string? category = null,
        DateOnly? date = null,
        decimal? maxPrice = null)
    {
        var items = await tours.List(x => true);
        if (!string.IsNullOrWhiteSpace(destination))
            items = items.Where(x => x.Destination.Contains(destination.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        if (!string.IsNullOrWhiteSpace(category))
            items = items.Where(x => x.Category.Equals(category.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        if (date.HasValue)
            items = items.Where(x => x.Date == date.Value).ToList();
        if (maxPrice.HasValue)
            items = items.Where(x => x.Price <= maxPrice.Value).ToList();

        return items.OrderBy(x => x.Date).ThenByDescending(x => x.CreatedAt).Select(x => x.ToDto()).ToList();
    }

    public async Task<TourDto> GetById(Guid id)
    {
        var item = await tours.Get(x => x.Id == id) ?? throw Missing();
        return item.ToDto();
    }

    public async Task<TourDto> Update(Guid actor, string role, Guid id, TourInput input)
    {
        var item = await tours.Get(x => x.Id == id) ?? throw Missing();
        if (role != "Admin" && item.UserId != actor) throw new ServiceError(403, "Owner or Admin only");

        var (destination, title, description, categoryName, status) = ValidateTourInput(input);
        if (input.Capacity < item.Booked)
            throw new ServiceError(400, "Capacity cannot be less than booked participants");

        var destEntity = await EnsureDestinationAsync(destination);
        var catEntity = await EnsureCategoryAsync(categoryName);

        item.DestinationId = destEntity.Id;
        item.CategoryId = catEntity.Id;
        item.Title = title;
        item.Description = description;
        item.Destination = destEntity.Name;
        item.Category = catEntity.Name;
        item.Date = input.Date;
        item.EndDate = input.EndDate;
        item.Price = input.Price;
        item.Capacity = input.Capacity;
        item.Status = status;

        await tours.Save();
        return item.ToDto();
    }

    public async Task Delete(Guid actor, string role, Guid id)
    {
        var item = await tours.Get(x => x.Id == id) ?? throw Missing();
        if (role != "Admin" && item.UserId != actor) throw new ServiceError(403, "Owner or Admin only");

        var items = await itineraryItems.ListTracked(x => x.TourId == id);
        itineraryItems.RemoveRange(items);

        var tourBookings = await bookings.ListTracked(x => x.TourId == id);
        bookings.RemoveRange(tourBookings);

        tours.Remove(item);
        await tours.Save();
    }

    public async Task<List<TourItineraryItemDto>> GetItinerary(Guid tourId)
    {
        _ = await tours.Get(x => x.Id == tourId) ?? throw Missing();
        var items = await itineraryItems.List(x => x.TourId == tourId);
        return items
            .OrderBy(x => x.DayNumber)
            .ThenBy(x => x.SortOrder)
            .ThenBy(x => x.StartTime)
            .Select(x => x.ToDto())
            .ToList();
    }

    public async Task<TourItineraryItemDto> AddItineraryItem(Guid actor, string role, Guid tourId, ItineraryItemInput input)
    {
        var tour = await tours.Get(x => x.Id == tourId) ?? throw Missing();
        if (role != "Admin" && tour.UserId != actor) throw new ServiceError(403, "Owner or Admin only");
        ValidateItineraryInput(input);

        var item = new TourItineraryItem
        {
            TourId = tourId,
            DayNumber = input.DayNumber,
            Title = input.Title.Trim(),
            Description = input.Description?.Trim() ?? "",
            Location = input.Location?.Trim() ?? "",
            StartTime = input.StartTime,
            EndTime = input.EndTime,
            SortOrder = input.SortOrder
        };
        itineraryItems.Add(item);
        await itineraryItems.Save();
        return item.ToDto();
    }

    public async Task<TourItineraryItemDto> UpdateItineraryItem(Guid actor, string role, Guid itemId, ItineraryItemInput input)
    {
        var item = await itineraryItems.Get(x => x.Id == itemId) ?? throw Missing();
        var tour = await tours.Get(x => x.Id == item.TourId) ?? throw Missing();
        if (role != "Admin" && tour.UserId != actor) throw new ServiceError(403, "Owner or Admin only");
        ValidateItineraryInput(input);

        item.DayNumber = input.DayNumber;
        item.Title = input.Title.Trim();
        item.Description = input.Description?.Trim() ?? "";
        item.Location = input.Location?.Trim() ?? "";
        item.StartTime = input.StartTime;
        item.EndTime = input.EndTime;
        item.SortOrder = input.SortOrder;

        await itineraryItems.Save();
        return item.ToDto();
    }

    public async Task<CustomTourRequestDto> CreateCustomTour(Guid actor, CustomTourInput input)
    {
        var (title, destination, categoryName, notes) = ValidateCustomTourInput(input);
        var destEntity = await EnsureDestinationAsync(destination);
        var catEntity = await EnsureCategoryAsync(categoryName);

        var item = new CustomTourRequest
        {
            UserId = actor,
            DestinationId = destEntity.Id,
            CategoryId = catEntity.Id,
            Title = title,
            Destination = destEntity.Name,
            Category = catEntity.Name,
            StartDate = input.StartDate,
            EndDate = input.EndDate,
            Participants = input.Participants,
            Budget = input.Budget,
            ItineraryNotes = notes,
            Status = "Draft"
        };
        customTours.Add(item);
        await customTours.Save();
        return item.ToDto();
    }

    public async Task<List<CustomTourRequestDto>> MyCustomTours(Guid actor)
    {
        var items = await customTours.List(x => x.UserId == actor);
        return items.OrderByDescending(x => x.CreatedAt).Select(x => x.ToDto()).ToList();
    }

    public async Task<CustomTourRequestDto> GetCustomTour(Guid actor, string role, Guid id)
    {
        var item = await customTours.Get(x => x.Id == id) ?? throw Missing();
        if (role is not (AppRoles.Admin or AppRoles.TransportOperator or "Operator") && item.UserId != actor)
            throw new ServiceError(403, "Owner or Admin only");
        return item.ToDto();
    }

    public async Task<CustomTourRequestDto> UpdateCustomTour(Guid actor, Guid id, CustomTourInput input)
    {
        var item = await customTours.Get(x => x.Id == id) ?? throw Missing();
        if (item.UserId != actor) throw new ServiceError(403, "Owner only");
        if (item.Status != "Draft") throw new ServiceError(409, "Submitted custom tour cannot be edited");

        var (title, destination, categoryName, notes) = ValidateCustomTourInput(input);
        var destEntity = await EnsureDestinationAsync(destination);
        var catEntity = await EnsureCategoryAsync(categoryName);

        item.DestinationId = destEntity.Id;
        item.CategoryId = catEntity.Id;
        item.Title = title;
        item.Destination = destEntity.Name;
        item.Category = catEntity.Name;
        item.StartDate = input.StartDate;
        item.EndDate = input.EndDate;
        item.Participants = input.Participants;
        item.Budget = input.Budget;
        item.ItineraryNotes = notes;

        await customTours.Save();
        return item.ToDto();
    }

    public async Task<CustomTourRequestDto> SubmitCustomTour(Guid actor, Guid id)
    {
        var item = await customTours.Get(x => x.Id == id) ?? throw Missing();
        if (item.UserId != actor) throw new ServiceError(403, "Owner only");
        if (item.Status != "Draft") throw new ServiceError(409, "Already submitted");

        CheckDate(item.StartDate);
        item.Status = "Submitted";
        item.SubmittedAt = DateTime.UtcNow;
        await customTours.Save();
        return item.ToDto();
    }

    public Task<TourBookingDto> Book(Guid actor, Guid id) =>
        Book(actor, new TourBookingInput(id, 1));

    public async Task<TourBookingDto> Book(Guid actor, TourBookingInput input)
    {
        var tour = await tours.Get(x => x.Id == input.TourId) ?? throw Missing();
        if (tour.Status != "Published")
            throw new ServiceError(409, "Tour is not open for booking");

        CheckDate(tour.Date);
        if (input.Participants < 1)
            throw new ServiceError(400, "Participants must be at least 1");
        if (tour.Booked + input.Participants > tour.Capacity)
            throw new ServiceError(409, tour.Booked >= tour.Capacity ? "Tour full" : "Not enough spots remaining");

        var existing = await bookings.Get(x => x.TourId == tour.Id && x.UserId == actor);
        if (existing != null) throw new ConflictException();

        tour.Booked += input.Participants;
        var item = new TourBooking
        {
            UserId = actor,
            TourId = tour.Id,
            Participants = input.Participants,
            TotalPrice = tour.Price * input.Participants,
            Status = "Confirmed"
        };
        bookings.Add(item);
        await bookings.Save();
        return item.ToDto();
    }

    public async Task<List<TourBookingDto>> Mine(Guid actor)
    {
        var items = await bookings.List(x => x.UserId == actor);
        return items.OrderByDescending(x => x.BookedAt).Select(x => x.ToDto()).ToList();
    }

    private async Task<TourDestination> EnsureDestinationAsync(string name)
    {
        var existing = (await destinations.ListTracked(x => true))
            .FirstOrDefault(x => x.Name.Equals(name, StringComparison.OrdinalIgnoreCase));
        if (existing != null) return existing;

        var entity = new TourDestination { Name = name };
        destinations.Add(entity);
        return entity;
    }

    private async Task<TourCategory> EnsureCategoryAsync(string name)
    {
        var existing = (await categories.ListTracked(x => true))
            .FirstOrDefault(x => x.Name.Equals(name, StringComparison.OrdinalIgnoreCase));
        if (existing != null) return existing;

        var entity = new TourCategory { Name = name };
        categories.Add(entity);
        return entity;
    }

    private static (string Destination, string Title, string Description, string Category, string Status) ValidateTourInput(TourInput input)
    {
        CheckDate(input.Date);
        if (input.EndDate.HasValue && input.EndDate.Value < input.Date)
            throw new ServiceError(400, "End date must be on or after start date");

        var destination = input.Destination.Trim();
        if (string.IsNullOrWhiteSpace(destination))
            throw new ServiceError(400, "Destination is required");

        var title = string.IsNullOrWhiteSpace(input.Title) ? $"{destination} Tour" : input.Title.Trim();
        var description = input.Description?.Trim() ?? "";
        var category = string.IsNullOrWhiteSpace(input.Category) ? "General" : input.Category.Trim();
        var status = string.IsNullOrWhiteSpace(input.Status) ? "Published" : input.Status.Trim();
        return (destination, title, description, category, status);
    }

    private static void ValidateItineraryInput(ItineraryItemInput input)
    {
        if (string.IsNullOrWhiteSpace(input.Title))
            throw new ServiceError(400, "Itinerary item title is required");
        if (input.StartTime.HasValue && input.EndTime.HasValue && input.EndTime.Value < input.StartTime.Value)
            throw new ServiceError(400, "End time must be after start time");
    }

    private static (string Title, string Destination, string Category, string Notes) ValidateCustomTourInput(CustomTourInput input)
    {
        CheckDate(input.StartDate);
        if (input.EndDate.HasValue && input.EndDate.Value < input.StartDate)
            throw new ServiceError(400, "End date must be on or after start date");

        var title = input.Title.Trim();
        var destination = input.Destination.Trim();
        if (string.IsNullOrWhiteSpace(title) || string.IsNullOrWhiteSpace(destination))
            throw new ServiceError(400, "Title and destination are required");

        var category = string.IsNullOrWhiteSpace(input.Category) ? "Custom" : input.Category.Trim();
        var notes = input.ItineraryNotes?.Trim() ?? "";
        return (title, destination, category, notes);
    }
}
