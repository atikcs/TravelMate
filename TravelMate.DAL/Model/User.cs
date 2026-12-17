namespace TravelMate.DAL.Model;

public class User
{
    public string Role { get; set; } = "Traveler";
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
}
