using System.Net;
using System.Net.Http.Json;
using IFRS.Data;
using IFRS.models;
using IFRS.models.DTOs;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace IFRS.Tests.Integration;

public class LeaseCashflowIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    private static readonly InMemoryDatabaseRoot DatabaseRoot = new();
    private readonly WebApplicationFactory<Program> _factory;

    public LeaseCashflowIntegrationTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task GetPaymentCashflows_ReturnsCashflowSchedule_ForLeaseWithYearlyPaymentSchedules()
    {
        var clientFactory = _factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("IntegrationTesting");
            builder.ConfigureServices(services =>
            {
                var descriptors = services.Where(d => d.ServiceType == typeof(DbContextOptions<IFRSDbContext>) || d.ServiceType == typeof(IFRSDbContext)).ToList();
                foreach (var descriptor in descriptors)
                {
                    services.Remove(descriptor);
                }

                var databaseName = $"cashflow-{Guid.NewGuid()}";
                services.AddDbContext<IFRSDbContext>(options => options.UseInMemoryDatabase(databaseName, DatabaseRoot));
            });
        });

        var client = clientFactory.CreateClient();

        int leaseId;
        using (var scope = clientFactory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<IFRSDbContext>();

            var branch = new Branch
            {
                BranchName = "Cashflow Branch",
                OracleCode = "CF001",
                Lessee = "Cashflow Lessee",
                Status = "active"
            };

            var lessor = new Lessor
            {
                FullName = "Cashflow Lessor",
                Nic = "999999999V",
                Address = "Cashflow Address",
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
                LeaseNo = "CF-100",
                LeasePropertyAddress = "123 Cashflow Street",
                Sqft = 1500,
                StartDate = new DateOnly(2026, 1, 1),
                EndDate = new DateOnly(2030, 12, 31),
                NumberOfYears = 5,
                RentAdvance = 1200000m,
                RentAdvancePeriod = 36,
                RefundableDeposit = 400000m,
                AnnualRate = 12m,
                UtilityBill = 50000m,
                WhtRate = 10m,
                VatRate = 15m,
                AgreementValue = 36000m,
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

            db.Leases.Add(lease);
            await db.SaveChangesAsync();
            leaseId = lease.LeaseId;
        }

        var cashflowResp = await client.GetAsync($"/api/leases/{leaseId}/payment-cashflows");
        await EnsureSuccess(cashflowResp, HttpStatusCode.OK);

        var cashflow = await cashflowResp.Content.ReadFromJsonAsync<CashflowResponseDto>();
        Assert.NotNull(cashflow);
        Assert.Equal(leaseId, cashflow!.Lease.LeaseId);
        Assert.Equal(60, cashflow.Cashflows.Count);
        Assert.Equal(7080000m, cashflow.Totals.TotalGrossRent);
        Assert.Equal(1199999.88m, cashflow.Totals.TotalRentAdvanceDeduction);
        Assert.Equal(5880000.12m, cashflow.Totals.TotalNetCashFlow);
        Assert.Equal(100000m, cashflow.Cashflows[0].GrossRent);
        Assert.Equal(33333.33m, cashflow.Cashflows[0].RentAdvanceDeduction);
        Assert.Equal(120000m, cashflow.Cashflows[36].GrossRent);
        Assert.Equal(0m, cashflow.Cashflows[36].RentAdvanceDeduction);
    }

    private static async Task EnsureSuccess(HttpResponseMessage resp, HttpStatusCode expected)
    {
        if (resp.StatusCode != expected)
        {
            var text = await resp.Content.ReadAsStringAsync();
            Assert.Fail($"Expected {(int)expected} but got {(int)resp.StatusCode}. Body:\n{text}");
        }
    }
}