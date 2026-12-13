using System.Text.Json;
using RakyaAbdm.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddHttpClient("FintalCore", c =>
{
    c.Timeout = TimeSpan.FromSeconds(10);
});

builder.Services.AddSingleton<AbdmCryptoService>();
builder.Services.AddSingleton<FhirR4IndiaBundleBuilder>();
builder.Services.AddScoped<CertInAuditService>();
builder.Services.AddScoped<AbdmOrchestratorService>();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAbdmDesk", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var app = builder.Build();

// CERT-In Safe-to-Host OWASP Security Headers + Structured JSON Error Middleware
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    context.Response.Headers["Permissions-Policy"] = "camera=(self), microphone=(), geolocation=()";
    context.Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate";
    context.Response.Headers["Pragma"] = "no-cache";
    context.Response.Headers["X-ABDM-Bridge"] = "FINTAL-CLOUD-BRIDGE-01";
    context.Response.Headers["X-Served-By"] = "rakya-abdm-svc";

    try
    {
        await next();
    }
    catch (RakyaAbdm.Api.Models.ConsentRequiredException ex)
    {
        context.Response.StatusCode = StatusCodes.Status400BadRequest;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync(JsonSerializer.Serialize(new { code = "CONSENT_REQUIRED", category = ex.ConsentCategory, message = ex.Message }));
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
        await context.Response.WriteAsync(JsonSerializer.Serialize(new { code = "ABDM_STATE_ERROR", message = ex.Message }));
    }
});

app.UseSwagger();
app.UseSwaggerUI(o =>
{
    o.SwaggerEndpoint("/swagger/v1/swagger.json", "Rakya ABDM V3 Gateway & FHIR R4 Microservice");
    o.RoutePrefix = string.Empty;
});

app.MapGet("/health", () => Results.Ok(new { service = "rakya-abdm-svc", port = 5180, database = "rakya_abdm", status = "HEALTHY", utc = DateTime.UtcNow.ToString("O") }));
app.UseCors("AllowAbdmDesk");
app.MapControllers();
app.Run();
