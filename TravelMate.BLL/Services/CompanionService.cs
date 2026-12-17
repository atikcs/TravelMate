using Microsoft.AspNetCore.Identity;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class CompanionService(IRepository<TravelRequest> requests, IRepository<TravelProposal> proposals) : ICompanionService
{
    public async Task<TravelRequestDto> Create(Guid actor, RequestInput input)
    {
        CheckDate(input.Date);
        var item = new TravelRequest { UserId = actor, Destination = input.Destination.Trim(),
            Date = input.Date, MaxMembers = input.MaxMembers, Members = 1 };
        requests.Add(item);
        await requests.Save();
        return item.ToDto();
    }

    public async Task<List<TravelRequestDto>> List()
    {
        return (await requests.List(x => true)).Select(x => x.ToDto()).ToList();
    }

    public async Task<TravelProposalDto> Apply(Guid actor, Guid id, ProposalInput input)
    {
        var trip = await requests.Get(x => x.Id == id) ?? throw Missing();
        CheckDate(trip.Date);
        if (trip.UserId == actor) throw new ServiceError(400, "Already the owner");
        if (trip.Members >= trip.MaxMembers) throw new ServiceError(409, "Group full");
        var item = new TravelProposal { UserId = actor, TravelRequestId = id,
            Message = input.Message.Trim(), Status = "Pending" };
        proposals.Add(item);
        await proposals.Save();
        return item.ToDto();
    }

    public async Task<List<TravelProposalDto>> Inbox(Guid actor, Guid id)
    {
        var trip = await requests.Get(x => x.Id == id) ?? throw Missing();
        if (trip.UserId != actor) throw new ServiceError(403, "Owner only");
        return (await proposals.List(x => x.TravelRequestId == id)).Select(x => x.ToDto()).ToList();
    }

    public async Task<TravelProposalDto> Decide(Guid actor, Guid id, DecisionInput input)
    {
        var item = await proposals.Get(x => x.Id == id) ?? throw Missing();
        var trip = await requests.Get(x => x.Id == item.TravelRequestId) ?? throw Missing();
        if (trip.UserId != actor) throw new ServiceError(403, "Owner only");
        if (item.Status != "Pending") throw new ServiceError(409, "Already reviewed");
        if (input.Status == "Accepted")
        {
            CheckDate(trip.Date);
            if (trip.Members >= trip.MaxMembers) throw new ServiceError(409, "Group full");
            trip.Members++;
        }
        item.Status = input.Status;
        await proposals.Save();
        return item.ToDto();
    }

}
