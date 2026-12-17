namespace TravelMate.DAL.Model;

public class TravelGroup
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TravelRequestId { get; set; }
    public Guid OwnerId { get; set; }
    public string Destination { get; set; } = "";
    public DateOnly Date { get; set; }
    public int MaxMembers { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
