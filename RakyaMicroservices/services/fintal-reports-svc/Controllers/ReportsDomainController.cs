using FintalReports.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace FintalReports.Api.Controllers
{
    [ApiController]
    [Route("api/reports")]
    public class ReportsDomainController : ControllerBase
    {
        private readonly ReportsDomainService _svc;
        public ReportsDomainController(ReportsDomainService svc) => _svc = svc;

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet("daily-summary")]
        public async Task<IActionResult> DailySummary([FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRoleAsync(hId, GetOperatorUser(), "view Daily Summary & Collection Summary Report", 26, 28);
            return Ok(await _svc.GetDailySummaryAsync(hId, fromDate, toDate));
        }

        [HttpGet("operator-collection")]
        public async Task<IActionResult> OperatorCollection([FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromQuery] string? cashier = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            var ctx = await _svc.EnsureRoleAsync(hId, GetOperatorUser(), "view Operator Collection Report", 29, 30);
            if (ctx != null && !ctx.FunctionalityIds.Contains(68)) cashier = ctx.Username; // Legacy Func #68!
            return Ok(await _svc.GetOperatorCollectionAsync(hId, fromDate, toDate, cashier));
        }

        [HttpGet("service-wise")]
        public async Task<IActionResult> ServiceWise([FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromQuery] int? dcId = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            var ctx = await _svc.EnsureRoleAsync(hId, GetOperatorUser(), "view Service-Wise Revenue Report", 45, 46, 47, 53);
            if (ctx != null && !ctx.FunctionalityIds.Contains(53))
            {
                bool opd = ctx.FunctionalityIds.Contains(45), inv = ctx.FunctionalityIds.Contains(46), ipd = ctx.FunctionalityIds.Contains(47);
                if (inv && !opd && !ipd) dcId = 3;
                else if (opd && !inv && !ipd) dcId = 2;
                else if (ipd && !opd && !inv) dcId = 4;
            }
            return Ok(await _svc.GetServiceWiseAsync(hId, fromDate, toDate, dcId));
        }

        [HttpGet("concessions")]
        public async Task<IActionResult> Concessions([FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRoleAsync(hId, GetOperatorUser(), "view Concession Details Report", 33);
            return Ok(await _svc.GetConcessionsAsync(hId, fromDate, toDate));
        }

        [HttpGet("ipd-analytics")]
        public async Task<IActionResult> IpdAnalytics([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRoleAsync(hId, GetOperatorUser(), "view IPD Occupancy & Advance Analytics", 31, 34, 35, 36);
            return Ok(await _svc.GetIpdAnalyticsAsync(hId));
        }

        [HttpGet("doctor-reference")]
        public async Task<IActionResult> DoctorReference([FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRoleAsync(hId, GetOperatorUser(), "view Doctor & Referral MIS Report", 48, 77);
            return Ok(await _svc.GetDoctorReferenceAsync(hId, fromDate, toDate));
        }

        [HttpGet("census")]
        public async Task<IActionResult> Census([FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRoleAsync(hId, GetOperatorUser(), "view Hospital & Staff Census Report", 37, 38);
            return Ok(await _svc.GetCensusAsync(hId, fromDate, toDate));
        }

        [HttpGet("audit-spy")]
        public async Task<IActionResult> AuditSpy([FromQuery] int limit = 80, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRoleAsync(hId, GetOperatorUser(), "view Security Audit / Spy Trail", 25, 40, 67);
            return Ok(await _svc.GetAuditSpyAsync(hId, limit));
        }

        [HttpGet("scheme-summary")]
        public async Task<IActionResult> SchemeSummary([FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            return Ok(await _svc.GetSchemeSummaryAsync(hId, fromDate, toDate));
        }
    }
}
