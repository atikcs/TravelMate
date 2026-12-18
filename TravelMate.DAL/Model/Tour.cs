namespace TravelMate.DAL.Model;

public class Tour
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public Guid DestinationId { get; set; }
    public Guid CategoryId { get; set; }
    public decimal PricePerPerson { get; set; }
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public int MaxParticipants { get; set; }
    public int MinParticipants { get; set; }
    public int CurrentParticipants { get; set; }
    public string Status { get; set; } = "Published";
    public Guid CreatedByUserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
    public TourDestination Destination { get; set; } = null!;
    public TourCategory Category { get; set; } = null!;
    public List<TourItineraryItem> ItineraryItems { get; set; } = [];
    public List<TourBooking> Bookings { get; set; } = [];
}
