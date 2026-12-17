namespace TravelMate.DAL.Model;

public class TravelProposal
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public Guid TravelRequestId { get; set; }
    public string Message { get; set; } = "";
    public string Status { get; set; } = "";
    [System.ComponentModel.DataAnnotations.Timestamp]
    public byte[] Version { get; set; } = [];
}
