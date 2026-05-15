using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IFRS.Data;
using IFRS.models;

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
    public async Task<ActionResult<IEnumerable<Lessor>>> GetLessors()
    {
        return await _context.Lessors.ToListAsync();
    }

    // GET: api/lessors/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<Lessor>> GetLessor(int id)
    {
        var lessor = await _context.Lessors
            .Include(l => l.Leases)
            .FirstOrDefaultAsync(l => l.LessorId == id);

        if (lessor == null)
        {
            return NotFound(new { message = "Lessor not found" });
        }

        return lessor;
    }

    // POST: api/lessors
    [HttpPost]
    public async Task<ActionResult<Lessor>> CreateLessor(Lessor lessor)
    {
        if (string.IsNullOrWhiteSpace(lessor.FullName))
        {
            return BadRequest(new { message = "Full name is required" });
        }

        lessor.CreatedAt = DateTime.UtcNow;
        lessor.UpdatedAt = DateTime.UtcNow;

        _context.Lessors.Add(lessor);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetLessor), new { id = lessor.LessorId }, lessor);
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
        existingLessor.UpdatedAt = DateTime.UtcNow;

        _context.Lessors.Update(existingLessor);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Lessor updated successfully", data = existingLessor });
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
}
