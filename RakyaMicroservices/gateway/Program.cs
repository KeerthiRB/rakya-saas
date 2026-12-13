using System.Diagnostics;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddReverseProxy()
    .LoadFromConfig(builder.Configuration.GetSection("ReverseProxy"));

builder.Services.AddHttpClient("HealthProbe", c => c.Timeout = TimeSpan.FromSeconds(3));
builder.Services.AddCors(o => o.AddPolicy("GatewayCors", p => p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader().WithExposedHeaders("X-Served-By", "X-Gateway", "X-Request-Id")));

var app = builder.Build();
app.UseCors("GatewayCors");

// Edge Trace & Deduplicated OWASP/CERT-In WASA Security Headers
app.Use(async (ctx, next) =>
{
    var reqId = ctx.Request.Headers.TryGetValue("X-Request-Id", out var existing) && !string.IsNullOrWhiteSpace(existing)
        ? existing.ToString()
        : Guid.NewGuid().ToString();
    ctx.Response.OnStarting(() =>
    {
        ctx.Response.Headers["X-Gateway"] = "rakya-yarp-gateway";
        ctx.Response.Headers["X-Request-Id"] = reqId;
        ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
        ctx.Response.Headers["X-Frame-Options"] = "DENY";
        ctx.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
        ctx.Response.Headers["Permissions-Policy"] = "camera=(self), microphone=(), geolocation=()";
        if (ctx.Request.Path.StartsWithSegments("/api/v1") || ctx.Request.Path.StartsWithSegments("/api/patients"))
        {
            ctx.Response.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate";
        }
        return Task.CompletedTask;
    });
    await next();
});

// Live Microservices Mesh Health Aggregator
async Task<IResult> ProbeMeshAsync(IHttpClientFactory httpFactory)
{
    var client = httpFactory.CreateClient("HealthProbe");
    var backendTargets = new (string Name, int Port, string Database, string Domain, string Url, string RoutePrefix)[]
    {
        ("rakya-platform-svc", 5171, "rakya_platform", "Tenants, SaaS Plans, 79-Func RBAC & Users", "http://localhost:5171/health", "/api/saas/*, /api/rbac/*, /api/tenants"),
        ("rakya-patient-svc", 5172, "patients_info", "Master Patient Index (UHID), Geo & Birth/Death Vitals", "http://localhost:5172/health", "/api/patients/*, /api/tenants/geo/*, /api/vitals/*"),
        ("fintal-finance-svc", 5165, "fintal_billing", "ACID OPD/Lab/IPD Billing, Splits, Dues, Closure & Outbox", "http://localhost:5165/health", "/api/billing/*, /api/ipd/*, /api/finance/*, /api/registries/*"),
        ("fintal-reports-svc", 5174, "fintal_billing (Read-Replica)", "All 9 Role-Scoped MIS Reports & PM-JAY Analytics", "http://localhost:5174/health", "/api/reports/*"),
        ("rakya-abdm-svc", 5180, "rakya_abdm", "CERT-In Isolated NHA M1/M2/M3, FHIR R4 & 180d Audit", "http://localhost:5180/health", "/api/v1/abdm/*, /api/v1/m1..m3/*, /api/hiecm/*"),
        ("nha-abdm-proxy-svc", 5190, "nha_abdm_proxy", "Simulated NHA ABDM V3 National Gateway, UIDAI KYC & HIE-CM", "http://localhost:5190/health", "/api/nha-proxy/v3/*")
    };

    var uiTargets = new (string Name, int Port, string Path, string Purpose, string Url)[]
    {
        ("fintal-desk-ui", 3000, "/", "Unified HMIS Desk (4-in-1 ABHA Registration, Consent, OPD/Lab/IPD Billing, Receipts)", "http://localhost:3000/"),
        ("fintal-finance-ui", 3002, "/finance", "Owner, Finance, Revenue Splits, 9 MIS Reports, RBAC & Mesh Monitor", "http://localhost:3002/finance"),
        ("rakya-abdm-desk-ui", 3001, "/abdm", "External NHA Auditor / Bridge Governance Console (Optional Admin Route)", "http://localhost:3001/abdm")
    };

    var svcTasks = backendTargets.Select(async t =>
    {
        var sw = Stopwatch.StartNew();
        try
        {
            var resp = await client.GetAsync(t.Url);
            sw.Stop();
            return (object)new { t.Name, t.Port, t.Database, t.Domain, t.RoutePrefix, healthy = resp.IsSuccessStatusCode, httpStatus = (int)resp.StatusCode, latencyMs = sw.ElapsedMilliseconds };
        }
        catch (Exception ex)
        {
            sw.Stop();
            return (object)new { t.Name, t.Port, t.Database, t.Domain, t.RoutePrefix, healthy = false, httpStatus = 503, latencyMs = sw.ElapsedMilliseconds, error = ex.Message };
        }
    });

    var uiTasks = uiTargets.Select(async u =>
    {
        var sw = Stopwatch.StartNew();
        try
        {
            var resp = await client.GetAsync(u.Url);
            sw.Stop();
            return (object)new { u.Name, u.Port, u.Path, u.Purpose, healthy = resp.IsSuccessStatusCode, httpStatus = (int)resp.StatusCode, latencyMs = sw.ElapsedMilliseconds };
        }
        catch (Exception ex)
        {
            sw.Stop();
            return (object)new { u.Name, u.Port, u.Path, u.Purpose, healthy = false, httpStatus = 503, latencyMs = sw.ElapsedMilliseconds, error = ex.Message };
        }
    });

    var services = await Task.WhenAll(svcTasks);
    var uiZones = await Task.WhenAll(uiTasks);

    return Results.Ok(new
    {
        gateway = "rakya-yarp-gateway",
        port = 5000,
        utcTimestamp = DateTime.UtcNow.ToString("O"),
        services,
        uiZones
    });
}

app.MapGet("/gateway/health", ProbeMeshAsync);
app.MapGet("/api/gateway/health", ProbeMeshAsync);

app.MapReverseProxy();
app.Run();
