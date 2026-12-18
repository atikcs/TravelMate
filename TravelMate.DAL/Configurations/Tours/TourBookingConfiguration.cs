using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelMate.DAL.Model;

namespace TravelMate.DAL.Configurations.Tours;

public class TourBookingConfiguration : IEntityTypeConfiguration<TourBooking>
{
    public void Configure(EntityTypeBuilder<TourBooking> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.TotalPrice).HasPrecision(18, 2);
        b.Property(x => x.BookingStatus).IsRequired().HasMaxLength(20).HasDefaultValue("Confirmed");
        b.Property(x => x.SpecialRequests).HasMaxLength(1000);
        b.HasIndex(x => x.TourId);
        b.HasIndex(x => x.UserId);
        b.HasOne(x => x.Tour).WithMany(x => x.Bookings).HasForeignKey(x => x.TourId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
    }
}
