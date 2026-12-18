namespace TravelMate.DAL.Model;

public class TourBooking
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid TourId { get; set; }
    public int Participants { get; set; } = 1;
    public decimal TotalPrice { get; set; }
    public string Status { get; set; } = "Confirmed";
    public DateTime BookedAt { get; set; } = DateTime.UtcNow;
}
