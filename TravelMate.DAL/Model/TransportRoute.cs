namespace TravelMate.DAL.Model;

public class TransportRoute
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Origin { get; set; } = "";
    public string Destination { get; set; } = "";
    public int? DistanceKm { get; set; }
    public int? EstimatedMinutes { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
