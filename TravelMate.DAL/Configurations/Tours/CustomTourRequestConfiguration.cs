using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelMate.DAL.Model;

namespace TravelMate.DAL.Configurations.Tours;

public class CustomTourRequestConfiguration : IEntityTypeConfiguration<CustomTourRequest>
{
    public void Configure(EntityTypeBuilder<CustomTourRequest> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Title).IsRequired().HasMaxLength(200);
        b.Property(x => x.CustomDestinationName).HasMaxLength(150);
        b.Property(x => x.EstimatedBudget).HasPrecision(18, 2);
        b.Property(x => x.ItineraryNotes).HasMaxLength(3000);
        b.Property(x => x.Status).IsRequired().HasMaxLength(20).HasDefaultValue("Draft");
        b.HasIndex(x => x.UserId);
        b.HasIndex(x => x.Status);
        b.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Destination).WithMany().HasForeignKey(x => x.DestinationId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Category).WithMany().HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Restrict);
    }
}
