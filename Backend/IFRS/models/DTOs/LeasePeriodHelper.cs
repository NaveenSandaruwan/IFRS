using System.Globalization;

namespace IFRS.models.DTOs;

public static class LeasePeriodHelper
{
    public static string? CalculateRemainingPeriod(DateOnly? endDate)
    {
        if (endDate is null)
        {
            return null;
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        if (endDate.Value < today)
        {
            return "Expired";
        }

        var years = endDate.Value.Year - today.Year;
        var months = endDate.Value.Month - today.Month;
        var days = endDate.Value.Day - today.Day;

        if (days < 0)
        {
            var previousMonth = today.AddMonths(-1);
            days += DateTime.DaysInMonth(previousMonth.Year, previousMonth.Month);
            months--;
        }

        if (months < 0)
        {
            months += 12;
            years--;
        }

        if (years < 0)
        {
            return "Expired";
        }

        if (years == 0 && months == 0 && days == 0)
        {
            return "Today";
        }

        var parts = new List<string>();

        if (years > 0)
        {
            parts.Add(string.Format(CultureInfo.InvariantCulture, "{0} year{1}", years, years == 1 ? "" : "s"));
        }

        if (months > 0)
        {
            parts.Add(string.Format(CultureInfo.InvariantCulture, "{0} month{1}", months, months == 1 ? "" : "s"));
        }

        if (days > 0)
        {
            parts.Add(string.Format(CultureInfo.InvariantCulture, "{0} day{1}", days, days == 1 ? "" : "s"));
        }

        return string.Join(", ", parts);
    }
}