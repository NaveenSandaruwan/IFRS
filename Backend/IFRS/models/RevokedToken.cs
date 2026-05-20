using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace IFRS.models;

[Table("revoked_tokens")]
public class RevokedToken
{
    [Key]
    [Column("pk_revoked_token_id")]
    public int RevokedTokenId { get; set; }

    [Column("jti")]
    public string Jti { get; set; } = string.Empty;

    [Column("expires_at")]
    public DateTime ExpiresAt { get; set; }

    [Column("revoked_at")]
    public DateTime RevokedAt { get; set; } = DateTime.UtcNow;
}
