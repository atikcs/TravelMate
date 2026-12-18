using TravelMate.BLL;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Services;
using TravelMate.DAL.Repositories;
using TravelMate.Extensions;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddSwaggerWithJwt();
builder.Services.AddBusinessLogic(builder.Configuration.GetConnectionString("DefaultConnection")!);
builder.Services.AddSharedJwtAuthentication(builder.Configuration);

var configuredOrigins = builder.Configuration["Cors:AllowedOrigins"];
var allowedOrigins = string.IsNullOrWhiteSpace(configuredOrigins)
    ? new[] { "http://localhost:3000", "http://127.0.0.1:3000" }
    : configuredOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

if (!app.Configuration.GetValue<bool>("DisableHttpsRedirection"))
{
    app.UseHttpsRedirection();
}

app.UseCors("Frontend");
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

await DemoDataSeeder.InitializeAsync(app);

if (app.Environment.IsDevelopment() && builder.Configuration["SeedDemo"] == "true")
{
    Console.WriteLine("Demo operator and sample data ready.");
    return;
}

app.Run();
