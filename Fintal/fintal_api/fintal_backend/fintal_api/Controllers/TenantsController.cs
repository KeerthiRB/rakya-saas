using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace fintal_api.Controllers
{
    [ApiController]
    [Route("api/tenants")]
    public class TenantsController : ControllerBase
    {
        private readonly ITenantCatalogService _catalogService;
        private readonly ISaasLicenseRbacService _saasService;

        public TenantsController(ITenantCatalogService catalogService, ISaasLicenseRbacService saasService)
        {
            _catalogService = catalogService;
            _saasService = saasService;
        }

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet]
        public async Task<IActionResult> GetTenants()
        {
            var tenants = await _catalogService.GetTenantsAsync();
            return Ok(tenants);
        }

        [HttpGet("current")]
        public async Task<IActionResult> GetCurrentTenant([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var tenant = await _catalogService.GetTenantSettingsAsync(ResolveHospitalId(hospitalId));
            if (tenant == null) return NotFound();
            return Ok(tenant);
        }

        [HttpPut("current")]
        public async Task<IActionResult> UpdateCurrentTenant(
            [FromBody] TenantDto request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "update Hospital Information & Branding settings", 57, 58, 70);
            var updated = await _catalogService.UpdateTenantSettingsAsync(hId, request);
            return Ok(updated);
        }

        [HttpGet("geo/states")]
        public async Task<IActionResult> GetStates()
        {
            return Ok(await _catalogService.GetStatesAsync());
        }

        [HttpGet("geo/districts/{stateId:int}")]
        public async Task<IActionResult> GetDistricts(int stateId)
        {
            return Ok(await _catalogService.GetDistrictsAsync(stateId));
        }

        [HttpGet("geo/taluks/{districtId:int}")]
        public async Task<IActionResult> GetTaluks(int districtId)
        {
            return Ok(await _catalogService.GetTaluksAsync(districtId));
        }

        [HttpGet("patient-groups")]
        public async Task<IActionResult> GetPatientGroups([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            return Ok(await _catalogService.GetPatientGroupsAsync(ResolveHospitalId(hospitalId)));
        }

        [HttpGet("ref-doctors")]
        public async Task<IActionResult> GetRefDoctors([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            return Ok(await _catalogService.GetReferringDoctorsAsync(ResolveHospitalId(hospitalId)));
        }

        [HttpPost("ref-doctors")]
        public async Task<IActionResult> CreateRefDoctor(
            [FromBody] RefDoctorDto request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "add Referring Doctors", 13, 6, 7, 9, 71);
            var created = await _catalogService.CreateReferringDoctorAsync(hId, request);
            return Ok(created);
        }

        [HttpGet("doctors")]
        public async Task<IActionResult> GetDoctors(
            [FromQuery] bool includeInactive = false,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            return Ok(await _catalogService.GetDoctorsAsync(ResolveHospitalId(hospitalId), includeInactive));
        }

        [HttpPost("doctors")]
        public async Task<IActionResult> SaveDoctorConsultation(
            [FromBody] SaveDoctorConsultationRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Doctors & Consultation Fees", 13, 19);
            var saved = await _catalogService.SaveDoctorConsultationAsync(hId, request);
            return Ok(saved);
        }

        [HttpGet("departments")]
        public async Task<IActionResult> GetDepartments(
            [FromQuery] int? dcId = null,
            [FromQuery] bool includeAll = false,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            return Ok(await _catalogService.GetDepartmentsAsync(ResolveHospitalId(hospitalId), dcId, includeAll));
        }

        [HttpPost("departments")]
        public async Task<IActionResult> SaveDepartment(
            [FromBody] SaveDepartmentRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Hospital Departments", 15);
            var saved = await _catalogService.SaveDepartmentAsync(hId, request);
            return Ok(saved);
        }

        [HttpGet("services")]
        public async Task<IActionResult> GetServices(
            [FromQuery] int? dcId = null,
            [FromQuery] int? departmentId = null,
            [FromQuery] string? search = null,
            [FromQuery] bool includeInactive = false,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            return Ok(await _catalogService.GetServicesAsync(ResolveHospitalId(hospitalId), dcId, departmentId, search, includeInactive));
        }

        [HttpPost("services")]
        public async Task<IActionResult> SaveService(
            [FromBody] SaveServiceRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Clinical Services & Tariffs", 19);
            var saved = await _catalogService.SaveServiceAsync(hId, request);
            return Ok(saved);
        }

        [HttpGet("services/audit-logs")]
        public async Task<IActionResult> GetServiceAuditLogs(
            [FromQuery] int limit = 50,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            return Ok(await _catalogService.GetServiceAuditLogsAsync(ResolveHospitalId(hospitalId), limit));
        }
    }
}
