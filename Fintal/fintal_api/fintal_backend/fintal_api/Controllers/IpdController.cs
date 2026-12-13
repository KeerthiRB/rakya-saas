using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace fintal_api.Controllers
{
    [ApiController]
    [Route("api/ipd")]
    public class IpdController : ControllerBase
    {
        private readonly IIpdService _ipdService;
        private readonly ISaasLicenseRbacService _saasService;

        public IpdController(IIpdService ipdService, ISaasLicenseRbacService saasService)
        {
            _ipdService = ipdService;
            _saasService = saasService;
        }

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        [HttpGet("facility")]
        public async Task<IActionResult> GetFacility([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _ipdService.GetFacilityHierarchyAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("buildings")]
        public async Task<IActionResult> SaveBuilding([FromBody] SaveBuildingRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Hospital Buildings & Rooms", 64);
            return Ok(await _ipdService.SaveBuildingAsync(hId, request));
        }

        [HttpPost("floors")]
        public async Task<IActionResult> SaveFloor([FromBody] SaveFloorRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Hospital Floors & Rooms", 64);
            return Ok(await _ipdService.SaveFloorAsync(hId, request));
        }

        [HttpPost("wards")]
        public async Task<IActionResult> SaveWard([FromBody] SaveWardRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Hospital Wards & Rooms", 64);
            return Ok(await _ipdService.SaveWardAsync(hId, request));
        }

        [HttpPost("rooms")]
        public async Task<IActionResult> SaveRoom([FromBody] SaveRoomRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Hospital Rooms & Beds", 64);
            return Ok(await _ipdService.SaveRoomAsync(hId, request));
        }

        [HttpGet("admissions")]
        public async Task<IActionResult> GetAdmissions(
            [FromQuery] string status = "a",
            [FromQuery] string? search = null,
            [FromQuery] int limit = 100,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _ipdService.GetAdmissionsAsync(ResolveHospitalId(hospitalId), status, search, limit));

        [HttpGet("admissions/{ipdRegNo:int}")]
        public async Task<IActionResult> GetAdmission(int ipdRegNo, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var adm = await _ipdService.GetAdmissionDetailAsync(ResolveHospitalId(hospitalId), ipdRegNo);
            return adm == null ? NotFound() : Ok(adm);
        }

        [HttpPost("admit")]
        public async Task<IActionResult> Admit([FromBody] AdmitIpdRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "admit IPD patients", 1);
            return Ok(await _ipdService.AdmitPatientAsync(hId, request));
        }

        [HttpPost("transfer")]
        public async Task<IActionResult> Transfer([FromBody] TransferWardRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "transfer IPD wards / beds", 2);
            return Ok(await _ipdService.TransferWardAsync(hId, request));
        }

        [HttpPost("advance")]
        public async Task<IActionResult> CollectAdvance([FromBody] CollectIpdAdvanceRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "collect IPD advances", 3);
            return Ok(await _ipdService.CollectAdvanceAsync(hId, request));
        }

        [HttpGet("admissions/{ipdRegNo:int}/advances")]
        public async Task<IActionResult> GetAdvances(int ipdRegNo, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _ipdService.GetAdvancesAsync(ResolveHospitalId(hospitalId), ipdRegNo));

        [HttpPost("credit-investigation")]
        public async Task<IActionResult> CreateCreditInvestigation([FromBody] CreateIpdCreditInvestigationRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "create IPD Credit Investigation orders", 10);
            return Ok(await _ipdService.CreateCreditInvestigationAsync(hId, request));
        }

        [HttpGet("admissions/{ipdRegNo:int}/credit-investigations")]
        public async Task<IActionResult> GetCreditInvestigations(int ipdRegNo, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _ipdService.GetCreditInvestigationsAsync(ResolveHospitalId(hospitalId), ipdRegNo));

        [HttpGet("admissions/{ipdRegNo:int}/discharge-preview")]
        public async Task<IActionResult> GetDischargePreview(
            int ipdRegNo,
            [FromQuery] DateTime? proposedDod = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _ipdService.GetDischargePreviewAsync(ResolveHospitalId(hospitalId), ipdRegNo, proposedDod));

        [HttpPost("discharge")]
        public async Task<IActionResult> FinalizeDischarge([FromBody] FinalizeIpdDischargeRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "finalize IPD discharge & billing", 8);
            return Ok(await _ipdService.FinalizeDischargeAsync(hId, request));
        }

        [HttpPost("diagnosis")]
        public async Task<IActionResult> UpdateDiagnosis([FromBody] UpdateIpdDiagnosisRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "update IPD diagnosis", 54);
            return Ok(new { success = await _ipdService.UpdateDiagnosisAsync(hId, request) });
        }
    }
}
