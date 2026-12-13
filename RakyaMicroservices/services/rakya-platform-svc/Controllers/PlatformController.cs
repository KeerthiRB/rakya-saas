using Microsoft.AspNetCore.Mvc;
using RakyaPlatform.Api.Models;
using RakyaPlatform.Api.Services;

namespace RakyaPlatform.Api.Controllers
{
    [ApiController]
    [Route("api")]
    public class PlatformController : ControllerBase
    {
        private readonly PlatformDomainService _svc;
        public PlatformController(PlatformDomainService svc) => _svc = svc;

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet("tenants")]
        public async Task<IActionResult> GetTenants() => Ok(await _svc.GetTenantsAsync());

        [HttpGet("tenants/current")]
        public async Task<IActionResult> GetCurrentTenant([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var t = await _svc.GetTenantAsync(ResolveHospitalId(hospitalId));
            return t == null ? NotFound() : Ok(t);
        }

        [HttpPut("tenants/current")]
        public async Task<IActionResult> UpdateCurrentTenant([FromBody] TenantDto req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "update Hospital Branding & Settings", 57, 58, 70);
            return Ok(await _svc.UpdateTenantAsync(hId, req));
        }

        [HttpGet("saas/packages")]
        public async Task<IActionResult> GetPackages() => Ok(await _svc.GetPackagesAsync());

        [HttpGet("saas/license")]
        public async Task<IActionResult> GetLicense([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1) =>
            Ok(await _svc.GetTenantLicenseAsync(ResolveHospitalId(hospitalId)));

        [HttpPut("saas/license/package")]
        public async Task<IActionResult> UpdatePackage([FromBody] UpdateTenantPackageRequest req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "change SaaS Subscription & License Pack", 57, 67);
            return Ok(await _svc.UpdateTenantPackageAsync(hId, req));
        }

        [HttpGet("saas/license/audit")]
        public async Task<IActionResult> GetLicenseAudit([FromQuery] int limit = 30, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1) =>
            Ok(await _svc.GetLicenseAuditAsync(ResolveHospitalId(hospitalId), limit));

        [HttpGet("rbac/functionalities")]
        public async Task<IActionResult> GetFunctionalities([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1) =>
            Ok(await _svc.GetFunctionalitiesAsync(ResolveHospitalId(hospitalId)));

        [HttpGet("rbac/roles")]
        public async Task<IActionResult> GetRoles([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1) =>
            Ok(await _svc.GetRolesAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("rbac/roles")]
        public async Task<IActionResult> SaveRole([FromBody] SaveRoleRequest req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "edit User Levels & Role Permissions", 67);
            return Ok(await _svc.SaveRoleAsync(hId, req));
        }

        [HttpGet("rbac/users")]
        public async Task<IActionResult> GetUsers([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1) =>
            Ok(await _svc.GetUsersAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("rbac/users")]
        public async Task<IActionResult> SaveUser([FromBody] SaveUserAccountRequest req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Hospital Staff Accounts", 22);
            return Ok(await _svc.SaveUserAsync(hId, req));
        }

        [HttpPost("rbac/change-password")]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "change password", 66);
            var ok = await _svc.ChangePasswordAsync(hId, req);
            return ok ? Ok(new { success = true, message = "Password updated." }) : BadRequest(new { message = "Current password is incorrect." });
        }

        [HttpPost("rbac/login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var res = await _svc.LoginAsync(ResolveHospitalId(hospitalId), req);
            return res.Success ? Ok(res) : Unauthorized(res);
        }
    }
}
