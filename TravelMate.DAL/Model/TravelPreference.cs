namespace TravelMate.DAL.Model;

public class TravelPreference
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string? PreferredSeatType { get; set; }
    public string? PreferredBusType { get; set; }
    public string? BudgetRange { get; set; }
    public string? TravelStyle { get; set; }
    public string? PreferredDepartureTime { get; set; }
    public bool ReceivePromotions { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    // Kept for the existing companion matching feature.
    public string Destination { get; set; } = "";
}
