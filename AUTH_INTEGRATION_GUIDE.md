# TravelMate Auth & User Module — Integration Guide

This guide is for the three teammate modules (Companion, Tour, Transport). The Authentication + User Management module is implemented on branch `feature/auth-user-module`.

## What was added

- **Entities (DAL):** `User`, `Role`, `UserRole`, `RefreshToken`, `PasswordResetToken`, `TravelPreference`
- **Shared security (BLL):** `TravelMate.BLL.Security.AppRoles`, `PasswordRules`, `JwtTokenService`; `TravelMate.BLL.Configurations.JwtSettings`
- **Shared API setup (root project):**
  - `Extensions/JwtAuthenticationExtensions.cs` — `services.AddSharedJwtAuthentication(builder.Configuration)`
  - `Extensions/ClaimsPrincipalExtensions.cs` — `User.GetUserId()`, `User.GetEmail()`, `User.GetFullName()`, `User.GetRoles()`
  - `Extensions/SwaggerExtensions.cs` — Swagger UI with the **Authorize** (Bearer) button
- **Controllers:** `AuthController` (`[Route("api/auth")]`) and `UsersController` (`[Route("api/users")]`)

## Roles and authorization

Use the shared constants in `TravelMate.BLL.Security.AppRoles` — never hardcode role strings:

```csharp
using TravelMate.BLL.Security;

[Authorize]                                        // any logged-in user
[Authorize(Roles = AppRoles.Admin)]                // Admin only
[Authorize(Roles = AppRoles.Traveler)]             // Traveler only
[Authorize(Roles = AppRoles.TransportOperator)]    // "Transport Operator"

// Named policies registered by AddSharedJwtAuthentication:
[Authorize(Policy = "RequireAdmin")]
[Authorize(Policy = "RequireTraveler")]
[Authorize(Policy = "RequireTransportOperator")]
```

| Constant | Value |
| --- | --- |
| `AppRoles.Admin` | `Admin` |
| `AppRoles.Traveler` | `Traveler` |
| `AppRoles.TransportOperator` | `Transport Operator` |

The existing `TransportController` now uses `AppRoles.TransportOperator` (the legacy `Operator` role value was migrated to `Transport Operator`).

## Reading the logged-in user

JWT tokens contain `ClaimTypes.NameIdentifier`, `sub`, `ClaimTypes.Email`, `ClaimTypes.Name`, and one `ClaimTypes.Role` per role. Add `using TravelMate.Extensions;` and read claims safely:

```csharp
var userId = User.GetUserId();          // Guid, throws 401 ServiceError if missing
var email  = User.GetEmail();           // string?
var roles  = User.GetRoles();           // List<string>
var isAdmin = User.IsInRole(AppRoles.Admin);
```

The existing `User.FindFirst("sub")!.Value` pattern in Companion/Tour/Transport controllers still works because `sub` is included in every token. New code should prefer `User.GetUserId()`.

Public registration always assigns the `Traveler` role. `Admin` and `Transport Operator` roles must be assigned server-side (seeder or database/admin flow) — the public API does not accept a role on register.

## Configuration

`JwtSettings` binds to the `Jwt` section:

```json
"Jwt": {
  "Key": "TravelMate-dev-only-signing-key-change-in-production-2026!",
  "Issuer": "TravelMate",
  "Audience": "TravelMate.Local",
  "AccessTokenMinutes": 30,
  "RefreshTokenDays": 7
}
```

- `appsettings.json` contains a **development-only placeholder key**. Never put a real production key in the repository.
- Locally override with User Secrets (recommended) or environment variables:
  ```powershell
  dotnet user-secrets set "Jwt:Key" "<a 32+ byte random secret>" --project TravelMate.csproj
  dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<your SQL Server connection string>" --project TravelMate.csproj
  ```
  Environment variable equivalents: `Jwt__Key`, `ConnectionStrings__DefaultConnection`.
- If you already ran the original README setup, your existing `Jwt:Key` user secret continues to work (the key is used as UTF-8 text; any 32+ byte value is accepted).

## Database migrations

```powershell
dotnet tool restore
dotnet ef database update --project TravelMate.DAL --startup-project TravelMate.csproj
```

The `AddAuthAndUserModule` migration:
1. Adds the auth columns to `Users` and the extra fields to `TravelPreferences` (the existing `Destination` column is preserved for companion matching).
2. Creates `Roles`, `UserRoles`, `RefreshTokens`, `PasswordResetTokens` and seeds `Admin`, `Traveler`, `Transport Operator`.
3. Backfills existing users' `FullName`, `CreatedAt`, timestamps and maps the old `Users.Role` values into `UserRoles` (`Operator` → `Transport Operator`) before dropping the old column.

After changing any entity, add a new migration from the repo root:

```powershell
dotnet ef migrations add <MigrationName> --project TravelMate.DAL --startup-project TravelMate.csproj
```

## Testing with Swagger

Run in Development (`ASPNETCORE_ENVIRONMENT=Development`) and open `/swagger`:

1. Call `POST /api/auth/login` (or register) and copy `accessToken`.
2. Click **Authorize**, paste the token, and execute protected endpoints.

## Endpoint contract changes teammates should know

- `POST /api/auth/register` now requires `fullName` and returns **201 Created** with `{ accessToken, expiresAt, refreshToken, user }` (previously 200 with a flat user DTO).
- `POST /api/auth/login` returns `{ accessToken, expiresAt, refreshToken, user }` — the old `token` field is now `accessToken`.
- `GET /api/users/me` and `PUT /api/users/me` use the new profile DTO (`fullName`, `phoneNumber`, `profileImageUrl`, `roles`, ...).
- `PUT /api/users/me/preference` (old companion demo route) is still accepted as an alias of `PUT /api/users/me/travel-preferences`; `TravelPreference.Destination` is still supported.
- The existing root `TravelMate.postman_collection.json` auth requests were updated to the new request/response shape. The new module's full collection is `postman/TravelMate-Auth-Users.postman_collection.json`.
