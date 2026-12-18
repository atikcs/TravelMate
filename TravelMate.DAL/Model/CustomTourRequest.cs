namespace TravelMate.DAL.Model;

public class CustomTourRequest
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Title { get; set; } = "";
    public Guid? DestinationId { get; set; }
    public string? CustomDestinationName { get; set; }
    public Guid? CategoryId { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public int ParticipantCount { get; set; }
    public decimal EstimatedBudget { get; set; }
    public string? ItineraryNotes { get; set; }
    public string Status { get; set; } = "Draft";
    public DateTime? SubmittedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public TourDestination? Destination { get; set; }
    public TourCategory? Category { get; set; }
}
