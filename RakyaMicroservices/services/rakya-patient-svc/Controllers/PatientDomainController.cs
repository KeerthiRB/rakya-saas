using Microsoft.AspNetCore.Mvc;
using RakyaPatient.Api.Models;
using RakyaPatient.Api.Services;

namespace RakyaPatient.Api.Controllers
{
    [ApiController]
    [Route("api")]
    public class PatientDomainController : ControllerBase
    {
        private readonly PatientDomainService _svc;
        public PatientDomainController(PatientDomainService svc) => _svc = svc;

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet("patients/search")]
        public async Task<IActionResult> Search([FromQuery] string? q = null, [FromQuery] int limit = 25, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1) =>
            Ok(await _svc.SearchPatientsAsync(ResolveHospitalId(hospitalId), q, limit));

        [HttpGet("patients/by-abha")]
        public async Task<IActionResult> GetByAbha([FromQuery] string abha = "", [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var p = await _svc.GetPatientByAbhaAsync(ResolveHospitalId(hospitalId), abha);
            return p == null ? NotFound(new { duplicateFound = false }) : Ok(p);
        }

        [HttpPut("patients/{hospitalPid}/abdm-consent")]
        public async Task<IActionResult> UpdateAbdmConsent(string hospitalPid, [FromBody] UpdatePatientAbdmConsentRequest req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            var updated = await _svc.UpdateAbdmShareConsentAsync(hId, hospitalPid, req.AbdmShareConsentOptIn, req.UpdatedBy ?? GetOperatorUser());
            return updated == null ? NotFound(new { message = $"Patient '{hospitalPid}' not found." }) : Ok(updated);
        }

        [HttpGet("patients/{hospitalPid}")]
        public async Task<IActionResult> GetByPid(string hospitalPid, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var p = await _svc.GetPatientByPidAsync(ResolveHospitalId(hospitalId), hospitalPid);
            return p == null ? NotFound(new { message = $"Patient '{hospitalPid}' not found." }) : Ok(p);
        }

        [HttpPost("patients/register")]
        public async Task<IActionResult> Register([FromBody] RegisterPatientRequest req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            if (string.IsNullOrWhiteSpace(req.FirstName)) return BadRequest(new { message = "Patient First Name is required." });
            var hId = ResolveHospitalId(hospitalId);
            if (!string.IsNullOrWhiteSpace(req.ExistingHospitalPID))
                await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "update patient demographics", 72);
            else
                await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "register new patients", 71);
            return Ok(await _svc.RegisterOrUpdatePatientAsync(hId, req));
        }

        [HttpGet("tenants/geo/states")]
        public async Task<IActionResult> GetStates() => Ok(await _svc.GetStatesAsync());

        [HttpGet("tenants/geo/districts/{stateId:int}")]
        public async Task<IActionResult> GetDistricts(int stateId) => Ok(await _svc.GetDistrictsAsync(stateId));

        [HttpGet("tenants/geo/taluks/{districtId:int}")]
        public async Task<IActionResult> GetTaluks(int districtId) => Ok(await _svc.GetTaluksAsync(districtId));

        [HttpGet("vitals/births")]
        public async Task<IActionResult> GetBirths([FromQuery] string? search = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1) =>
            Ok(await _svc.GetBirthsAsync(ResolveHospitalId(hospitalId), search));

        [HttpPost("vitals/births")]
        public async Task<IActionResult> SaveBirth([FromBody] BirthRegisterDto req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "record Birth Register entries", 4);
            return Ok(await _svc.SaveBirthAsync(hId, req));
        }

        [HttpGet("vitals/deaths")]
        public async Task<IActionResult> GetDeaths([FromQuery] string? search = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1) =>
            Ok(await _svc.GetDeathsAsync(ResolveHospitalId(hospitalId), search));

        [HttpPost("vitals/deaths")]
        public async Task<IActionResult> SaveDeath([FromBody] DeathRegisterDto req, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _svc.EnsureRolePermissionAsync(hId, GetOperatorUser(), "record Death Register entries", 5);
            return Ok(await _svc.SaveDeathAsync(hId, req));
        }
    }
}
