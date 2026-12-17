using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TravelMate.DAL.Migrations
{
    /// <inheritdoc />
    public partial class AddTravelGroupsAndEnhancedRequests : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<decimal>(
                name: "Budget",
                table: "TravelRequests",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "TravelRequests",
                type: "datetime2",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<string>(
                name: "Description",
                table: "TravelRequests",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<DateOnly>(
                name: "EndDate",
                table: "TravelRequests",
                type: "date",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "TravelRequests",
                type: "nvarchar(max)",
                nullable: false,
                defaultValue: "Open");

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "TravelProposals",
                type: "datetime2",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<DateTime>(
                name: "RespondedAt",
                table: "TravelProposals",
                type: "datetime2",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "TravelGroups",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TravelRequestId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    OwnerId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Destination = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Date = table.Column<DateOnly>(type: "date", nullable: false),
                    MaxMembers = table.Column<int>(type: "int", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Version = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TravelGroups", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TravelGroups_TravelRequests_TravelRequestId",
                        column: x => x.TravelRequestId,
                        principalTable: "TravelRequests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TravelGroups_Users_OwnerId",
                        column: x => x.OwnerId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "TravelGroupMembers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    TravelGroupId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    UserId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    Role = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    JoinedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TravelGroupMembers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TravelGroupMembers_TravelGroups_TravelGroupId",
                        column: x => x.TravelGroupId,
                        principalTable: "TravelGroups",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TravelGroupMembers_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_TravelGroupMembers_TravelGroupId_UserId",
                table: "TravelGroupMembers",
                columns: new[] { "TravelGroupId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_TravelGroupMembers_UserId",
                table: "TravelGroupMembers",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_TravelGroups_OwnerId",
                table: "TravelGroups",
                column: "OwnerId");

            migrationBuilder.CreateIndex(
                name: "IX_TravelGroups_TravelRequestId",
                table: "TravelGroups",
                column: "TravelRequestId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "TravelGroupMembers");

            migrationBuilder.DropTable(
                name: "TravelGroups");

            migrationBuilder.DropColumn(
                name: "Budget",
                table: "TravelRequests");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "TravelRequests");

            migrationBuilder.DropColumn(
                name: "Description",
                table: "TravelRequests");

            migrationBuilder.DropColumn(
                name: "EndDate",
                table: "TravelRequests");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "TravelRequests");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "TravelProposals");

            migrationBuilder.DropColumn(
                name: "RespondedAt",
                table: "TravelProposals");
        }
    }
}
