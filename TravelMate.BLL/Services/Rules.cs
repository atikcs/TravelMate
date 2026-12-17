namespace TravelMate.BLL.Services;

public class ServiceError(int status, string message) : Exception(message)
{
    public int Status => status;
}

internal static class Rules
{
    public static ServiceError Missing() => new(404, "Record not found");
    public static void CheckDate(DateOnly date)
    {
        if (date < DateOnly.FromDateTime(DateTime.UtcNow.AddHours(6)))
            throw new ServiceError(400, "Date must be today or later in Bangladesh");
    }
}
