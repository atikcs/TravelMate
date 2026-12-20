using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using TravelMate.Services;

namespace TravelMate.Controllers;

[ApiController, AllowAnonymous, Route("api/chatbot")]
public class ChatbotController(IDotNetAiService ai) : ControllerBase
{
    [HttpPost("ask"), EnableRateLimiting("chatbot")]
    public async Task<IActionResult> Ask(ChatbotRequest input, CancellationToken ct)
    {
        var reply = await ai.ReplyAsync(input.Messages, ct);
        return Ok(new ChatbotReply(reply));
    }
}
