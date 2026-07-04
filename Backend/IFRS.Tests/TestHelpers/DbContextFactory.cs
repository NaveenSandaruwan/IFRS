using IFRS.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace IFRS.Tests.TestHelpers;

internal static class DbContextFactory
{
    public static IFRSDbContext Create(string databaseName)
    {
        var options = new DbContextOptionsBuilder<IFRSDbContext>()
            .UseInMemoryDatabase(databaseName)
            .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        return new IFRSDbContext(options);
    }
}