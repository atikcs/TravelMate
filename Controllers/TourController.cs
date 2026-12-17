using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.Services;
using TravelMate.BLL.DTOs;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api")]
public class TourController(ITourService service) : ControllerBase
{
    private Guid Actor => Guid.Parse(User.FindFirst("sub")!.Value);

    [HttpPost("tours")]
    public async Task<IActionResult> Create(TourInput input)
    {
        var result = await service.Create(Actor, input);
        return Ok(result);
    }

    [HttpGet("tours")]
    public async Task<IActionResult> List()
    {
        var result = await service.List();
        return Ok(result);
    }

    [HttpPost("tours/{id:guid}/bookings")]
    public async Task<IActionResult> Book(Guid id)
    {
        var result = await service.Book(Actor, id);
        return Ok(result);
    }

    [HttpGet("tour-bookings/my")]
    public async Task<IActionResult> Mine()
    {
        var result = await service.Mine(Actor);
        return Ok(result);
    }
}
