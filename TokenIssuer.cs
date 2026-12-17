using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
namespace TravelMate;

public class TokenIssuer(SymmetricSecurityKey key)
{
    public string Create(Guid id, string role)
    {
        var jwt = new JwtSecurityToken("TravelMate", "TravelMate.Local",
            [new Claim("sub", id.ToString()), new Claim("role", role)],
            expires: DateTime.UtcNow.AddMinutes(30),
            signingCredentials: new SigningCredentials(key, SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(jwt);
    }
}
