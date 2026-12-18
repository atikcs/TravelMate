using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using TravelMate.BLL.Configurations;
using TravelMate.BLL.Security;

namespace TravelMate.Extensions;

public static class JwtAuthenticationExtensions
{
    public static IServiceCollection AddSharedJwtAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        var jwtSection = configuration.GetSection(JwtSettings.SectionName);
        var settings = jwtSection.Get<JwtSettings>()
            ?? throw new InvalidOperationException("Jwt settings are missing from configuration.");

        if (string.IsNullOrWhiteSpace(settings.Key) || Encoding.UTF8.GetByteCount(settings.Key) < 32)
            throw new InvalidOperationException("Jwt:Key must be at least 32 bytes. Use user secrets or environment variables in production.");

        services.Configure<JwtSettings>(jwtSection);

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(settings.Key));
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
        {
            options.MapInboundClaims = false;
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidIssuer = settings.Issuer,
                ValidateAudience = true,
                ValidAudience = settings.Audience,
                ValidateLifetime = true,
                ClockSkew = TimeSpan.Zero,
                ValidateIssuerSigningKey = true,
                IssuerSigningKey = key,
                ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
                RoleClaimType = ClaimTypes.Role
            };
        });

        services.AddAuthorization(options =>
        {
            options.AddPolicy("RequireAdmin", policy => policy.RequireRole(AppRoles.Admin));
            options.AddPolicy("RequireTraveler", policy => policy.RequireRole(AppRoles.Traveler));
            options.AddPolicy("RequireTransportOperator", policy => policy.RequireRole(AppRoles.TransportOperator));
        });

        return services;
    }
}
