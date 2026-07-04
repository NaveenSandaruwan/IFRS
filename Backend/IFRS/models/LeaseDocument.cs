using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace IFRS.models;

[Table("lease_document")]
public class LeaseDocument
{
    [Key]
    [Column("pk_lease_document_id")]
    public int LeaseDocumentId { get; set; }

    [Column("fk_lease_id")]
    public int LeaseId { get; set; }

    [Column("description")]
    [StringLength(255)]
    public string? Description { get; set; }

    [Column("document_title")]
    [StringLength(255)]
    public string? DocumentTitle { get; set; }

    [Column("content_type")]
    [StringLength(100)]
    public string? ContentType { get; set; }

    [Column("document")]
    public byte[] Document { get; set; } = Array.Empty<byte>();

    [Column("created_at")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Column("updated_at")]
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

}