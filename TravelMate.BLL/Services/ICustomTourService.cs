using TravelMate.BLL.DTOs.Tours;

namespace TravelMate.BLL.Services;

public interface ICustomTourService
{
    Task<CustomTourRequestDto> Create(Guid actor, CreateCustomTourRequestDto input);
    Task<List<CustomTourRequestDto>> Mine(Guid actor);
    Task<CustomTourRequestDto> GetById(Guid actor, bool isAdmin, Guid id);
    Task<CustomTourRequestDto> Update(Guid actor, Guid id, UpdateCustomTourRequestDto input);
    Task<CustomTourRequestDto> Submit(Guid actor, Guid id);
}
