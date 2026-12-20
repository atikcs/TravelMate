using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Security;
using TravelMate.BLL.Services;
using TravelMate.Extensions;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api")]
public class TourController(ITourService service) : ControllerBase
{
    private Guid Actor => User.GetUserId();
    private string ActorRole =>
        User.IsInRole(AppRoles.Admin) ? AppRoles.Admin :
        User.IsInRole(AppRoles.TransportOperator) ? AppRoles.TransportOperator :
        User.FindFirst("role")?.Value ?? AppRoles.Traveler;

    [AllowAnonymous, HttpGet("tours")]
    public async Task<IActionResult> List(
        [FromQuery] string? destination = null,
        [FromQuery] string? category = null,
        [FromQuery] DateOnly? date = null,
        [FromQuery] decimal? maxPrice = null)
    {
        var result = await service.List(destination, category, date, maxPrice);
        return Ok(result);
    }

    [AllowAnonymous, HttpGet("tours/{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await service.GetById(id);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpPost("tours")]
    public async Task<IActionResult> Create(TourInput input)
    {
        var result = await service.Create(Actor, input);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpPut("tours/{id:guid}")]
    public async Task<IActionResult> Update(Guid id, TourInput input)
    {
        var result = await service.Update(Actor, ActorRole, id, input);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpDelete("tours/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await service.Delete(Actor, ActorRole, id);
        return Ok(new { deleted = true, id });
    }

    [AllowAnonymous, HttpGet("tours/{id:guid}/itinerary")]
    public async Task<IActionResult> GetItinerary(Guid id)
    {
        var result = await service.GetItinerary(id);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpPost("tours/{id:guid}/itinerary")]
    public async Task<IActionResult> AddItineraryItem(Guid id, ItineraryItemInput input)
    {
        var result = await service.AddItineraryItem(Actor, ActorRole, id, input);
        return Ok(result);
    }

    [Authorize(Roles = $"{AppRoles.TransportOperator},{AppRoles.Admin}")]
    [HttpPut("itinerary-items/{id:guid}")]
    public async Task<IActionResult> UpdateItineraryItem(Guid id, ItineraryItemInput input)
    {
        var result = await service.UpdateItineraryItem(Actor, ActorRole, id, input);
        return Ok(result);
    }

    [HttpPost("custom-tours")]
    public async Task<IActionResult> CreateCustomTour(CustomTourInput input)
    {
        var result = await service.CreateCustomTour(Actor, input);
        return Ok(result);
    }

    [HttpGet("custom-tours/my")]
    public async Task<IActionResult> MyCustomTours()
    {
        var result = await service.MyCustomTours(Actor);
        return Ok(result);
    }

    [HttpGet("custom-tours/{id:guid}")]
    public async Task<IActionResult> GetCustomTour(Guid id)
    {
        var result = await service.GetCustomTour(Actor, ActorRole, id);
        return Ok(result);
    }

    [HttpPut("custom-tours/{id:guid}")]
    public async Task<IActionResult> UpdateCustomTour(Guid id, CustomTourInput input)
    {
        var result = await service.UpdateCustomTour(Actor, id, input);
        return Ok(result);
    }

    [HttpPost("custom-tours/{id:guid}/submit")]
    public async Task<IActionResult> SubmitCustomTour(Guid id)
    {
        var result = await service.SubmitCustomTour(Actor, id);
        return Ok(result);
    }

    [HttpPost("tour-bookings")]
    public async Task<IActionResult> BookTour(TourBookingInput input)
    {
        var result = await service.Book(Actor, input);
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
