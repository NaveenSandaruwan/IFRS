using IFRS.Data;
using IFRS.models;
using IFRS.services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Text;

// Disable default claim type mapping so 'sub' stays as 'sub'
JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();

AppContext.SetSwitch("Npgsql.EnableLegacyTimestampBehavior", true);

var builder = WebApplication.CreateBuilder(args);

// Add services to the container
if (builder.Environment.IsEnvironment("IntegrationTesting"))
{
    builder.Services.AddControllers().AddNewtonsoftJson();
}
else
{
    builder.Services.AddControllers();
}

builder.Services.AddOpenApi();

// Add DbContext with PostgreSQL
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection") 
    ?? "Host=localhost;Port=5432;Database=ifrs_db;Username=postgres;Password=password";

var dataSourceBuilder = new Npgsql.NpgsqlDataSourceBuilder(connectionString);
dataSourceBuilder.MapEnum<UserRole>("user_role");
var dataSource = dataSourceBuilder.Build();

builder.Services.AddDbContext<IFRSDbContext>(options =>
    options.UseNpgsql(dataSource));

builder.Services.AddScoped<JwtService>();
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<CashflowService>();
builder.Services.AddScoped<EntityChangeRequestService>();

if (builder.Environment.IsEnvironment("IntegrationTesting"))
{
    // During integration tests, use a simple test authentication scheme that
    // automatically authenticates requests and provides a test user.
    builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = "TestScheme";
        options.DefaultChallengeScheme = "TestScheme";
    })
    .AddScheme<Microsoft.AspNetCore.Authentication.AuthenticationSchemeOptions, IFRS.Testing.TestAuthHandler>(
        "TestScheme", _ => { });
}
else
{
    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            var jwt = builder.Configuration.GetSection("Jwt");
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwt["Issuer"],
                ValidAudience = jwt["Audience"],
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["Key"] ?? string.Empty)),
                ClockSkew = TimeSpan.Zero
            };
        });
}
builder.Services.AddAuthorization();

builder.Services.AddCors(options =>
{
    var allowedOrigins = builder.Configuration
        .GetSection("Cors:AllowedOrigins")
        .Get<string[]>() ?? [];

    options.AddPolicy("AllowAll", policy =>
    {
        policy.WithOrigins(allowedOrigins)
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials();
    });
});

builder.Services.AddAntiforgery();

var app = builder.Build();

var applyMigrationsOnStartup = app.Configuration.GetValue<bool>("Database:ApplyMigrationsOnStartup");
if (applyMigrationsOnStartup && !app.Environment.IsEnvironment("IntegrationTesting"))
{
    using var scope = app.Services.CreateScope();
    var logger = scope.ServiceProvider
        .GetRequiredService<ILoggerFactory>()
        .CreateLogger("DatabaseStartup");

    try
    {
        var dbContext = scope.ServiceProvider.GetRequiredService<IFRSDbContext>();
        dbContext.Database.Migrate();
        logger.LogInformation("Applied pending EF Core migrations on startup.");
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Failed to apply EF Core migrations on startup.");
        throw;
    }
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowAll");
if (!app.Environment.IsEnvironment("IntegrationTesting"))
{
    app.UseCookiePolicy(new CookiePolicyOptions
    {
        MinimumSameSitePolicy = SameSiteMode.None,
        HttpOnly = Microsoft.AspNetCore.CookiePolicy.HttpOnlyPolicy.Always,
        Secure = CookieSecurePolicy.SameAsRequest
    });
}
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();

// Expose the implicit Program class for integration testing
public partial class Program { }
