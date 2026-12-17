using Microsoft.EntityFrameworkCore;
using TravelMate.DAL.Model;

namespace TravelMate.DAL.EF;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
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
        m.Entity<User>().Property(x => x.Email).HasMaxLength(254);
        m.Entity<User>().HasIndex(x => x.Email).IsUnique();
        m.Entity<TravelPreference>().HasIndex(x => x.UserId).IsUnique();
        m.Entity<TransportBooking>().HasIndex(x => new { x.ScheduleId, x.Seat }).IsUnique();
        m.Entity<TourBooking>().HasIndex(x => new { x.TourId, x.UserId }).IsUnique();
        m.Entity<TravelProposal>().HasIndex(x => new { x.TravelRequestId, x.UserId }).IsUnique();
        m.Entity<TravelRequest>().Property(x => x.Budget).HasPrecision(18, 2);
        m.Entity<TravelRequest>().Property(x => x.Status).HasDefaultValue("Open");
        m.Entity<TravelGroup>().HasIndex(x => x.TravelRequestId).IsUnique();
        m.Entity<TravelGroupMember>().HasIndex(x => new { x.TravelGroupId, x.UserId }).IsUnique();
        m.Entity<TravelPreference>().HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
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
