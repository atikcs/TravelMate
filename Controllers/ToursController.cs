using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.DTOs.Tours;
using TravelMate.BLL.Services;

namespace TravelMate.Controllers;

[ApiController, Route("api/tours")]
public class ToursController(ITourService service, IItineraryService itinerary) : ControllerBase
{
    [AllowAnonymous]
    [HttpGet]
    public async Task<IActionResult> List([FromQuery] TourFilterDto filter)
    {
        var result = await service.List(filter);
        return Ok(result);
    }

    [AllowAnonymous]
    [HttpGet("{id:guid}")]
    public async Task<IActionResult> Get(Guid id)
    {
        var result = await service.GetById(id);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateTourDto input)
    {
        var result = await service.Create(Guid.Parse(User.FindFirst("sub")!.Value), input);
        return CreatedAtAction(nameof(Get), new { id = result.Id }, result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateTourDto input)
    {
        var result = await service.Update(id, input);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var cancelled = await service.Delete(id);
        return cancelled ? Ok(new { message = "Tour cancelled because bookings exist." }) : NoContent();
    }

    [AllowAnonymous]
    [HttpGet("{id:guid}/itinerary")]
    public async Task<IActionResult> GetItinerary(Guid id)
    {
        var result = await itinerary.List(id);
        return Ok(result);
    }

    [Authorize(Roles = "Admin")]
    [HttpPost("{id:guid}/itinerary")]
    public async Task<IActionResult> AddItineraryItem(Guid id, [FromBody] CreateItineraryItemDto input)
    {
        var result = await itinerary.Add(id, input);
        return CreatedAtAction(nameof(GetItinerary), new { id }, result);
    }
}
