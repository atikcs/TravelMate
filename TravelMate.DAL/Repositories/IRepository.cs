using System.Linq.Expressions;

namespace TravelMate.DAL.Repositories;

public interface IRepository<T> where T : class
{
    Task<T?> Get(Expression<Func<T, bool>> predicate);
    Task<List<T>> List(Expression<Func<T, bool>> predicate);
    Task<List<T>> ListTracked(Expression<Func<T, bool>> predicate);
    IQueryable<T> Query();
    void Add(T item);
    void Remove(T item);
    void RemoveRange(IEnumerable<T> items);
    Task Save();
}

public class ConflictException : Exception { }
