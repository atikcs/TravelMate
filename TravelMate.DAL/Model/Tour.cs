namespace TravelMate.DAL.Model;

public class Tour
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid? DestinationId { get; set; }
    public Guid? CategoryId { get; set; }
    public string Title { get; set; } = "";
    public string Description { get; set; } = "";
    public string Destination { get; set; } = "";
    public string Category { get; set; } = "General";
    public DateOnly Date { get; set; }
    public DateOnly? EndDate { get; set; }
    public decimal Price { get; set; }
    public int Capacity { get; set; }
    public int Booked { get; set; }
    public string Status { get; set; } = "Published";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
