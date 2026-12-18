using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelMate.BLL.DTOs.Tours;
using TravelMate.BLL.Services;

namespace TravelMate.Controllers;

[ApiController, Authorize, Route("api/custom-tours")]
public class CustomToursController(ICustomTourService service) : ControllerBase
{
    private Guid Actor => Guid.Parse(User.FindFirst("sub")!.Value);

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCustomTourRequestDto input)
    {
        var result = await service.Create(Actor, input);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpGet("my")]
    public async Task<IActionResult> Mine()
    {
        var result = await service.Mine(Actor);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var result = await service.GetById(Actor, User.IsInRole("Admin"), id);
        return Ok(result);
    }

    [HttpPut("{id:guid}")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateCustomTourRequestDto input)
    {
        var result = await service.Update(Actor, id, input);
        return Ok(result);
    }

    [HttpPost("{id:guid}/submit")]
    public async Task<IActionResult> Submit(Guid id)
    {
        var result = await service.Submit(Actor, id);
        return Ok(result);
    }
}
