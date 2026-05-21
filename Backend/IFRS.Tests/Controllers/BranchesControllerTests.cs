using IFRS.controllers;
using IFRS.Data;
using IFRS.models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IFRS.Tests.TestHelpers;
using Xunit;

namespace IFRS.Tests.Controllers;

public class BranchesControllerTests
{
    [Fact]
    public async Task Create_Get_Update_Delete_Branch_Workflow()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var controller = new BranchesController(db);

        // Create
        var createResult = await controller.CreateBranch(new Branch
        {
            BranchName = "Main Branch",
            OracleCode = "ORCL001",
            Lessee = "Lessee A",
            Status = "active"
        });

        var created = Assert.IsAssignableFrom<CreatedAtActionResult>(createResult.Result);
        var createdDto = Assert.IsType<IFRS.models.DTOs.BranchDetailDto>(created.Value);

        // Get all
        var listResult = await controller.GetBranches();
        var okList = Assert.IsType<OkObjectResult>(listResult.Result);

        // Get by id
        var branchEntity = await db.Branches.FirstAsync();
        var getResult = await controller.GetBranch(branchEntity.BranchId);
        var okGet = Assert.IsType<OkObjectResult>(getResult.Result);

        // Update
        branchEntity.BranchName = "Updated Branch";
        var updateResult = await controller.UpdateBranch(branchEntity.BranchId, branchEntity);
        var okUpdate = Assert.IsType<OkObjectResult>(updateResult);

        // Delete
        var deleteResult = await controller.DeleteBranch(branchEntity.BranchId);
        Assert.IsType<OkObjectResult>(deleteResult);
    }

    [Fact]
    public async Task GetBranch_NotFound_ReturnsNotFound()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var controller = new BranchesController(db);

        var result = await controller.GetBranch(999);
        Assert.IsType<NotFoundObjectResult>(result.Result);
    }
}
