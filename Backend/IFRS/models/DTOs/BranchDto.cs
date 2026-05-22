namespace IFRS.models.DTOs;

public class BranchDetailDto
{
    public int BranchId { get; set; }
    public string? OracleCode { get; set; }
    public string? BranchCode { get; set; }
    public string? BranchName { get; set; }
    public string? Lessee { get; set; }
    public string? Status { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    
    // Include Leases collection without nested Branch reference
    public ICollection<LeaseSimpleDto> Leases { get; set; } = new List<LeaseSimpleDto>();
}

public class LeaseSimpleDto
{
    public int LeaseId { get; set; }
    public int? BranchId { get; set; }
    public int? LessorId { get; set; }
    public string? LeaseNo { get; set; }
    public string? LeasePropertyAddress { get; set; }
    public int? Sqft { get; set; }
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public string? Extensions { get; set; }
    public int? NumberOfYears { get; set; }
    public string? RemainingPeriod { get; set; }
    public decimal? RentAdvance { get; set; }
    public int? RentAdvancePeriod { get; set; }
    public decimal? RefundableDeposit { get; set; }
    public int? NoticePeriodMonths { get; set; }
    public string? Remarks { get; set; }
    public decimal? AgreementValue { get; set; }
    public decimal? AnnualRate { get; set; }
    public string? LeaseStatus { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
