using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IFRS.Data;
using IFRS.models;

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

    // GET: api/branches
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Branch>>> GetBranches()
    {
        return await _context.Branches.ToListAsync();
    }

    // GET: api/branches/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<Branch>> GetBranch(int id)
    {
        var branch = await _context.Branches
            .Include(b => b.Leases)
            .FirstOrDefaultAsync(b => b.BranchId == id);

        if (branch == null)
        {
            return NotFound(new { message = "Branch not found" });
        }

        return branch;
    }

    // POST: api/branches
    [HttpPost]
    public async Task<ActionResult<Branch>> CreateBranch(Branch branch)
    {
        if (string.IsNullOrWhiteSpace(branch.BranchName))
        {
            return BadRequest(new { message = "Branch name is required" });
        }

        branch.CreatedAt = DateTime.UtcNow;
        branch.UpdatedAt = DateTime.UtcNow;

        _context.Branches.Add(branch);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetBranch), new { id = branch.BranchId }, branch);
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
        existingBranch.BranchName = branch.BranchName;
        existingBranch.Lessee = branch.Lessee;
        existingBranch.Status = branch.Status;
        existingBranch.UpdatedAt = DateTime.UtcNow;

        _context.Branches.Update(existingBranch);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Branch updated successfully", data = existingBranch });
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
