// using Microsoft.EntityFrameworkCore.Migrations;

// #nullable disable

// namespace IFRS.Migrations
// {
//     /// <inheritdoc />
//     public partial class RepairMissingLessorBankCode : Migration
//     {
//         /// <inheritdoc />
//         protected override void Up(MigrationBuilder migrationBuilder)
//         {
//             migrationBuilder.Sql(@"ALTER TABLE IF EXISTS lessor
// ADD COLUMN IF NOT EXISTS bank_code character varying(100);");
//         }

//         /// <inheritdoc />
//         protected override void Down(MigrationBuilder migrationBuilder)
//         {
//             migrationBuilder.Sql(@"ALTER TABLE IF EXISTS lessor
// DROP COLUMN IF EXISTS bank_code;");
//         }
//     }
// }
