using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Love.Data.MigracionesSqlite
{
    /// <inheritdoc />
    public partial class TemasArteSqlite : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "TemaId",
                table: "Capitulos",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Tipo",
                table: "Capitulos",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "Temas",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Nombre = table.Column<string>(type: "TEXT", nullable: false),
                    Orden = table.Column<int>(type: "INTEGER", nullable: false),
                    Origen = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Temas", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Capitulos_TemaId",
                table: "Capitulos",
                column: "TemaId");

            migrationBuilder.AddForeignKey(
                name: "FK_Capitulos_Temas_TemaId",
                table: "Capitulos",
                column: "TemaId",
                principalTable: "Temas",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Capitulos_Temas_TemaId",
                table: "Capitulos");

            migrationBuilder.DropTable(
                name: "Temas");

            migrationBuilder.DropIndex(
                name: "IX_Capitulos_TemaId",
                table: "Capitulos");

            migrationBuilder.DropColumn(
                name: "TemaId",
                table: "Capitulos");

            migrationBuilder.DropColumn(
                name: "Tipo",
                table: "Capitulos");
        }
    }
}
