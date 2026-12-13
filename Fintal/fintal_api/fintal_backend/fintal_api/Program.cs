using fintal_api.Models.DTOs;
using fintal_api.Services;
using fintal_api.Services.Interfaces;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Register Fintal Cloud SaaS Services
builder.Services.AddScoped<ISaasLicenseRbacService, SaasLicenseRbacService>();
builder.Services.AddScoped<ITenantCatalogService, TenantCatalogService>();
builder.Services.AddScoped<IPatientRegistrationService, PatientRegistrationService>();
builder.Services.AddScoped<IFintalBillingService, FintalBillingService>();
builder.Services.AddScoped<IIpdService, IpdService>();
builder.Services.AddScoped<IFinanceAndMastersService, FinanceAndMastersService>();
builder.Services.AddScoped<IReportsService, ReportsService>();
builder.Services.AddScoped<IRegistryAndMinorMastersService, RegistryAndMinorMastersService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var app = builder.Build();

// Structured Exception Middleware (maps PackageRestrictionException -> 403, Validation -> 400, State -> 409)
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Served-By"] = "fintal-finance-svc";
    try
    {
        await next();
    }
    catch (PackageRestrictionException ex)
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(new
        {
            code = ex.Code,
            featureOrQuota = ex.FeatureOrQuota,
            currentPackage = ex.CurrentPackage,
            requiredPackage = ex.RequiredPackage,
            message = ex.Message
        }));
    }
    catch (RolePermissionException ex)
    {
        context.Response.StatusCode = StatusCodes.Status403Forbidden;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(new
        {
            code = ex.Code,
            operatorUser = ex.OperatorUser,
            roleName = ex.RoleName,
            requiredFunctionalityIds = ex.RequiredFunctionalityIds,
            message = ex.Message
        }));
    }
    catch (ArgumentException ex)
    {
        context.Response.StatusCode = StatusCodes.Status400BadRequest;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(new { code = "VALIDATION_ERROR", message = ex.Message }));
    }
    catch (InvalidOperationException ex)
    {
        context.Response.StatusCode = StatusCodes.Status409Conflict;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(new { code = "BUSINESS_RULE_ERROR", message = ex.Message }));
    }
});

app.UseSwagger();
app.UseSwaggerUI(options =>
{
    options.SwaggerEndpoint("/swagger/v1/swagger.json", "Fintal Cloud SaaS API v3 (Full Legacy Migration)");
    options.RoutePrefix = string.Empty;
});

app.MapGet("/health", () => Results.Ok(new { service = "fintal-finance-svc", port = 5165, database = "fintal_billing", status = "HEALTHY", utc = DateTime.UtcNow.ToString("O") }));
app.UseCors("AllowAll");
app.UseAuthorization();
app.MapControllers();

app.Run();
