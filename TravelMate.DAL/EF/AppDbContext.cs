using Microsoft.EntityFrameworkCore;
using TravelMate.DAL.Model;

namespace TravelMate.DAL.EF;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();
    public DbSet<TravelPreference> TravelPreferences => Set<TravelPreference>();

    // Member 2 — Bus & Train Ticket Booking
    public DbSet<TransportOperator> TransportOperators => Set<TransportOperator>();
    public DbSet<Transport> Transports => Set<Transport>();
    public DbSet<TransportRoute> Routes => Set<TransportRoute>();
    public DbSet<Schedule> Schedules => Set<Schedule>();
    public DbSet<Seat> Seats => Set<Seat>();
    public DbSet<TransportBooking> TransportBookings => Set<TransportBooking>();
    public DbSet<BookingSeat> BookingSeats => Set<BookingSeat>();
    public DbSet<Ticket> Tickets => Set<Ticket>();

    // Member 3 — Tour Planning & Group Packages
    public DbSet<TourDestination> TourDestinations => Set<TourDestination>();
    public DbSet<TourCategory> TourCategories => Set<TourCategory>();
    public DbSet<Tour> Tours => Set<Tour>();
    public DbSet<TourItineraryItem> TourItineraryItems => Set<TourItineraryItem>();
    public DbSet<CustomTourRequest> CustomTourRequests => Set<CustomTourRequest>();
    public DbSet<TourBooking> TourBookings => Set<TourBooking>();

    // Member 4 — Travel Companion Matching & Proposal System
    public DbSet<TravelRequest> TravelRequests => Set<TravelRequest>();
    public DbSet<TravelProposal> TravelProposals => Set<TravelProposal>();
    public DbSet<TravelGroup> TravelGroups => Set<TravelGroup>();
    public DbSet<TravelGroupMember> TravelGroupMembers => Set<TravelGroupMember>();
    public DbSet<TravelGroupMessage> TravelGroupMessages => Set<TravelGroupMessage>();

    protected override void OnModelCreating(ModelBuilder m)
    {
        // Member 1 — Auth & User configuration
        m.Entity<User>(e =>
        {
            e.Property(x => x.FullName).IsRequired().HasMaxLength(100);
            e.Property(x => x.Email).IsRequired().HasMaxLength(150);
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.PhoneNumber).HasMaxLength(20);
            e.Property(x => x.PasswordHash).IsRequired();
            e.Property(x => x.ProfileImageUrl).HasMaxLength(500);
            e.Property(x => x.IsActive).HasDefaultValue(true);
        });

        // Seed roles match TravelMate.BLL.Security.AppRoles.
        m.Entity<Role>(e =>
        {
            e.Property(x => x.Name).IsRequired().HasMaxLength(50);
            e.HasIndex(x => x.Name).IsUnique();
            e.Property(x => x.Description).HasMaxLength(250);
            e.HasData(
                new Role { Id = 1, Name = "Admin", Description = "Full system administrator" },
                new Role { Id = 2, Name = "Traveler", Description = "Traveler who books trips and plans tours" },
                new Role { Id = 3, Name = "Transport Operator", Description = "Operator who publishes bus and transport schedules" });
        });

        m.Entity<UserRole>(e =>
        {
            e.HasKey(x => new { x.UserId, x.RoleId });
            e.HasOne(x => x.User).WithMany(x => x.UserRoles).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Role).WithMany(x => x.UserRoles).HasForeignKey(x => x.RoleId).OnDelete(DeleteBehavior.Cascade);
        });

        m.Entity<RefreshToken>(e =>
        {
            e.Property(x => x.TokenHash).IsRequired().HasMaxLength(128);
            e.HasIndex(x => x.TokenHash);
            e.Property(x => x.ReplacedByTokenHash).HasMaxLength(128);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        m.Entity<PasswordResetToken>(e =>
        {
            e.Property(x => x.TokenHash).IsRequired().HasMaxLength(128);
            e.HasIndex(x => x.TokenHash);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        m.Entity<TravelPreference>(e =>
        {
            e.HasIndex(x => x.UserId).IsUnique();
            e.Property(x => x.PreferredSeatType).HasMaxLength(50);
            e.Property(x => x.PreferredBusType).HasMaxLength(50);
            e.Property(x => x.BudgetRange).HasMaxLength(50);
            e.Property(x => x.TravelStyle).HasMaxLength(50);
            e.Property(x => x.PreferredDepartureTime).HasMaxLength(50);
            e.Property(x => x.ReceivePromotions).HasDefaultValue(false);
            e.Property(x => x.Destination).HasMaxLength(100);
            e.HasOne<User>().WithOne().HasForeignKey<TravelPreference>(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // Member 2 — Bus & Train Ticket Booking configuration
        m.Entity<TransportRoute>().ToTable("Routes");
        m.Entity<TransportOperator>().Property(x => x.Name).HasMaxLength(150);
        m.Entity<Transport>().Property(x => x.Name).HasMaxLength(150);
        m.Entity<Transport>().Property(x => x.Code).HasMaxLength(50);
        m.Entity<TransportRoute>().Property(x => x.Origin).HasMaxLength(100);
        m.Entity<TransportRoute>().Property(x => x.Destination).HasMaxLength(100);
        m.Entity<TransportRoute>().HasIndex(x => new { x.Origin, x.Destination }).IsUnique();
        m.Entity<Schedule>().Property(x => x.Price).HasPrecision(18, 2);
        m.Entity<Schedule>().Property(x => x.Status).HasDefaultValue("Scheduled");
        m.Entity<Seat>().HasIndex(x => new { x.ScheduleId, x.SeatNumber }).IsUnique();
        m.Entity<TransportBooking>().Property(x => x.TotalAmount).HasPrecision(18, 2);
        m.Entity<TransportBooking>().Property(x => x.Status).HasDefaultValue("Confirmed");
        m.Entity<TransportBooking>().Property(x => x.SeatCount).HasDefaultValue(1);
        m.Entity<BookingSeat>().Property(x => x.Price).HasPrecision(18, 2);
        m.Entity<BookingSeat>().HasIndex(x => x.SeatId).IsUnique().HasFilter("[IsActive] = 1");
        m.Entity<Ticket>().Property(x => x.TotalAmount).HasPrecision(18, 2);
        m.Entity<Ticket>().Property(x => x.TicketNumber).HasMaxLength(64);
        m.Entity<Ticket>().HasIndex(x => x.TicketNumber).IsUnique();
        m.Entity<Ticket>().HasIndex(x => x.TransportBookingId).IsUnique();

        m.Entity<TransportOperator>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Transport>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Transport>().HasOne<TransportOperator>().WithMany().HasForeignKey(x => x.OperatorId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TransportRoute>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Schedule>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Schedule>().HasOne<Transport>().WithMany().HasForeignKey(x => x.TransportId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Schedule>().HasOne<TransportRoute>().WithMany().HasForeignKey(x => x.RouteId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Seat>().HasOne<Schedule>().WithMany().HasForeignKey(x => x.ScheduleId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TransportBooking>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TransportBooking>().HasOne<Schedule>().WithMany().HasForeignKey(x => x.ScheduleId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<BookingSeat>().HasOne<TransportBooking>().WithMany().HasForeignKey(x => x.TransportBookingId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<BookingSeat>().HasOne<Schedule>().WithMany().HasForeignKey(x => x.ScheduleId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<BookingSeat>().HasOne<Seat>().WithMany().HasForeignKey(x => x.SeatId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Ticket>().HasOne<TransportBooking>().WithMany().HasForeignKey(x => x.TransportBookingId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Ticket>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Ticket>().HasOne<Schedule>().WithMany().HasForeignKey(x => x.ScheduleId).OnDelete(DeleteBehavior.Restrict);

        // Member 3 — Tour Planning & Group Packages configuration
        m.Entity<TourDestination>().Property(x => x.Name).HasMaxLength(100);
        m.Entity<TourDestination>().HasIndex(x => x.Name).IsUnique();
        m.Entity<TourCategory>().Property(x => x.Name).HasMaxLength(100);
        m.Entity<TourCategory>().HasIndex(x => x.Name).IsUnique();
        m.Entity<Tour>().Property(x => x.Price).HasPrecision(18, 2);
        m.Entity<Tour>().Property(x => x.Status).HasDefaultValue("Published");
        m.Entity<Tour>().Property(x => x.Category).HasDefaultValue("General");
        m.Entity<CustomTourRequest>().Property(x => x.Budget).HasPrecision(18, 2);
        m.Entity<CustomTourRequest>().Property(x => x.Status).HasDefaultValue("Draft");
        m.Entity<TourBooking>().Property(x => x.TotalPrice).HasPrecision(18, 2);
        m.Entity<TourBooking>().Property(x => x.Participants).HasDefaultValue(1);
        m.Entity<TourBooking>().Property(x => x.Status).HasDefaultValue("Confirmed");
        m.Entity<TourBooking>().HasIndex(x => new { x.TourId, x.UserId }).IsUnique();

        m.Entity<Tour>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Tour>().HasOne<TourDestination>().WithMany().HasForeignKey(x => x.DestinationId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Tour>().HasOne<TourCategory>().WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TourItineraryItem>().HasOne<Tour>().WithMany().HasForeignKey(x => x.TourId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<CustomTourRequest>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<CustomTourRequest>().HasOne<TourDestination>().WithMany().HasForeignKey(x => x.DestinationId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<CustomTourRequest>().HasOne<TourCategory>().WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TourBooking>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TourBooking>().HasOne<Tour>().WithMany().HasForeignKey(x => x.TourId).OnDelete(DeleteBehavior.Restrict);

        // Member 4 — Travel Companion Matching & Proposal configuration
        m.Entity<TravelProposal>().HasIndex(x => new { x.TravelRequestId, x.UserId }).IsUnique();
        m.Entity<TravelRequest>().Property(x => x.Budget).HasPrecision(18, 2);
        m.Entity<TravelRequest>().Property(x => x.Status).HasDefaultValue("Open");
        m.Entity<TravelGroup>().HasIndex(x => x.TravelRequestId).IsUnique();
        m.Entity<TravelGroupMember>().HasIndex(x => new { x.TravelGroupId, x.UserId }).IsUnique();
        m.Entity<TravelRequest>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelProposal>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelProposal>().HasOne<TravelRequest>().WithMany().HasForeignKey(x => x.TravelRequestId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroup>().HasOne<TravelRequest>().WithMany().HasForeignKey(x => x.TravelRequestId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroup>().HasOne<User>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroupMember>().HasOne<TravelGroup>().WithMany().HasForeignKey(x => x.TravelGroupId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroupMember>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);

        m.Entity<TravelGroupMessage>().Property(x => x.Content).IsRequired().HasMaxLength(1000);
        m.Entity<TravelGroupMessage>().HasIndex(x => new { x.TravelGroupId, x.CreatedAt });
        m.Entity<TravelGroupMessage>().HasOne<TravelGroup>().WithMany().HasForeignKey(x => x.TravelGroupId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroupMessage>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
