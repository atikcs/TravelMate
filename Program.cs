using TravelMate.BLL;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Security;
using TravelMate.BLL.Services;
using TravelMate.DAL.Repositories;
using TravelMate.Extensions;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddSwaggerWithJwt();
builder.Services.AddBusinessLogic(builder.Configuration.GetConnectionString("DefaultConnection")!);
builder.Services.AddTourModule();
builder.Services.AddSharedJwtAuthentication(builder.Configuration);
var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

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
    var service = scope.ServiceProvider.GetRequiredService<IAuthService>();
    var account = new RegisterRequest("Demo Operator", "operator@example.test", password);
    try { await service.RegisterAsync(account, AppRoles.TransportOperator); }
    catch (ServiceError error) when (error.Status == 409) { /* Verify the existing account below */ }
    await service.LoginAsync(new LoginRequest(account.Email, account.Password));
    var adminAccount = new RegisterRequest("Demo Admin", "admin@example.test", password);
    try { await service.RegisterAsync(adminAccount, AppRoles.Admin); }
    catch (ServiceError error) when (error.Status == 409) { }
    await service.LoginAsync(new LoginRequest(adminAccount.Email, adminAccount.Password));
    Console.WriteLine("Demo operator ready.");
    return;
}
app.Run();
