using RakyaPatient.Api.Models;
using RakyaPatient.Api.Services;
using System.Text.Json;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddScoped<PatientDomainService>();
builder.Services.AddCors(o => o.AddPolicy("AllowAll", p => p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));

var app = builder.Build();
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Served-By"] = "rakya-patient-svc";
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
    catch (ArgumentException ex)
    {
        ctx.Response.StatusCode = 400;
        ctx.Response.ContentType = "application/json";
        await ctx.Response.WriteAsync(JsonSerializer.Serialize(new { code = "VALIDATION_ERROR", message = ex.Message }));
    }
});

app.MapGet("/health", () => Results.Ok(new { service = "rakya-patient-svc", port = 5172, database = "patients_info", status = "HEALTHY", utc = DateTime.UtcNow.ToString("O") }));
app.UseSwagger();
app.UseSwaggerUI(o => { o.SwaggerEndpoint("/swagger/v1/swagger.json", "Rakya Patient MPI & Vitals Microservice (:5172)"); o.RoutePrefix = string.Empty; });
app.UseCors("AllowAll");
app.MapControllers();
app.Run();
