using System.Text;
using TravelMate.BLL.DTOs;
using TravelMate.BLL.Mapping;
using TravelMate.BLL.Security;
using TravelMate.DAL.Model;
using TravelMate.DAL.Repositories;
using static TravelMate.BLL.Services.Rules;

namespace TravelMate.BLL.Services;

public class TransportService(
    IRepository<TransportOperator> operators,
    IRepository<Transport> transports,
    IRepository<TransportRoute> routes,
    IRepository<Schedule> schedules,
    IRepository<Seat> seats,
    IRepository<TransportBooking> bookings,
    IRepository<BookingSeat> bookingSeats,
    IRepository<Ticket> tickets,
    IRepository<User> users) : ITransportService
{
    private static readonly TimeSpan HoldDuration = TimeSpan.FromMinutes(10);

    public async Task<List<TransportDto>> ListTransports(string? mode = null, bool activeOnly = false)
    {
        var items = await transports.List(x => true);
        if (!string.IsNullOrWhiteSpace(mode))
            items = items.Where(x => x.Mode.Equals(mode.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        if (activeOnly)
            items = items.Where(x => x.IsActive).ToList();

        var opIds = items.Select(x => x.OperatorId).Distinct().ToHashSet();
        var opList = opIds.Count == 0 ? [] : await operators.List(x => opIds.Contains(x.Id));
        var opMap = opList.ToDictionary(x => x.Id, x => x.Name);

        return items
            .OrderBy(x => x.Name)
            .Select(x => x.ToDto(opMap.GetValueOrDefault(x.OperatorId, "")))
            .ToList();
    }

    public async Task<TransportDto> GetTransport(Guid id)
    {
        var item = await transports.Get(x => x.Id == id) ?? throw Missing();
        var op = await operators.Get(x => x.Id == item.OperatorId);
        return item.ToDto(op?.Name ?? "");
    }

    public async Task<TransportDto> CreateTransport(Guid actor, TransportInput input)
    {
        var name = input.Name.Trim();
        if (string.IsNullOrWhiteSpace(name)) throw new ServiceError(400, "Transport name is required");

        var op = await EnsureOperatorAsync(actor, input.OperatorName);
        var code = string.IsNullOrWhiteSpace(input.Code)
            ? $"TM-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}"
            : input.Code.Trim().ToUpperInvariant();

        var item = new Transport
        {
            UserId = actor,
            OperatorId = op.Id,
            Name = name,
            Code = code,
            Mode = input.Mode,
            TotalSeats = input.TotalSeats,
            IsActive = input.IsActive
        };
        transports.Add(item);
        await transports.Save();
        return item.ToDto(op.Name);
    }

    public async Task<TransportDto> UpdateTransport(Guid actor, string role, Guid id, TransportInput input)
    {
        var item = await transports.Get(x => x.Id == id) ?? throw Missing();
        if (role != "Admin" && item.UserId != actor) throw new ServiceError(403, "Owner or Admin only");

        var name = input.Name.Trim();
        if (string.IsNullOrWhiteSpace(name)) throw new ServiceError(400, "Transport name is required");

        var op = await operators.Get(x => x.Id == item.OperatorId);
        if (!string.IsNullOrWhiteSpace(input.OperatorName) && op != null)
            op.Name = input.OperatorName.Trim();

        item.Name = name;
        if (!string.IsNullOrWhiteSpace(input.Code))
            item.Code = input.Code.Trim().ToUpperInvariant();
        item.Mode = input.Mode;
        item.TotalSeats = input.TotalSeats;
        item.IsActive = input.IsActive;

        await transports.Save();
        return item.ToDto(op?.Name ?? "");
    }

    public async Task<List<RouteDto>> ListRoutes(string? origin = null, string? destination = null)
    {
        var items = await routes.List(x => true);
        if (!string.IsNullOrWhiteSpace(origin))
            items = items.Where(x => x.Origin.Contains(origin.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        if (!string.IsNullOrWhiteSpace(destination))
            items = items.Where(x => x.Destination.Contains(destination.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();

        return items.OrderBy(x => x.Origin).ThenBy(x => x.Destination).Select(x => x.ToDto()).ToList();
    }

    public async Task<RouteDto> CreateRoute(Guid actor, RouteInput input)
    {
        var origin = input.Origin.Trim();
        var destination = input.Destination.Trim();
        if (string.IsNullOrWhiteSpace(origin) || string.IsNullOrWhiteSpace(destination))
            throw new ServiceError(400, "Origin and destination are required");
        if (origin.Equals(destination, StringComparison.OrdinalIgnoreCase))
            throw new ServiceError(400, "Choose two different cities");

        var allRoutes = await routes.List(x => true);
        if (allRoutes.Any(x => x.Origin.Equals(origin, StringComparison.OrdinalIgnoreCase) &&
                               x.Destination.Equals(destination, StringComparison.OrdinalIgnoreCase)))
            throw new ConflictException();

        var item = new TransportRoute
        {
            UserId = actor,
            Origin = origin,
            Destination = destination,
            DistanceKm = input.DistanceKm,
            EstimatedMinutes = input.EstimatedMinutes
        };
        routes.Add(item);
        await routes.Save();
        return item.ToDto();
    }

    public async Task<ScheduleDto> Publish(Guid actor, ScheduleInput input)
    {
        CheckDate(input.Date);

        Transport? transport = null;
        if (input.TransportId.HasValue)
        {
            transport = await transports.Get(x => x.Id == input.TransportId.Value)
                ?? throw new ServiceError(404, "Transport not found");
            if (!transport.IsActive)
                throw new ServiceError(409, "Transport is inactive");
        }

        var mode = !string.IsNullOrWhiteSpace(input.Mode) ? input.Mode.Trim() : transport?.Mode ?? "";
        if (mode is not ("Bus" or "Train"))
            throw new ServiceError(400, "Mode must be Bus or Train");

        TransportRoute? route = null;
        string origin;
        string destination;
        if (input.RouteId.HasValue)
        {
            route = await routes.Get(x => x.Id == input.RouteId.Value)
                ?? throw new ServiceError(404, "Route not found");
            origin = route.Origin;
            destination = route.Destination;
        }
        else
        {
            origin = input.Origin?.Trim() ?? "";
            destination = input.Destination?.Trim() ?? "";
            if (string.IsNullOrWhiteSpace(origin) || string.IsNullOrWhiteSpace(destination))
                throw new ServiceError(400, "Origin and destination (or RouteId) are required");
            if (origin.Equals(destination, StringComparison.OrdinalIgnoreCase))
                throw new ServiceError(400, "Choose two different cities");
            route = await EnsureRouteAsync(actor, origin, destination);
        }

        var seatCount = input.Seats > 0 ? input.Seats : transport?.TotalSeats ?? 0;
        if (seatCount is < 1 or > 1000)
            throw new ServiceError(400, "Seats must be between 1 and 1000");

        if (transport == null)
            transport = await EnsureDefaultTransportAsync(actor, mode, seatCount);

        var schedule = new Schedule
        {
            UserId = actor,
            TransportId = transport.Id,
            RouteId = route.Id,
            Mode = mode,
            Origin = origin,
            Destination = destination,
            Date = input.Date,
            DepartureTime = input.DepartureTime,
            Seats = seatCount,
            Price = input.Price,
            Status = "Scheduled"
        };
        schedules.Add(schedule);

        for (var i = 1; i <= seatCount; i++)
        {
            seats.Add(new Seat
            {
                ScheduleId = schedule.Id,
                SeatNumber = i,
                SeatCode = $"S{i}",
                Class = "Standard",
                Status = "Available"
            });
        }

        await schedules.Save();
        return schedule.ToDto(seatCount);
    }

    public async Task<List<ScheduleDto>> List(
        string? origin = null,
        string? destination = null,
        DateOnly? date = null,
        string? mode = null)
    {
        var items = await schedules.List(x => true);
        if (!string.IsNullOrWhiteSpace(origin))
            items = items.Where(x => x.Origin.Contains(origin.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        if (!string.IsNullOrWhiteSpace(destination))
            items = items.Where(x => x.Destination.Contains(destination.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();
        if (date.HasValue)
            items = items.Where(x => x.Date == date.Value).ToList();
        if (!string.IsNullOrWhiteSpace(mode))
            items = items.Where(x => x.Mode.Equals(mode.Trim(), StringComparison.OrdinalIgnoreCase)).ToList();

        var scheduleIds = items.Select(x => x.Id).ToHashSet();
        var transportIds = items.Where(x => x.TransportId.HasValue).Select(x => x.TransportId!.Value).Distinct().ToHashSet();
        var transportList = transportIds.Count == 0 ? [] : await transports.List(x => transportIds.Contains(x.Id));
        var transportMap = transportList.ToDictionary(x => x.Id, x => x.Name);
        var allSeats = scheduleIds.Count == 0 ? [] : await seats.List(x => scheduleIds.Contains(x.ScheduleId));
        var now = DateTime.UtcNow;
        var seatsBySchedule = allSeats.GroupBy(x => x.ScheduleId).ToDictionary(g => g.Key, g => g.ToList());

        return items
            .OrderBy(x => x.Date)
            .ThenBy(x => x.DepartureTime)
            .Select(s =>
            {
                var transportName = s.TransportId.HasValue
                    ? transportMap.GetValueOrDefault(s.TransportId.Value, s.Mode)
                    : s.Mode;
                if (!seatsBySchedule.TryGetValue(s.Id, out var scheduleSeats) || scheduleSeats.Count == 0)
                    return s.ToDto(s.Seats, transportName);

                var available = scheduleSeats.Count(seat => EffectiveSeatStatus(seat, now) == "Available");
                return s.ToDto(available, transportName);
            })
            .ToList();
    }

    public async Task<List<SeatDto>> GetSeats(Guid scheduleId)
    {
        var schedule = await schedules.Get(x => x.Id == scheduleId) ?? throw Missing();
        var scheduleSeats = await EnsureScheduleSeatsTrackedAsync(schedule);
        await ReleaseExpiredHoldsAsync(scheduleId, scheduleSeats);
        var now = DateTime.UtcNow;
        return scheduleSeats
            .OrderBy(x => x.SeatNumber)
            .Select(x => x.ToDto(EffectiveSeatStatus(x, now)))
            .ToList();
    }

    public async Task<TransportBookingDto> Reserve(Guid actor, Guid id, SeatInput input) =>
        await Book(actor, new BookingInput(id, input.Seat));

    public async Task<TransportBookingDto> Book(Guid actor, BookingInput input)
    {
        var schedule = await schedules.Get(x => x.Id == input.ScheduleId) ?? throw Missing();
        CheckDate(schedule.Date);

        var requestedNumbers = CollectSeatNumbers(input);
        if (requestedNumbers.Count == 0)
            throw new ServiceError(400, "Select at least one seat");
        if (requestedNumbers.Any(n => n < 1 || n > schedule.Seats))
            throw new ServiceError(400, "Seat outside range");

        var scheduleSeats = await EnsureScheduleSeatsTrackedAsync(schedule);
        await ReleaseExpiredHoldsAsync(schedule.Id, scheduleSeats);

        var now = DateTime.UtcNow;
        var selectedSeats = new List<Seat>();
        foreach (var num in requestedNumbers)
        {
            var seat = scheduleSeats.FirstOrDefault(x => x.SeatNumber == num)
                ?? throw new ServiceError(400, "Seat outside range");

            var effectiveStatus = EffectiveSeatStatus(seat, now);
            if (effectiveStatus == "Booked")
                throw new ServiceError(409, $"Seat {num} is already booked");
            if (effectiveStatus == "Held" && seat.HeldByUserId != actor)
                throw new ServiceError(409, $"Seat {num} is temporarily held by another traveler");

            selectedSeats.Add(seat);
        }

        // If the user is confirming seats they previously held, release their previous Held booking first
        var activeHoldBookings = await bookings.ListTracked(x =>
            x.ScheduleId == schedule.Id && x.UserId == actor && x.Status == "Held");
        if (activeHoldBookings.Count > 0 && !input.HoldOnly)
        {
            var holdIds = activeHoldBookings.Select(x => x.Id).ToHashSet();
            var holdSeats = await bookingSeats.ListTracked(x => holdIds.Contains(x.TransportBookingId) && x.IsActive);
            var selectedSeatIds = selectedSeats.Select(x => x.Id).ToHashSet();

            // Check if a single held booking matches the exact seats being confirmed
            if (activeHoldBookings.Count == 1 &&
                holdSeats.Select(x => x.SeatId).OrderBy(x => x).SequenceEqual(selectedSeatIds.OrderBy(x => x)))
            {
                var heldBooking = activeHoldBookings[0];
                foreach (var seat in selectedSeats)
                {
                    seat.Status = "Booked";
                    seat.HeldByUserId = null;
                    seat.HeldUntil = null;
                }
                heldBooking.Status = "Confirmed";
                heldBooking.ExpiresAt = null;
                var confirmedTicket = await CreateTicketAsync(actor, schedule, heldBooking, requestedNumbers);
                await bookings.Save();
                return heldBooking.ToDto(requestedNumbers, confirmedTicket.Id);
            }

            foreach (var hb in activeHoldBookings)
            {
                hb.Status = "Cancelled";
                hb.CancelledAt = now;
            }
            foreach (var hs in holdSeats)
            {
                hs.IsActive = false;
                var seatEntity = scheduleSeats.FirstOrDefault(x => x.Id == hs.SeatId);
                if (seatEntity != null && !selectedSeatIds.Contains(seatEntity.Id))
                {
                    seatEntity.Status = "Available";
                    seatEntity.HeldByUserId = null;
                    seatEntity.HeldUntil = null;
                }
            }
        }

        var selectedIds = selectedSeats.Select(x => x.Id).ToHashSet();
        var activeConflicts = await bookingSeats.List(x => x.IsActive && selectedIds.Contains(x.SeatId));
        if (activeConflicts.Count > 0)
            throw new ConflictException();

        var totalAmount = schedule.Price * selectedSeats.Count;
        var expiresAt = input.HoldOnly ? now.Add(HoldDuration) : (DateTime?)null;

        var booking = new TransportBooking
        {
            UserId = actor,
            ScheduleId = schedule.Id,
            Seat = requestedNumbers[0],
            BookingReference = $"BK-{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}",
            Status = input.HoldOnly ? "Held" : "Confirmed",
            SeatCount = requestedNumbers.Count,
            TotalAmount = totalAmount,
            ExpiresAt = expiresAt
        };
        bookings.Add(booking);

        foreach (var seat in selectedSeats)
        {
            if (input.HoldOnly)
            {
                seat.Status = "Held";
                seat.HeldByUserId = actor;
                seat.HeldUntil = expiresAt;
            }
            else
            {
                seat.Status = "Booked";
                seat.HeldByUserId = null;
                seat.HeldUntil = null;
            }

            bookingSeats.Add(new BookingSeat
            {
                TransportBookingId = booking.Id,
                ScheduleId = schedule.Id,
                SeatId = seat.Id,
                SeatNumber = seat.SeatNumber,
                Price = schedule.Price,
                IsActive = true
            });
        }

        Guid? ticketId = null;
        if (!input.HoldOnly)
        {
            var ticket = await CreateTicketAsync(actor, schedule, booking, requestedNumbers);
            ticketId = ticket.Id;
        }

        var transportEntity = schedule.TransportId.HasValue
            ? await transports.Get(x => x.Id == schedule.TransportId.Value)
            : null;
        var transportName = transportEntity?.Name ?? schedule.Mode;

        await bookings.Save();
        return booking.ToDto(requestedNumbers, ticketId, schedule.Origin, schedule.Destination, schedule.Date, schedule.Mode, transportName);
    }

    public async Task<List<TransportBookingDto>> Mine(Guid actor)
    {
        var items = await bookings.List(x => x.UserId == actor);
        return await HydrateBookingDtosAsync(items);
    }

    public async Task<TransportBookingDto> GetBooking(Guid actor, string role, Guid id)
    {
        var booking = await bookings.Get(x => x.Id == id) ?? throw Missing();
        if (role is not (AppRoles.Admin or AppRoles.TransportOperator or "Operator") && booking.UserId != actor)
            throw new ServiceError(403, "Owner or Admin only");

        return (await HydrateBookingDtosAsync([booking]))[0];
    }

    public async Task<TransportBookingDto> CancelBooking(Guid actor, string role, Guid id)
    {
        var booking = await bookings.Get(x => x.Id == id) ?? throw Missing();
        if (role is not (AppRoles.Admin or AppRoles.TransportOperator or "Operator") && booking.UserId != actor)
            throw new ServiceError(403, "Owner or Admin only");
        if (booking.Status is "Cancelled" or "Expired")
            throw new ServiceError(409, "Booking is already cancelled");

        var now = DateTime.UtcNow;
        booking.Status = "Cancelled";
        booking.CancelledAt = now;
        booking.ExpiresAt = null;

        var bSeats = await bookingSeats.ListTracked(x => x.TransportBookingId == booking.Id && x.IsActive);
        var seatIds = bSeats.Select(x => x.SeatId).ToHashSet();
        foreach (var bs in bSeats) bs.IsActive = false;

        var targetSeats = seatIds.Count == 0
            ? await seats.ListTracked(x => x.ScheduleId == booking.ScheduleId && x.SeatNumber == booking.Seat)
            : await seats.ListTracked(x => seatIds.Contains(x.Id));

        foreach (var s in targetSeats)
        {
            s.Status = "Available";
            s.HeldByUserId = null;
            s.HeldUntil = null;
        }

        var ticket = await tickets.Get(x => x.TransportBookingId == booking.Id);
        if (ticket != null)
            ticket.Status = "Cancelled";

        await bookings.Save();
        var seatNumbers = bSeats.Count > 0 ? bSeats.Select(x => x.SeatNumber).OrderBy(x => x).ToList() : [booking.Seat];
        return booking.ToDto(seatNumbers, ticket?.Id);
    }

    public async Task<TicketDto> GetTicket(Guid actor, string role, Guid id)
    {
        var ticket = await tickets.Get(x => x.Id == id || x.TransportBookingId == id) ?? throw Missing();
        if (role is not (AppRoles.Admin or AppRoles.TransportOperator or "Operator") && ticket.UserId != actor)
            throw new ServiceError(403, "Owner or Admin only");
        return ticket.ToDto();
    }

    public async Task<TicketDownloadResult> DownloadTicket(Guid actor, string role, Guid id)
    {
        var ticket = await GetTicket(actor, role, id);
        var sb = new StringBuilder();
        sb.AppendLine("========================================");
        sb.AppendLine("           TRAVELMATE E-TICKET          ");
        sb.AppendLine("========================================");
        sb.AppendLine($"Ticket Number : {ticket.TicketNumber}");
        sb.AppendLine($"Status        : {ticket.Status}");
        sb.AppendLine($"Passenger     : {ticket.PassengerEmail}");
        sb.AppendLine($"Mode          : {ticket.Mode}");
        sb.AppendLine($"Route         : {ticket.Origin} -> {ticket.Destination}");
        sb.AppendLine($"Travel Date   : {ticket.TravelDate:yyyy-MM-dd}");
        sb.AppendLine($"Seat(s)       : {ticket.SeatsSummary}");
        sb.AppendLine($"Total Amount  : {ticket.TotalAmount:F2} BDT");
        sb.AppendLine($"Issued At     : {ticket.IssuedAt:yyyy-MM-dd HH:mm:ss} UTC");
        sb.AppendLine("========================================");

        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        return new TicketDownloadResult($"ticket-{ticket.TicketNumber}.txt", "text/plain; charset=utf-8", bytes);
    }

    private async Task<TransportOperator> EnsureOperatorAsync(Guid actor, string? operatorName = null)
    {
        var existing = await operators.Get(x => x.UserId == actor);
        if (existing != null)
        {
            if (!string.IsNullOrWhiteSpace(operatorName))
                existing.Name = operatorName.Trim();
            return existing;
        }

        var user = await users.Get(x => x.Id == actor);
        var defaultName = !string.IsNullOrWhiteSpace(operatorName)
            ? operatorName.Trim()
            : user?.Email.Split('@')[0] ?? "TravelMate Operator";

        var op = new TransportOperator
        {
            UserId = actor,
            Name = defaultName,
            ContactInfo = user?.Email ?? ""
        };
        operators.Add(op);
        return op;
    }

    private async Task<Transport> EnsureDefaultTransportAsync(Guid actor, string mode, int totalSeats)
    {
        var existing = (await transports.ListTracked(x => x.UserId == actor && x.Mode == mode && x.IsActive))
            .FirstOrDefault();
        if (existing != null) return existing;

        var op = await EnsureOperatorAsync(actor);
        var transport = new Transport
        {
            UserId = actor,
            OperatorId = op.Id,
            Name = $"{op.Name} {mode}",
            Code = $"TM-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            Mode = mode,
            TotalSeats = totalSeats,
            IsActive = true
        };
        transports.Add(transport);
        return transport;
    }

    private async Task<TransportRoute> EnsureRouteAsync(Guid actor, string origin, string destination)
    {
        var existing = (await routes.ListTracked(x => true))
            .FirstOrDefault(x => x.Origin.Equals(origin, StringComparison.OrdinalIgnoreCase) &&
                                 x.Destination.Equals(destination, StringComparison.OrdinalIgnoreCase));
        if (existing != null) return existing;

        var route = new TransportRoute
        {
            UserId = actor,
            Origin = origin,
            Destination = destination
        };
        routes.Add(route);
        return route;
    }

    private async Task<List<Seat>> EnsureScheduleSeatsTrackedAsync(Schedule schedule)
    {
        var existing = await seats.ListTracked(x => x.ScheduleId == schedule.Id);
        if (existing.Count > 0) return existing;

        var created = new List<Seat>();
        for (var i = 1; i <= schedule.Seats; i++)
        {
            var seat = new Seat
            {
                ScheduleId = schedule.Id,
                SeatNumber = i,
                SeatCode = $"S{i}",
                Class = "Standard",
                Status = "Available"
            };
            seats.Add(seat);
            created.Add(seat);
        }
        return created;
    }

    private async Task ReleaseExpiredHoldsAsync(Guid scheduleId, List<Seat> scheduleSeats)
    {
        var now = DateTime.UtcNow;
        var expiredSeats = scheduleSeats.Where(s => s.Status == "Held" && s.HeldUntil <= now).ToList();
        if (expiredSeats.Count == 0) return;

        foreach (var s in expiredSeats)
        {
            s.Status = "Available";
            s.HeldByUserId = null;
            s.HeldUntil = null;
        }

        var expiredBookings = await bookings.ListTracked(x =>
            x.ScheduleId == scheduleId && x.Status == "Held" && x.ExpiresAt <= now);
        if (expiredBookings.Count > 0)
        {
            var ids = expiredBookings.Select(x => x.Id).ToHashSet();
            foreach (var b in expiredBookings)
                b.Status = "Expired";

            var bSeats = await bookingSeats.ListTracked(x => ids.Contains(x.TransportBookingId) && x.IsActive);
            foreach (var bs in bSeats)
                bs.IsActive = false;
        }

        await seats.Save();
    }

    private async Task<Ticket> CreateTicketAsync(
        Guid actor,
        Schedule schedule,
        TransportBooking booking,
        List<int> seatNumbers)
    {
        var user = await users.Get(x => x.Id == actor);
        var ticket = new Ticket
        {
            TransportBookingId = booking.Id,
            UserId = actor,
            ScheduleId = schedule.Id,
            TicketNumber = $"TM-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            PassengerEmail = user?.Email ?? "",
            Origin = schedule.Origin,
            Destination = schedule.Destination,
            TravelDate = schedule.Date,
            Mode = schedule.Mode,
            SeatsSummary = string.Join(", ", seatNumbers),
            TotalAmount = booking.TotalAmount,
            Status = "Issued"
        };
        tickets.Add(ticket);
        return ticket;
    }

    private async Task<List<TransportBookingDto>> HydrateBookingDtosAsync(List<TransportBooking> items)
    {
        if (items.Count == 0) return [];

        var ids = items.Select(x => x.Id).ToHashSet();
        var scheduleIds = items.Select(x => x.ScheduleId).Distinct().ToHashSet();
        var seatRows = await bookingSeats.List(x => ids.Contains(x.TransportBookingId));
        var ticketRows = await tickets.List(x => ids.Contains(x.TransportBookingId));
        var scheduleRows = await schedules.List(x => scheduleIds.Contains(x.Id));
        var transportIds = scheduleRows.Where(x => x.TransportId.HasValue).Select(x => x.TransportId!.Value).Distinct().ToHashSet();
        var transportRows = transportIds.Count == 0 ? [] : await transports.List(x => transportIds.Contains(x.Id));

        var seatsMap = seatRows
            .GroupBy(x => x.TransportBookingId)
            .ToDictionary(g => g.Key, g => g.Select(s => s.SeatNumber).OrderBy(n => n).ToList());
        var ticketMap = ticketRows.ToDictionary(x => x.TransportBookingId, x => x.Id);
        var scheduleMap = scheduleRows.ToDictionary(x => x.Id);
        var transportMap = transportRows.ToDictionary(x => x.Id, x => x.Name);

        return items
            .OrderByDescending(x => x.CreatedAt)
            .Select(b =>
            {
                scheduleMap.TryGetValue(b.ScheduleId, out var s);
                var tName = s?.TransportId.HasValue == true
                    ? transportMap.GetValueOrDefault(s.TransportId.Value, s.Mode)
                    : s?.Mode ?? "";
                return b.ToDto(
                    seatsMap.TryGetValue(b.Id, out var list) && list.Count > 0 ? list : [b.Seat],
                    ticketMap.TryGetValue(b.Id, out var tid) ? tid : null,
                    s?.Origin ?? "",
                    s?.Destination ?? "",
                    s?.Date,
                    s?.Mode ?? "",
                    tName);
            })
            .ToList();
    }

    private static List<int> CollectSeatNumbers(BookingInput input)
    {
        var list = new List<int>();
        if (input.Seat.HasValue) list.Add(input.Seat.Value);
        if (input.Seats != null) list.AddRange(input.Seats);
        return list.Distinct().OrderBy(x => x).ToList();
    }

    private static string EffectiveSeatStatus(Seat seat, DateTime now)
    {
        if (seat.Status == "Held" && seat.HeldUntil <= now) return "Available";
        return seat.Status;
    }
}
