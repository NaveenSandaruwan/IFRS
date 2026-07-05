using IFRS.Data;
using IFRS.Notifications.DTOs;
using IFRS.Notifications.Interfaces;
using IFRS.models;
using Microsoft.EntityFrameworkCore;

namespace IFRS.Notifications.BackgroundJobs;

/// <summary>
/// Generates lease expiry warnings for administrators.
/// </summary>
public sealed class LeaseExpiryNotificationJob : NotificationJobBase
{
    public LeaseExpiryNotificationJob(IFRSDbContext dbContext, INotificationService notificationService, ILogger<LeaseExpiryNotificationJob> logger)
        : base(dbContext, notificationService, logger)
    {
    }

    public async Task ExecuteAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var leases = await DbContext.Leases
            .Include(lease => lease.Branch)
            .Where(lease => lease.EndDate != null && lease.LeaseStatus == "Active")
            .ToListAsync();

        foreach (var lease in leases)
        {
            if (lease.EndDate == null) continue;

            var daysUntilExpiry = lease.EndDate.Value.DayNumber - today.DayNumber;

            // Only notify on these specific milestone days:
            // - 1 day before expiry
            // - On expiry day (0)
            // - Monthly after expiry: 30, 60, 90... days past due
            var shouldNotify = daysUntilExpiry == 1                          // day before
                || daysUntilExpiry == 0                                      // expiry day
                || (daysUntilExpiry < 0 && (-daysUntilExpiry) % 30 == 0);   // monthly after expiry

            if (!shouldNotify) continue;

            string title, message;

            if (daysUntilExpiry == 1)
            {
                title = "Lease expiring tomorrow";
                message = $"Lease {lease.LeaseNo ?? lease.LeaseId.ToString()} expires tomorrow on {lease.EndDate:yyyy-MM-dd}.";
            }
            else if (daysUntilExpiry == 0)
            {
                title = "Lease expired today";
                message = $"Lease {lease.LeaseNo ?? lease.LeaseId.ToString()} has expired today ({lease.EndDate:yyyy-MM-dd}).";
            }
            else
            {
                var monthsPast = (-daysUntilExpiry) / 30;
                title = "Lease overdue";
                message = $"Lease {lease.LeaseNo ?? lease.LeaseId.ToString()} expired {monthsPast} month(s) ago on {lease.EndDate:yyyy-MM-dd}.";
            }

            await NotifyAdminsAsync(new CreateNotificationDto
            {
                Title = title,
                Message = message,
                Type = NotificationType.LeaseExpiryAlert,
                ReferenceId = lease.LeaseId.ToString(),
                ReferenceType = nameof(Lease)
            });
        }

        Logger.LogInformation("Lease expiry scan completed with {Count} leases checked.", leases.Count);
    }
}
