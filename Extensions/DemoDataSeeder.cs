using Microsoft.EntityFrameworkCore;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Security;
using TravelMate.BLL.Services;
using TravelMate.DAL.EF;
using TravelMate.DAL.Model;

namespace TravelMate.Extensions;

public static class DemoDataSeeder
{
    public static async Task InitializeAsync(WebApplication app)
    {
        var config = app.Configuration;
        var autoMigrate = config.GetValue<bool>("AutoMigrate") || config["SeedDemo"] == "true";
        var seedSampleData = config.GetValue<bool>("SeedSampleData") || config["SeedDemo"] == "true";

        if (!autoMigrate && !seedSampleData)
            return;

        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        if (autoMigrate)
        {
            await db.Database.MigrateAsync();
        }

        if (!seedSampleData)
            return;

        var auth = scope.ServiceProvider.GetRequiredService<IAuthService>();
        var transportService = scope.ServiceProvider.GetRequiredService<ITransportService>();
        var companionService = scope.ServiceProvider.GetRequiredService<ICompanionService>();

        var operatorPassword = config["Demo:Password"];
        if (string.IsNullOrWhiteSpace(operatorPassword) || operatorPassword.Length < 12)
        {
            operatorPassword = "OperatorDemo2026!";
        }

        var adminPassword = config["Demo:AdminPassword"];
        if (string.IsNullOrWhiteSpace(adminPassword) || adminPassword.Length < 8)
        {
            adminPassword = "AdminMate2026!";
        }

        var travelerPassword = config["Demo:TravelerPassword"];
        if (string.IsNullOrWhiteSpace(travelerPassword) || travelerPassword.Length < 8)
        {
            travelerPassword = "TravelMate2026!";
        }

        var adminAuth = await EnsureUserAsync(
            auth,
            db,
            "TravelMate Admin",
            "admin@travelmate.demo",
            adminPassword,
            AppRoles.Admin);

        var operatorAuth = await EnsureUserAsync(
            auth,
            db,
            "Demo Operator",
            "operator@example.test",
            operatorPassword,
            AppRoles.TransportOperator);

        var atikAuth = await EnsureUserAsync(
            auth,
            db,
            "Atik Farhan",
            "atik@travelmate.demo",
            travelerPassword,
            AppRoles.Traveler);

        var nabilaAuth = await EnsureUserAsync(
            auth,
            db,
            "Nabila",
            "nabila@travelmate.demo",
            travelerPassword,
            AppRoles.Traveler);

        var samiraAuth = await EnsureUserAsync(
            auth,
            db,
            "Samira Ahmed",
            "samira@travelmate.demo",
            travelerPassword,
            AppRoles.Traveler);

        var opId = operatorAuth.User.Id;
        var targetDate = new DateOnly(2027, 1, 15);

        var parabat = await EnsureTransportAsync(transportService, db, opId, "Parabat Express", "Train", 16, "TR-PAR", "Bangladesh Railway");
        var jayantika = await EnsureTransportAsync(transportService, db, opId, "Jayantika Express", "Train", 16, "TR-JAY", "Bangladesh Railway");
        var upaban = await EnsureTransportAsync(transportService, db, opId, "Upaban Express", "Train", 16, "TR-UPA", "Bangladesh Railway");
        var silkCity = await EnsureTransportAsync(transportService, db, opId, "Silk City Express", "Train", 16, "TR-SLK", "Bangladesh Railway");
        var suborno = await EnsureTransportAsync(transportService, db, opId, "Suborno Express", "Train", 16, "TR-SUB", "Bangladesh Railway");

        var greenLine = await EnsureTransportAsync(transportService, db, opId, "Green Line", "Bus", 16, "BS-GRN", "Green Line Paribahan");
        var enaCoach = await EnsureTransportAsync(transportService, db, opId, "ENA Coach", "Bus", 16, "BS-ENA", "ENA Transport");
        var londonExpress = await EnsureTransportAsync(transportService, db, opId, "London Express", "Bus", 16, "BS-LDN", "London Express");
        var shohag = await EnsureTransportAsync(transportService, db, opId, "Shohag Elite", "Bus", 16, "BS-SHG", "Shohag Paribahan");

        if (!await db.Schedules.AnyAsync(s => s.Origin == "Dhaka" && s.Destination == "Sylhet"))
        {
            var routeSylhet = await EnsureRouteAsync(transportService, db, opId, "Dhaka", "Sylhet");
            await transportService.Publish(opId, new ScheduleInput("Train", "Dhaka", "Sylhet", targetDate, 16, parabat.Id, routeSylhet.Id, new TimeOnly(6, 30), 750));
            var jaySchedule = await transportService.Publish(opId, new ScheduleInput("Train", "Dhaka", "Sylhet", targetDate, 16, jayantika.Id, routeSylhet.Id, new TimeOnly(11, 0), 850));
            await transportService.Publish(opId, new ScheduleInput("Train", "Dhaka", "Sylhet", targetDate, 16, upaban.Id, routeSylhet.Id, new TimeOnly(21, 30), 950));

            await transportService.Publish(opId, new ScheduleInput("Bus", "Dhaka", "Sylhet", targetDate, 16, greenLine.Id, routeSylhet.Id, new TimeOnly(6, 30), 750));
            await transportService.Publish(opId, new ScheduleInput("Bus", "Dhaka", "Sylhet", targetDate, 16, enaCoach.Id, routeSylhet.Id, new TimeOnly(11, 0), 850));
            await transportService.Publish(opId, new ScheduleInput("Bus", "Dhaka", "Sylhet", targetDate, 16, londonExpress.Id, routeSylhet.Id, new TimeOnly(21, 30), 950));

            if (!await db.TransportBookings.AnyAsync(b => b.UserId == atikAuth.User.Id))
            {
                await transportService.Book(atikAuth.User.Id, new BookingInput(jaySchedule.Id, 5, [5], false));
            }
        }

        if (!await db.Schedules.AnyAsync(s => s.Origin == "Dhaka" && s.Destination == "Rajshahi"))
        {
            var routeRajshahi = await EnsureRouteAsync(transportService, db, opId, "Dhaka", "Rajshahi");
            await transportService.Publish(adminAuth.User.Id, new ScheduleInput("Train", "Dhaka", "Rajshahi", targetDate, 16, silkCity.Id, routeRajshahi.Id, new TimeOnly(7, 30), 680));
            await transportService.Publish(adminAuth.User.Id, new ScheduleInput("Bus", "Dhaka", "Rajshahi", targetDate, 16, greenLine.Id, routeRajshahi.Id, new TimeOnly(9, 0), 800));
            await transportService.Publish(adminAuth.User.Id, new ScheduleInput("Bus", "Dhaka", "Rajshahi", targetDate, 16, enaCoach.Id, routeRajshahi.Id, new TimeOnly(22, 0), 850));
        }

        if (!await db.Schedules.AnyAsync(s => s.Origin == "Dhaka" && s.Destination == "Chattogram"))
        {
            var routeCtg = await EnsureRouteAsync(transportService, db, opId, "Dhaka", "Chattogram");
            await transportService.Publish(adminAuth.User.Id, new ScheduleInput("Train", "Dhaka", "Chattogram", targetDate, 16, suborno.Id, routeCtg.Id, new TimeOnly(7, 0), 790));
            await transportService.Publish(adminAuth.User.Id, new ScheduleInput("Bus", "Dhaka", "Chattogram", targetDate, 16, shohag.Id, routeCtg.Id, new TimeOnly(8, 30), 900));
        }

        if (!await db.Schedules.AnyAsync(s => s.Origin == "Dhaka" && s.Destination == "Cox’s Bazar"))
        {
            var routeCoxs = await EnsureRouteAsync(transportService, db, opId, "Dhaka", "Cox’s Bazar");
            await transportService.Publish(adminAuth.User.Id, new ScheduleInput("Train", "Dhaka", "Cox’s Bazar", targetDate, 16, suborno.Id, routeCoxs.Id, new TimeOnly(22, 30), 1150));
            await transportService.Publish(adminAuth.User.Id, new ScheduleInput("Bus", "Dhaka", "Cox’s Bazar", targetDate, 16, greenLine.Id, routeCoxs.Id, new TimeOnly(21, 0), 1450));
        }

        if (!await db.TravelRequests.AnyAsync())
        {
            var sajek = await companionService.Create(
                nabilaAuth.User.Id,
                new RequestInput(
                    "Sajek Valley",
                    new DateOnly(2027, 1, 15),
                    4,
                    new DateOnly(2027, 1, 17),
                    5500,
                    "Watch the sunrise over the valley, then hike to Konglak Hill with the group."));

            var samiraSajekProposal = await companionService.Apply(
                samiraAuth.User.Id,
                sajek.Id,
                new ProposalInput("Joining from Dhaka for sunrise over Sajek!"));
            await companionService.Decide(nabilaAuth.User.Id, samiraSajekProposal.Id, new DecisionInput("Accepted"));

            await companionService.Apply(
                atikAuth.User.Id,
                sajek.Id,
                new ProposalInput("Count me in! Traveling from Dhaka."));

            var coxs = await companionService.Create(
                nabilaAuth.User.Id,
                new RequestInput(
                    "Cox’s Bazar",
                    new DateOnly(2027, 1, 21),
                    6,
                    new DateOnly(2027, 1, 24),
                    6800,
                    "Walk along Inani Beach and visit Himchari before sunset."));

            var samiraCoxsProposal = await companionService.Apply(
                samiraAuth.User.Id,
                coxs.Id,
                new ProposalInput("Looking forward to Inani Beach!"));
            await companionService.Decide(nabilaAuth.User.Id, samiraCoxsProposal.Id, new DecisionInput("Accepted"));

            var sylhet = await companionService.Create(
                nabilaAuth.User.Id,
                new RequestInput(
                    "Sylhet",
                    new DateOnly(2027, 1, 29),
                    5,
                    new DateOnly(2027, 1, 31),
                    4200,
                    "Explore Jaflong by boat and spend an afternoon in the tea gardens."));

            var samiraSylhetProposal = await companionService.Apply(
                samiraAuth.User.Id,
                sylhet.Id,
                new ProposalInput("Excited for Jaflong and tea gardens!"));
            await companionService.Decide(nabilaAuth.User.Id, samiraSylhetProposal.Id, new DecisionInput("Accepted"));

            var srimangal = await companionService.Create(
                atikAuth.User.Id,
                new RequestInput(
                    "Srimangal",
                    new DateOnly(2027, 2, 5),
                    6,
                    new DateOnly(2027, 2, 7),
                    4500,
                    "Invite travelers leaving from Dhaka."));

            await companionService.Apply(
                samiraAuth.User.Id,
                srimangal.Id,
                new ProposalInput("I’d love to join the group! I’m traveling solo from Dhaka."));
        }
    }

