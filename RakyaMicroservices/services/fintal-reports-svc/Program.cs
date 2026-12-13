using FintalReports.Api.Models;
using FintalReports.Api.Services;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddScoped<ReportsDomainService>();
builder.Services.AddCors(o => o.AddPolicy("AllowAll", p => p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));

var app = builder.Build();
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Served-By"] = "fintal-reports-svc";
    try { await next(); }
    catch (PackageRestrictionException ex)
    {
        ctx.Response.StatusCode = 403;
        ctx.Response.ContentType = "application/json";
        await ctx.Response.WriteAsync(JsonSerializer.Serialize(new { code = ex.Code, featureOrQuota = ex.FeatureOrQuota, currentPackage = ex.CurrentPackage, requiredPackage = ex.RequiredPackage, message = ex.Message }));
    }
    catch (RolePermissionException ex)
    {
        ctx.Response.StatusCode = 403;
        ctx.Response.ContentType = "application/json";
        await ctx.Response.WriteAsync(JsonSerializer.Serialize(new { code = ex.Code, operatorUser = ex.OperatorUser, roleName = ex.RoleName, requiredFunctionalityIds = ex.RequiredFunctionalityIds, message = ex.Message }));
    }
});

app.MapGet("/health", () => Results.Ok(new { service = "fintal-reports-svc", port = 5174, database = "fintal_billing (Read-Replica)", status = "HEALTHY", utc = DateTime.UtcNow.ToString("O") }));
app.UseSwagger();
app.UseSwaggerUI(o => { o.SwaggerEndpoint("/swagger/v1/swagger.json", "Fintal MIS Reports & Analytics Microservice (:5174)"); o.RoutePrefix = string.Empty; });
app.UseCors("AllowAll");
app.MapControllers();
app.Run();
