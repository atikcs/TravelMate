using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Data.SqlClient;
using TravelMate.DAL.EF;

namespace TravelMate.DAL.Repositories;

public class Repository<T>(AppDbContext db) : IRepository<T> where T : class
{
    public Task<T?> Get(Expression<Func<T, bool>> predicate) =>
        db.Set<T>().FirstOrDefaultAsync(predicate);

    public Task<List<T>> List(Expression<Func<T, bool>> predicate) =>
        db.Set<T>().AsNoTracking().Where(predicate).ToListAsync();

    public void Add(T item) => db.Set<T>().Add(item);

    public async Task Save()
    {
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateConcurrencyException) { throw new ConflictException(); }
        catch (DbUpdateException e) when (e.InnerException is SqlException { Number: 2601 or 2627 })
        { throw new ConflictException(); }
    }
}