    private static async Task<AuthResponse> EnsureUserAsync(
        IAuthService auth,
        AppDbContext db,
        string fullName,
        string email,
        string password,
        string role)
    {
        var existing = await db.Users.FirstOrDefaultAsync(x => x.Email == email.ToLowerInvariant());
        if (existing != null)
        {
            return new AuthResponse("", DateTime.UtcNow, "", new UserProfileDto(
                existing.Id,
                existing.FullName,
                existing.Email,
                existing.PhoneNumber,
                existing.ProfileImageUrl,
                existing.IsActive,
                [role],
                existing.CreatedAt));
        }

        return await auth.RegisterAsync(new RegisterRequest(fullName, email, password), role);
    }

    private static async Task<TransportDto> EnsureTransportAsync(
        ITransportService transportService,
        AppDbContext db,
        Guid actor,
        string name,
        string mode,
        int totalSeats,
        string code,
        string operatorName)
    {
        var existing = await db.Transports.FirstOrDefaultAsync(x => x.Name == name && x.Mode == mode);
        if (existing != null)
        {
            return new TransportDto(existing.Id, existing.UserId, existing.OperatorId, operatorName, existing.Name, existing.Code, existing.Mode, existing.TotalSeats, existing.IsActive, existing.CreatedAt);
        }

        return await transportService.CreateTransport(actor, new TransportInput(name, mode, totalSeats, code, operatorName, true));
    }

    private static async Task<RouteDto> EnsureRouteAsync(
        ITransportService transportService,
        AppDbContext db,
        Guid actor,
        string origin,
        string destination)
    {
        var existing = await db.Routes.FirstOrDefaultAsync(x => x.Origin == origin && x.Destination == destination);
        if (existing != null)
        {
            return new RouteDto(existing.Id, existing.UserId, existing.Origin, existing.Destination, existing.DistanceKm, existing.EstimatedMinutes, existing.CreatedAt);
        }

        return await transportService.CreateRoute(actor, new RouteInput(origin, destination));
    }
}
