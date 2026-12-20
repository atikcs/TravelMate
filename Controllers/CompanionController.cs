using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Services;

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

    [AllowAnonymous, HttpGet("travel-requests")]
    public async Task<IActionResult> List(
        [FromQuery] string? destination = null,
        [FromQuery] DateOnly? date = null,
        [FromQuery] bool openOnly = false)
    {
        var result = await service.List(destination, date, openOnly);
        return Ok(result);
    }

    [AllowAnonymous, HttpGet("travel-requests/{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await service.GetById(id);
        return Ok(result);
    }

    [HttpGet("travel-requests/my")]
    public async Task<IActionResult> MyRequests()
    {
        var result = await service.MyRequests(Actor);
        return Ok(result);
    }

    [HttpPut("travel-requests/{id:guid}")]
    public async Task<IActionResult> Update(Guid id, RequestInput input)
    {
        var result = await service.Update(Actor, id, input);
        return Ok(result);
    }

    [HttpDelete("travel-requests/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        await service.Delete(Actor, id);
        return Ok(new { deleted = true, id });
    }

    [HttpGet("travel-requests/matches")]
    public async Task<IActionResult> Matches(
        [FromQuery] Guid? requestId = null,
        [FromQuery] string? destination = null,
        [FromQuery] DateOnly? date = null,
        [FromQuery] int flexDays = 7)
    {
        var result = await service.Matches(Actor, requestId, destination, date, flexDays);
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

    [HttpGet("proposals/my")]
    public async Task<IActionResult> MyProposals()
    {
        var result = await service.MyProposals(Actor);
        return Ok(result);
    }

    [HttpPost("proposals/{id:guid}/accept")]
    public async Task<IActionResult> Accept(Guid id)
    {
        var result = await service.Decide(Actor, id, new DecisionInput("Accepted"));
        return Ok(result);
    }

    [HttpPost("proposals/{id:guid}/reject")]
    public async Task<IActionResult> Reject(Guid id)
    {
        var result = await service.Decide(Actor, id, new DecisionInput("Rejected"));
        return Ok(result);
    }

    [HttpPatch("proposals/{id:guid}")]
    public async Task<IActionResult> Decide(Guid id, DecisionInput input)
    {
        var result = await service.Decide(Actor, id, input);
        return Ok(result);
    }

    [HttpGet("travel-groups/{id:guid}")]
    public async Task<IActionResult> GetGroup(Guid id)
    {
        var result = await service.GetGroup(Actor, id);
        return Ok(result);
    }

    [HttpGet("travel-groups/{id:guid}/members")]
    public async Task<IActionResult> GetGroupMembers(Guid id)
    {
        var result = await service.GetGroupMembers(Actor, id);
        return Ok(result);
    }

    [HttpPost("travel-groups/{id:guid}/leave")]
    public async Task<IActionResult> LeaveGroup(Guid id)
    {
        await service.LeaveGroup(Actor, id);
        return Ok(new { left = true, travelGroupId = id });
    }

    [HttpPost("travel-groups/{id:guid}/members/{userId:guid}/remove")]
    public async Task<IActionResult> RemoveGroupMember(Guid id, Guid userId)
    {
        await service.RemoveGroupMember(Actor, id, userId);
        return Ok(new { removed = true, travelGroupId = id, userId });
    }

    [HttpGet("travel-groups/{id:guid}/messages")]
    public async Task<IActionResult> GetMessages(Guid id, [FromQuery] DateTime? after = null)
    {
        // Timestamps are stored and returned as UTC without a "Z", so an unspecified kind means UTC.
        DateTime? afterUtc = after is null ? null : after.Value.Kind switch
        {
            DateTimeKind.Local => after.Value.ToUniversalTime(),
            DateTimeKind.Utc => after.Value,
            _ => DateTime.SpecifyKind(after.Value, DateTimeKind.Utc)
        };
        var result = await service.GetMessages(Actor, id, afterUtc);
        return Ok(result);
    }

    [HttpPost("travel-groups/{id:guid}/messages")]
    public async Task<IActionResult> SendMessage(Guid id, ChatMessageInput input)
    {
        var result = await service.SendMessage(Actor, id, input);
        return Ok(result);
    }
}
