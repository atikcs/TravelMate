using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.DTOs.Tours;
using TravelMate.BLL.Services;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api/tour-bookings")]
public class TourBookingsController(ITourBookingService service) : ControllerBase
{
    private Guid Actor => Guid.Parse(User.FindFirst("sub")!.Value);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateTourBookingDto input)
    {
        var result = await service.Create(Actor, input);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpGet("my")]
    public async Task<IActionResult> Mine()
    {
        var result = await service.Mine(Actor);
        return Ok(result);
    }
}
