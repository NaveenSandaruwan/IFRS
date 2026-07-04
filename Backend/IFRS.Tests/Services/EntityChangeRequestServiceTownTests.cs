using System.Text.Json;
using IFRS.models;
using IFRS.models.DTOs;
using IFRS.services;
using IFRS.Tests.TestHelpers;
using Xunit;

namespace IFRS.Tests.Services;

public class EntityChangeRequestServiceTownTests
{
    private static async Task<(Branch branch, Lessor lessor, Lease lease)> SeedLeaseWithTown(
        IFRS.Data.IFRSDbContext db,
        string? town)
    {
        var branch = new Branch { OracleCode = "ORC-001", BranchName = "Main Branch", Lessee = "Lessee A", Status = "active" };
        var lessor = new Lessor { FullName = "Lessor A", Nic = "123456789V", Address = "Address", BankName = "Bank", AccountNumber = "111222333" };
        db.Branches.Add(branch);
        db.Lessors.Add(lessor);
        await db.SaveChangesAsync();

        var lease = new Lease
        {
            BranchId = branch.BranchId,
            LessorId = lessor.LessorId,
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
            LeaseStatus = "Active"
        };
        db.Leases.Add(lease);
        await db.SaveChangesAsync();

        return (branch, lessor, lease);
    }

    private static LeaseUpdateRequestDto BuildUpdateDto(Lease lease, string? newTown) => new LeaseUpdateRequestDto
    {
        LeaseId = lease.LeaseId,
        BranchId = lease.BranchId,
        LessorId = lease.LessorId,
        LeaseNo = lease.LeaseNo,
        LeasePropertyAddress = lease.LeasePropertyAddress,
        Town = newTown,
        Sqft = lease.Sqft,
        StartDate = lease.StartDate,
        EndDate = lease.EndDate,
        NumberOfYears = lease.NumberOfYears,
        RentAdvance = lease.RentAdvance,
        RentAdvancePeriod = lease.RentAdvancePeriod,
        RefundableDeposit = lease.RefundableDeposit,
        NoticePeriodMonths = lease.NoticePeriodMonths,
        AgreementValue = lease.AgreementValue,
        AnnualRate = lease.AnnualRate,
        UtilityBill = lease.UtilityBill,
        WhtRate = lease.WhtRate,
        VatRate = lease.VatRate,
        LeaseStatus = lease.LeaseStatus,
        IsPaymentAtBeginning = lease.IsPaymentAtBeginning
    };

    private static string? GetTownFromSnapshot(JsonElement snapshot)
    {
        if (snapshot.TryGetProperty("town", out var prop) && prop.ValueKind != JsonValueKind.Null)
            return prop.GetString();
        return null;
    }

    [Fact]
    public async Task SubmitLeaseUpdate_OldSnapshot_ContainsExistingTown()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var service = new EntityChangeRequestService(db);
        var (_, _, lease) = await SeedLeaseWithTown(db, town: "Kandy");

        await service.SubmitLeaseUpdateAsync(1, BuildUpdateDto(lease, newTown: "Galle"));

        var request = db.EntityChangeRequests.Single();
        Assert.Equal("Kandy", GetTownFromSnapshot(request.OldValueSnapshot!.Value));
    }

    [Fact]
    public async Task SubmitLeaseUpdate_NewSnapshot_ContainsNewTown()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var service = new EntityChangeRequestService(db);
        var (_, _, lease) = await SeedLeaseWithTown(db, town: "Kandy");

        await service.SubmitLeaseUpdateAsync(1, BuildUpdateDto(lease, newTown: "Galle"));

        var request = db.EntityChangeRequests.Single();
        Assert.Equal("Galle", GetTownFromSnapshot(request.NewValueSnapshot));
    }

    [Fact]
    public async Task ApproveLeaseUpdate_AppliesTownChange()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var service = new EntityChangeRequestService(db);
        var (_, _, lease) = await SeedLeaseWithTown(db, town: "Kandy");

        await service.SubmitLeaseUpdateAsync(1, BuildUpdateDto(lease, newTown: "Galle"));

        var request = db.EntityChangeRequests.Single();
        await service.ReviewRequestAsync(request.EntityChangeRequestId, reviewedBy: 2, ApprovalRequestStatus.Approved, reviewComments: null);

        var updatedLease = await db.Leases.FindAsync(lease.LeaseId);
        Assert.Equal("Galle", updatedLease!.Town);
    }

    [Fact]
    public async Task ApproveLeaseUpdate_ClearsTown_WhenNewTownIsNull()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var service = new EntityChangeRequestService(db);
        var (_, _, lease) = await SeedLeaseWithTown(db, town: "Kandy");

        await service.SubmitLeaseUpdateAsync(1, BuildUpdateDto(lease, newTown: null));

        var request = db.EntityChangeRequests.Single();
        await service.ReviewRequestAsync(request.EntityChangeRequestId, reviewedBy: 2, ApprovalRequestStatus.Approved, reviewComments: null);

        var updatedLease = await db.Leases.FindAsync(lease.LeaseId);
        Assert.Null(updatedLease!.Town);
    }

    [Fact]
    public async Task ApproveLeaseUpdate_PreservesTown_WhenUnchanged()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var service = new EntityChangeRequestService(db);
        var (_, _, lease) = await SeedLeaseWithTown(db, town: "Colombo");

        await service.SubmitLeaseUpdateAsync(1, BuildUpdateDto(lease, newTown: "Colombo"));

        var request = db.EntityChangeRequests.Single();
        await service.ReviewRequestAsync(request.EntityChangeRequestId, reviewedBy: 2, ApprovalRequestStatus.Approved, reviewComments: null);

        var updatedLease = await db.Leases.FindAsync(lease.LeaseId);
        Assert.Equal("Colombo", updatedLease!.Town);
    }
}
