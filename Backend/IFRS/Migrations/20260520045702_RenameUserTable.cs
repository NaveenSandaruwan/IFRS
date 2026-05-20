using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IFRS.Migrations
{
    /// <inheritdoc />
    public partial class RenameUserTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_refresh_tokens_USER_fk_user_id",
                table: "refresh_tokens");

            migrationBuilder.DropPrimaryKey(
                name: "PK_USER",
                table: "USER");

            migrationBuilder.RenameTable(
                name: "USER",
                newName: "user");

            migrationBuilder.AddPrimaryKey(
                name: "PK_user",
                table: "user",
                column: "pk_user_id");

            migrationBuilder.AddForeignKey(
                name: "FK_refresh_tokens_user_fk_user_id",
                table: "refresh_tokens",
                column: "fk_user_id",
                principalTable: "user",
                principalColumn: "pk_user_id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_refresh_tokens_user_fk_user_id",
                table: "refresh_tokens");

            migrationBuilder.DropPrimaryKey(
                name: "PK_user",
                table: "user");

            migrationBuilder.RenameTable(
                name: "user",
                newName: "USER");

            migrationBuilder.AddPrimaryKey(
                name: "PK_USER",
                table: "USER",
                column: "pk_user_id");

            migrationBuilder.AddForeignKey(
                name: "FK_refresh_tokens_USER_fk_user_id",
                table: "refresh_tokens",
                column: "fk_user_id",
                principalTable: "USER",
                principalColumn: "pk_user_id",
                onDelete: ReferentialAction.Cascade);
        }
    }
}
