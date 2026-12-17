namespace TravelMate.DAL.Model;

public class TravelRequest
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Destination { get; set; } = "";
    public DateOnly Date { get; set; }
    public int MaxMembers { get; set; }
    public int Members { get; set; }
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
