namespace TravelMate.DAL.Model;

public class Schedule
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid? TransportId { get; set; }
    public Guid? RouteId { get; set; }
    public string Mode { get; set; } = "";
    public string Origin { get; set; } = "";
    public string Destination { get; set; } = "";
    public DateOnly Date { get; set; }
    public TimeOnly? DepartureTime { get; set; }
    public int Seats { get; set; }
    public decimal Price { get; set; }
    public string Status { get; set; } = "Scheduled";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
