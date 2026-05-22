using IFRS.controllers;
using IFRS.models;
using IFRS.services;
using IFRS.Tests.TestHelpers;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace IFRS.Tests.Controllers;

public class LeasesControllerTests
{
    [Fact]
    public async Task CreateLease_AutoCalculatesPaidAmountFromRentAdvanceForAdvanceYearsOnly()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var controller = new LeasesController(db, new CashflowService());

        var branch = new Branch
        {
            OracleCode = "ORC-100",
            BranchName = "Branch 100",
            Lessee = "Lessee 100",
            Status = "active"
        };

        var lessor = new Lessor
        {
            FullName = "Lessor 100",
            Nic = "123456789V",
            Address = "Test Address",
            BankName = "Test Bank",
            AccountNumber = "123456"
        };

        db.Branches.Add(branch);
        db.Lessors.Add(lessor);
        await db.SaveChangesAsync();

        var lease = new Lease
        {
            BranchId = branch.BranchId,
            LessorId = lessor.LessorId,
            LeaseNo = "LEASE-100",
            LeasePropertyAddress = "Property 100",
            Sqft = 1000,
            StartDate = new DateOnly(2026, 1, 1),
            EndDate = new DateOnly(2030, 12, 31),
            NumberOfYears = 5,
            RentAdvance = 1200000m,
            RentAdvancePeriod = 36,
            LeaseStatus = "active",
            PaymentSchedules = new List<LeasePaymentSchedule>
            {
                new LeasePaymentSchedule { LeaseYear = 1, GrossAmount = 100000m },
                new LeasePaymentSchedule { LeaseYear = 2, GrossAmount = 100000m },
                new LeasePaymentSchedule { LeaseYear = 3, GrossAmount = 120000m },
                new LeasePaymentSchedule { LeaseYear = 4, GrossAmount = 120000m },
                new LeasePaymentSchedule { LeaseYear = 5, GrossAmount = 150000m }
            }
        };

        var result = await controller.CreateLease(lease);

        var created = Assert.IsType<CreatedAtActionResult>(result.Result);
        Assert.IsType<IFRS.models.DTOs.LeaseDto>(created.Value);

        var schedules = await db.LeasePaymentSchedules
            .OrderBy(schedule => schedule.LeaseYear)
            .ToListAsync();

        Assert.Equal(5, schedules.Count);
        Assert.Equal(66666.67m, schedules[0].PaidAmount);
        Assert.Equal(66666.67m, schedules[1].PaidAmount);
        Assert.Equal(86666.67m, schedules[2].PaidAmount);
        Assert.Equal(120000m, schedules[3].PaidAmount);
        Assert.Equal(150000m, schedules[4].PaidAmount);
    }
}