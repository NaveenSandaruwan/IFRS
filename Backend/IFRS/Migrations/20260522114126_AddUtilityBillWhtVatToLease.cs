using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IFRS.Migrations
{
    /// <inheritdoc />
    public partial class AddUtilityBillWhtVatToLease : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "utility_bill",
                table: "lease",
                type: "numeric",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "vat_rate",
                table: "lease",
                type: "numeric",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "wht_rate",
                table: "lease",
                type: "numeric",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "utility_bill",
                table: "lease");

            migrationBuilder.DropColumn(
                name: "vat_rate",
                table: "lease");

            migrationBuilder.DropColumn(
                name: "wht_rate",
                table: "lease");
        }
    }
}
