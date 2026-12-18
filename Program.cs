using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using TravelMate.BLL;
using TravelMate.BLL.Services;
using TravelMate.DAL.Repositories;
using TravelMate;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddBusinessLogic(builder.Configuration.GetConnectionString("DefaultConnection")!);
builder.Services.AddTourModule();
var secret = builder.Configuration["Jwt:Key"] ?? throw new InvalidOperationException("Run the setup commands in README.md first.");
var key = new SymmetricSecurityKey(Convert.FromBase64String(secret));
if (key.KeySize < 256) throw new InvalidOperationException("Use a 32-byte or longer key.");
builder.Services.AddSingleton(new TokenIssuer(key));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o =>
{
    o.MapInboundClaims = false;
    o.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true, ValidIssuer = "TravelMate",
        ValidateAudience = true, ValidAudience = "TravelMate.Local",
        ValidateLifetime = true, ClockSkew = TimeSpan.FromSeconds(15),
        ValidateIssuerSigningKey = true, IssuerSigningKey = key,
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256], RoleClaimType = "role"
    };
});
builder.Services.AddAuthorization();
var app = builder.Build();
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();
app.Use(async (context, next) =>
{
    try { await next(); }
    catch (ServiceError error)
    {
        context.Response.StatusCode = error.Status;
        await context.Response.WriteAsJsonAsync(new { error = error.Message });
    }
    catch (ConflictException)
    {
        context.Response.StatusCode = 409;
        await context.Response.WriteAsJsonAsync(new { error = "Duplicate or concurrent change. Refresh and retry." });
    }
});
app.MapControllers();
if (app.Environment.IsDevelopment() && builder.Configuration["SeedDemo"] == "true")
{
    var password = app.Configuration["Demo:Password"] ?? throw new InvalidOperationException("Set Demo:Password first.");
    if (password.Length < 12) throw new InvalidOperationException("Use at least 12 characters.");
    using var scope = app.Services.CreateScope();
    var service = scope.ServiceProvider.GetRequiredService<IUserService>();
    var repo = scope.ServiceProvider.GetRequiredService<IRepository<TravelMate.DAL.Model.User>>();
    var account = new TravelMate.BLL.DTOs.Credentials("operator@example.test", password);
    if (await repo.Get(x => x.Email == account.Email) == null)
    {
        try { await service.Register(account); }
        catch (ConflictException) { scope.ServiceProvider.GetRequiredService<TravelMate.DAL.EF.AppDbContext>().ChangeTracker.Clear(); }
    }
    var user = await service.Login(account);
    var item = await repo.Get(x => x.Id == user.Id);
    item!.Role = "Operator";
    await repo.Save();
    var adminAccount = new TravelMate.BLL.DTOs.Credentials("admin@example.test", password);
    if (await repo.Get(x => x.Email == adminAccount.Email) == null)
    {
        try { await service.Register(adminAccount); }
        catch (ConflictException) { scope.ServiceProvider.GetRequiredService<TravelMate.DAL.EF.AppDbContext>().ChangeTracker.Clear(); }
    }
    var admin = await service.Login(adminAccount);
    var adminItem = await repo.Get(x => x.Id == admin.Id);
    adminItem!.Role = "Admin";
    await repo.Save();
    Console.WriteLine("Demo operator ready.");
    return;
}
app.Run();
