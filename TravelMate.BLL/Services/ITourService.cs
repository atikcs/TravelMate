using TravelMate.BLL.DTOs.Tours;

namespace TravelMate.BLL.Services;

public interface ITourService
{
    Task<List<TourDto>> List(TourFilterDto filter);
    Task<TourDetailDto> GetById(Guid id);
    Task<TourDetailDto> Create(Guid actor, CreateTourDto input);
    Task<TourDetailDto> Update(Guid id, UpdateTourDto input);
    Task<bool> Delete(Guid id);
}
