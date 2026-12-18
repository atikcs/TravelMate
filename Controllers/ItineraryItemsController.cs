using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.DTOs.Tours;
using TravelMate.BLL.Services;

namespace TravelMate.Controllers;

[ApiController, Authorize(Roles = "Admin"), Route("api/itinerary-items")]
public class ItineraryItemsController(IItineraryService service) : ControllerBase
{
    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateItineraryItemDto input)
    {
        var result = await service.Update(id, input);
        return Ok(result);
    }
}
