using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IFRS.Data;
using IFRS.models;
using IFRS.models.DTOs;

namespace IFRS.controllers;

[Route("api/[controller]")]
[ApiController]
public class LessorsController : ControllerBase
{
    private readonly IFRSDbContext _context;

    public LessorsController(IFRSDbContext context)
    {
        _context = context;
    }

    // GET: api/lessors
    [HttpGet]
    public async Task<ActionResult<IEnumerable<LessorDto>>> GetLessors()
    {
        var lessors = await _context.Lessors.ToListAsync();

        return Ok(lessors.Select(MapToLessorDto).ToList());
    }

    // GET: api/lessors/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<LessorDetailDto>> GetLessor(int id)
    {
        var lessor = await _context.Lessors
            .Include(l => l.Leases)
            .FirstOrDefaultAsync(l => l.LessorId == id);

        if (lessor == null)
        {
            return NotFound(new { message = "Lessor not found" });
        }

        return Ok(MapToLessorDetailDto(lessor));
    }

    // POST: api/lessors
    [HttpPost]
    public async Task<ActionResult<LessorDetailDto>> CreateLessor(Lessor lessor)
    {
        if (string.IsNullOrWhiteSpace(lessor.FullName))
        {
            return BadRequest(new { message = "Full name is required" });
        }

        lessor.CreatedAt = DateTime.UtcNow;
        lessor.UpdatedAt = DateTime.UtcNow;

        _context.Lessors.Add(lessor);
        await _context.SaveChangesAsync();

        var createdLessor = await _context.Lessors
            .Include(l => l.Leases)
            .FirstOrDefaultAsync(l => l.LessorId == lessor.LessorId);

        return CreatedAtAction(nameof(GetLessor), new { id = lessor.LessorId }, MapToLessorDetailDto(createdLessor!));
    }

    // PUT: api/lessors/{id}
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateLessor(int id, Lessor lessor)
    {
        if (id != lessor.LessorId)
        {
            return BadRequest(new { message = "ID mismatch" });
        }

        var existingLessor = await _context.Lessors.FindAsync(id);
        if (existingLessor == null)
        {
            return NotFound(new { message = "Lessor not found" });
        }

        existingLessor.FullName = lessor.FullName;
        existingLessor.Nic = lessor.Nic;
        existingLessor.Address = lessor.Address;
        existingLessor.BankName = lessor.BankName;
        existingLessor.AccountNumber = lessor.AccountNumber;
        existingLessor.BankCode = lessor.BankCode;
        existingLessor.UpdatedAt = DateTime.UtcNow;

        _context.Lessors.Update(existingLessor);
        await _context.SaveChangesAsync();

        var updatedLessor = await _context.Lessors
            .Include(l => l.Leases)
            .FirstOrDefaultAsync(l => l.LessorId == id);

        return Ok(new { message = "Lessor updated successfully", data = MapToLessorDetailDto(updatedLessor!) });
    }

    // DELETE: api/lessors/{id}
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteLessor(int id)
    {
        var lessor = await _context.Lessors.FindAsync(id);
        if (lessor == null)
        {
            return NotFound(new { message = "Lessor not found" });
        }

        _context.Lessors.Remove(lessor);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Lessor deleted successfully" });
    }

    // GET: api/lessors/{id}/bank-code
    [HttpGet("{id}/bank-code")]
    public async Task<ActionResult> GetBankCode(int id)
    {
        var lessor = await _context.Lessors.FindAsync(id);
        if (lessor == null) return NotFound(new { message = "Lessor not found" });
        return Ok(new { lessorId = lessor.LessorId, bankCode = lessor.BankCode });
    }

    private static LessorDto MapToLessorDto(Lessor lessor)
    {
        return new LessorDto
        {
            LessorId = lessor.LessorId,
            FullName = lessor.FullName,
            Nic = lessor.Nic,
            Address = lessor.Address,
            BankName = lessor.BankName,
            AccountNumber = lessor.AccountNumber,
            BankCode = lessor.BankCode,
            CreatedAt = lessor.CreatedAt,
            UpdatedAt = lessor.UpdatedAt,
        };
    }

    private static LessorDetailDto MapToLessorDetailDto(Lessor lessor)
    {
        return new LessorDetailDto
        {
            LessorId = lessor.LessorId,
            FullName = lessor.FullName,
            Nic = lessor.Nic,
            Address = lessor.Address,
            BankName = lessor.BankName,
            AccountNumber = lessor.AccountNumber,
            BankCode = lessor.BankCode,
            CreatedAt = lessor.CreatedAt,
            UpdatedAt = lessor.UpdatedAt,
            Leases = lessor.Leases.Select(lease => new LeaseSimpleDto
            {
                LeaseId = lease.LeaseId,
                BranchId = lease.BranchId,
                LessorId = lease.LessorId,
                LeaseNo = lease.LeaseNo,
                LeasePropertyAddress = lease.LeasePropertyAddress,
                Sqft = lease.Sqft,
                StartDate = lease.StartDate,
                EndDate = lease.EndDate,
                Extensions = lease.Extensions,
                NumberOfYears = lease.NumberOfYears,
                RemainingPeriod = LeasePeriodHelper.CalculateRemainingPeriod(lease.EndDate),
                RentAdvance = lease.RentAdvance,
                RentAdvancePeriod = lease.RentAdvancePeriod,
                RefundableDeposit = lease.RefundableDeposit,
                NoticePeriodMonths = lease.NoticePeriodMonths,
                Remarks = lease.Remarks,
                AgreementValue = lease.AgreementValue,
                AnnualRate = lease.AnnualRate,
                LeaseStatus = lease.LeaseStatus,
                CreatedAt = lease.CreatedAt,
                UpdatedAt = lease.UpdatedAt,
            }).ToList()
        };
    }
}
