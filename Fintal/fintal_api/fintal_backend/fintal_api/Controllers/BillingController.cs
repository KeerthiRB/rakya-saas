using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace fintal_api.Controllers
{
    [ApiController]
    [Route("api/billing")]
    public class BillingController : ControllerBase
    {
        private readonly IFintalBillingService _billingService;
        private readonly ISaasLicenseRbacService _saasService;

        public BillingController(IFintalBillingService billingService, ISaasLicenseRbacService saasService)
        {
            _billingService = billingService;
            _saasService = saasService;
        }

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet("consultation-eligibility")]
        public async Task<IActionResult> CheckConsultationEligibility(
            [FromQuery] string hospitalPid,
            [FromQuery] string staffId,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var result = await _billingService.CheckConsultationEligibilityAsync(
                ResolveHospitalId(hospitalId), hospitalPid, staffId);
            return Ok(result);
        }

        [HttpPost("create")]
        public async Task<IActionResult> CreateBill(
            [FromBody] CreateBillRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            if (string.IsNullOrWhiteSpace(request.HospitalPID))
            {
                return BadRequest(new { message = "HospitalPID is required to generate a bill." });
            }

            var hId = ResolveHospitalId(hospitalId);
            var opUser = GetOperatorUser();
            int requiredFunc = request.BillingCategoryId switch
            {
                1 => 6, // Consultation Billing Entry
                2 => 7, // OPD Billing Entry
                3 => 9, // Investigation Billing Entry
                4 => 8, // IPD Billing Entry
                5 => 3, // IPD Advance
                _ => 6
            };
            await _saasService.EnsureRolePermissionAsync(hId, opUser, "create bills in this category", requiredFunc);
            if (request.IsCreditBill)
            {
                await _saasService.EnsureRolePermissionAsync(hId, opUser, "issue Credit / Non-Cash bills", 78);
            }

            var receipt = await _billingService.CreateBillAsync(hId, request);
            return Ok(receipt);
        }

        [HttpGet("receipt/{intRecptNo:int}")]
        public async Task<IActionResult> GetReceipt(
            int intRecptNo,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var receipt = await _billingService.GetBillReceiptAsync(ResolveHospitalId(hospitalId), intRecptNo);
            if (receipt == null) return NotFound();
            return Ok(receipt);
        }

        [HttpGet("list")]
        public async Task<IActionResult> GetBillsList(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] int? dcId = null,
            [FromQuery] string? paymentMode = null,
            [FromQuery] string? search = null,
            [FromQuery] int limit = 100,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var list = await _billingService.GetBillsListAsync(
                ResolveHospitalId(hospitalId), fromDate, toDate, dcId, paymentMode, search, limit);
            return Ok(list);
        }

        [HttpPost("cancel/{intRecptNo:int}")]
        public async Task<IActionResult> CancelBill(
            int intRecptNo,
            [FromBody] CancelBillRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "cancel hospital receipts", 79);

            var canceled = await _billingService.CancelBillAsync(hId, intRecptNo, request);
            if (!canceled) return NotFound();
            return Ok(new { success = true, intRecptNo });
        }

        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboard(
            [FromQuery] DateTime? date = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var summary = await _billingService.GetDashboardSummaryAsync(ResolveHospitalId(hospitalId), date);
            return Ok(summary);
        }
    }
}
