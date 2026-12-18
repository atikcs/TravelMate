using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.Services;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Security;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api")]
public class TransportController(ITransportService service) : ControllerBase
{
    private Guid Actor => Guid.Parse(User.FindFirst("sub")!.Value);

    [Authorize(Roles = AppRoles.TransportOperator)]
    [HttpPost("schedules")]
    public async Task<IActionResult> Publish(ScheduleInput input)
    {
        var result = await service.Publish(Actor, input);
        return Ok(result);
    }

    [HttpGet("schedules")]
    public async Task<IActionResult> List()
    {
        var result = await service.List();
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
}
