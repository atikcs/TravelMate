using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelMate.DAL.Model;

namespace TravelMate.DAL.Configurations.Tours;

public class TourCategoryConfiguration : IEntityTypeConfiguration<TourCategory>
{
    public void Configure(EntityTypeBuilder<TourCategory> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(100);
        b.Property(x => x.Description).HasMaxLength(500);
        b.HasIndex(x => x.Name).IsUnique();
        b.HasData(
            new TourCategory { Id = Guid.Parse("a1000000-0000-0000-0000-000000000001"), Name = "Adventure", Description = "Action-packed outdoor experiences.", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new TourCategory { Id = Guid.Parse("a1000000-0000-0000-0000-000000000002"), Name = "Cultural", Description = "Heritage, history, and local culture.", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new TourCategory { Id = Guid.Parse("a1000000-0000-0000-0000-000000000003"), Name = "Beach & Relaxation", Description = "Sun, sand, and slow travel.", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new TourCategory { Id = Guid.Parse("a1000000-0000-0000-0000-000000000004"), Name = "Family", Description = "Trips designed for all ages.", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) });
    }
}
