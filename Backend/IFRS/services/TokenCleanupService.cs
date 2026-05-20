using IFRS.Data;
using Microsoft.EntityFrameworkCore;

namespace IFRS.services;

public class TokenCleanupService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly TimeSpan _interval = TimeSpan.FromHours(1);

    public TokenCleanupService(IServiceScopeFactory scopeFactory)
    {
        _scopeFactory = scopeFactory;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            await Task.Delay(_interval, stoppingToken);

            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<IFRSDbContext>();

            var deleted = await db.RevokedTokens
                .Where(r => r.ExpiresAt < DateTime.UtcNow)
                .ExecuteDeleteAsync(stoppingToken);
        }
    }
}
