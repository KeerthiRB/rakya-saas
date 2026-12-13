using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace fintal_api.Controllers
{
    [ApiController]
    [Route("api/reports")]
    public class ReportsController : ControllerBase
    {
        private readonly IReportsService _reportsService;
        private readonly ISaasLicenseRbacService _saasService;

        public ReportsController(IReportsService reportsService, ISaasLicenseRbacService saasService)
        {
            _reportsService = reportsService;
            _saasService = saasService;
        }

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet("daily-summary")]
        public async Task<IActionResult> GetDailySummary(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view Daily Summary & Collection Summary Report", 26, 28);
            return Ok(await _reportsService.GetDailySummaryAsync(hId, fromDate, toDate));
        }

        [HttpGet("operator-collection")]
        public async Task<IActionResult> GetOperatorCollection(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] string? cashier = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            var opUser = GetOperatorUser();
            await _saasService.EnsureRolePermissionAsync(hId, opUser, "view Operator Collection Report", 29, 30);

            // Legacy FuncID=68: if operator lacks #68, strictly restrict to their own cashier username!
            if (!string.IsNullOrWhiteSpace(opUser))
            {
                var account = await _saasService.GetOperatorAccountAsync(hId, opUser);
                if (account != null && !account.FunctionalityIds.Contains(68))
                {
                    cashier = account.Username;
                }
            }

            return Ok(await _reportsService.GetOperatorCollectionAsync(hId, fromDate, toDate, cashier));
        }

        [HttpGet("service-wise")]
        public async Task<IActionResult> GetServiceWise(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] int? dcId = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            var opUser = GetOperatorUser();
            await _saasService.EnsureRolePermissionAsync(hId, opUser, "view Service-Wise Revenue Report", 45, 46, 47, 53);

            // Legacy role-scoped category restriction: e.g. Lab Operator ONLY has #46 (Investigation) -> force dcId=3!
            if (!string.IsNullOrWhiteSpace(opUser))
            {
                var account = await _saasService.GetOperatorAccountAsync(hId, opUser);
                if (account != null && !account.FunctionalityIds.Contains(53))
                {
                    bool allowOpd = account.FunctionalityIds.Contains(45);
                    bool allowInv = account.FunctionalityIds.Contains(46);
                    bool allowIpd = account.FunctionalityIds.Contains(47);
                    if (allowInv && !allowOpd && !allowIpd) dcId = 3;
                    else if (allowOpd && !allowInv && !allowIpd) dcId = 2;
                    else if (allowIpd && !allowOpd && !allowInv) dcId = 4;
                }
            }

            return Ok(await _reportsService.GetServiceWiseReportAsync(hId, fromDate, toDate, dcId));
        }

        [HttpGet("concessions")]
        public async Task<IActionResult> GetConcessions(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view Concession Details Report", 33);
            return Ok(await _reportsService.GetConcessionReportAsync(hId, fromDate, toDate));
        }

        [HttpGet("ipd-analytics")]
        public async Task<IActionResult> GetIpdAnalytics([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view IPD Admission, Occupancy & Advance Analytics", 31, 34, 35, 36);
            return Ok(await _reportsService.GetIpdAnalyticsAsync(hId));
        }

        [HttpGet("doctor-reference")]
        public async Task<IActionResult> GetDoctorReference(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view Referring Doctor & Consultant Reference Report", 48, 77);
            return Ok(await _reportsService.GetDoctorReferenceReportAsync(hId, fromDate, toDate));
        }

        [HttpGet("census")]
        public async Task<IActionResult> GetCensus(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view Hospital & Staff Census Report", 37, 38);
            return Ok(await _reportsService.GetCensusReportAsync(hId, fromDate, toDate));
        }

        [HttpGet("audit-spy")]
        public async Task<IActionResult> GetAuditSpy(
            [FromQuery] int limit = 80,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view Audit Spy & Cancelled Receipts Trail", 25, 40, 67);
            return Ok(await _reportsService.GetAuditSpyReportAsync(hId, limit));
        }
    }
}
