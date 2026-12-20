using System.ComponentModel.DataAnnotations;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Services;

namespace TravelMate.Services;

public record ChatbotTurn(
    [Required, RegularExpression("user|assistant")] string Role,
    [Required, StringLength(1000, MinimumLength = 1)] string Content);

public record ChatbotRequest([Required, MinLength(1), MaxLength(24)] List<ChatbotTurn> Messages);

public record ChatbotReply(string Reply);

public interface IDotNetAiService
{
    Task<string> ReplyAsync(IReadOnlyList<ChatbotTurn> messages, CancellationToken ct);
}

/// <summary>
/// "dotnetai" — TravelMate's assistant. Talks to Google Gemini and can call two kinds of tools
/// against the live database: group trip search and bus/train schedule search.
/// </summary>
public class DotNetAiService(
    HttpClient http,
    IConfiguration config,
    ITransportService transport,
    ICompanionService companion,
    ILogger<DotNetAiService> logger) : IDotNetAiService
{
    private const int MaxToolRounds = 5;

    private static readonly Dictionary<string, string> Aliases = new()
    {
        ["chittagong"] = "chattogram",
        ["ctg"] = "chattogram",
        ["coxbazar"] = "coxsbazar",
        ["coxsbazaar"] = "coxsbazar",
        ["sreemangal"] = "srimangal",
        ["srimongol"] = "srimangal",
        ["rajshai"] = "rajshahi",
    };

    public async Task<string> ReplyAsync(IReadOnlyList<ChatbotTurn> messages, CancellationToken ct)
    {
        var apiKey = config["Gemini:ApiKey"];
        if (string.IsNullOrWhiteSpace(apiKey))
            throw new ServiceError(503, "dotnetai is not configured yet. Ask the site admin to add the Gemini API key.");
        var model = config["Gemini:Model"] is { Length: > 0 } m ? m : "gemini-3.5-flash-lite";

        var contents = new List<JsonNode>();
        foreach (var turn in messages.TakeLast(12))
        {
            contents.Add(new JsonObject
            {
                ["role"] = turn.Role == "user" ? "user" : "model",
                ["parts"] = new JsonArray(new JsonObject { ["text"] = turn.Content.Trim() })
            });
        }
        if (contents.Count == 0 || contents[0]!["role"]!.GetValue<string>() != "user")
            throw new ServiceError(400, "The conversation must start with a user message.");
        if (contents[^1]!["role"]!.GetValue<string>() != "user")
            throw new ServiceError(400, "The last message must come from the user.");

        var systemPrompt = BuildSystemPrompt();

        for (var round = 0; round < MaxToolRounds; round++)
        {
            var payload = new JsonObject
            {
                ["systemInstruction"] = new JsonObject
                {
                    ["parts"] = new JsonArray(new JsonObject { ["text"] = systemPrompt })
                },
                ["contents"] = CloneArray(contents),
                ["tools"] = BuildTools(),
                ["generationConfig"] = new JsonObject { ["temperature"] = 0.4, ["maxOutputTokens"] = 1024 }
            };

            var response = await CallGeminiAsync(model, apiKey, payload, ct);
            var content = response["candidates"]?[0]?["content"];
            var parts = content?["parts"] as JsonArray;

            if (parts == null || parts.Count == 0)
            {
                var blocked = response["promptFeedback"]?["blockReason"]?.ToString();
                logger.LogWarning("dotnetai got an empty Gemini response (blockReason: {Reason})", blocked);
                return "Sorry, I couldn't come up with an answer to that. Could you rephrase it?";
            }

            var calls = parts.Where(p => p?["functionCall"] != null).ToList();
            if (calls.Count == 0)
            {
                var text = string.Concat(parts
                    .Where(p => p?["text"] != null && p["thought"]?.GetValue<bool>() != true)
                    .Select(p => p!["text"]!.GetValue<string>()))
                    .Trim();
                return string.IsNullOrWhiteSpace(text)
                    ? "Sorry, I couldn't come up with an answer to that. Could you rephrase it?"
                    : text;
            }

            // Echo the model turn back unchanged (keeps any thought signatures intact).
            var modelTurn = content!.DeepClone();
            modelTurn["role"] = "model";
            contents.Add(modelTurn);

            var responseParts = new JsonArray();
            foreach (var call in calls)
            {
                var name = call!["functionCall"]!["name"]!.GetValue<string>();
                var args = call["functionCall"]!["args"] as JsonObject ?? new JsonObject();
                object result;
                try
                {
                    result = await RunToolAsync(name, args);
                }
                catch (Exception ex) when (ex is not OperationCanceledException)
                {
                    logger.LogWarning(ex, "dotnetai tool {Tool} failed", name);
                    result = new { error = "The search failed. Tell the user to try again." };
                }

                var callId = call["functionCall"]!["id"]?.GetValue<string>();
                var fnResponse = new JsonObject
                {
                    ["name"] = name,
                    ["response"] = new JsonObject { ["result"] = JsonSerializer.SerializeToNode(result) }
                };
                if (!string.IsNullOrEmpty(callId))
                    fnResponse["id"] = callId;

                responseParts.Add(new JsonObject
                {
                    ["functionResponse"] = fnResponse
                });
            }

            contents.Add(new JsonObject { ["role"] = "user", ["parts"] = responseParts });
        }

        return "I looked through a lot of options but couldn't finish. Try asking again with a destination and a date.";
    }

    // ----- Gemini HTTP -----

    private async Task<JsonNode> CallGeminiAsync(string model, string apiKey, JsonObject payload, CancellationToken ct)
    {
        var json = payload.ToJsonString();
        for (var attempt = 0; ; attempt++)
        {
            using var request = new HttpRequestMessage(HttpMethod.Post, $"v1beta/models/{model}:generateContent")
            {
                Content = new StringContent(json, Encoding.UTF8, "application/json")
            };
            request.Headers.Add("x-goog-api-key", apiKey);

            using var res = await http.SendAsync(request, ct);
            var body = await res.Content.ReadAsStringAsync(ct);
            if (res.IsSuccessStatusCode)
                return JsonNode.Parse(body) ?? throw new ServiceError(502, "dotnetai returned an empty response.");

            var status = (int)res.StatusCode;
            if (attempt == 0 && status is 429 or 500 or 503)
            {
                await Task.Delay(900, ct);
                continue;
            }

            logger.LogWarning("Gemini API error {Status}: {Body}", status, body.Length > 500 ? body[..500] : body);
            throw new ServiceError(status == 429 ? 429 : 502, "dotnetai is busy right now. Please try again in a moment.");
        }
    }

    private static JsonArray CloneArray(List<JsonNode> items)
    {
        var array = new JsonArray();
        foreach (var item in items) array.Add(item.DeepClone());
        return array;
    }

    // ----- prompt + tool declarations -----

    private static string BuildSystemPrompt()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(6));
        return $"""
            You are dotnetai, the friendly assistant inside TravelMate, a Bangladesh travel app for group trips and bus/train tickets.
            Today's date in Bangladesh is {today:yyyy-MM-dd}.

            What you do:
            - Help people find GROUP TRIPS they can join and BUS or TRAIN tickets.
            - ALWAYS use the tools to look things up. Never invent trips, routes, times, fares or seat counts.
            - If a search returns nothing, call list_available_routes (for tickets) or search_group_trips with no destination (for trips) and suggest the closest real alternatives.
            - When you mention a trip or a departure, add a markdown link using the EXACT relative url from the tool result, like [View trip](/group-trips/abc). Never make up urls.
            - Fares are in BDT (Bangladeshi taka) per seat. Group trip prices are BDT per person.
            - Booking happens on the website: tell users to open the link and sign in to confirm seats or send a join request. You cannot book for them.
            - Keep answers short and scannable (a few lines or a short bullet list). Reply in the same language the user writes in (English or Bangla).
            - If the user asks about something unrelated to travel in Bangladesh or this app, politely say you can only help with trips and tickets.
            """;
    }

    private static JsonArray BuildTools() => new()
    {
        new JsonObject
        {
            ["functionDeclarations"] = new JsonArray(
                new JsonObject
                {
                    ["name"] = "search_group_trips",
                    ["description"] = "Search open group trips that travelers can request to join. Leave destination empty to list all upcoming open trips.",
                    ["parameters"] = new JsonObject
                    {
                        ["type"] = "OBJECT",
                        ["properties"] = new JsonObject
                        {
                            ["destination"] = new JsonObject
                            {
                                ["type"] = "STRING",
                                ["description"] = "Destination name such as Sajek Valley, Cox's Bazar, Sylhet or Srimangal. Optional."
                            }
                        }
                    }
                },
                new JsonObject
                {
                    ["name"] = "search_transport",
                    ["description"] = "Search bus and train departures with fares and open seats. All filters are optional.",
                    ["parameters"] = new JsonObject
                    {
                        ["type"] = "OBJECT",
                        ["properties"] = new JsonObject
                        {
                            ["origin"] = new JsonObject { ["type"] = "STRING", ["description"] = "Departure city, e.g. Dhaka." },
                            ["destination"] = new JsonObject { ["type"] = "STRING", ["description"] = "Arrival city, e.g. Rajshahi." },
                            ["date"] = new JsonObject { ["type"] = "STRING", ["description"] = "Travel date as YYYY-MM-DD." },
                            ["mode"] = new JsonObject { ["type"] = "STRING", ["description"] = "Either Bus or Train." }
                        }
                    }
                },
                new JsonObject
                {
                    ["name"] = "list_available_routes",
                    ["description"] = "List every origin to destination route that currently has bus or train departures, with the dates available. Use this when a search finds nothing.",
                    ["parameters"] = new JsonObject { ["type"] = "OBJECT", ["properties"] = new JsonObject() }
                })
        }
    };

    // ----- tools -----

    private async Task<object> RunToolAsync(string name, JsonObject args) => name switch
    {
        "search_group_trips" => await SearchGroupTripsAsync(ArgString(args, "destination")),
        "search_transport" => await SearchTransportAsync(
            ArgString(args, "origin"), ArgString(args, "destination"), ArgString(args, "date"), ArgString(args, "mode")),
        "list_available_routes" => await ListRoutesAsync(),
        _ => new { error = $"Unknown tool {name}" }
    };

    private async Task<object> SearchGroupTripsAsync(string? destination)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(6));
        var trips = (await companion.List(null, null, openOnly: true))
            .Where(t => t.Date >= today && Matches(t.Destination, destination))
            .OrderBy(t => t.Date)
            .Take(8)
            .Select(t => new
            {
                destination = t.Destination,
                dates = t.EndDate.HasValue ? $"{t.Date:yyyy-MM-dd} to {t.EndDate:yyyy-MM-dd}" : $"{t.Date:yyyy-MM-dd}",
                spotsLeft = Math.Max(0, t.MaxMembers - t.Members),
                budgetPerPersonBdt = t.Budget.HasValue ? Math.Round(t.Budget.Value) : (decimal?)null,
                host = t.HostName,
                description = t.Description,
                url = $"/group-trips/{t.Id}"
            })
            .ToList();

        return trips.Count == 0
            ? new { count = 0, note = "No open group trips match." }
            : new { count = trips.Count, trips };
    }

    private async Task<object> SearchTransportAsync(string? origin, string? destination, string? date, string? mode)
    {
        DateOnly? day = DateOnly.TryParse(date, out var parsed) ? parsed : null;
        string? modeFilter = mode?.Trim().ToLowerInvariant() switch
        {
            "bus" => "Bus",
            "train" => "Train",
            _ => null
        };

        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(6));
        var schedules = (await transport.List(null, null, day, modeFilter))
            .Where(s => s.Date >= today && Matches(s.Origin, origin) && Matches(s.Destination, destination))
            .OrderBy(s => s.Date).ThenBy(s => s.DepartureTime)
            .Take(10)
            .Select(s => new
            {
                mode = s.Mode,
                service = s.TransportName,
                from = s.Origin,
                to = s.Destination,
                date = s.Date.ToString("yyyy-MM-dd"),
                departs = s.DepartureTime?.ToString("HH:mm"),
                farePerSeatBdt = Math.Round(s.Price),
                seatsAvailable = s.AvailableSeats,
                url = SeatUrl(s)
            })
            .ToList();

        return schedules.Count == 0
            ? new { count = 0, note = "No departures match. Call list_available_routes to see what exists." }
            : new { count = schedules.Count, departures = schedules };
    }

    private async Task<object> ListRoutesAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(6));
        var routes = (await transport.List())
            .Where(s => s.Date >= today)
            .GroupBy(s => (s.Origin, s.Destination))
            .OrderBy(g => g.Key.Origin).ThenBy(g => g.Key.Destination)
            .Take(30)
            .Select(g => new
            {
                route = $"{g.Key.Origin} to {g.Key.Destination}",
                modes = g.Select(x => x.Mode).Distinct().OrderBy(x => x).ToList(),
                dates = g.Select(x => x.Date).Distinct().OrderBy(x => x).Take(5).Select(d => d.ToString("yyyy-MM-dd")).ToList()
            })
            .ToList();

        return new { count = routes.Count, routes };
    }

    private static string SeatUrl(ScheduleDto s)
    {
        var query = new Dictionary<string, string>
        {
            ["scheduleId"] = s.Id.ToString(),
            ["mode"] = s.Mode.Equals("Bus", StringComparison.OrdinalIgnoreCase) ? "bus" : "train",
            ["service"] = s.TransportName,
            ["from"] = s.Origin,
            ["to"] = s.Destination,
            ["date"] = s.Date.ToString("yyyy-MM-dd"),
            ["passengers"] = "1",
            ["fare"] = Math.Round(s.Price).ToString("0")
        };
        return "/seats?" + string.Join("&", query.Select(kv => $"{kv.Key}={Uri.EscapeDataString(kv.Value)}"));
    }

    private static string? ArgString(JsonObject args, string key) =>
        args[key] is JsonValue v && v.TryGetValue<string>(out var s) && !string.IsNullOrWhiteSpace(s) ? s.Trim() : null;

    private static string Norm(string? value)
    {
        var flat = new string((value ?? "").Where(char.IsLetterOrDigit).ToArray()).ToLowerInvariant();
        return Aliases.GetValueOrDefault(flat, flat);
    }

    private static bool Matches(string? haystack, string? needle) =>
        string.IsNullOrWhiteSpace(needle) || Norm(haystack).Contains(Norm(needle));
}
