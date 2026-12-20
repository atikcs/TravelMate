using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Security;
using TravelMate.BLL.Services;
using TravelMate.Extensions;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api")]
public class TransportController(ITransportService service) : ControllerBase
{
    private Guid Actor => User.GetUserId();
    private string ActorRole =>
        User.IsInRole(AppRoles.Admin) ? AppRoles.Admin :
        User.IsInRole(AppRoles.TransportOperator) ? AppRoles.TransportOperator :
        User.FindFirst("role")?.Value ?? AppRoles.Traveler;

    [AllowAnonymous, HttpGet("transports")]
    public async Task<IActionResult> ListTransports([FromQuery] string? mode = null, [FromQuery] bool activeOnly = false)
    {
        var result = await service.ListTransports(mode, activeOnly);
        return Ok(result);
    }

    [AllowAnonymous, HttpGet("transports/{id:guid}")]
    public async Task<IActionResult> GetTransport(Guid id)
    {
        var result = await service.GetTransport(id);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpPost("transports")]
    public async Task<IActionResult> CreateTransport(TransportInput input)
    {
        var result = await service.CreateTransport(Actor, input);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpPut("transports/{id:guid}")]
    public async Task<IActionResult> UpdateTransport(Guid id, TransportInput input)
    {
        var result = await service.UpdateTransport(Actor, ActorRole, id, input);
        return Ok(result);
    }

    [AllowAnonymous, HttpGet("routes")]
    public async Task<IActionResult> ListRoutes([FromQuery] string? origin = null, [FromQuery] string? destination = null)
    {
        var result = await service.ListRoutes(origin, destination);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpPost("routes")]
    public async Task<IActionResult> CreateRoute(RouteInput input)
    {
        var result = await service.CreateRoute(Actor, input);
        return Ok(result);
    }

    [AllowAnonymous, HttpGet("schedules")]
    public async Task<IActionResult> List(
        [FromQuery] string? origin = null,
        [FromQuery] string? destination = null,
        [FromQuery] DateOnly? date = null,
        [FromQuery] string? mode = null)
    {
        var result = await service.List(origin, destination, date, mode);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpPost("schedules")]
    public async Task<IActionResult> Publish(ScheduleInput input)
    {
        var result = await service.Publish(Actor, input);
        return Ok(result);
    }

    [AllowAnonymous, HttpGet("schedules/{id:guid}/seats")]
    public async Task<IActionResult> GetSeats(Guid id)
    {
        var result = await service.GetSeats(id);
        return Ok(result);
    }

    [HttpPost("bookings")]
    public async Task<IActionResult> Book(BookingInput input)
    {
        var result = await service.Book(Actor, input);
        return Ok(result);
    }

    [HttpPost("schedules/{id:guid}/bookings")]
    public async Task<IActionResult> Reserve(Guid id, SeatInput input)
    {
        var result = await service.Reserve(Actor, id, input);
        return Ok(result);
    }

    [HttpGet("bookings/my")]
    public async Task<IActionResult> Mine()
    {
        var result = await service.Mine(Actor);
        return Ok(result);
    }

    [HttpGet("bookings/{id:guid}")]
    public async Task<IActionResult> GetBooking(Guid id)
    {
        var result = await service.GetBooking(Actor, ActorRole, id);
        return Ok(result);
    }

    [HttpPost("bookings/{id:guid}/cancel")]
    public async Task<IActionResult> CancelBooking(Guid id)
    {
        var result = await service.CancelBooking(Actor, ActorRole, id);
        return Ok(result);
    }

    [HttpGet("tickets/{id:guid}")]
    public async Task<IActionResult> GetTicket(Guid id)
    {
        var result = await service.GetTicket(Actor, ActorRole, id);
        return Ok(result);
    }

    [HttpGet("tickets/{id:guid}/download")]
    public async Task<IActionResult> DownloadTicket(Guid id)
    {
        var file = await service.DownloadTicket(Actor, ActorRole, id);
        return File(file.Content, file.ContentType, file.FileName);
    }
}
