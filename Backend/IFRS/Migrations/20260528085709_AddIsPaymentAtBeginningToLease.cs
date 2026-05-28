using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IFRS.Migrations
{
    /// <inheritdoc />
    public partial class AddIsPaymentAtBeginningToLease : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "is_paid_at_beginning",
                table: "lease",
                type: "boolean",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "is_paid_at_beginning",
                table: "lease");
        }
    }
}
