using IFRS.Data;
using IFRS.models;
using IFRS.models.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace IFRS.controllers;

[Route("api/[controller]")]
[ApiController]
[Authorize]
public class LeaseDocumentsController : ControllerBase
{
    private static readonly HashSet<string> AllowedContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "application/pdf",
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp"
    };

    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf",
        ".jpg",
        ".jpeg",
        ".png",
        ".gif",
        ".webp"
    };

    private readonly IFRSDbContext _context;

    public LeaseDocumentsController(IFRSDbContext context)
    {
        _context = context;
    }

    private static LeaseDocumentDto MapToDto(LeaseDocument document)
    {
        return new LeaseDocumentDto
        {
            DocumentId = document.LeaseDocumentId,
            LeaseId = document.LeaseId,
            DocumentTitle = document.DocumentTitle,
            Description = document.Description,
            ContentType = document.ContentType,
            CreatedAt = document.CreatedAt,
            UpdatedAt = document.UpdatedAt
        };
    }

    private static async Task<byte[]> ReadFileAsync(IFormFile file)
    {
        await using var memoryStream = new MemoryStream();
        await file.CopyToAsync(memoryStream);
        return memoryStream.ToArray();
    }

    private static bool IsSupportedFile(IFormFile file)
    {
        var extension = Path.GetExtension(file.FileName);
        return AllowedContentTypes.Contains(file.ContentType) && AllowedExtensions.Contains(extension);
    }

    // GET: api/leasedocuments
    [HttpGet]
    public async Task<ActionResult<IEnumerable<LeaseDocumentDto>>> GetLeaseDocuments()
    {
        var documents = await _context.LeaseDocuments
            .OrderByDescending(document => document.CreatedAt)
            .ToListAsync();

        return Ok(documents.Select(MapToDto).ToList());
    }

    // GET: api/leasedocuments/{id}
    [HttpGet("{id}")]
    public async Task<ActionResult<LeaseDocumentDto>> GetLeaseDocument(int id)
    {
        var document = await _context.LeaseDocuments
            .FirstOrDefaultAsync(item => item.LeaseDocumentId == id);

        if (document == null)
        {
            return NotFound(new { message = "Lease document not found" });
        }

        return Ok(MapToDto(document));
    }

    // GET: api/leasedocuments/lease/{leaseId}
    [HttpGet("lease/{leaseId}")]
    public async Task<ActionResult<IEnumerable<LeaseDocumentDto>>> GetDocumentsByLease(int leaseId)
    {
        var documents = await _context.LeaseDocuments
            .Where(document => document.LeaseId == leaseId)
            .OrderByDescending(document => document.CreatedAt)
            .ToListAsync();

        return Ok(documents.Select(MapToDto).ToList());
    }

    // GET: api/leasedocuments/{id}/download
    [HttpGet("{id}/download")]
    public async Task<IActionResult> DownloadLeaseDocument(int id)
    {
        var document = await _context.LeaseDocuments
            .FirstOrDefaultAsync(item => item.LeaseDocumentId == id);

        if (document == null)
        {
            return NotFound(new { message = "Lease document not found" });
        }

        var contentType = document.ContentType ?? "application/octet-stream";
        var downloadFileName = BuildDownloadFileName(document);

        return File(document.Document, contentType, downloadFileName);
    }

    // POST: api/leasedocuments
    [HttpPost]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<LeaseDocumentDto>> CreateLeaseDocument([FromForm] CreateLeaseDocumentRequest request)
    {
        if (!await _context.Leases.AnyAsync(lease => lease.LeaseId == request.LeaseId))
        {
            return BadRequest(new { message = "Invalid LeaseId" });
        }

        if (request.File == null || request.File.Length == 0)
        {
            return BadRequest(new { message = "File is required" });
        }

        if (!IsSupportedFile(request.File))
        {
            return BadRequest(new { message = "Only PDF and image files are allowed" });
        }

        if (string.IsNullOrWhiteSpace(request.DocumentTitle))
        {
            return BadRequest(new { message = "DocumentTitle is required" });
        }

        var document = new LeaseDocument
        {
            LeaseId = request.LeaseId,
            DocumentTitle = request.DocumentTitle.Trim(),
            Description = string.IsNullOrWhiteSpace(request.Description)
                ? null
                : request.Description.Trim(),
            ContentType = request.File.ContentType,
            Document = await ReadFileAsync(request.File),
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        _context.LeaseDocuments.Add(document);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetLeaseDocument), new { id = document.LeaseDocumentId }, MapToDto(document));
    }

    // PUT: api/leasedocuments/{id}
    [HttpPut("{id}")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UpdateLeaseDocument(int id, [FromForm] UpdateLeaseDocumentRequest request)
    {
        var document = await _context.LeaseDocuments.FirstOrDefaultAsync(item => item.LeaseDocumentId == id);
        if (document == null)
        {
            return NotFound(new { message = "Lease document not found" });
        }

        if (!string.IsNullOrWhiteSpace(request.Description))
        {
            document.Description = request.Description.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.DocumentTitle))
        {
            document.DocumentTitle = request.DocumentTitle.Trim();
        }

        if (request.File != null)
        {
            if (request.File.Length == 0)
            {
                return BadRequest(new { message = "File cannot be empty" });
            }

            if (!IsSupportedFile(request.File))
            {
                return BadRequest(new { message = "Only PDF and image files are allowed" });
            }

            document.ContentType = request.File.ContentType;
            document.Document = await ReadFileAsync(request.File);
        }

        document.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(new { message = "Lease document updated successfully", data = MapToDto(document) });
    }

    // DELETE: api/leasedocuments/{id}
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteLeaseDocument(int id)
    {
        var document = await _context.LeaseDocuments.FirstOrDefaultAsync(item => item.LeaseDocumentId == id);
        if (document == null)
        {
            return NotFound(new { message = "Lease document not found" });
        }

        _context.LeaseDocuments.Remove(document);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Lease document deleted successfully" });
    }

    private static string BuildDownloadFileName(LeaseDocument document)
    {
        var baseName = string.IsNullOrWhiteSpace(document.DocumentTitle)
            ? $"lease-document-{document.LeaseDocumentId}"
            : document.DocumentTitle.Trim();

        var cleanedBaseName = baseName.Replace('/', '-').Replace('\\', '-').Trim();

        var extension = GetExtensionFromContentType(document.ContentType);
        return string.IsNullOrWhiteSpace(extension) ? cleanedBaseName : $"{cleanedBaseName}{extension}";
    }

    private static string GetExtensionFromContentType(string? contentType)
    {
        return contentType?.ToLowerInvariant() switch
        {
            "application/pdf" => ".pdf",
            "image/jpeg" => ".jpg",
            "image/png" => ".png",
            "image/gif" => ".gif",
            "image/webp" => ".webp",
            _ => string.Empty
        };
    }
}