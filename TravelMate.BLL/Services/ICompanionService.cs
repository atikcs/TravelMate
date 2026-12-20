using TravelMate.BLL.DTOs;

namespace TravelMate.BLL.Services;

public interface ICompanionService
{
    Task<TravelRequestDto> Create(Guid actor, RequestInput input);
    Task<List<TravelRequestDto>> List(string? destination = null, DateOnly? date = null, bool openOnly = false);
    Task<TravelRequestDto> GetById(Guid id);
    Task<List<TravelRequestDto>> MyRequests(Guid actor);
    Task<TravelRequestDto> Update(Guid actor, Guid id, RequestInput input);
    Task Delete(Guid actor, Guid id);
    Task<List<TravelMatchDto>> Matches(Guid actor, Guid? requestId = null, string? destination = null, DateOnly? date = null, int flexDays = 7);

    Task<TravelProposalDto> Apply(Guid actor, Guid id, ProposalInput input);
    Task<List<TravelProposalDto>> Inbox(Guid actor, Guid id);
    Task<List<TravelProposalDto>> MyProposals(Guid actor);
    Task<TravelProposalDto> Decide(Guid actor, Guid id, DecisionInput input);

    Task<TravelGroupDto> GetGroup(Guid actor, Guid id);
    Task<List<TravelGroupMemberDto>> GetGroupMembers(Guid actor, Guid id);
    Task LeaveGroup(Guid actor, Guid id);
    Task RemoveGroupMember(Guid actor, Guid id, Guid userId);

    Task<List<TravelGroupMessageDto>> GetMessages(Guid actor, Guid id, DateTime? after = null);
    Task<TravelGroupMessageDto> SendMessage(Guid actor, Guid id, ChatMessageInput input);
}
