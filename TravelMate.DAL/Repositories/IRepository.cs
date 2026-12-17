using System.Linq.Expressions;

namespace TravelMate.DAL.Repositories;

public interface IRepository<T> where T : class
{
    Task<T?> Get(Expression<Func<T, bool>> predicate);
    Task<List<T>> List(Expression<Func<T, bool>> predicate);
    void Add(T item);
    Task Save();
}

public class ConflictException : Exception { }
