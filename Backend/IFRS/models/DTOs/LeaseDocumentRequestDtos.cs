using Microsoft.AspNetCore.Http;

namespace IFRS.models.DTOs;

public class CreateLeaseDocumentRequest
{
    public int LeaseId { get; set; }
    public string? Description { get; set; }
    public string? DocumentTitle { get; set; }
    public IFormFile? File { get; set; }
}

public class UpdateLeaseDocumentRequest
{
    public string? Description { get; set; }
    public string? DocumentTitle { get; set; }
    public IFormFile? File { get; set; }
}