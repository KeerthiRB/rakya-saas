using Microsoft.AspNetCore.Mvc;
using RakyaAbdm.Api.Models;
using RakyaAbdm.Api.Services;

namespace RakyaAbdm.Api.Controllers
{
    [ApiController]
    [Route("api/v1/abdm")]
    public class AbdmConfigController : ControllerBase
    {
        private readonly AbdmOrchestratorService _svc;
        private readonly CertInAuditService _audit;

        public AbdmConfigController(AbdmOrchestratorService svc, CertInAuditService audit)
        {
            _svc = svc;
            _audit = audit;
        }

        [HttpGet("config")]
        public async Task<IActionResult> GetConfig() => Ok(await _svc.GetBridgeConfigAsync());

        [HttpPut("config/mode")]
        public async Task<IActionResult> UpdateMode([FromBody] UpdateBridgeModeRequest req) =>
            Ok(await _svc.UpdateBridgeModeAsync(req));

        [HttpGet("facilities")]
        public async Task<IActionResult> GetFacilities() => Ok(await _svc.GetFacilitiesAsync());

        [HttpPost("facilities")]
        public async Task<IActionResult> SaveFacility([FromBody] SaveHfrFacilityRequest req) =>
            Ok(await _svc.SaveFacilityAsync(req));

        [HttpGet("practitioners/{hospitalId:long}")]
        public async Task<IActionResult> GetPractitioners(long hospitalId) =>
            Ok(await _svc.GetPractitionersAsync(hospitalId));

        [HttpPost("practitioners")]
        public async Task<IActionResult> SavePractitioner([FromBody] SaveHprPractitionerRequest req) =>
            Ok(await _svc.SavePractitionerAsync(req));

        [HttpGet("audit-logs")]
        public async Task<IActionResult> GetAuditLogs([FromQuery] long? hospitalId = null, [FromQuery] int limit = 60) =>
            Ok(await _audit.GetLogsAsync(hospitalId, limit));

        [HttpGet("consent-ledger/{hospitalId:long}")]
        public async Task<IActionResult> GetConsentLedger(long hospitalId, [FromQuery] string? pid = null, [FromQuery] string? abha = null) =>
            Ok(await _svc.GetConsentLedgerAsync(hospitalId, pid, abha));

        [HttpPost("consent-ledger/record")]
        public async Task<IActionResult> RecordConsent([FromBody] RecordConsentRequest req) =>
            Ok(await _svc.RecordPatientConsentAsync(req));

        [HttpGet("readiness")]
        public async Task<IActionResult> GetReadiness() => Ok(await _svc.GetReadinessScorecardAsync());
    }

    [ApiController]
    [Route("api/v1/m1")]
    public class Milestone1Controller : ControllerBase
    {
        private readonly AbdmOrchestratorService _svc;
        public Milestone1Controller(AbdmOrchestratorService svc) => _svc = svc;

        [HttpPost("abha/enrol/aadhaar/request-otp")]
        public async Task<IActionResult> RequestAadhaarOtp([FromBody] AadhaarOtpRequest req) =>
            Ok(await _svc.RequestAadhaarOtpAsync(req));

        [HttpPost("abha/enrol/aadhaar/verify-otp")]
        public async Task<IActionResult> VerifyAadhaarOtp([FromBody] AadhaarOtpVerifyRequest req) =>
            Ok(await _svc.VerifyAadhaarOtpAndCreateAbhaAsync(req));

        [HttpPost("abha/verify")]
        public async Task<IActionResult> VerifyAbha([FromBody] AbhaVerifyRequest req) =>
            Ok(await _svc.VerifyExistingAbhaAsync(req));

        [HttpGet("abha/dedup-check")]
        public async Task<IActionResult> CheckAbhaDedup([FromQuery] long hospitalId = 1, [FromQuery] string abha = "") =>
            Ok(await _svc.CheckAbhaDedupAsync(hospitalId, abha));

        [HttpGet("abha/registry/{hospitalId:long}")]
        public async Task<IActionResult> GetAbhaRegistry(long hospitalId) =>
            Ok(await _svc.GetAbhaRegistryAsync(hospitalId));

        [HttpGet("scan-share/qr/{hospitalId:long}")]
        public async Task<IActionResult> GetScanShareQr(long hospitalId) =>
            Ok(await _svc.GetScanShareQrAsync(hospitalId));

        [HttpPost("scan-share/simulate-patient-scan")]
        public async Task<IActionResult> SimulatePatientScan([FromBody] ScanSharePatientPayload payload) =>
            Ok(await _svc.ReceiveScanShareWebhookAsync(payload));

        [HttpGet("scan-share/queue/{hospitalId:long}")]
        public async Task<IActionResult> GetScanShareQueue(long hospitalId) =>
            Ok(await _svc.GetScanShareQueueAsync(hospitalId));

        [HttpPost("scan-share/{tokenId:long}/claim")]
        public async Task<IActionResult> ClaimScanShareToken(long tokenId, [FromBody] ClaimScanShareRequest req) =>
            Ok(await _svc.ClaimScanShareTokenAsync(tokenId, req));
    }

