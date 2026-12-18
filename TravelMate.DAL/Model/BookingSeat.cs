namespace TravelMate.DAL.Model;

public class BookingSeat
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TransportBookingId { get; set; }
    public Guid ScheduleId { get; set; }
    public Guid SeatId { get; set; }
    public int SeatNumber { get; set; }
    public decimal Price { get; set; }
    public bool IsActive { get; set; } = true;
}
