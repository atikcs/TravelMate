using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using TravelMate.BLL;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Services;
using TravelMate.DAL.Repositories;
using TravelMate.Extensions;
using TravelMate.Services;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddSwaggerWithJwt();
builder.Services.AddBusinessLogic(builder.Configuration.GetConnectionString("DefaultConnection")!);
builder.Services.AddSharedJwtAuthentication(builder.Configuration);

builder.Services.AddHttpClient<IDotNetAiService, DotNetAiService>(client =>
{
    client.BaseAddress = new Uri("https://generativelanguage.googleapis.com/");
    client.Timeout = TimeSpan.FromSeconds(40);
});

// The chatbot endpoint is public, so cap it per client to protect the Gemini quota.
// Nginx forwards the real client IP in X-Forwarded-For (the API port is only reachable via Nginx).
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("chatbot", context =>
    {
        var forwarded = context.Request.Headers["X-Forwarded-For"].ToString().Split(',')[0].Trim();
        var key = !string.IsNullOrEmpty(forwarded)
            ? forwarded
            : context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
        return RateLimitPartition.GetFixedWindowLimiter(key, _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 15,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0
        });
    });
});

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
app.UseRateLimiter();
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
