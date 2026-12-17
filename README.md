# TravelMate | Visual Studio 2026 lab

Extract the ZIP, open TravelMate.slnx and set TravelMate as the startup project. Install the ASP.NET and web development workload, .NET 10 SDK and SQL Server Express LocalDB. In View → Terminal use Developer PowerShell in the folder containing TravelMate.csproj. These instructions assume a fresh local database.

## First run

```powershell
dotnet --version
dotnet dev-certs https --trust
$env:ASPNETCORE_ENVIRONMENT = "Development"
$key = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($key)
$rng.Dispose()
dotnet user-secrets set "Jwt:Key" ([Convert]::ToBase64String($key)) --project TravelMate.csproj
$demo = [guid]::NewGuid().ToString()
dotnet user-secrets set "Demo:Password" $demo --project TravelMate.csproj
$demo
dotnet restore TravelMate.slnx
dotnet build TravelMate.slnx
dotnet new tool-manifest
dotnet tool install dotnet-ef --version "10.0.*"
dotnet ef migrations add Initial --project TravelMate.DAL --startup-project TravelMate.csproj
dotnet ef database update --project TravelMate.DAL --startup-project TravelMate.csproj
dotnet run --project TravelMate.csproj -- --SeedDemo=true
dotnet run --project TravelMate.csproj
```

Keep the printed demo password locally. Generate it once per database. If you lose it, inspect dotnet user-secrets list --project TravelMate.csproj privately. Never share the JWT key. The seed command creates the demo operator and exits. On later runs use Ctrl+F5. The API has no homepage.

One teammate should commit the initial migration and tool manifest. Others set their own local secrets, run dotnet tool restore, skip manifest creation, tool installation and migration creation, then update and seed their own database. For another SQL instance edit DefaultConnection.

## Postman

Import TravelMate.postman_collection.json in Postman Desktop. Enter the printed demo password in the local collection variable operatorPassword. Run the whole collection in order. The first request generates a new guest email, password and travel date for each run. Expected statuses include 400-series responses in negative tests. Check that the final group size is 2. Use the clean original JSON for submission to avoid sharing tokens or passwords.

## How to recreate the structure manually

In Visual Studio create an ASP.NET Core Web API named TravelMate. Check Place solution and project in the same directory, target .NET 10, use controllers, enable HTTPS and choose None for template authentication. Remove sample weather files. From the API directory run these commands only for an empty project.

```powershell
dotnet new classlib -n TravelMate.DAL -f net10.0
dotnet new classlib -n TravelMate.BLL -f net10.0
dotnet sln add TravelMate.DAL TravelMate.BLL
dotnet add TravelMate.BLL reference TravelMate.DAL
dotnet add TravelMate.csproj reference TravelMate.BLL
dotnet add TravelMate.csproj reference TravelMate.DAL
dotnet add TravelMate.DAL package Microsoft.EntityFrameworkCore --version "10.0.*"
dotnet add TravelMate.DAL package Microsoft.EntityFrameworkCore.SqlServer --version "10.0.*"
dotnet add TravelMate.DAL package Microsoft.Extensions.DependencyInjection.Abstractions --version "10.0.*"
dotnet add TravelMate.BLL package Microsoft.Extensions.DependencyInjection.Abstractions --version "10.0.*"
dotnet add TravelMate.BLL package Microsoft.Extensions.Identity.Core --version "10.0.*"
dotnet add TravelMate.csproj package Microsoft.EntityFrameworkCore.Design --version "10.0.*"
dotnet add TravelMate.csproj package Microsoft.AspNetCore.Authentication.JwtBearer --version "10.0.*"
dotnet user-secrets init --project TravelMate.csproj
```

Add the following inside the API project PropertyGroup before building.

```xml
<DefaultItemExcludes>$(DefaultItemExcludes);TravelMate.DAL/**;TravelMate.BLL/**</DefaultItemExcludes>
```

Remove Class1.cs in each library. Copy the supplied C# files into matching folders, including Program.cs and TokenIssuer.cs. Copy appsettings.json and Properties/launchSettings.json. Run the first-run steps above using your solution extension.

## Code walkthrough

Follow CompanionController.Apply → ICompanionService → CompanionService.Apply → IRepository<TravelRequest> and IRepository<TravelProposal> → AppDbContext. The authenticated user ID comes from the JWT. DTOs validate input and Mapper.ToDto limits output fields. The owner counts as one member. Accepted proposals represent membership. EF tracks changes in one scoped context and saves the decision and member count together. SQL Server row versions detect concurrent changes.

The generic scoped repository replaces repeated per-model repository classes. Each module has its own service interface, implementation and controller. The API references DAL for composition, seeding and EF tooling. Controllers call the BLL. These are simulated bookings. This lab omits payments, real inventory, refresh tokens and the remaining expanded features.
