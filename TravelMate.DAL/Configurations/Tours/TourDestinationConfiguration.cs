using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using TravelMate.DAL.Model;

namespace TravelMate.DAL.Configurations.Tours;

public class TourDestinationConfiguration : IEntityTypeConfiguration<TourDestination>
{
    public void Configure(EntityTypeBuilder<TourDestination> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.Name).IsRequired().HasMaxLength(150);
        b.Property(x => x.Country).IsRequired().HasMaxLength(100);
        b.Property(x => x.City).HasMaxLength(100);
        b.Property(x => x.Description).HasMaxLength(1000);
        b.HasData(
            new TourDestination { Id = Guid.Parse("a2000000-0000-0000-0000-000000000001"), Name = "Paris", Country = "France", City = "Paris", Description = "The city of light and iconic landmarks.", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new TourDestination { Id = Guid.Parse("a2000000-0000-0000-0000-000000000002"), Name = "Tokyo", Country = "Japan", City = "Tokyo", Description = "A vibrant blend of tradition and technology.", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new TourDestination { Id = Guid.Parse("a2000000-0000-0000-0000-000000000003"), Name = "Bali", Country = "Indonesia", City = "Denpasar", Description = "Tropical beaches, temples, and rice terraces.", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new TourDestination { Id = Guid.Parse("a2000000-0000-0000-0000-000000000004"), Name = "Dubai", Country = "United Arab Emirates", City = "Dubai", Description = "Modern skyline and desert adventures.", CreatedAt = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) });
    }
}
