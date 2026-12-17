namespace TravelMate.DAL.Model;

public class Tour
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public string Destination { get; set; } = "";
    public DateOnly Date { get; set; }
    public int Capacity { get; set; }
    public int Booked { get; set; }
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
