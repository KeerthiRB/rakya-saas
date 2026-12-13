namespace RakyaAbdm.Api.Models
{
    public class ConsentRequiredException : Exception
    {
        public string ConsentCategory { get; }
        public ConsentRequiredException(string message, string category) : base(message)
        {
            ConsentCategory = category;
        }
    }

    public class BridgeConfigDto
    {
        public int ConfigId { get; set; } = 1;
        public string MasterBridgeId { get; set; } = "FINTAL-CLOUD-BRIDGE-01";
        public string AbdmMode { get; set; } = "SIMULATOR";
        public string CmId { get; set; } = "sbx";
        public string BridgeWebhookBaseUrl { get; set; } = string.Empty;
        public string NhaGatewayBaseUrl { get; set; } = string.Empty;
        public string NhaAbhaBaseUrl { get; set; } = string.Empty;
        public string FintalApiBaseUrl { get; set; } = "http://localhost:5165/api";
        public string CloudRegion { get; set; } = "ap-south-1 (AWS Mumbai - India Residency)";
        public int CertInLogRetentionDays { get; set; } = 180;
        public string NtpServer { get; set; } = "in.pool.ntp.org (IST/UTC Sync)";
        public string RsaPublicKeyFingerprint { get; set; } = string.Empty;
        public DateTime UpdatedAt { get; set; }
    }

    public class UpdateBridgeModeRequest
    {
        public string AbdmMode { get; set; } = "SIMULATOR";
        public string? CmId { get; set; }
        public string? BridgeWebhookBaseUrl { get; set; }
    }

    public class HfrFacilityDto
    {
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string HipId { get; set; } = string.Empty;
        public string HiuId { get; set; } = string.Empty;
        public string HospitalCode { get; set; } = string.Empty;
        public string HospitalName { get; set; } = string.Empty;
        public string? City { get; set; }
        public string? StateName { get; set; }
        public string? StateCode { get; set; }
        public string? DistrictCode { get; set; }
        public string? KpmeLicenseNo { get; set; }
        public string SoftwareLinkedStatus { get; set; } = "LINKED_TO_BRIDGE";
        public string ScanShareCounterCode { get; set; } = "OPD-REG-01";
        public DateTime UpdatedAt { get; set; }
    }

    public class HprPractitionerDto
    {
        public long PractitionerPk { get; set; }
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string HprDoctorId { get; set; } = string.Empty;
        public string DoctorName { get; set; } = string.Empty;
        public string? MedicalCouncilRegNo { get; set; }
        public string? Specialization { get; set; }
        public string HprStatus { get; set; } = "VERIFIED";
        public DateTime LinkedAt { get; set; }
    }

    public class SaveHfrFacilityRequest
    {
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string HospitalCode { get; set; } = string.Empty;
        public string HospitalName { get; set; } = string.Empty;
        public string? City { get; set; }
        public string? StateName { get; set; }
        public string? KpmeLicenseNo { get; set; }
        public string? ScanShareCounterCode { get; set; }
    }

    public class SaveHprPractitionerRequest
    {
        public long HospitalId { get; set; }
        public string HprDoctorId { get; set; } = string.Empty;
        public string DoctorName { get; set; } = string.Empty;
        public string? MedicalCouncilRegNo { get; set; }
        public string? Specialization { get; set; }
    }

    // M1: ABHA Enrollment & Verification
    public class AadhaarOtpRequest
    {
        public long HospitalId { get; set; } = 1;
        public string AadhaarNumber { get; set; } = string.Empty;
        public string? HospitalPID { get; set; }
        public string? PatientName { get; set; }
        public string? OperatorUser { get; set; }
        public bool PatientConsentAccepted { get; set; } = false;
        public string? ConsentVersion { get; set; } = "NHA-ABDM-v3-2026";
        public string? ConsentDeclaration { get; set; }
    }

    public class AadhaarOtpResponse
    {
        public string TxnId { get; set; } = string.Empty;
        public string MaskedMobile { get; set; } = string.Empty;
        public string EncryptionAlgorithm { get; set; } = "RSA/ECB/OAEPWithSHA-1AndMGF1Padding";
        public string CiphertextPreview { get; set; } = string.Empty;
        public bool AadhaarStoredInDb { get; set; } = false;
        public string DemoOtpHint { get; set; } = "123456";
        public string Message { get; set; } = string.Empty;
    }

    public class AadhaarOtpVerifyRequest
    {
        public long HospitalId { get; set; } = 1;
        public string TxnId { get; set; } = string.Empty;
        public string Otp { get; set; } = string.Empty;
        public string MobileNumber { get; set; } = string.Empty;
        public string? PatientName { get; set; }
        public string? Gender { get; set; }
        public int? YearOfBirth { get; set; }
        public string? HospitalPID { get; set; }
        public string? SchemeCardNumber { get; set; }
        public string? OperatorUser { get; set; }
    }

    public class AbhaVerifyRequest
    {
        public long HospitalId { get; set; } = 1;
        public string AbhaInput { get; set; } = string.Empty; // 14-digit ABHA # or user@abdm
        public string? HospitalPID { get; set; }
        public string? PatientName { get; set; }
        public string? OperatorUser { get; set; }
        public bool PatientConsentAccepted { get; set; } = false;
        public string? ConsentVersion { get; set; } = "NHA-ABDM-v3-2026";
        public string? ConsentDeclaration { get; set; }
    }

    public class AbhaDedupResultDto
    {
        public bool DuplicateFound { get; set; }
        public string? ExistingHospitalPID { get; set; }
        public string? ExistingPatientName { get; set; }
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    public class AbhaRegistryDto
    {
        public long AbhaIdPk { get; set; }
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string? HospitalPID { get; set; }
        public string AbhaNumber { get; set; } = string.Empty;
        public string AbhaAddress { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Gender { get; set; } = "M";
        public int YearOfBirth { get; set; }
        public string? MobileMasked { get; set; }
        public string AuthMethod { get; set; } = "AADHAAR_OTP";
        public string KycStatus { get; set; } = "VERIFIED";
        public string FintalSyncStatus { get; set; } = "PENDING";
        public DateTime VerifiedAt { get; set; }
        public string? FintalCallbackMessage { get; set; }
        public string? MobileNumber { get; set; }
        public string? DateOfBirth { get; set; }
        public string? StateName { get; set; }
        public string? DistrictName { get; set; }
        public string? City { get; set; }
        public string? AddressLine { get; set; }
        public string? PinCode { get; set; }
        public string? IssuedBy { get; set; } = "NHA-ABDM-V3-PROXY";
    }

    // M1: Scan & Share
    public class ScanShareQrDto
    {
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string HipId { get; set; } = string.Empty;
        public string HospitalName { get; set; } = string.Empty;
        public string CounterCode { get; set; } = string.Empty;
        public string QrPayloadJson { get; set; } = string.Empty;
        public string BridgeWebhookEndpoint { get; set; } = string.Empty;
    }

    public class ScanSharePatientPayload
    {
        public long HospitalId { get; set; } = 1;
        public string? HfrFacilityId { get; set; }
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string? PatientName { get; set; }
        public string? Gender { get; set; }
        public int? YearOfBirth { get; set; }
        public string? Mobile { get; set; }
        public string? AddressLine { get; set; }
    }

    public class ScanShareTokenDto
    {
        public long TokenId { get; set; }
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public DateTime TokenDate { get; set; }
        public int TokenNumber { get; set; }
        public string RequestId { get; set; } = string.Empty;
        public string AbhaNumber { get; set; } = string.Empty;
        public string AbhaAddress { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string Gender { get; set; } = "M";
        public int YearOfBirth { get; set; }
        public string? Mobile { get; set; }
        public string? AddressLine { get; set; }
        public string QueueStatus { get; set; } = "WAITING";
        public string? LinkedHospitalPID { get; set; }
        public DateTime ScannedAt { get; set; }
        public DateTime? ClaimedAt { get; set; }
    }

    public class ClaimScanShareRequest
    {
        public string? ExistingHospitalPID { get; set; }
        public string? OperatorUser { get; set; }
    }

    // M2: HIP Care Contexts & NRCeS FHIR R4
    public class CareContextDto
    {
        public long CareContextPk { get; set; }
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string CareContextReference { get; set; } = string.Empty;
        public string DisplayTitle { get; set; } = string.Empty;
        public string HiType { get; set; } = "OPConsultation";
        public DateTime VisitDate { get; set; }
        public string? DoctorName { get; set; }
        public string? HprDoctorId { get; set; }
        public long? FintalOutboxId { get; set; }
        public string LinkStatus { get; set; } = "UNLINKED";
        public string? LinkMode { get; set; }
        public DateTime? LinkedAt { get; set; }
        public long? DocumentId { get; set; }
        public bool HasPdfAttachment { get; set; }
        public string? PdfFileName { get; set; }
    }

    public class CreateCareContextWithPdfRequest
    {
        public long HospitalId { get; set; } = 1;
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string HiType { get; set; } = "DischargeSummary";
        public string DisplayTitle { get; set; } = string.Empty;
        public string? ClinicalNotes { get; set; }
        public string? DoctorName { get; set; }
        public string? HprDoctorId { get; set; }
        public string? PdfFileName { get; set; }
        public string? PdfBase64 { get; set; }
        public bool AutoLinkToAbha { get; set; } = true;
        public bool PatientConsentAccepted { get; set; } = true;
        public string? ConsentVersion { get; set; } = "NHA-ABDM-v3-2026";
        public string? OperatorUser { get; set; }
    }

    public class LinkCareContextRequest
    {
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string LinkMode { get; set; } = "DIRECT";
        public bool PatientConsentAccepted { get; set; } = false;
        public string? ConsentVersion { get; set; } = "NHA-ABDM-v3-2026";
        public string? OperatorUser { get; set; }
    }

    public class ConsentLifecycleActionRequest
    {
        public string? Reason { get; set; }
        public string? Actor { get; set; }
    }

    public class PatientConsentLedgerDto
    {
        public long ConsentLedgerId { get; set; }
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string? HospitalPID { get; set; }
        public string? PatientName { get; set; }
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string ConsentCategory { get; set; } = string.Empty;
        public string ConsentVersion { get; set; } = string.Empty;
        public string ConsentTextSha256 { get; set; } = string.Empty;
        public string ConsentDeclaration { get; set; } = string.Empty;
        public bool PatientAgreed { get; set; }
        public string Channel { get; set; } = "HMIS_COUNTER";
        public string OperatorUser { get; set; } = string.Empty;
        public DateTime CapturedAtUtc { get; set; }
        public DateTime? RevokedAtUtc { get; set; }
    }

    public class RecordConsentRequest
    {
        public long HospitalId { get; set; } = 1;
        public string? HospitalPID { get; set; }
        public string? PatientName { get; set; }
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string ConsentCategory { get; set; } = "M2_CARE_CONTEXT_LINK";
        public string? ConsentVersion { get; set; } = "NHA-ABDM-v3-2026";
        public string? ConsentDeclaration { get; set; }
        public bool PatientAgreed { get; set; } = true;
        public string? Channel { get; set; } = "HMIS_COUNTER";
        public string? OperatorUser { get; set; }
    }

    public class FhirDocumentDto
    {
        public long DocumentId { get; set; }
        public long CareContextPk { get; set; }
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string HiType { get; set; } = string.Empty;
        public string FhirProfileUrl { get; set; } = string.Empty;
        public string FhirBundleJson { get; set; } = string.Empty;
        public bool HasPdfAttachment { get; set; }
        public string? PdfFileName { get; set; }
        public string Sha256Checksum { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }

    // M2/M3: Consent Artifacts & HIU External Records
    public class ConsentArtifactDto
    {
        public long ConsentPk { get; set; }
        public string ConsentId { get; set; } = string.Empty;
        public string Direction { get; set; } = "HIU_OUTGOING";
        public long HospitalId { get; set; }
        public string HfrFacilityId { get; set; } = string.Empty;
        public string PatientAbhaAddress { get; set; } = string.Empty;
        public string? PatientName { get; set; }
        public string PurposeCode { get; set; } = "CAREMGT";
        public string PurposeText { get; set; } = "Care Management";
        public string HiTypesJson { get; set; } = "[]";
        public DateTime DateRangeFrom { get; set; }
        public DateTime DateRangeTo { get; set; }
        public DateTime ExpiryAt { get; set; }
        public string Status { get; set; } = "REQUESTED";
        public string DataTransferStatus { get; set; } = "NONE";
        public string? ExternalSourceHip { get; set; }
        public string? DecryptedTimelineJson { get; set; }
        public string? RequestedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class CreateHiuConsentRequest
    {
        public long HospitalId { get; set; } = 1;
        public string PatientAbhaAddress { get; set; } = string.Empty;
        public string? PatientName { get; set; }
        public string PurposeCode { get; set; } = "CAREMGT";
        public List<string> HiTypes { get; set; } = new() { "OPConsultation", "DiagnosticReport", "DischargeSummary", "Prescription" };
        public DateTime? DateRangeFrom { get; set; }
        public DateTime? DateRangeTo { get; set; }
        public string? RequestedBy { get; set; }
    }

    public class SimulateHipConsentNotifyRequest
    {
        public long HospitalId { get; set; } = 1;
        public string PatientAbhaAddress { get; set; } = string.Empty;
        public string? PatientName { get; set; }
        public string? RequestingHiuName { get; set; }
    }

    public class CertInAuditLogDto
    {
        public long AuditId { get; set; }
        public string UtcTimestampIso { get; set; } = string.Empty;
        public string RequestId { get; set; } = string.Empty;
        public long HospitalId { get; set; }
        public string? HfrFacilityId { get; set; }
        public string Milestone { get; set; } = string.Empty;
        public string Action { get; set; } = string.Empty;
        public string Endpoint { get; set; } = string.Empty;
        public string HttpMethod { get; set; } = "POST";
        public int HttpStatus { get; set; }
        public string Actor { get; set; } = string.Empty;
        public string EncryptionUsed { get; set; } = string.Empty;
        public bool PiiRedacted { get; set; }
        public string PayloadSha256 { get; set; } = string.Empty;
        public string? Summary { get; set; }
    }

    public class NhaReadinessScorecardDto
    {
        public string MasterBridgeId { get; set; } = string.Empty;
        public string AbdmMode { get; set; } = string.Empty;
        public string CloudRegion { get; set; } = string.Empty;
        public int LinkedHfrFacilities { get; set; }
        public int LinkedHprDoctors { get; set; }
        public int VerifiedAbhaCount { get; set; }
        public int ScanShareTokensIssued { get; set; }
        public int LinkedCareContexts { get; set; }
        public int FhirBundlesGenerated { get; set; }
        public int ConsentsProcessed { get; set; }
        public int PatientConsentsLogged { get; set; }
        public int RevocationsEnforced { get; set; }
        public int AuditLogsRecorded { get; set; }
        public bool ZeroAadhaarPersisted { get; set; } = true;
        public List<NhaChecklistItemDto> Checklist { get; set; } = new();
    }

    public class NhaChecklistItemDto
    {
        public string Code { get; set; } = string.Empty;
        public string Milestone { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Status { get; set; } = "READY";
        public string Evidence { get; set; } = string.Empty;
    }

    // Fintal Outbox Pull DTO (HTTP contract only — ZERO shared DB!)
    public class FintalOutboxEventDto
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
    }
}
