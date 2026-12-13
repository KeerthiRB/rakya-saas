using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace fintal_api.Controllers
{
    [ApiController]
    [Route("api")]
    public class SaasRbacController : ControllerBase
    {
        private readonly ISaasLicenseRbacService _saasService;

        public SaasRbacController(ISaasLicenseRbacService saasService)
        {
            _saasService = saasService;
        }

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet("saas/packages")]
        public async Task<IActionResult> GetPackages()
            => Ok(await _saasService.GetPackagesAsync());

        [HttpGet("saas/license")]
        public async Task<IActionResult> GetLicense([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _saasService.GetTenantLicenseAsync(ResolveHospitalId(hospitalId)));

        [HttpPut("saas/license/package")]
        public async Task<IActionResult> UpdatePackage(
            [FromBody] UpdateTenantPackageRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "change SaaS Subscription & License Pack", 57, 67);
            return Ok(await _saasService.UpdateTenantPackageAsync(hId, request));
        }

        [HttpGet("saas/license/audit")]
        public async Task<IActionResult> GetLicenseAudit(
            [FromQuery] int limit = 30,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _saasService.GetLicenseAuditAsync(ResolveHospitalId(hospitalId), limit));

        [HttpGet("rbac/functionalities")]
        public async Task<IActionResult> GetFunctionalities([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _saasService.GetFunctionalitiesAsync(ResolveHospitalId(hospitalId)));

        [HttpGet("rbac/roles")]
        public async Task<IActionResult> GetRoles([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _saasService.GetRolesAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("rbac/roles")]
        public async Task<IActionResult> SaveRole(
            [FromBody] SaveRoleRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "edit User Levels & Role Permissions", 67);
            return Ok(await _saasService.SaveRoleAsync(hId, request));
        }

        [HttpGet("rbac/users")]
        public async Task<IActionResult> GetUsers([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _saasService.GetUsersAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("rbac/users")]
        public async Task<IActionResult> SaveUser(
            [FromBody] SaveUserAccountRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "create or edit Hospital Staff User Accounts", 22);
            return Ok(await _saasService.SaveUserAsync(hId, request));
        }

        [HttpPost("rbac/change-password")]
        public async Task<IActionResult> ChangePassword(
            [FromBody] ChangePasswordRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "change login password", 66);
            var ok = await _saasService.ChangePasswordAsync(hId, request);
            if (!ok) return BadRequest(new { message = "Current password is incorrect." });
            return Ok(new { success = true, message = "Password updated successfully." });
        }

        [HttpPost("rbac/login")]
        public async Task<IActionResult> Login(
            [FromBody] LoginRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var res = await _saasService.LoginAsync(ResolveHospitalId(hospitalId), request);
            if (!res.Success) return Unauthorized(res);
            return Ok(res);
        }
    }
}
