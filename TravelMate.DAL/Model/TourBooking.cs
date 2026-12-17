namespace TravelMate.DAL.Model;

public class TourBooking
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid TourId { get; set; }
}
