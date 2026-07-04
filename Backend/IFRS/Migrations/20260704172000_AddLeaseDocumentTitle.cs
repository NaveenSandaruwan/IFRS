using System;
using IFRS.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IFRS.Migrations
{
    [DbContext(typeof(IFRSDbContext))]
    [Migration("20260704172000_AddLeaseDocumentTitle")]
    public partial class AddLeaseDocumentTitle : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "document_title",
                table: "lease_document",
                type: "character varying(255)",
                maxLength: 255,
                nullable: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "document_title",
                table: "lease_document");
        }
    }
}