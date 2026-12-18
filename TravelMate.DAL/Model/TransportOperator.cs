namespace TravelMate.DAL.Model;

public class TransportOperator
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Name { get; set; } = "";
    public string ContactInfo { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
