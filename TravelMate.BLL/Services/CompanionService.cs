using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class CompanionService(
    IRepository<TravelRequest> requests,
    IRepository<TravelProposal> proposals,
    IRepository<TravelGroup> groups,
    IRepository<TravelGroupMember> groupMembers,
    IRepository<TravelGroupMessage> groupMessages,
    IRepository<TravelPreference> prefs,
    IRepository<User> users) : ICompanionService
{
    public async Task<TravelRequestDto> Create(Guid actor, RequestInput input)
    {
        var (destination, description) = ValidateRequestInput(input);
        var item = new TravelRequest
        {
            UserId = actor,
            Destination = destination,
            Date = input.Date,
            EndDate = input.EndDate,
            Budget = input.Budget,
            Description = description,
            MaxMembers = input.MaxMembers,
            Members = 1,
            Status = "Open"
        };
        var group = CreateGroupModel(item);
        var ownerMember = new TravelGroupMember
        {
            TravelGroupId = group.Id,
            UserId = actor,
            Role = "Owner"
        };
        requests.Add(item);
        groups.Add(group);
        groupMembers.Add(ownerMember);
        await requests.Save();
        return item.ToDto(group.Id);
    }

    public async Task<List<TravelRequestDto>> List(string? destination = null, DateOnly? date = null, bool openOnly = false)
    {
        var items = await requests.List(x => true);
        if (!string.IsNullOrWhiteSpace(destination))
        {
            var term = destination.Trim();
            items = items.Where(x => x.Destination.Contains(term, StringComparison.OrdinalIgnoreCase)).ToList();
        }
        if (date.HasValue)
        {
            items = items.Where(x => x.Date == date.Value ||
                (x.EndDate.HasValue && date.Value >= x.Date && date.Value <= x.EndDate.Value)).ToList();
        }
        if (openOnly)
        {
            items = items.Where(x => x.Status == "Open" && x.Members < x.MaxMembers).ToList();
        }

        var groupMap = await GetGroupMapByRequestIds(items.Select(x => x.Id));
        var userIds = items.Select(x => x.UserId).Distinct().ToHashSet();
        var userList = userIds.Count == 0 ? [] : await users.List(x => userIds.Contains(x.Id));
        var nameMap = userList.ToDictionary(x => x.Id, x => x.FullName);

        return items
            .OrderBy(x => x.Date)
            .ThenByDescending(x => x.CreatedAt)
            .Select(x => x.ToDto(groupMap.GetValueOrDefault(x.Id), nameMap.GetValueOrDefault(x.UserId, "")))
            .ToList();
    }

    public async Task<TravelRequestDto> GetById(Guid id)
    {
        var item = await requests.Get(x => x.Id == id) ?? throw Missing();
        var group = await groups.Get(x => x.TravelRequestId == id);
        var host = await users.Get(x => x.Id == item.UserId);
        return item.ToDto(group?.Id, host?.FullName ?? "");
    }

    public async Task<List<TravelRequestDto>> MyRequests(Guid actor)
    {
        var items = await requests.List(x => x.UserId == actor);
        var groupMap = await GetGroupMapByRequestIds(items.Select(x => x.Id));
        var owner = await users.Get(x => x.Id == actor);
        var hostName = owner?.FullName ?? "";
        return items
            .OrderBy(x => x.Date)
            .ThenByDescending(x => x.CreatedAt)
            .Select(x => x.ToDto(groupMap.GetValueOrDefault(x.Id), hostName))
            .ToList();
    }

    public async Task<TravelRequestDto> Update(Guid actor, Guid id, RequestInput input)
    {
        var item = await requests.Get(x => x.Id == id) ?? throw Missing();
        if (item.UserId != actor) throw new ServiceError(403, "Owner only");

        var (destination, description) = ValidateRequestInput(input);
        if (input.MaxMembers < item.Members)
            throw new ServiceError(400, "MaxMembers cannot be less than current member count");

        item.Destination = destination;
        item.Date = input.Date;
        item.EndDate = input.EndDate;
        item.Budget = input.Budget;
        item.Description = description;
        item.MaxMembers = input.MaxMembers;
        item.Status = item.Members >= item.MaxMembers ? "Full" : "Open";

        var group = await EnsureGroupForRequestAsync(item);
        group.Destination = destination;
        group.Date = input.Date;
        group.MaxMembers = input.MaxMembers;

        await requests.Save();
        return item.ToDto(group.Id);
    }

    public async Task Delete(Guid actor, Guid id)
    {
        var item = await requests.Get(x => x.Id == id) ?? throw Missing();
        if (item.UserId != actor) throw new ServiceError(403, "Owner only");

        var group = await groups.Get(x => x.TravelRequestId == id);
        if (group != null)
        {
            var chatMessages = await groupMessages.ListTracked(x => x.TravelGroupId == group.Id);
            groupMessages.RemoveRange(chatMessages);
            var members = await groupMembers.ListTracked(x => x.TravelGroupId == group.Id);
            groupMembers.RemoveRange(members);
            groups.Remove(group);
        }

        var tripProposals = await proposals.ListTracked(x => x.TravelRequestId == id);
        proposals.RemoveRange(tripProposals);
        requests.Remove(item);
        await requests.Save();
    }

    public async Task<List<TravelMatchDto>> Matches(
        Guid actor,
        Guid? requestId = null,
        string? destination = null,
        DateOnly? date = null,
        int flexDays = 7)
    {
        flexDays = Math.Clamp(flexDays, 0, 30);
        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(6));

        var candidates = await requests.List(x =>
            x.UserId != actor &&
            x.Status == "Open" &&
            x.Members < x.MaxMembers &&
            x.Date >= today);

        if (candidates.Count == 0) return [];

        var targets = new List<(string? Destination, DateOnly? Date, DateOnly? EndDate, decimal? Budget)>();
        if (requestId.HasValue)
        {
            var target = await requests.Get(x => x.Id == requestId.Value) ?? throw Missing();
            if (target.UserId != actor) throw new ServiceError(403, "Owner only");
            targets.Add((target.Destination, target.Date, target.EndDate, target.Budget));
        }
        else if (!string.IsNullOrWhiteSpace(destination) || date.HasValue)
        {
            targets.Add((string.IsNullOrWhiteSpace(destination) ? null : destination.Trim(), date, null, null));
        }
        else
        {
            var myRequests = await requests.List(x => x.UserId == actor && x.Date >= today);
            foreach (var r in myRequests)
                targets.Add((r.Destination, r.Date, r.EndDate, r.Budget));

            var pref = await prefs.Get(x => x.UserId == actor);
            if (pref != null && !string.IsNullOrWhiteSpace(pref.Destination))
                targets.Add((pref.Destination.Trim(), null, null, null));
        }

        if (targets.Count == 0) return [];

        var groupMap = await GetGroupMapByRequestIds(candidates.Select(x => x.Id));
        var results = new List<TravelMatchDto>();

        foreach (var candidate in candidates)
        {
            var bestScore = 0;
            var bestReason = "";

            foreach (var target in targets)
            {
                var (score, reason) = ScoreMatch(candidate, target.Destination, target.Date, target.EndDate, target.Budget, flexDays);
                if (score > bestScore)
                {
                    bestScore = score;
                    bestReason = reason;
                }
            }

            if (bestScore > 0)
            {
                results.Add(new TravelMatchDto(
                    candidate.Id,
                    candidate.UserId,
                    candidate.Destination,
                    candidate.Date,
                    candidate.EndDate,
                    candidate.Budget,
                    candidate.Description,
                    candidate.MaxMembers,
                    candidate.Members,
                    candidate.Status,
                    groupMap.GetValueOrDefault(candidate.Id),
                    bestScore,
                    bestReason));
            }
        }

        return results
            .OrderByDescending(x => x.MatchScore)
            .ThenBy(x => x.Date)
            .ToList();
    }

    public async Task<TravelProposalDto> Apply(Guid actor, Guid id, ProposalInput input)
    {
        var trip = await requests.Get(x => x.Id == id) ?? throw Missing();
        CheckDate(trip.Date);
        if (trip.UserId == actor) throw new ServiceError(400, "Already the owner");
        if (trip.Members >= trip.MaxMembers) throw new ServiceError(409, "Group full");

        var message = input.Message.Trim();
        if (string.IsNullOrWhiteSpace(message)) throw new ServiceError(400, "Message is required");

        var group = await groups.Get(x => x.TravelRequestId == id);
        if (group != null)
        {
            var alreadyMember = await groupMembers.Get(x => x.TravelGroupId == group.Id && x.UserId == actor);
            if (alreadyMember != null) throw new ServiceError(409, "Already a group member");
        }

        var existing = await proposals.Get(x => x.TravelRequestId == id && x.UserId == actor);
        if (existing != null)
        {
            if (existing.Status is "Left" or "Removed")
            {
                existing.Message = message;
                existing.Status = "Pending";
                existing.CreatedAt = DateTime.UtcNow;
                existing.RespondedAt = null;
                await proposals.Save();
                return existing.ToDto(group?.Id);
            }
            throw new ConflictException();
        }

        var item = new TravelProposal
        {
            UserId = actor,
            TravelRequestId = id,
            Message = message,
            Status = "Pending"
        };
        proposals.Add(item);
        await proposals.Save();
        return item.ToDto(group?.Id);
    }

    public async Task<List<TravelProposalDto>> Inbox(Guid actor, Guid id)
    {
        var trip = await requests.Get(x => x.Id == id) ?? throw Missing();
        if (trip.UserId != actor) throw new ServiceError(403, "Owner only");

        var group = await groups.Get(x => x.TravelRequestId == id);
        var items = await proposals.List(x => x.TravelRequestId == id);
        var userIds = items.Select(x => x.UserId).Distinct().ToHashSet();
        var applicantList = userIds.Count == 0 ? [] : await users.List(x => userIds.Contains(x.Id));
        var applicantMap = applicantList.ToDictionary(x => x.Id, x => x.FullName);

        return items
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => x.ToDto(group?.Id, applicantMap.GetValueOrDefault(x.UserId, ""), trip.Destination))
            .ToList();
    }

    public async Task<List<TravelProposalDto>> MyProposals(Guid actor)
    {
        var items = await proposals.List(x => x.UserId == actor);
        var requestIds = items.Select(x => x.TravelRequestId).Distinct().ToHashSet();
        var groupMap = await GetGroupMapByRequestIds(requestIds);
        var requestList = requestIds.Count == 0 ? [] : await requests.List(x => requestIds.Contains(x.Id));
        var destMap = requestList.ToDictionary(x => x.Id, x => x.Destination);

        return items
            .OrderByDescending(x => x.CreatedAt)
            .Select(x => x.ToDto(groupMap.GetValueOrDefault(x.TravelRequestId), "", destMap.GetValueOrDefault(x.TravelRequestId, "")))
            .ToList();
    }

    public async Task<TravelProposalDto> Decide(Guid actor, Guid id, DecisionInput input)
    {
        var item = await proposals.Get(x => x.Id == id) ?? throw Missing();
        var trip = await requests.Get(x => x.Id == item.TravelRequestId) ?? throw Missing();
        if (trip.UserId != actor) throw new ServiceError(403, "Owner only");
        if (item.Status != "Pending") throw new ServiceError(409, "Already reviewed");

        var group = await EnsureGroupForRequestAsync(trip);

        if (input.Status == "Accepted")
        {
            CheckDate(trip.Date);
            if (trip.Members >= trip.MaxMembers) throw new ServiceError(409, "Group full");

            var existingMember = await groupMembers.Get(x => x.TravelGroupId == group.Id && x.UserId == item.UserId);
            if (existingMember != null) throw new ServiceError(409, "Already a group member");

            trip.Members++;
            if (trip.Members >= trip.MaxMembers) trip.Status = "Full";

            groupMembers.Add(new TravelGroupMember
            {
                TravelGroupId = group.Id,
                UserId = item.UserId,
                Role = "Member"
            });
        }

        item.Status = input.Status;
        item.RespondedAt = DateTime.UtcNow;
        await proposals.Save();
        return item.ToDto(group.Id);
    }

    public async Task<TravelGroupDto> GetGroup(Guid actor, Guid id)
    {
        var group = await ResolveGroupAsync(id);
        var members = await BuildMemberDtosAsync(group.Id);
        if (members.All(x => x.UserId != actor)) throw new ServiceError(403, "Group members only");

        return new TravelGroupDto(
            group.Id,
            group.TravelRequestId,
            group.OwnerId,
            group.Destination,
            group.Date,
            group.MaxMembers,
            members.Count,
            group.CreatedAt,
            members);
    }

    public async Task<List<TravelGroupMemberDto>> GetGroupMembers(Guid actor, Guid id)
    {
        var group = await ResolveGroupAsync(id);
        var members = await BuildMemberDtosAsync(group.Id);
        if (members.All(x => x.UserId != actor)) throw new ServiceError(403, "Group members only");
        return members;
    }

    public async Task LeaveGroup(Guid actor, Guid id)
    {
        var group = await ResolveGroupAsync(id);
        var membership = await groupMembers.Get(x => x.TravelGroupId == group.Id && x.UserId == actor)
            ?? throw new ServiceError(404, "You are not a member of this group");

        if (membership.Role == "Owner" || group.OwnerId == actor)
            throw new ServiceError(400, "Group owner cannot leave; delete the travel request instead");

        await RemoveMemberAndSyncAsync(group, membership, "Left");
    }

    public async Task RemoveGroupMember(Guid actor, Guid id, Guid userId)
    {
        var group = await ResolveGroupAsync(id);
        if (group.OwnerId != actor) throw new ServiceError(403, "Owner only");
        if (userId == actor) throw new ServiceError(400, "Owner cannot remove themselves");

        var membership = await groupMembers.Get(x => x.TravelGroupId == group.Id && x.UserId == userId)
            ?? throw new ServiceError(404, "Member not found");

        await RemoveMemberAndSyncAsync(group, membership, "Removed");
    }

    public async Task<List<TravelGroupMessageDto>> GetMessages(Guid actor, Guid id, DateTime? after = null)
    {
        var group = await ResolveGroupAsync(id);
        await EnsureMemberAsync(group.Id, actor);

        var items = after.HasValue
            ? await groupMessages.List(x => x.TravelGroupId == group.Id && x.CreatedAt > after.Value)
            : await groupMessages.List(x => x.TravelGroupId == group.Id);

        var ordered = items.OrderBy(x => x.CreatedAt).ToList();
        if (!after.HasValue && ordered.Count > 200)
            ordered = ordered.Skip(ordered.Count - 200).ToList();

        return await BuildMessageDtosAsync(ordered);
    }

    public async Task<TravelGroupMessageDto> SendMessage(Guid actor, Guid id, ChatMessageInput input)
    {
        var group = await ResolveGroupAsync(id);
        await EnsureMemberAsync(group.Id, actor);

        var content = input.Content.Trim();
        if (string.IsNullOrWhiteSpace(content))
            throw new ServiceError(400, "Message cannot be empty");

        var message = new TravelGroupMessage
        {
            TravelGroupId = group.Id,
            UserId = actor,
            Content = content
        };
        groupMessages.Add(message);
        await groupMessages.Save();

        return (await BuildMessageDtosAsync([message]))[0];
    }

    private async Task EnsureMemberAsync(Guid groupId, Guid actor)
    {
        var membership = await groupMembers.Get(x => x.TravelGroupId == groupId && x.UserId == actor);
        if (membership == null) throw new ServiceError(403, "Group members only");
    }

    private async Task<List<TravelGroupMessageDto>> BuildMessageDtosAsync(List<TravelGroupMessage> items)
    {
        if (items.Count == 0) return [];
        var userIds = items.Select(x => x.UserId).Distinct().ToHashSet();
        var userList = await users.List(x => userIds.Contains(x.Id));
        var nameMap = userList.ToDictionary(x => x.Id, x => x.FullName);

        return items
            .Select(x => new TravelGroupMessageDto(
                x.Id,
                x.TravelGroupId,
                x.UserId,
                nameMap.GetValueOrDefault(x.UserId, "Traveler"),
                x.Content,
                x.CreatedAt))
            .ToList();
    }

    private static (string Destination, string Description) ValidateRequestInput(RequestInput input)
    {
        CheckDate(input.Date);
        if (input.EndDate.HasValue && input.EndDate.Value < input.Date)
            throw new ServiceError(400, "End date must be on or after start date");

        var destination = input.Destination.Trim();
        if (string.IsNullOrWhiteSpace(destination))
            throw new ServiceError(400, "Destination is required");

        var description = input.Description?.Trim() ?? "";
        return (destination, description);
    }

    private static TravelGroup CreateGroupModel(TravelRequest trip) => new()
    {
        TravelRequestId = trip.Id,
        OwnerId = trip.UserId,
        Destination = trip.Destination,
        Date = trip.Date,
        MaxMembers = trip.MaxMembers
    };

    private async Task<TravelGroup> EnsureGroupForRequestAsync(TravelRequest trip)
    {
        var group = await groups.Get(x => x.TravelRequestId == trip.Id);
        if (group != null) return group;

        group = CreateGroupModel(trip);
        groups.Add(group);
        groupMembers.Add(new TravelGroupMember
        {
            TravelGroupId = group.Id,
            UserId = trip.UserId,
            Role = "Owner"
        });
        return group;
    }

    private async Task<TravelGroup> ResolveGroupAsync(Guid id) =>
        await groups.Get(x => x.Id == id || x.TravelRequestId == id) ?? throw Missing();

    private async Task<Dictionary<Guid, Guid>> GetGroupMapByRequestIds(IEnumerable<Guid> requestIds)
    {
        var ids = requestIds.Distinct().ToHashSet();
        if (ids.Count == 0) return [];
        var matching = await groups.List(x => ids.Contains(x.TravelRequestId));
        return matching.ToDictionary(x => x.TravelRequestId, x => x.Id);
    }

    private async Task<List<TravelGroupMemberDto>> BuildMemberDtosAsync(Guid groupId)
    {
        var members = await groupMembers.List(x => x.TravelGroupId == groupId);
        var userIds = members.Select(x => x.UserId).Distinct().ToHashSet();
        var userList = userIds.Count == 0 ? [] : await users.List(x => userIds.Contains(x.Id));
        var emailMap = userList.ToDictionary(x => x.Id, x => x.Email);

        return members
            .OrderByDescending(x => x.Role == "Owner")
            .ThenBy(x => x.JoinedAt)
            .Select(x => new TravelGroupMemberDto(
                x.Id,
                x.TravelGroupId,
                x.UserId,
                emailMap.GetValueOrDefault(x.UserId, ""),
                x.Role,
                x.JoinedAt))
            .ToList();
    }

    private async Task RemoveMemberAndSyncAsync(TravelGroup group, TravelGroupMember membership, string proposalStatus)
    {
        groupMembers.Remove(membership);

        var trip = await requests.Get(x => x.Id == group.TravelRequestId) ?? throw Missing();
        if (trip.Members > 1) trip.Members--;
        if (trip.Status == "Full" && trip.Members < trip.MaxMembers)
            trip.Status = "Open";

        var proposal = await proposals.Get(x =>
            x.TravelRequestId == trip.Id &&
            x.UserId == membership.UserId &&
            x.Status == "Accepted");

        if (proposal != null)
        {
            proposal.Status = proposalStatus;
            proposal.RespondedAt = DateTime.UtcNow;
        }

        await groupMembers.Save();
    }

    private static (int Score, string Reason) ScoreMatch(
        TravelRequest candidate,
        string? targetDestination,
        DateOnly? targetDate,
        DateOnly? targetEndDate,
        decimal? targetBudget,
        int flexDays)
    {
        var score = 0;
        var reasons = new List<string>();

        if (!string.IsNullOrWhiteSpace(targetDestination))
        {
            if (candidate.Destination.Equals(targetDestination, StringComparison.OrdinalIgnoreCase))
            {
                score += 50;
                reasons.Add("Exact destination");
            }
            else if (candidate.Destination.Contains(targetDestination, StringComparison.OrdinalIgnoreCase) ||
                     (targetDestination.Length >= 3 && targetDestination.Contains(candidate.Destination, StringComparison.OrdinalIgnoreCase)))
            {
                score += 30;
                reasons.Add("Similar destination");
            }
            else
            {
                return (0, "");
            }
        }

        if (targetDate.HasValue)
        {
            var tStart = targetDate.Value;
            var tEnd = targetEndDate ?? targetDate.Value;
            var cStart = candidate.Date;
            var cEnd = candidate.EndDate ?? candidate.Date;

            if (cStart <= tEnd && tStart <= cEnd)
            {
                score += 40;
                reasons.Add("Overlapping dates");
            }
            else
            {
                var diff = Math.Min(
                    Math.Abs(cStart.DayNumber - tEnd.DayNumber),
                    Math.Abs(tStart.DayNumber - cEnd.DayNumber));

                if (diff <= flexDays)
                {
                    score += 25;
                    reasons.Add($"Within {diff} day(s)");
                }
                else if (string.IsNullOrWhiteSpace(targetDestination))
                {
                    return (0, "");
                }
                else if (diff <= 14)
                {
                    score += 10;
                    reasons.Add($"Within {diff} days");
                }
            }
        }

        if (targetBudget.HasValue && targetBudget.Value > 0 && candidate.Budget.HasValue && candidate.Budget.Value > 0)
        {
            var ratio = Math.Abs(candidate.Budget.Value - targetBudget.Value) / targetBudget.Value;
            if (ratio <= 0.25m)
            {
                score += 10;
                reasons.Add("Similar budget");
            }
        }

        return (score, string.Join(", ", reasons));
    }
}
