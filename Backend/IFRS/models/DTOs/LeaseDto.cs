namespace IFRS.models.DTOs;

public class LeaseDto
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
    public decimal? OutstandingReceivableFromLessor { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    
    // Non-circular navigation properties
    public BranchDto? Branch { get; set; }
    public LessorDto? Lessor { get; set; }
    public ICollection<LeasePaymentScheduleDto> PaymentSchedules { get; set; } = new List<LeasePaymentScheduleDto>();
}

public class LessorDto
{
    public int LessorId { get; set; }
    public string? FullName { get; set; }
    public string? Nic { get; set; }
    public string? Address { get; set; }
    public string? BankName { get; set; }
    public string? AccountNumber { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class LessorDetailDto
{
    public int LessorId { get; set; }
    public string? FullName { get; set; }
    public string? Nic { get; set; }
    public string? Address { get; set; }
    public string? BankName { get; set; }
    public string? AccountNumber { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public ICollection<LeaseSimpleDto> Leases { get; set; } = new List<LeaseSimpleDto>();
}

public class LeasePaymentScheduleDto
{
    public int PaymentScheduleId { get; set; }
    public int? LeaseId { get; set; }
    public int? LeaseYear { get; set; }
    public decimal? GrossAmount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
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
