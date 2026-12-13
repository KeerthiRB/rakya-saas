using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace fintal_api.Controllers
{
    [ApiController]
    [Route("api/patients")]
    public class PatientsController : ControllerBase
    {
        private readonly IPatientRegistrationService _patientService;
        private readonly ISaasLicenseRbacService _saasService;

        public PatientsController(IPatientRegistrationService patientService, ISaasLicenseRbacService saasService)
        {
            _patientService = patientService;
            _saasService = saasService;
        }

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet("search")]
        public async Task<IActionResult> SearchPatients(
            [FromQuery] string? q = null,
            [FromQuery] int limit = 25,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var results = await _patientService.SearchPatientsAsync(ResolveHospitalId(hospitalId), q, limit);
            return Ok(results);
        }

        [HttpGet("{hospitalPid}")]
        public async Task<IActionResult> GetPatientByPid(
            string hospitalPid,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var patient = await _patientService.GetPatientByHospitalPidAsync(ResolveHospitalId(hospitalId), hospitalPid);
            if (patient == null) return NotFound(new { message = $"Patient '{hospitalPid}' not found for Hospital #{hospitalId}." });
            return Ok(patient);
        }

        [HttpPost("register")]
        public async Task<IActionResult> RegisterOrUpdatePatient(
            [FromBody] RegisterPatientRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            if (string.IsNullOrWhiteSpace(request.FirstName))
            {
                return BadRequest(new { message = "Patient First Name is required." });
            }

            var hId = ResolveHospitalId(hospitalId);
            if (!string.IsNullOrWhiteSpace(request.ExistingHospitalPID))
                await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "update patient demographics", 72);
            else
                await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "register new patients", 71);

            var registered = await _patientService.RegisterOrUpdatePatientAsync(hId, request);
            return Ok(registered);
        }
    }
}
