using System;
using System.Text.Json;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace IFRS.Migrations
{
    /// <inheritdoc />
    public partial class AddEntityChangeRequestTable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "entity_change_request",
                columns: table => new
                {
                    pk_entity_change_request_id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    entity_id = table.Column<int>(type: "integer", nullable: false),
                    entity_type = table.Column<string>(type: "text", nullable: false),
                    operation = table.Column<string>(type: "text", nullable: false),
                    old_value_snapshot = table.Column<JsonElement>(type: "jsonb", nullable: true),
                    new_value_snapshot = table.Column<JsonElement>(type: "jsonb", nullable: false),
                    status = table.Column<string>(type: "text", nullable: false),
                    requested_by = table.Column<int>(type: "integer", nullable: false),
                    requested_at = table.Column<DateTime>(type: "timestamp without time zone", nullable: false),
                    request_comments = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    reviewed_by = table.Column<int>(type: "integer", nullable: true),
                    reviewed_at = table.Column<DateTime>(type: "timestamp without time zone", nullable: true),
                    review_comments = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                    entity_updated_at_snapshot = table.Column<DateTime>(type: "timestamp without time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_entity_change_request", x => x.pk_entity_change_request_id);
                    table.ForeignKey(
                        name: "FK_entity_change_request_user_requested_by",
                        column: x => x.requested_by,
                        principalTable: "user",
                        principalColumn: "pk_user_id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_entity_change_request_user_reviewed_by",
                        column: x => x.reviewed_by,
                        principalTable: "user",
                        principalColumn: "pk_user_id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_entity_change_request_requested_at",
                table: "entity_change_request",
                column: "requested_at");

            migrationBuilder.CreateIndex(
                name: "IX_entity_change_request_requested_by",
                table: "entity_change_request",
                column: "requested_by");

            migrationBuilder.CreateIndex(
                name: "IX_entity_change_request_reviewed_by",
                table: "entity_change_request",
                column: "reviewed_by");

            migrationBuilder.CreateIndex(
                name: "IX_entity_change_request_status_entity_type_entity_id",
                table: "entity_change_request",
                columns: new[] { "status", "entity_type", "entity_id" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "entity_change_request");
        }
    }
}
