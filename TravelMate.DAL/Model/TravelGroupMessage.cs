namespace TravelMate.DAL.Model;

public class TravelGroupMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TravelGroupId { get; set; }
    public Guid UserId { get; set; }
    public string Content { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
