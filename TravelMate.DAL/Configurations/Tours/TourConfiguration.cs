using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelMate.DAL.Model;

namespace TravelMate.DAL.Configurations.Tours;

public class TourConfiguration : IEntityTypeConfiguration<Tour>
{
    public void Configure(EntityTypeBuilder<Tour> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Title).IsRequired().HasMaxLength(200);
        b.Property(x => x.Description).IsRequired().HasMaxLength(2000);
        b.Property(x => x.PricePerPerson).HasPrecision(18, 2);
        b.Property(x => x.CurrentParticipants).HasDefaultValue(0);
        b.Property(x => x.Status).IsRequired().HasMaxLength(20).HasDefaultValue("Published");
        b.Property(x => x.Version).IsRowVersion();
        b.HasIndex(x => x.Status);
        b.HasIndex(x => x.StartDate);
        b.HasIndex(x => x.DestinationId);
        b.HasIndex(x => x.CategoryId);
        b.HasIndex(x => x.CreatedByUserId);
        b.HasOne(x => x.Destination).WithMany().HasForeignKey(x => x.DestinationId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.CreatedByUserId).OnDelete(DeleteBehavior.Restrict);
        b.HasMany(x => x.ItineraryItems).WithOne(x => x.Tour).HasForeignKey(x => x.TourId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Bookings).WithOne(x => x.Tour).HasForeignKey(x => x.TourId).OnDelete(DeleteBehavior.Restrict);
    }
}
