using TravelMate.BLL.DTOs;
namespace TravelMate.BLL.Services;

public interface ITransportService
{
    Task<List<TransportDto>> ListTransports(string? mode = null, bool activeOnly = false);
    Task<TransportDto> GetTransport(Guid id);
    Task<TransportDto> CreateTransport(Guid actor, TransportInput input);
    Task<TransportDto> UpdateTransport(Guid actor, string role, Guid id, TransportInput input);

    Task<List<RouteDto>> ListRoutes(string? origin = null, string? destination = null);
    Task<RouteDto> CreateRoute(Guid actor, RouteInput input);

    Task<ScheduleDto> Publish(Guid actor, ScheduleInput input);
    Task<List<ScheduleDto>> List(string? origin = null, string? destination = null, DateOnly? date = null, string? mode = null);
    Task<List<SeatDto>> GetSeats(Guid scheduleId);

    Task<TransportBookingDto> Book(Guid actor, BookingInput input);
    Task<TransportBookingDto> Reserve(Guid actor, Guid id, SeatInput input);
    Task<List<TransportBookingDto>> Mine(Guid actor);
    Task<TransportBookingDto> GetBooking(Guid actor, string role, Guid id);
    Task<TransportBookingDto> CancelBooking(Guid actor, string role, Guid id);

    Task<TicketDto> GetTicket(Guid actor, string role, Guid id);
    Task<TicketDownloadResult> DownloadTicket(Guid actor, string role, Guid id);
}
