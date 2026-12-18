namespace TravelMate.DAL.Model;

public class Transport
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid OperatorId { get; set; }
    public string Name { get; set; } = "";
    public string Code { get; set; } = "";
    public string Mode { get; set; } = "";
    public int TotalSeats { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
