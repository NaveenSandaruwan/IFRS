using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IFRS.Data;
using IFRS.models;
using IFRS.models.DTOs;
using IFRS.Notifications.DTOs;
using IFRS.Notifications.Interfaces;
using IFRS.Notifications.Helpers;

namespace IFRS.controllers;

[Route("api/[controller]")]
[ApiController]
public class BranchesController : ControllerBase
{
    private readonly IFRSDbContext _context;
    private readonly INotificationService _notificationService;

    public BranchesController(IFRSDbContext context, INotificationService notificationService)
    {
        _context = context;
        _notificationService = notificationService;
    }

    // Helper method to map Branch to BranchDetailDto
    private BranchDetailDto MapToDto(Branch branch)
    {
        return new BranchDetailDto
        {
            BranchId = branch.BranchId,
            OracleCode = branch.OracleCode,
            BranchName = branch.BranchName,
            Lessee = branch.Lessee,
            Status = branch.Status,
            CreatedAt = branch.CreatedAt,
            UpdatedAt = branch.UpdatedAt,
            Leases = branch.Leases.Select(l => new BranchLeaseDto
            {
                BranchId = l.BranchId,
                Lessor = l.Lessor?.FullName,
                LeaseNo = l.LeaseNo,
                LeasePropertyAddress = l.LeasePropertyAddress,
                StartDate = l.StartDate,
                EndDate = l.EndDate,
                Status = l.LeaseStatus,
            }).ToList() ?? new List<BranchLeaseDto>()
        };
    }

    // Helper method to map Branch to BranchDto
    private BranchDto MapToListDto(Branch branch)
    {
        return new BranchDto
        {
            BranchId = branch.BranchId,
            OracleCode = branch.OracleCode,
            BranchName = branch.BranchName,
            Lessee = branch.Lessee,
            Status = branch.Status,
            CreatedAt = branch.CreatedAt,
            UpdatedAt = branch.UpdatedAt
        };
    }

    // GET: api/branches
    [HttpGet]
    public async Task<ActionResult<IEnumerable<BranchDto>>> GetBranches()
    {
        var branches = await _context.Branches.ToListAsync();
        return Ok(branches.Select(MapToListDto));
    }

    // GET: api/branches/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<BranchDetailDto>> GetBranch(int id)
    {
        var branch = await _context.Branches
            .Include(b => b.Leases)
                .ThenInclude(l => l.Lessor)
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

        // Send notifications: notify creator + admins, or only admins if creator is admin
        var currentUserId = User.GetUserId();
        var adminIds = await _context.Users.Where(u => u.Role == UserRole.admin).Select(u => u.UserId).ToListAsync();

        var recipients = new List<int>();
        if (currentUserId.HasValue)
        {
            var current = await _context.Users.FindAsync(currentUserId.Value);
            if (current != null && current.Role == UserRole.admin)
            {
                recipients = adminIds; // only admins
            }
            else
            {
                // creator + admins (avoid duplicates)
                recipients = adminIds.Contains(currentUserId.Value) ? adminIds : adminIds.Append(currentUserId.Value).ToList();
            }
        }

        if (recipients.Count > 0)
        {
            await _notificationService.CreateNotificationsForUsersAsync(recipients, new CreateNotificationDto
            {
                Title = "New branch created",
                Message = $"Branch '{branch.BranchName}' was created.",
                Type = IFRS.models.NotificationType.UserActivityAlert,
                ReferenceId = branch.BranchId.ToString(),
                ReferenceType = nameof(Branch)
            });
        }

        return CreatedAtAction(nameof(GetBranch), new { id = branch.BranchId }, new BranchDetailDto
        {
            BranchId = branch.BranchId,
            OracleCode = branch.OracleCode,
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
            BranchName = existingBranch.BranchName,
            Lessee = existingBranch.Lessee,
            Status = existingBranch.Status,
            CreatedAt = existingBranch.CreatedAt,
            UpdatedAt = existingBranch.UpdatedAt
        } });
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
