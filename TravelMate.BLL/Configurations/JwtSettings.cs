namespace TravelMate.BLL.Configurations;

public class JwtSettings
{
    public const string SectionName = "Jwt";

    public string Key { get; set; } = "";
    public string Issuer { get; set; } = "TravelMate";
    public string Audience { get; set; } = "TravelMate.Local";
    public int AccessTokenMinutes { get; set; } = 30;
    public int RefreshTokenDays { get; set; } = 7;
}
