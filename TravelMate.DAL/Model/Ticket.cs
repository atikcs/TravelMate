namespace TravelMate.DAL.Model;

public class Ticket
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TransportBookingId { get; set; }
    public Guid UserId { get; set; }
    public Guid ScheduleId { get; set; }
    public string TicketNumber { get; set; } = "";
    public string PassengerEmail { get; set; } = "";
    public string Origin { get; set; } = "";
    public string Destination { get; set; } = "";
    public DateOnly TravelDate { get; set; }
    public string Mode { get; set; } = "";
    public string SeatsSummary { get; set; } = "";
    public decimal TotalAmount { get; set; }
    public string Status { get; set; } = "Issued";
    public DateTime IssuedAt { get; set; } = DateTime.UtcNow;
}
