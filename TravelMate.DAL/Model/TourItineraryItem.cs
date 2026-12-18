namespace TravelMate.DAL.Model;

public class TourItineraryItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TourId { get; set; }
    public int DayNumber { get; set; }
    public string Title { get; set; } = "";
    public string? Description { get; set; }
    public string? Location { get; set; }
    public TimeSpan? StartTime { get; set; }
    public TimeSpan? EndTime { get; set; }
    public int OrderIndex { get; set; }
    public Tour Tour { get; set; } = null!;
}
