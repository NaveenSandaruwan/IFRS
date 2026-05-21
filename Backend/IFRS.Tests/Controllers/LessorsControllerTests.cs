using IFRS.controllers;
using IFRS.Data;
using IFRS.models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using IFRS.Tests.TestHelpers;
using Xunit;

namespace IFRS.Tests.Controllers;

public class LessorsControllerTests
{
    [Fact]
    public async Task Create_Get_Update_Delete_Lessor_Workflow()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var controller = new LessorsController(db);

        // Create
        var createResult = await controller.CreateLessor(new Lessor
        {
            FullName = "Lessor A",
            Nic = "123456789V",
            Address = "Some Address",
            BankName = "Bank",
            AccountNumber = "000111222"
        });

        var created = Assert.IsType<CreatedAtActionResult>(createResult.Result);

        // Get list
        var listResult = await controller.GetLessors();
        var okList = Assert.IsType<OkObjectResult>(listResult.Result);

        // Get by id
        var lessor = await db.Lessors.FirstAsync();
        var getResult = await controller.GetLessor(lessor.LessorId);
        Assert.IsType<OkObjectResult>(getResult.Result);

        // Update
        lessor.FullName = "Lessor A Updated";
        var updateResult = await controller.UpdateLessor(lessor.LessorId, lessor);
        Assert.IsType<OkObjectResult>(updateResult);

        // Delete
        var deleteResult = await controller.DeleteLessor(lessor.LessorId);
        Assert.IsType<OkObjectResult>(deleteResult);
    }

    [Fact]
    public async Task GetLessor_NotFound_ReturnsNotFound()
    {
        await using var db = DbContextFactory.Create(Guid.NewGuid().ToString());
        var controller = new LessorsController(db);

        var result = await controller.GetLessor(999);
        Assert.IsType<NotFoundObjectResult>(result.Result);
    }
}
