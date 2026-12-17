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
    public DbSet<Schedule> Schedules => Set<Schedule>();
    public DbSet<TransportBooking> TransportBookings => Set<TransportBooking>();
    public DbSet<Tour> Tours => Set<Tour>();
    public DbSet<TourBooking> TourBookings => Set<TourBooking>();
    public DbSet<TravelRequest> TravelRequests => Set<TravelRequest>();
    public DbSet<TravelProposal> TravelProposals => Set<TravelProposal>();
    public DbSet<TravelGroup> TravelGroups => Set<TravelGroup>();
    public DbSet<TravelGroupMember> TravelGroupMembers => Set<TravelGroupMember>();

    protected override void OnModelCreating(ModelBuilder m)
    {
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

        m.Entity<TransportBooking>().HasIndex(x => new { x.ScheduleId, x.Seat }).IsUnique();
        m.Entity<TourBooking>().HasIndex(x => new { x.TourId, x.UserId }).IsUnique();
        m.Entity<TravelProposal>().HasIndex(x => new { x.TravelRequestId, x.UserId }).IsUnique();
        m.Entity<TravelRequest>().Property(x => x.Budget).HasPrecision(18, 2);
        m.Entity<TravelRequest>().Property(x => x.Status).HasDefaultValue("Open");
        m.Entity<TravelGroup>().HasIndex(x => x.TravelRequestId).IsUnique();
        m.Entity<TravelGroupMember>().HasIndex(x => new { x.TravelGroupId, x.UserId }).IsUnique();
        m.Entity<Schedule>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TransportBooking>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TransportBooking>().HasOne<Schedule>().WithMany().HasForeignKey(x => x.ScheduleId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<Tour>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TourBooking>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TourBooking>().HasOne<Tour>().WithMany().HasForeignKey(x => x.TourId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelRequest>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelProposal>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelProposal>().HasOne<TravelRequest>().WithMany().HasForeignKey(x => x.TravelRequestId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroup>().HasOne<TravelRequest>().WithMany().HasForeignKey(x => x.TravelRequestId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroup>().HasOne<User>().WithMany().HasForeignKey(x => x.OwnerId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroupMember>().HasOne<TravelGroup>().WithMany().HasForeignKey(x => x.TravelGroupId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<TravelGroupMember>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
