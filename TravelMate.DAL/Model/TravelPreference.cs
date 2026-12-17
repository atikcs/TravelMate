namespace TravelMate.DAL.Model;

public class TravelPreference
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Destination { get; set; } = "";
}
