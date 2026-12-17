using TravelMate.BLL.Services;

namespace TravelMate.BLL.Security;

public static class PasswordRules
{
    public static void Validate(string password)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length < 8)
            throw new ServiceError(400, "Password must be at least 8 characters long.");
        if (!password.Any(char.IsLetter) || !password.Any(char.IsDigit))
            throw new ServiceError(400, "Password must contain at least one letter and one digit.");
    }
}
