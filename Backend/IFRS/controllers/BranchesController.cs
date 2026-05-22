using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IFRS.Data;
using IFRS.models;
using IFRS.models.DTOs;

namespace IFRS.controllers;

[Route("api/[controller]")]
[ApiController]
public class BranchesController : ControllerBase
{
    private readonly IFRSDbContext _context;

    public BranchesController(IFRSDbContext context)
    {
        _context = context;
    }

    // Helper method to map Branch to BranchDetailDto
    private BranchDetailDto MapToDto(Branch branch)
    {
        return new BranchDetailDto
        {
            BranchId = branch.BranchId,
            OracleCode = branch.OracleCode,
            BranchCode = branch.BranchCode,
            BranchName = branch.BranchName,
            Lessee = branch.Lessee,
            Status = branch.Status,
            CreatedAt = branch.CreatedAt,
            UpdatedAt = branch.UpdatedAt,
            Leases = branch.Leases?.Select(l => new LeaseSimpleDto
            {
                LeaseId = l.LeaseId,
                BranchId = l.BranchId,
                LessorId = l.LessorId,
                LeaseNo = l.LeaseNo,
                LeasePropertyAddress = l.LeasePropertyAddress,
                Sqft = l.Sqft,
                StartDate = l.StartDate,
                EndDate = l.EndDate,
                Extensions = l.Extensions,
                NumberOfYears = l.NumberOfYears,
                RemainingPeriod = LeasePeriodHelper.CalculateRemainingPeriod(l.EndDate),
                RentAdvance = l.RentAdvance,
                RentAdvancePeriod = l.RentAdvancePeriod,
                RefundableDeposit = l.RefundableDeposit,
                NoticePeriodMonths = l.NoticePeriodMonths,
                Remarks = l.Remarks,
                AgreementValue = l.AgreementValue,
                AnnualRate = l.AnnualRate,
                LeaseStatus = l.LeaseStatus,
                CreatedAt = l.CreatedAt,
                UpdatedAt = l.UpdatedAt
            }).ToList() ?? new List<LeaseSimpleDto>()
        };
    }

    // GET: api/branches
    [HttpGet]
    public async Task<ActionResult<IEnumerable<BranchDetailDto>>> GetBranches()
    {
        var branches = await _context.Branches.ToListAsync();
        return Ok(branches.Select(b => new BranchDetailDto
        {
            BranchId = b.BranchId,
            OracleCode = b.OracleCode,
            BranchCode = b.BranchCode,
            BranchName = b.BranchName,
            Lessee = b.Lessee,
            Status = b.Status,
            CreatedAt = b.CreatedAt,
            UpdatedAt = b.UpdatedAt
        }).ToList());
    }

    // GET: api/branches/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<BranchDetailDto>> GetBranch(int id)
    {
        var branch = await _context.Branches
            .Include(b => b.Leases)
            .FirstOrDefaultAsync(b => b.BranchId == id);

        if (branch == null)
        {
            return NotFound(new { message = "Branch not found" });
        }

        return Ok(MapToDto(branch));
    }

    // POST: api/branches
    [HttpPost]
    public async Task<ActionResult<BranchDetailDto>> CreateBranch(Branch branch)
    {
        if (string.IsNullOrWhiteSpace(branch.BranchName))
        {
            return BadRequest(new { message = "Branch name is required" });
        }

        branch.CreatedAt = DateTime.UtcNow;
        branch.UpdatedAt = DateTime.UtcNow;

        _context.Branches.Add(branch);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetBranch), new { id = branch.BranchId }, new BranchDetailDto
        {
            BranchId = branch.BranchId,
            OracleCode = branch.OracleCode,
            BranchCode = branch.BranchCode,
            BranchName = branch.BranchName,
            Lessee = branch.Lessee,
            Status = branch.Status,
            CreatedAt = branch.CreatedAt,
            UpdatedAt = branch.UpdatedAt
        });
    }

    // PUT: api/branches/{id}
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateBranch(int id, Branch branch)
    {
        if (id != branch.BranchId)
        {
            return BadRequest(new { message = "ID mismatch" });
        }

        var existingBranch = await _context.Branches.FindAsync(id);
        if (existingBranch == null)
        {
            return NotFound(new { message = "Branch not found" });
        }

        existingBranch.OracleCode = branch.OracleCode;
        existingBranch.BranchCode = branch.BranchCode;
        existingBranch.BranchName = branch.BranchName;
        existingBranch.Lessee = branch.Lessee;
        existingBranch.Status = branch.Status;
        existingBranch.UpdatedAt = DateTime.UtcNow;

        _context.Branches.Update(existingBranch);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Branch updated successfully", data = new BranchDetailDto
        {
            BranchId = existingBranch.BranchId,
            OracleCode = existingBranch.OracleCode,
            BranchCode = existingBranch.BranchCode,
            BranchName = existingBranch.BranchName,
            Lessee = existingBranch.Lessee,
            Status = existingBranch.Status,
            CreatedAt = existingBranch.CreatedAt,
            UpdatedAt = existingBranch.UpdatedAt
        } });
    }

    // GET: api/branches/{id}/branch-code
    [HttpGet("{id}/branch-code")]
    public async Task<ActionResult<string>> GetBranchCode(int id)
    {
        var branch = await _context.Branches.FindAsync(id);
        if (branch == null)
        {
            return NotFound(new { message = "Branch not found" });
        }
        return Ok(new { branchId = branch.BranchId, branchCode = branch.BranchCode });
    }

    // DELETE: api/branches/{id}
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteBranch(int id)
    {
        var branch = await _context.Branches.FindAsync(id);
        if (branch == null)
        {
            return NotFound(new { message = "Branch not found" });
        }

        _context.Branches.Remove(branch);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Branch deleted successfully" });
    }
}
