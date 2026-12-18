namespace TravelMate.DAL.Model;

public class TransportBooking
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid ScheduleId { get; set; }
    public int Seat { get; set; }
    public string BookingReference { get; set; } = "";
    public string Status { get; set; } = "Confirmed";
    public int SeatCount { get; set; } = 1;
    public decimal TotalAmount { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? CancelledAt { get; set; }
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
