using IFRS.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IFRS.Migrations
{
    [DbContext(typeof(IFRSDbContext))]
    [Migration("20260704174500_DropLeaseDocumentFileName")]
    public partial class DropLeaseDocumentFileName : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
UPDATE lease_document
SET document_title = COALESCE(document_title, file_name)
WHERE document_title IS NULL OR document_title = '';
" );

            migrationBuilder.DropColumn(
                name: "file_name",
                table: "lease_document");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "file_name",
                table: "lease_document",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);

            migrationBuilder.Sql(@"
UPDATE lease_document
SET file_name = document_title
WHERE file_name IS NULL;
" );
        }
    }
}