    [ApiController]
    [Route("api/v1/m2")]
    public class Milestone2HipController : ControllerBase
    {
        private readonly AbdmOrchestratorService _svc;
        public Milestone2HipController(AbdmOrchestratorService svc) => _svc = svc;

        [HttpPost("care-contexts/sync-from-fintal/{hospitalId:long}")]
        public async Task<IActionResult> SyncFromFintal(long hospitalId) =>
            Ok(await _svc.SyncCareContextsFromFintalAsync(hospitalId));

        [HttpPost("care-contexts/create-with-pdf")]
        public async Task<IActionResult> CreateWithPdf([FromBody] CreateCareContextWithPdfRequest req) =>
            Ok(await _svc.CreateCareContextWithPdfAsync(req));

        [HttpGet("care-contexts/{hospitalId:long}")]
        public async Task<IActionResult> GetCareContexts(long hospitalId, [FromQuery] string? pid = null) =>
            Ok(await _svc.GetCareContextsAsync(hospitalId, pid));

        [HttpPost("care-contexts/{careContextPk:long}/link")]
        public async Task<IActionResult> LinkCareContext(long careContextPk, [FromBody] LinkCareContextRequest req) =>
            Ok(await _svc.LinkCareContextAsync(careContextPk, req));

        [HttpGet("fhir/{documentId:long}")]
        public async Task<IActionResult> GetFhirDocument(long documentId)
        {
            var doc = await _svc.GetFhirDocumentAsync(documentId);
            return doc == null ? NotFound(new { message = "FHIR document not found." }) : Ok(doc);
        }

        [HttpPost("hip/simulate-consent-push")]
        public async Task<IActionResult> SimulateHipConsentPush([FromBody] SimulateHipConsentNotifyRequest req) =>
            Ok(await _svc.SimulateHipConsentNotifyAndPushAsync(req));
    }

    [ApiController]
    [Route("api/v1/m3")]
    public class Milestone3HiuController : ControllerBase
    {
        private readonly AbdmOrchestratorService _svc;
        public Milestone3HiuController(AbdmOrchestratorService svc) => _svc = svc;

        [HttpPost("hiu/consent-requests")]
        public async Task<IActionResult> CreateConsentRequest([FromBody] CreateHiuConsentRequest req) =>
            Ok(await _svc.CreateHiuConsentRequestAsync(req));

        [HttpGet("hiu/consents/{hospitalId:long}")]
        public async Task<IActionResult> GetConsents(long hospitalId, [FromQuery] string? direction = null, [FromQuery] string? abha = null) =>
            Ok(await _svc.GetConsentsAsync(hospitalId, direction, abha));

        [HttpPost("hiu/consents/{consentId}/approve-and-fetch")]
        public async Task<IActionResult> ApproveAndFetch(string consentId) =>
            Ok(await _svc.ApproveAndFetchHiuRecordsAsync(consentId));

        [HttpPost("hiu/consents/{consentId}/deny")]
        public async Task<IActionResult> DenyConsent(string consentId, [FromBody] ConsentLifecycleActionRequest? req = null) =>
            Ok(await _svc.DenyHiuConsentAsync(consentId, req));

        [HttpPost("hiu/consents/{consentId}/revoke")]
        public async Task<IActionResult> RevokeConsent(string consentId, [FromBody] ConsentLifecycleActionRequest? req = null) =>
            Ok(await _svc.RevokeHiuConsentAsync(consentId, req));

        [HttpPost("hiu/consents/{consentId}/expire")]
        public async Task<IActionResult> ExpireConsent(string consentId, [FromBody] ConsentLifecycleActionRequest? req = null) =>
            Ok(await _svc.ExpireHiuConsentAsync(consentId, req));
    }

    /// <summary>
    /// Official NHA ABDM V3 Inbound Bridge Webhook Listeners (Public HTTPS :443 in India Cloud Production).
    /// </summary>
    [ApiController]
    [Route("api/hiecm/gateway/v3")]
    public class NhaGatewayV3WebhooksController : ControllerBase
    {
        private readonly AbdmOrchestratorService _svc;
        public NhaGatewayV3WebhooksController(AbdmOrchestratorService svc) => _svc = svc;

        [HttpPost("hip/patient/share")]
        public async Task<IActionResult> OnPatientProfileShare([FromBody] ScanSharePatientPayload payload)
        {
            var token = await _svc.ReceiveScanShareWebhookAsync(payload);
            return Accepted(new { status = "ACCEPTED", tokenNumber = token.TokenNumber, requestId = token.RequestId });
        }

        [HttpPost("hip/consent/notify")]
        public async Task<IActionResult> OnHipConsentNotify([FromBody] SimulateHipConsentNotifyRequest payload)
        {
            var result = await _svc.SimulateHipConsentNotifyAndPushAsync(payload);
            return Accepted(result);
        }

        [HttpGet("health")]
        public IActionResult BridgeHealth() => Ok(new
        {
            service = "Rakya ABDM Gateway & FHIR R4 Microservice",
            status = "HEALTHY",
            utcTimestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ"),
            certInCompliant = true
        });
    }
}
