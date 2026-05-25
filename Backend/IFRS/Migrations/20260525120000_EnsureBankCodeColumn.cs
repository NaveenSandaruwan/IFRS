using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace IFRS.Migrations
{
    public partial class EnsureBankCodeColumn : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"ALTER TABLE IF EXISTS public.lessor ADD COLUMN IF NOT EXISTS bank_code character varying(100);");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"ALTER TABLE IF EXISTS public.lessor DROP COLUMN IF EXISTS bank_code;");
        }
    }
}
