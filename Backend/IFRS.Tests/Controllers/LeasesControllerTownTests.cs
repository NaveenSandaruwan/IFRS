using IFRS.controllers;
using IFRS.models;
using IFRS.models.DTOs;
using IFRS.services;
using IFRS.Tests.TestHelpers;
using Microsoft.AspNetCore.Mvc;
using Xunit;

namespace IFRS.Tests.Controllers;

public class LeasesControllerTownTests
{
    private static async Task<(Branch branch, Lessor lessor)> SeedBranchAndLessor(IFRS.Data.IFRSDbContext db)
    {
        var branch = new Branch { OracleCode = "ORC-001", BranchName = "Main Branch", Lessee = "Lessee A", Status = "active" };
        var lessor = new Lessor { FullName = "Lessor A", Nic = "123456789V", Address = "Address", BankName = "Bank", AccountNumber = "111222333" };
        db.Branches.Add(branch);
        db.Lessors.Add(lessor);
        await db.SaveChangesAsync();
        return (branch, lessor);
    }

    private static Lease BuildLease(int branchId, int lessorId, string? town = null) => new Lease
    {
        BranchId = branchId,
        LessorId = lessorId,
        LeaseNo = "L-001",
        LeasePropertyAddress = "123 Test St",
        Town = town,
        Sqft = 500,
        StartDate = new DateOnly(2024, 1, 1),
        EndDate = new DateOnly(2025, 12, 31),
        NumberOfYears = 1,
        RentAdvance = 1000m,
        RentAdvancePeriod = 12,
        RefundableDeposit = 500m,
        NoticePeriodMonths = 3,
        AgreementValue = 12000m,
        AnnualRate = 10m,
        UtilityBill = 0m,
        WhtRate = 10m,
        VatRate = 15m,
        LeaseStatus = "Active",
        PaymentSchedules = new List<LeasePaymentSchedule>
        {
            new LeasePaymentSchedule { LeaseYear = 1, GrossAmount = 1000m }
        }
    };

    [Fact]
    public async Task CreateLease_WithTown_ReturnsTownInDto()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var controller = new LeasesController(db, new CashflowService(), new EntityChangeRequestService(db));
        var (branch, lessor) = await SeedBranchAndLessor(db);

        var result = await controller.CreateLease(BuildLease(branch.BranchId, lessor.LessorId, town: "Colombo"));

        var created = Assert.IsType<CreatedAtActionResult>(result.Result);
        var dto = Assert.IsType<LeaseDto>(created.Value);
        Assert.Equal("Colombo", dto.Town);
    }

    [Fact]
    public async Task CreateLease_WithNullTown_ReturnsDtoWithNullTown()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var controller = new LeasesController(db, new CashflowService(), new EntityChangeRequestService(db));
        var (branch, lessor) = await SeedBranchAndLessor(db);

        var result = await controller.CreateLease(BuildLease(branch.BranchId, lessor.LessorId, town: null));

        var created = Assert.IsType<CreatedAtActionResult>(result.Result);
        var dto = Assert.IsType<LeaseDto>(created.Value);
        Assert.Null(dto.Town);
    }

    [Fact]
    public async Task GetLease_ReturnsTownInDto()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var controller = new LeasesController(db, new CashflowService(), new EntityChangeRequestService(db));
        var (branch, lessor) = await SeedBranchAndLessor(db);

        var createResult = await controller.CreateLease(BuildLease(branch.BranchId, lessor.LessorId, town: "Kandy"));
        var created = Assert.IsType<CreatedAtActionResult>(createResult.Result);
        var createdDto = Assert.IsType<LeaseDto>(created.Value);

        var getResult = await controller.GetLease(createdDto.LeaseId);

        var ok = Assert.IsType<OkObjectResult>(getResult.Result);
        var dto = Assert.IsType<LeaseDto>(ok.Value);
        Assert.Equal("Kandy", dto.Town);
    }
}
