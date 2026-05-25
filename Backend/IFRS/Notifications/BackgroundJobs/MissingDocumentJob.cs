using IFRS.Data;
using IFRS.Notifications.DTOs;
using IFRS.Notifications.Interfaces;
using IFRS.models;
using Microsoft.EntityFrameworkCore;

namespace IFRS.Notifications.BackgroundJobs;

/// <summary>
/// Flags leases that have incomplete data so users can resolve missing documentation.
/// </summary>
public sealed class MissingDocumentJob : NotificationJobBase
{
    public MissingDocumentJob(IFRSDbContext dbContext, INotificationService notificationService, ILogger<MissingDocumentJob> logger)
        : base(dbContext, notificationService, logger)
    {
    }

    public async Task ExecuteAsync()
    {
        var leases = await DbContext.Leases
            .Where(lease => lease.LeaseStatus == "Active")
            .ToListAsync();

        foreach (var lease in leases)
        {
            var missingFields = new List<string>();

            if (lease.BranchId == null) missingFields.Add("branch assignment");
            if (lease.LessorId == null) missingFields.Add("lessor assignment");
            if (string.IsNullOrWhiteSpace(lease.LeaseNo)) missingFields.Add("lease number");
            if (string.IsNullOrWhiteSpace(lease.LeasePropertyAddress)) missingFields.Add("property address");
            if (lease.StartDate == null) missingFields.Add("start date");
            if (lease.EndDate == null) missingFields.Add("end date");
            if (lease.AgreementValue == null) missingFields.Add("agreement value");

            if (missingFields.Count == 0)
                continue;

            await NotifyAdminsAsync(new CreateNotificationDto
            {
                Title = "Missing document alert",
                Message = $"Lease {lease.LeaseNo ?? lease.LeaseId.ToString()} is missing: {string.Join(", ", missingFields)}.",
                Type = NotificationType.MissingDocumentAlert,
                ReferenceId = lease.LeaseId.ToString(),
                ReferenceType = nameof(Lease)
            });
        }

        Logger.LogInformation("Missing document scan completed with {Count} leases checked.", leases.Count);
    }
}
