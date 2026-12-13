using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace fintal_api.Controllers
{
    [ApiController]
    [Route("api")]
    public class RegistryMastersController : ControllerBase
    {
        private readonly IRegistryAndMinorMastersService _service;
        private readonly ISaasLicenseRbacService _saasService;

        public RegistryMastersController(IRegistryAndMinorMastersService service, ISaasLicenseRbacService saasService)
        {
            _service = service;
            _saasService = saasService;
        }

        private long GetHospitalId()
        {
            if (Request.Headers.TryGetValue("X-Hospital-Id", out var val) && long.TryParse(val, out var id) && id > 0)
                return id;
            return 1;
        }

        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        // --- RECEIPT REGISTERS & PER-REGISTER TITLES ---
        [HttpGet("registries/receipt-registers")]
        public async Task<IActionResult> GetReceiptRegisters()
            => Ok(await _service.GetReceiptRegistersAsync(GetHospitalId()));

        [HttpPost("registries/receipt-registers")]
        public async Task<IActionResult> SaveReceiptRegister([FromBody] SaveReceiptRegisterRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Receipt Registers", 16);
            return Ok(await _service.SaveReceiptRegisterAsync(hId, request));
        }

        [HttpGet("registries/register-departments")]
        public async Task<IActionResult> GetRegisterDepartments([FromQuery] int? rrId = null)
            => Ok(await _service.GetRegisterDepartmentsAsync(GetHospitalId(), rrId));

        [HttpPost("registries/register-departments")]
        public async Task<IActionResult> SaveRegisterDepartment([FromBody] SaveRegisterDepartmentRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "map Departments to Receipt Registers", 17);
            return Ok(await _service.SaveRegisterDepartmentAsync(hId, request));
        }

        [HttpDelete("registries/register-departments")]
        public async Task<IActionResult> DeleteRegisterDepartment([FromQuery] int dcId, [FromQuery] int departmentId, [FromQuery] string staffId = "%")
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "modify Receipt Register mappings", 17);
            return Ok(new { deleted = await _service.DeleteRegisterDepartmentAsync(hId, dcId, departmentId, staffId) });
        }

        [HttpGet("registries/receipt-titles")]
        public async Task<IActionResult> GetReceiptTitles()
            => Ok(await _service.GetReceiptTitlesAsync(GetHospitalId()));

        [HttpPost("registries/receipt-titles")]
        public async Task<IActionResult> SaveReceiptTitle([FromBody] ReceiptTitleDto request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "edit Per-Register Receipt Letterheads", 58);
            return Ok(await _service.SaveReceiptTitleAsync(hId, request));
        }

        // --- OPD REGISTERS ---
        [HttpGet("registries/opd-registers")]
        public async Task<IActionResult> GetOpdRegisters()
            => Ok(await _service.GetOpdRegistersAsync(GetHospitalId()));

        [HttpPost("registries/opd-registers")]
        public async Task<IActionResult> SaveOpdRegister([FromBody] SaveOpdRegisterRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage OPD Case Registers", 74);
            return Ok(await _service.SaveOpdRegisterAsync(hId, request));
        }

        [HttpGet("registries/opd-register-departments")]
        public async Task<IActionResult> GetOpdRegisterDepartments()
            => Ok(await _service.GetOpdRegisterDepartmentsAsync(GetHospitalId()));

        [HttpPost("registries/opd-register-departments")]
        public async Task<IActionResult> SaveOpdRegisterDepartment([FromBody] SaveOpdRegisterDeptRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "map Consultation Departments to OPD Registers", 75);
            return Ok(await _service.SaveOpdRegisterDepartmentAsync(hId, request));
        }

        // --- HOSPITAL vs DOCTOR ACCOUNT SPLITS & ACCOUNT SHARE REPORTS ---
        [HttpGet("accounts-share/account-departments")]
        public async Task<IActionResult> GetAccountDepartments()
            => Ok(await _service.GetAccountDepartmentsAsync(GetHospitalId()));

        [HttpPost("accounts-share/account-departments")]
        public async Task<IActionResult> SaveAccountDepartment([FromBody] SaveAccountDepartmentRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "map Departments to Financial Accounts", 18, 14);
            return Ok(await _service.SaveAccountDepartmentAsync(hId, request));
        }

        [HttpGet("accounts-share/staff-default-splits")]
        public async Task<IActionResult> GetStaffDefaultSplits()
            => Ok(await _service.GetStaffDefaultSplitsAsync(GetHospitalId()));

        [HttpPost("accounts-share/staff-default-splits")]
        public async Task<IActionResult> SaveStaffDefaultSplit([FromBody] SaveStaffDefaultSplitRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "configure Hospital vs. Doctor Revenue Splits", 14, 18);
            return Ok(await _service.SaveStaffDefaultSplitAsync(hId, request));
        }

        [HttpGet("accounts-share/report-headers")]
        public async Task<IActionResult> GetAccountWiseReportHeaders()
            => Ok(await _service.GetAccountWiseReportHeadersAsync(GetHospitalId()));

        [HttpPost("accounts-share/report-headers")]
        public async Task<IActionResult> SaveAccountWiseReportHeader([FromBody] AccountWiseReportHeaderDto request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "configure Account-Wise Report Letterheads", 73);
            return Ok(await _service.SaveAccountWiseReportHeaderAsync(hId, request));
        }

        [HttpGet("accounts-share/report")]
        public async Task<IActionResult> GetAccountShareReport(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] int? accountId = null,
            [FromQuery] string? staffId = null,
            [FromQuery] int? dcId = null)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view Hospital vs. Doctor Account Share Statement", 39, 40);
            return Ok(await _service.GetAccountShareReportAsync(hId, fromDate, toDate, accountId, staffId, dcId));
        }

        // --- MINOR OPERATIONS, CANCELLABLE POLICY, FIN YEAR & MASTERS ---
        [HttpGet("minor-masters/cancellable-receipts")]
        public async Task<IActionResult> GetCancellableReceiptPolicies()
            => Ok(await _service.GetCancellableReceiptPoliciesAsync(GetHospitalId()));

        [HttpPost("minor-masters/cancellable-receipts")]
        public async Task<IActionResult> SaveCancellableReceiptPolicy([FromBody] SaveCancellableReceiptRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "configure Cancellable Receipt Categories", 60, 79);
            return Ok(await _service.SaveCancellableReceiptPolicyAsync(hId, request));
        }

        [HttpPut("minor-masters/financial-year")]
        public async Task<IActionResult> SaveFinancialYearAndAutoPrint([FromBody] FinancialYearSettingsRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "update Financial Year & Auto-Print settings", 57, 60);
            return Ok(await _service.SaveFinancialYearAndAutoPrintAsync(hId, request));
        }

        [HttpPost("minor-masters/reset-ipd-patient-no")]
        public async Task<IActionResult> ResetIpdPatientNo([FromBody] ResetIpdPatientNoRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "reset annual building IPD Patient Numbers", 57, 60);
            return Ok(await _service.ResetIpdPatientNoAsync(hId, request));
        }

        [HttpGet("minor-masters/job-categories")]
        public async Task<IActionResult> GetJobCategories()
            => Ok(await _service.GetJobCategoriesAsync(GetHospitalId()));

        [HttpPost("minor-masters/job-categories")]
        public async Task<IActionResult> SaveJobCategory([FromBody] JobCategoryDto request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Staff Job Categories", 11);
            return Ok(await _service.SaveJobCategoryAsync(hId, request));
        }

        [HttpGet("minor-masters/staff-qualifications")]
        public async Task<IActionResult> GetStaffQualifications()
            => Ok(await _service.GetStaffQualificationsAsync(GetHospitalId()));

        [HttpPost("minor-masters/staff-qualifications")]
        public async Task<IActionResult> SaveStaffQualification([FromBody] StaffQualificationDto request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Staff Qualifications", 12);
            return Ok(await _service.SaveStaffQualificationAsync(hId, request));
        }

        [HttpGet("minor-masters/patient-occupations")]
        public async Task<IActionResult> GetPatientOccupations()
            => Ok(await _service.GetPatientOccupationsAsync(GetHospitalId()));

        [HttpPost("minor-masters/patient-occupations")]
        public async Task<IActionResult> SavePatientOccupation([FromBody] PatientOccupationDto request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Patient Occupations", 63);
            return Ok(await _service.SavePatientOccupationAsync(hId, request));
        }

        [HttpGet("minor-masters/patient-balances")]
        public async Task<IActionResult> GetPatientBalances([FromQuery] string? status = null, [FromQuery] string? search = null)
            => Ok(await _service.GetPatientBalancesAsync(GetHospitalId(), status, search));

        [HttpPost("minor-masters/patient-balances")]
        public async Task<IActionResult> SavePatientBalance([FromBody] SavePatientBalanceRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "post manual Patient Balances", 55, 8);
            return Ok(await _service.SavePatientBalanceAsync(hId, request));
        }

        [HttpGet("minor-masters/staff-visits")]
        public async Task<IActionResult> GetStaffVisits([FromQuery] int? ipdRegistrationNo = null)
            => Ok(await _service.GetStaffVisitsAsync(GetHospitalId(), ipdRegistrationNo));

        [HttpPost("minor-masters/staff-visits")]
        public async Task<IActionResult> SaveStaffVisit([FromBody] SaveStaffVisitRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "log IPD Consultant Visits", 1, 8, 54);
            return Ok(await _service.SaveStaffVisitAsync(hId, request));
        }

        [HttpPost("minor-masters/geo")]
        public async Task<IActionResult> AddGeoLocation([FromBody] AddGeoLocationRequest request)
        {
            var hId = GetHospitalId();
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "add Geographic Locations", 61);
            return Ok(await _service.AddGeoLocationAsync(request));
        }
    }
}
