using IFRS.Data;
using IFRS.Interfaces;
using IFRS.models;
using Microsoft.EntityFrameworkCore;

namespace IFRS.Notifications.BackgroundJobs;

public sealed class LeaseExpiryEmailJob
{
    private readonly IFRSDbContext _dbContext;
    private readonly IEmailService _emailService;
    private readonly ILogger<LeaseExpiryEmailJob> _logger;

    public LeaseExpiryEmailJob(IFRSDbContext dbContext, IEmailService emailService, ILogger<LeaseExpiryEmailJob> logger)
    {
        _dbContext = dbContext;
        _emailService = emailService;
        _logger = logger;
    }

    public async Task ExecuteAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        // Get all active leases with expiry milestone today
        var leases = await _dbContext.Leases
            .Include(l => l.Branch)
            .Where(l => l.EndDate != null && l.LeaseStatus == "Active")
            .ToListAsync();

        // Get all admin emails
        var admins = await _dbContext.Users
            .Where(u => u.Role == UserRole.admin && u.Email != null)
            .Select(u => new { u.FullName, u.Email })
            .ToListAsync();

        if (admins.Count == 0)
        {
            _logger.LogWarning("No admin emails found — skipping lease expiry email job.");
            return;
        }

        var recipients = admins
            .Select(a => (a.Email!, a.FullName ?? "Admin"))
            .ToList();

        foreach (var lease in leases)
        {
            if (lease.EndDate == null) continue;

            var daysUntilExpiry = lease.EndDate.Value.DayNumber - today.DayNumber;

            // Same milestone logic as LeaseExpiryNotificationJob
            var shouldEmail = daysUntilExpiry == 1
                || daysUntilExpiry == 0
                || (daysUntilExpiry < 0 && (-daysUntilExpiry) % 30 == 0);

            if (!shouldEmail) continue;

            var (subject, htmlBody) = BuildEmail(lease, daysUntilExpiry);

            try
            {
                await _emailService.SendToManyAsync(recipients, subject, htmlBody);
                _logger.LogInformation("Lease expiry email sent for lease {LeaseId}.", lease.LeaseId);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send expiry email for lease {LeaseId}.", lease.LeaseId);
            }
        }
    }

    private static (string Subject, string HtmlBody) BuildEmail(Lease lease, int daysUntilExpiry)
    {
        var leaseName = lease.LeaseNo ?? lease.LeaseId.ToString();
        var branchName = lease.Branch?.BranchName ?? "N/A";
        var endDate = lease.EndDate!.Value.ToString("yyyy-MM-dd");

        string subject, statusLine, badgeColor;

        if (daysUntilExpiry == 1)
        {
            subject = $"[IFRS] Lease Expiring Tomorrow — {leaseName}";
            statusLine = "This lease expires <strong>tomorrow</strong>. Immediate action required.";
            badgeColor = "#f97316"; // orange
        }
        else if (daysUntilExpiry == 0)
        {
            subject = $"[IFRS] Lease Expired Today — {leaseName}";
            statusLine = "This lease has <strong>expired today</strong>.";
            badgeColor = "#ef4444"; // red
        }
        else
        {
            var monthsPast = (-daysUntilExpiry) / 30;
            subject = $"[IFRS] Lease Overdue {monthsPast} Month(s) — {leaseName}";
            statusLine = $"This lease expired <strong>{monthsPast} month(s) ago</strong> and has not been renewed.";
            badgeColor = "#7f1d1d"; // dark red
        }

        var htmlBody = $"""
            <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;">
              <div style="background:{badgeColor};padding:20px;">
                <h2 style="color:#fff;margin:0;">Lease Expiry Alert</h2>
              </div>
              <div style="padding:24px;">
                <p style="font-size:15px;">{statusLine}</p>
                <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:14px;">
                  <tr style="background:#f9fafb;">
                    <td style="padding:10px;border:1px solid #e5e7eb;font-weight:bold;">Lease No</td>
                    <td style="padding:10px;border:1px solid #e5e7eb;">{leaseName}</td>
                  </tr>
                  <tr>
                    <td style="padding:10px;border:1px solid #e5e7eb;font-weight:bold;">Branch</td>
                    <td style="padding:10px;border:1px solid #e5e7eb;">{branchName}</td>
                  </tr>
                  <tr style="background:#f9fafb;">
                    <td style="padding:10px;border:1px solid #e5e7eb;font-weight:bold;">Expiry Date</td>
                    <td style="padding:10px;border:1px solid #e5e7eb;">{endDate}</td>
                  </tr>
                </table>
                <p style="margin-top:24px;font-size:13px;color:#6b7280;">
                  This is an automated alert from the IFRS Lease Management System.
                </p>
              </div>
            </div>
            """;

        return (subject, htmlBody);
    }
}