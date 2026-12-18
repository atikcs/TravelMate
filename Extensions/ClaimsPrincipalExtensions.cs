using System.Security.Claims;
using TravelMate.BLL.Services;

namespace TravelMate.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static Guid? TryGetUserId(this ClaimsPrincipal user)
    {
        var raw = user.FindFirst(ClaimTypes.NameIdentifier)?.Value ?? user.FindFirst("sub")?.Value;
        return Guid.TryParse(raw, out var userId) ? userId : null;
    }

    public static Guid GetUserId(this ClaimsPrincipal user) =>
        user.TryGetUserId() ?? throw new ServiceError(401, "User id claim is missing or invalid.");

    public static string? GetEmail(this ClaimsPrincipal user) =>
        user.FindFirst(ClaimTypes.Email)?.Value;

    public static string? GetFullName(this ClaimsPrincipal user) =>
        user.FindFirst(ClaimTypes.Name)?.Value;

    public static List<string> GetRoles(this ClaimsPrincipal user) =>
        user.FindAll(ClaimTypes.Role).Select(x => x.Value).Distinct().ToList();
}
