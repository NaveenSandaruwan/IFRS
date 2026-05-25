using IFRS.Data;
using IFRS.Notifications.DTOs;
using IFRS.Notifications.Interfaces;
using IFRS.models;
using Microsoft.EntityFrameworkCore;

namespace IFRS.Notifications.BackgroundJobs;

/// <summary>
/// Generates payment reminders based on lease schedule anniversaries.
/// </summary>
public sealed class PaymentReminderJob : NotificationJobBase
{
    public PaymentReminderJob(IFRSDbContext dbContext, INotificationService notificationService, ILogger<PaymentReminderJob> logger)
        : base(dbContext, notificationService, logger)
    {
    }

    public async Task ExecuteAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var schedules = await DbContext.LeasePaymentSchedules
            .Include(schedule => schedule.Lease)
            .Where(schedule => schedule.Lease != null && schedule.Lease.StartDate != null)
            .ToListAsync();

        foreach (var schedule in schedules)
        {
            var lease = schedule.Lease;
            if (lease?.StartDate == null || schedule.LeaseYear == null)
                continue;

            var dueDate = lease.StartDate.Value.AddYears(Math.Max(schedule.LeaseYear.Value - 1, 0));
            var window = (dueDate.DayNumber - today.DayNumber);

            if (window > 7)
                continue;

            var title = window <= 0 ? "Payment overdue" : "Payment due reminder";
            var message = window <= 0
                ? $"Payment for lease {lease.LeaseNo ?? lease.LeaseId.ToString()} year {schedule.LeaseYear} is overdue."
                : $"Payment for lease {lease.LeaseNo ?? lease.LeaseId.ToString()} year {schedule.LeaseYear} is due in {window} day(s).";

            await NotifyAdminsAsync(new CreateNotificationDto
            {
                Title = title,
                Message = message,
                Type = NotificationType.PaymentDueReminder,
                ReferenceId = schedule.PaymentScheduleId.ToString(),
                ReferenceType = nameof(LeasePaymentSchedule)
            });
        }

        Logger.LogInformation("Payment reminder scan completed with {Count} schedules checked.", schedules.Count);
    }
}
