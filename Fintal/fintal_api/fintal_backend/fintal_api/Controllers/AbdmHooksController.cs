using Dapper;
using fintal_api.Constants;
using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace fintal_api.Controllers
{
    public class AbhaLinkCallbackRequest
    {
        public string HospitalPID { get; set; } = string.Empty;
        public string AbhaNumber { get; set; } = string.Empty;
        public string AbhaAddress { get; set; } = string.Empty;
        public string? SchemeCardNumber { get; set; }
    }

    public class IntegrationOutboxEventDto
    {
        public long OutboxId { get; set; }
        public long HospitalId { get; set; }
        public string EventType { get; set; } = string.Empty;
        public string AggregateRef { get; set; } = string.Empty;
        public string HospitalPID { get; set; } = string.Empty;
        public string? PatientName { get; set; }
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string? DoctorName { get; set; }
        public string? HprDoctorId { get; set; }
        public string? SummaryText { get; set; }
        public decimal NetAmount { get; set; }
        public string? PayloadJson { get; set; }
        public string DeliveryStatus { get; set; } = "PENDING";
        public DateTime CreatedAt { get; set; }
        public DateTime? DeliveredAt { get; set; }
    }

    public class SchemeBillingSummaryDto
    {
        public int GroupId { get; set; }
        public string GroupName { get; set; } = string.Empty;
        public string SchemeType { get; set; } = string.Empty;
        public string SchemeCode { get; set; } = string.Empty;
        public int RegisteredPatients { get; set; }
        public int AbhaVerifiedPatients { get; set; }
        public int ActiveBillCount { get; set; }
        public decimal TotalBilledAmount { get; set; }
        public decimal CreditOrSchemeAmount { get; set; }
    }

    /// <summary>
    /// Ultra-thin microservice integration bridge between Core Fintal and the standalone Rakya ABDM Service.
    /// Zero ABDM cryptography, zero FHIR serialization, zero NHA webhook code lives inside Fintal.
    /// </summary>
    [ApiController]
    [Route("api/abdm-hooks")]
    public class AbdmHooksController : ControllerBase
    {
        private readonly IConfiguration _configuration;
        private readonly IPatientRegistrationService _patientService;

        public AbdmHooksController(IConfiguration configuration, IPatientRegistrationService patientService)
        {
            _configuration = configuration;
            _patientService = patientService;
        }

        private MySqlConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;

        [HttpGet("outbox")]
        public async Task<IActionResult> GetOutboxEvents(
            [FromQuery] string? status = null,
            [FromQuery] int limit = 30,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            using var conn = CreateBillingConn();
            var hId = ResolveHospitalId(hospitalId);
            var rows = await conn.QueryAsync<IntegrationOutboxEventDto>(@"
                SELECT OutboxId, HospitalId, EventType, AggregateRef, HospitalPID, PatientName,
                       AbhaNumber, AbhaAddress, DoctorName, HprDoctorId, SummaryText, NetAmount,
                       CAST(PayloadJson AS CHAR) AS PayloadJson, DeliveryStatus, CreatedAt, DeliveredAt
                FROM rt_integration_outbox
                WHERE HospitalId = @HospitalId
                  AND (@Status IS NULL OR @Status = '' OR DeliveryStatus = @Status)
                ORDER BY OutboxId DESC
                LIMIT @Limit",
                new { HospitalId = hId, Status = status, Limit = Math.Clamp(limit, 1, 100) });
            return Ok(rows);
        }

        [HttpPost("outbox/{outboxId:long}/ack")]
        public async Task<IActionResult> AcknowledgeOutbox(
            long outboxId,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            using var conn = CreateBillingConn();
            var hId = ResolveHospitalId(hospitalId);
            await conn.ExecuteAsync(@"
                UPDATE rt_integration_outbox
                SET DeliveryStatus = 'SYNCED', DeliveredAt = NOW()
                WHERE HospitalId = @HospitalId AND OutboxId = @OutboxId",
                new { HospitalId = hId, OutboxId = outboxId });
            return Ok(new { acknowledged = true, outboxId });
        }

        [HttpPost("abha-callback")]
        public async Task<IActionResult> ReceiveVerifiedAbhaCallback(
            [FromBody] AbhaLinkCallbackRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            if (string.IsNullOrWhiteSpace(request.HospitalPID) || string.IsNullOrWhiteSpace(request.AbhaNumber))
                return BadRequest(new { message = "HospitalPID and AbhaNumber are required." });

            var hId = ResolveHospitalId(hospitalId);
            var updated = await _patientService.LinkVerifiedAbhaAsync(
                hId,
                request.HospitalPID,
                request.AbhaNumber,
                string.IsNullOrWhiteSpace(request.AbhaAddress)
                    ? $"{request.HospitalPID.Replace("-", "").ToLowerInvariant()}@abdm"
                    : request.AbhaAddress,
                request.SchemeCardNumber);

            if (updated == null)
                return NotFound(new { message = $"Patient '{request.HospitalPID}' not found in Hospital #{hId}." });

            return Ok(new
            {
                linked = true,
                hospitalId = hId,
                hospitalPID = updated.HospitalPID,
                patientName = updated.FullName,
                abhaNumber = updated.AbhaNumber,
                abhaAddress = updated.AbhaAddress,
                abhaVerificationStatus = updated.AbhaVerificationStatus,
                abhaLinkedAt = updated.AbhaLinkedAt
            });
        }

        [HttpGet("scheme-summary")]
        public async Task<IActionResult> GetSchemeSummary(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            using var conn = CreateBillingConn();
            var hId = ResolveHospitalId(hospitalId);
            var start = (fromDate ?? DateTime.Today.AddMonths(-6)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            var rows = await conn.QueryAsync<SchemeBillingSummaryDto>(@"
                SELECT
                    pg.GroupID AS GroupId,
                    pg.GroupName,
                    pg.SchemeType,
                    COALESCE(pg.SchemeCode, 'SELF') AS SchemeCode,
                    (SELECT COUNT(*) FROM rt_patient_registration_ext pe
                     WHERE pe.HospitalId = pg.HospitalId AND pe.PatientGroupId = pg.GroupID) AS RegisteredPatients,
                    (SELECT COUNT(*) FROM rt_patient_registration_ext pe
                     WHERE pe.HospitalId = pg.HospitalId AND pe.PatientGroupId = pg.GroupID AND pe.AbhaVerificationStatus = 'VERIFIED') AS AbhaVerifiedPatients,
                    COUNT(bm.IntRecptNo) AS ActiveBillCount,
                    COALESCE(SUM(bm.Total_Amount), 0) AS TotalBilledAmount,
                    COALESCE(SUM(CASE WHEN bm.Transaction_Mode LIKE '%CREDIT%' THEN bm.Total_Amount ELSE 0 END), 0) AS CreditOrSchemeAmount
                FROM rt_patient_group pg
                LEFT JOIN rt_billing_master bm
                    ON bm.HospitalId = pg.HospitalId
                   AND bm.PI_GroupID = pg.GroupID
                   AND bm.Status = 'a'
                   AND bm.Billing_Date BETWEEN @Start AND @End
                WHERE pg.HospitalId = @HospitalId AND pg.Status = 'a'
                GROUP BY pg.GroupID, pg.GroupName, pg.SchemeType, pg.SchemeCode
                ORDER BY pg.GroupID",
                new { HospitalId = hId, Start = start, End = end });

            return Ok(rows);
        }
    }
}
