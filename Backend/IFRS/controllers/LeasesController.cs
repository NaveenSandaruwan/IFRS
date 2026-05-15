using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IFRS.Data;
using IFRS.models;

namespace IFRS.controllers;

[Route("api/[controller]")]
[ApiController]
public class LeasesController : ControllerBase
{
    private readonly IFRSDbContext _context;

    public LeasesController(IFRSDbContext context)
    {
        _context = context;
    }

    // GET: api/leases
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Lease>>> GetLeases()
    {
        return await _context.Leases
            .Include(l => l.Branch)
            .Include(l => l.Lessor)
            .Include(l => l.PaymentSchedules)
            .ToListAsync();
    }

    // GET: api/leases/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<Lease>> GetLease(int id)
    {
        var lease = await _context.Leases
            .Include(l => l.Branch)
            .Include(l => l.Lessor)
            .Include(l => l.PaymentSchedules)
            .FirstOrDefaultAsync(l => l.LeaseId == id);

        if (lease == null)
        {
            return NotFound(new { message = "Lease not found" });
        }

        return lease;
    }

    // GET: api/leases/branch/{branchId}
    [HttpGet("branch/{branchId}")]
    public async Task<ActionResult<IEnumerable<Lease>>> GetLeasesByBranch(int branchId)
    {
        var leases = await _context.Leases
            .Where(l => l.BranchId == branchId)
            .Include(l => l.Branch)
            .Include(l => l.Lessor)
            .Include(l => l.PaymentSchedules)
            .ToListAsync();

        return leases;
    }

    // GET: api/leases/lessor/{lessorId}
    [HttpGet("lessor/{lessorId}")]
    public async Task<ActionResult<IEnumerable<Lease>>> GetLeasesByLessor(int lessorId)
    {
        var leases = await _context.Leases
            .Where(l => l.LessorId == lessorId)
            .Include(l => l.Branch)
            .Include(l => l.Lessor)
            .Include(l => l.PaymentSchedules)
            .ToListAsync();

        return leases;
    }

    // POST: api/leases
    [HttpPost]
    public async Task<ActionResult<Lease>> CreateLease(Lease lease)
    {
        if (lease.BranchId != null && !await _context.Branches.AnyAsync(b => b.BranchId == lease.BranchId))
        {
            return BadRequest(new { message = "Invalid BranchId" });
        }

        if (lease.LessorId != null && !await _context.Lessors.AnyAsync(les => les.LessorId == lease.LessorId))
        {
            return BadRequest(new { message = "Invalid LessorId" });
        }

        lease.CreatedAt = DateTime.UtcNow;
        lease.UpdatedAt = DateTime.UtcNow;

        _context.Leases.Add(lease);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetLease), new { id = lease.LeaseId }, lease);
    }

    // PUT: api/leases/{id}
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateLease(int id, Lease lease)
    {
        if (id != lease.LeaseId)
        {
            return BadRequest(new { message = "ID mismatch" });
        }

        var existingLease = await _context.Leases.FindAsync(id);
        if (existingLease == null)
        {
            return NotFound(new { message = "Lease not found" });
        }

        if (lease.BranchId != null && !await _context.Branches.AnyAsync(b => b.BranchId == lease.BranchId))
        {
            return BadRequest(new { message = "Invalid BranchId" });
        }

        if (lease.LessorId != null && !await _context.Lessors.AnyAsync(les => les.LessorId == lease.LessorId))
        {
            return BadRequest(new { message = "Invalid LessorId" });
        }

        existingLease.BranchId = lease.BranchId;
        existingLease.LessorId = lease.LessorId;
        existingLease.LeaseNo = lease.LeaseNo;
        existingLease.LeasePropertyAddress = lease.LeasePropertyAddress;
        existingLease.Sqft = lease.Sqft;
        existingLease.StartDate = lease.StartDate;
        existingLease.EndDate = lease.EndDate;
        existingLease.Extensions = lease.Extensions;
        existingLease.NumberOfYears = lease.NumberOfYears;
        existingLease.RemainingPeriod = lease.RemainingPeriod;
        existingLease.RentAdvance = lease.RentAdvance;
        existingLease.RentAdvancePeriod = lease.RentAdvancePeriod;
        existingLease.RefundableDeposit = lease.RefundableDeposit;
        existingLease.NoticePeriodMonths = lease.NoticePeriodMonths;
        existingLease.Remarks = lease.Remarks;
        existingLease.AgreementValue = lease.AgreementValue;
        existingLease.LeaseStatus = lease.LeaseStatus;
        existingLease.UpdatedAt = DateTime.UtcNow;

        _context.Leases.Update(existingLease);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Lease updated successfully", data = existingLease });
    }

    // DELETE: api/leases/{id}
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteLease(int id)
    {
        var lease = await _context.Leases.FindAsync(id);
        if (lease == null)
        {
            return NotFound(new { message = "Lease not found" });
        }

        _context.Leases.Remove(lease);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Lease deleted successfully" });
    }
}
