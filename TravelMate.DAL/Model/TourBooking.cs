namespace TravelMate.DAL.Model;

public class TourBooking
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TourId { get; set; }
    public Guid UserId { get; set; }
    public int NumberOfParticipants { get; set; }
    public decimal TotalPrice { get; set; }
    public string BookingStatus { get; set; } = "Confirmed";
    public DateTime BookingDate { get; set; } = DateTime.UtcNow;
    public string? SpecialRequests { get; set; }
    public Tour Tour { get; set; } = null!;
}
