namespace TravelMate.DAL.Model;

public class TravelGroupMember
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TravelGroupId { get; set; }
    public Guid UserId { get; set; }
    public string Role { get; set; } = "Member";
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
}
