using TravelMate.BLL.DTOs;
namespace TravelMate.BLL.Services;

public interface ITransportService
{
    Task<ScheduleDto> Publish(Guid actor, ScheduleInput input);
    Task<List<ScheduleDto>> List();
    Task<TransportBookingDto> Reserve(Guid actor, Guid id, SeatInput input);
    Task<List<TransportBookingDto>> Mine(Guid actor);
}
