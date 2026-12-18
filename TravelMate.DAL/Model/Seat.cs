namespace TravelMate.DAL.Model;

public class Seat
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ScheduleId { get; set; }
    public int SeatNumber { get; set; }
    public string SeatCode { get; set; } = "";
    public string Class { get; set; } = "Standard";
    public string Status { get; set; } = "Available";
    public Guid? HeldByUserId { get; set; }
    public DateTime? HeldUntil { get; set; }
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
