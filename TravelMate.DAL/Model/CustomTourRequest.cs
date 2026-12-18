namespace TravelMate.DAL.Model;

public class CustomTourRequest
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid? DestinationId { get; set; }
    public Guid? CategoryId { get; set; }
    public string Title { get; set; } = "";
    public string Destination { get; set; } = "";
    public string Category { get; set; } = "Custom";
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public int Participants { get; set; }
    public decimal? Budget { get; set; }
    public string ItineraryNotes { get; set; } = "";
    public string Status { get; set; } = "Draft";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? SubmittedAt { get; set; }
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
