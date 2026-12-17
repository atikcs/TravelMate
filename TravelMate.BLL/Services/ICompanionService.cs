using TravelMate.BLL.DTOs;
namespace TravelMate.BLL.Services;

public interface ICompanionService
{
    Task<TravelRequestDto> Create(Guid actor, RequestInput input);
    Task<List<TravelRequestDto>> List();
    Task<TravelProposalDto> Apply(Guid actor, Guid id, ProposalInput input);
    Task<List<TravelProposalDto>> Inbox(Guid actor, Guid id);
    Task<TravelProposalDto> Decide(Guid actor, Guid id, DecisionInput input);
}
