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

    public Task<List<T>> ListTracked(Expression<Func<T, bool>> predicate) =>
        db.Set<T>().Where(predicate).ToListAsync();

    public IQueryable<T> Query() => db.Set<T>().AsQueryable();

    public void Add(T item) => db.Set<T>().Add(item);

    public void Remove(T item) => db.Set<T>().Remove(item);

    public void RemoveRange(IEnumerable<T> items) => db.Set<T>().RemoveRange(items);

    public async Task Save()
    {
        try { await db.SaveChangesAsync(); }
        catch (DbUpdateConcurrencyException) { throw new ConflictException(); }
        catch (DbUpdateException e) when (e.InnerException is SqlException { Number: 2601 or 2627 })
        { throw new ConflictException(); }
    }
}
