using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IFRS.Migrations
{
    public partial class RemoveLeaseRemainingPeriod : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "remaining_period",
                table: "lease");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "remaining_period",
                table: "lease",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);
        }
    }
}