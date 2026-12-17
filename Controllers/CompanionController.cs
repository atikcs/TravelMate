using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.Services;
using TravelMate.BLL.DTOs;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api")]
public class CompanionController(ICompanionService service) : ControllerBase
{
    private Guid Actor => Guid.Parse(User.FindFirst("sub")!.Value);

    [HttpPost("travel-requests")]
    public async Task<IActionResult> Create(RequestInput input)
    {
        var result = await service.Create(Actor, input);
        return Ok(result);
    }

    [HttpGet("travel-requests")]
    public async Task<IActionResult> List()
    {
        var result = await service.List();
        return Ok(result);
    }

    [HttpPost("travel-requests/{id:guid}/proposals")]
    public async Task<IActionResult> Apply(Guid id, ProposalInput input)
    {
        var result = await service.Apply(Actor, id, input);
        return Ok(result);
    }

    [HttpGet("travel-requests/{id:guid}/proposals")]
    public async Task<IActionResult> Inbox(Guid id)
    {
        var result = await service.Inbox(Actor, id);
        return Ok(result);
    }

    [HttpPatch("proposals/{id:guid}")]
    public async Task<IActionResult> Decide(Guid id, DecisionInput input)
    {
        var result = await service.Decide(Actor, id, input);
        return Ok(result);
    }
}
