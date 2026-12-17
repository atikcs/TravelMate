namespace TravelMate.DAL.Model;

public class TransportBooking
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid ScheduleId { get; set; }
    public int Seat { get; set; }
}
