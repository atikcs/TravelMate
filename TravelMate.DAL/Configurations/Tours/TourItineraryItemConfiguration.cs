using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelMate.DAL.Model;

namespace TravelMate.DAL.Configurations.Tours;

public class TourItineraryItemConfiguration : IEntityTypeConfiguration<TourItineraryItem>
{
    public void Configure(EntityTypeBuilder<TourItineraryItem> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Title).IsRequired().HasMaxLength(200);
        b.Property(x => x.Description).HasMaxLength(1500);
        b.Property(x => x.Location).HasMaxLength(200);
        b.Property(x => x.OrderIndex).HasDefaultValue(0);
        b.HasIndex(x => new { x.TourId, x.DayNumber, x.OrderIndex });
        b.HasOne(x => x.Tour).WithMany(x => x.ItineraryItems).HasForeignKey(x => x.TourId).OnDelete(DeleteBehavior.Cascade);
    }
}
