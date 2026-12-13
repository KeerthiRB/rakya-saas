-- =============================================================================
-- Standalone Rakya ABDM Cloud Microservice Schema: rakya_abdm
-- 100% Isolated from Core Fintal DB — Clean CERT-In Safe-to-Host Boundary
-- Supports: Single Master Bridge ID -> Multi-Tenant HFR, M1/M2/M3, FHIR R4,
--           180-Day CERT-In UTC Audit Logs, ZERO Aadhaar Storage
-- =============================================================================

CREATE DATABASE IF NOT EXISTS rakya_abdm
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE rakya_abdm;

-- 1. Single Master Cloud Bridge Configuration (Switchable SIMULATOR | SANDBOX | PRODUCTION)
CREATE TABLE IF NOT EXISTS abdm_bridge_config (
    ConfigId INT NOT NULL PRIMARY KEY DEFAULT 1,
    MasterBridgeId VARCHAR(80) NOT NULL DEFAULT 'FINTAL-CLOUD-BRIDGE-01',
    AbdmMode VARCHAR(20) NOT NULL DEFAULT 'SIMULATOR' COMMENT 'SIMULATOR, SANDBOX, PRODUCTION',
    CmId VARCHAR(20) NOT NULL DEFAULT 'sbx' COMMENT 'sbx or abdm',
    BridgeWebhookBaseUrl VARCHAR(255) NOT NULL DEFAULT 'https://abdm.fintalcloud.in/api/hiecm/gateway/v3',
    NhaGatewayBaseUrl VARCHAR(255) NOT NULL DEFAULT 'https://dev.abdm.gov.in/api/hiecm/gateway/v3',
    NhaAbhaBaseUrl VARCHAR(255) NOT NULL DEFAULT 'https://abhasbx.abdm.gov.in/abha/api/v3',
    FintalApiBaseUrl VARCHAR(255) NOT NULL DEFAULT 'http://localhost:5165/api',
    CloudRegion VARCHAR(80) NOT NULL DEFAULT 'ap-south-1 (AWS Mumbai - India Residency)',
    CertInLogRetentionDays INT NOT NULL DEFAULT 180,
    NtpServer VARCHAR(100) NOT NULL DEFAULT 'in.pool.ntp.org (IST/UTC Sync)',
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO abdm_bridge_config (ConfigId, MasterBridgeId, AbdmMode, CmId)
VALUES (1, 'FINTAL-CLOUD-BRIDGE-01', 'SIMULATOR', 'sbx')
ON DUPLICATE KEY UPDATE MasterBridgeId = VALUES(MasterBridgeId);

-- 2. Multi-Tenant HFR Facility Software Linkage (1 Bridge ID -> Many Hospitals)
CREATE TABLE IF NOT EXISTS abdm_hfr_facility (
    HospitalId BIGINT NOT NULL PRIMARY KEY,
    HfrFacilityId VARCHAR(40) NOT NULL UNIQUE,
    HipId VARCHAR(60) NOT NULL,
    HiuId VARCHAR(60) NOT NULL,
    HospitalCode VARCHAR(20) NOT NULL,
    HospitalName VARCHAR(200) NOT NULL,
    City VARCHAR(100) NULL,
    StateName VARCHAR(100) DEFAULT 'Karnataka',
    StateCode VARCHAR(10) DEFAULT '29',
    DistrictCode VARCHAR(10) DEFAULT '557',
    KpmeLicenseNo VARCHAR(60) NULL,
    SoftwareLinkedStatus VARCHAR(30) NOT NULL DEFAULT 'LINKED_TO_BRIDGE',
    ScanShareCounterCode VARCHAR(40) NOT NULL DEFAULT 'OPD-REG-01',
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO abdm_hfr_facility
    (HospitalId, HfrFacilityId, HipId, HiuId, HospitalCode, HospitalName, City, StateName, StateCode, DistrictCode, KpmeLicenseNo, SoftwareLinkedStatus, ScanShareCounterCode)
VALUES
    (1, 'IN2910004821', 'HIP-IN2910004821', 'HIU-IN2910004821', 'SAN-BJP', 'Sanjeevini Superspeciality Hospital', 'Vijayapur', 'Karnataka', '29', '557', 'KPME/BJP/2018/00412', 'LINKED_TO_BRIDGE', 'SAN-OPD-01'),
    (2, 'IN2910005194', 'HIP-IN2910005194', 'HIU-IN2910005194', 'DHA-BGK', 'Dhanush Multispeciality Hospital', 'Bagalkot', 'Karnataka', '29', '556', 'KPME/BGK/2019/00891', 'LINKED_TO_BRIDGE', 'DHA-OPD-01'),
    (3, 'IN2910006012', 'HIP-IN2910006012', 'HIU-IN2910006012', 'ARO-BLR', 'Arogya Clinic & Diagnostics', 'Bengaluru', 'Karnataka', '29', '572', 'KPME/BLR/2023/01455', 'LINKED_TO_BRIDGE', 'ARO-OPD-01')
ON DUPLICATE KEY UPDATE
    HospitalName = VALUES(HospitalName),
    SoftwareLinkedStatus = VALUES(SoftwareLinkedStatus);

-- 3. Multi-Tenant HPR Practitioners Linked per Facility
CREATE TABLE IF NOT EXISTS abdm_hpr_practitioner (
    PractitionerPk BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    HfrFacilityId VARCHAR(40) NOT NULL,
    HprDoctorId VARCHAR(40) NOT NULL,
    DoctorName VARCHAR(160) NOT NULL,
    MedicalCouncilRegNo VARCHAR(60) NULL,
    Specialization VARCHAR(120) NULL,
    HprStatus VARCHAR(25) NOT NULL DEFAULT 'VERIFIED',
    LinkedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_hpr_hosp (HospitalId, HprDoctorId)
);

INSERT IGNORE INTO abdm_hpr_practitioner
    (HospitalId, HfrFacilityId, HprDoctorId, DoctorName, MedicalCouncilRegNo, Specialization, HprStatus)
VALUES
    (1, 'IN2910004821', '19-4821-0001-0001', 'Dr. S. B. Sonnad', 'KMC-64101', 'Neurosurgery & Spine', 'VERIFIED'),
    (1, 'IN2910004821', '19-4821-0001-0002', 'Dr. Kavita Patil', 'KMC-64102', 'Paediatrics & Neonatology', 'VERIFIED'),
    (1, 'IN2910004821', '19-4821-0001-0003', 'Dr. Rajesh Deshmukh', 'KMC-64103', 'Orthopaedics & Joint Replacement', 'VERIFIED'),
    (2, 'IN2910005194', '19-4821-0002-0001', 'Dr. Mahesh Kulkarni', 'KMC-64201', 'General Medicine & Critical Care', 'VERIFIED'),
    (2, 'IN2910005194', '19-4821-0002-0002', 'Dr. Sneha Joshi', 'KMC-64202', 'Obstetrics & Gynaecology', 'VERIFIED'),
    (3, 'IN2910006012', '19-4821-0003-0001', 'Dr. Arvind Rao', 'KMC-64301', 'Family Medicine & Diagnostics', 'VERIFIED');

-- 4. M1 Verified ABHA Registry (ZERO Aadhaar numbers stored — UIDAI / CERT-In compliant!)
CREATE TABLE IF NOT EXISTS abdm_abha_registry (
    AbhaIdPk BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    HfrFacilityId VARCHAR(40) NOT NULL,
    HospitalPID VARCHAR(50) NULL,
    AbhaNumber VARCHAR(25) NOT NULL,
    AbhaAddress VARCHAR(100) NOT NULL,
    FullName VARCHAR(160) NOT NULL,
    Gender VARCHAR(15) NOT NULL DEFAULT 'M',
    YearOfBirth INT NOT NULL DEFAULT 1990,
    MobileMasked VARCHAR(20) NULL,
    AuthMethod VARCHAR(30) NOT NULL DEFAULT 'AADHAAR_OTP',
    KycStatus VARCHAR(20) NOT NULL DEFAULT 'VERIFIED',
    FintalSyncStatus VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    VerifiedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_abha_hosp (HospitalId, AbhaNumber),
    INDEX idx_abha_pid (HospitalId, HospitalPID)
);

-- 5. M1 Scan & Share Desk Live Queue (Patient PHR scans Hospital HFR QR -> Instant Token)
CREATE TABLE IF NOT EXISTS abdm_scan_share_queue (
    TokenId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    HfrFacilityId VARCHAR(40) NOT NULL,
    TokenDate DATE NOT NULL,
    TokenNumber INT NOT NULL,
    RequestId VARCHAR(64) NOT NULL,
    AbhaNumber VARCHAR(25) NOT NULL,
    AbhaAddress VARCHAR(100) NOT NULL,
    PatientName VARCHAR(160) NOT NULL,
    Gender VARCHAR(15) NOT NULL DEFAULT 'M',
    YearOfBirth INT NOT NULL DEFAULT 1990,
    Mobile VARCHAR(20) NULL,
    AddressLine VARCHAR(255) NULL,
    QueueStatus VARCHAR(30) NOT NULL DEFAULT 'WAITING' COMMENT 'WAITING, REGISTERED_IN_HMIS, EXPIRED',
    LinkedHospitalPID VARCHAR(50) NULL,
    ScannedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ClaimedAt DATETIME NULL,
    INDEX idx_ss_hosp_date (HospitalId, TokenDate, TokenNumber)
);

-- 6. M2 HIP Care Contexts (Linked to ABHA for Discovery & Consent Sharing)
CREATE TABLE IF NOT EXISTS abdm_care_context (
    CareContextPk BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    HfrFacilityId VARCHAR(40) NOT NULL,
    HospitalPID VARCHAR(50) NOT NULL,
    PatientName VARCHAR(160) NOT NULL,
    AbhaNumber VARCHAR(25) NULL,
    AbhaAddress VARCHAR(100) NULL,
    CareContextReference VARCHAR(80) NOT NULL,
    DisplayTitle VARCHAR(220) NOT NULL,
    HiType VARCHAR(40) NOT NULL COMMENT 'Invoice, OPConsultation, DiagnosticReport, DischargeSummary, Prescription, HealthDocumentRecord, ImmunizationRecord, WellnessRecord',
    VisitDate DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    DoctorName VARCHAR(160) NULL,
    HprDoctorId VARCHAR(40) NULL,
    FintalOutboxId BIGINT NULL,
    LinkStatus VARCHAR(20) NOT NULL DEFAULT 'UNLINKED' COMMENT 'UNLINKED, LINKED',
    LinkMode VARCHAR(25) NULL COMMENT 'DIRECT, OTP, SCAN_SHARE',
    LinkedAt DATETIME NULL,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_cc_ref (HospitalId, CareContextReference),
    INDEX idx_cc_abha (HospitalId, AbhaAddress)
);

-- 7. M2 NRCeS HL7 FHIR R4 Bundle & Clinical PDF Vault
CREATE TABLE IF NOT EXISTS abdm_fhir_document (
    DocumentId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    CareContextPk BIGINT NOT NULL,
    HospitalId BIGINT NOT NULL,
    HfrFacilityId VARCHAR(40) NOT NULL,
    HiType VARCHAR(40) NOT NULL,
    FhirProfileUrl VARCHAR(255) NOT NULL,
    FhirBundleJson LONGTEXT NOT NULL,
    HasPdfAttachment TINYINT(1) NOT NULL DEFAULT 0,
    PdfFileName VARCHAR(180) NULL,
    PdfBase64 LONGTEXT NULL,
    Sha256Checksum VARCHAR(64) NOT NULL,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_fhir_cc (CareContextPk),
    INDEX idx_fhir_hosp (HospitalId, HiType)
);

-- 8. M2 HIP & M3 HIU Consent Artifacts
CREATE TABLE IF NOT EXISTS abdm_consent_artifact (
    ConsentPk BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    ConsentId VARCHAR(64) NOT NULL UNIQUE,
    Direction VARCHAR(20) NOT NULL COMMENT 'HIP_INCOMING, HIU_OUTGOING',
    HospitalId BIGINT NOT NULL,
    HfrFacilityId VARCHAR(40) NOT NULL,
    PatientAbhaAddress VARCHAR(100) NOT NULL,
    PatientName VARCHAR(160) NULL,
    PurposeCode VARCHAR(30) NOT NULL DEFAULT 'CAREMGT',
    PurposeText VARCHAR(120) NOT NULL DEFAULT 'Care Management',
    HiTypesJson VARCHAR(400) NOT NULL DEFAULT '["OPConsultation","DiagnosticReport","DischargeSummary","Prescription"]',
    DateRangeFrom DATE NOT NULL,
    DateRangeTo DATE NOT NULL,
    ExpiryAt DATETIME NOT NULL,
    Status VARCHAR(25) NOT NULL DEFAULT 'REQUESTED' COMMENT 'REQUESTED, GRANTED, DENIED, REVOKED, EXPIRED',
    DataTransferStatus VARCHAR(25) NOT NULL DEFAULT 'NONE' COMMENT 'NONE, PUSHED, FETCHED',
    ExternalSourceHip VARCHAR(160) NULL,
    DecryptedTimelineJson LONGTEXT NULL,
    RequestedBy VARCHAR(100) NULL,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_consent_hosp (HospitalId, Direction, CreatedAt)
);

-- 9. CERT-In Mandatory 180-Day UTC Immutable Audit Trail (Zero Aadhaar/OTP logged!)
CREATE TABLE IF NOT EXISTS abdm_certin_audit_log (
    AuditId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    UtcTimestampIso VARCHAR(40) NOT NULL,
    RequestId VARCHAR(64) NOT NULL,
    HospitalId BIGINT NOT NULL,
    HfrFacilityId VARCHAR(40) NULL,
    Milestone VARCHAR(15) NOT NULL COMMENT 'M1, M2, M3, HFR, SYSTEM',
    Action VARCHAR(100) NOT NULL,
    Endpoint VARCHAR(180) NOT NULL,
    HttpMethod VARCHAR(10) NOT NULL DEFAULT 'POST',
    HttpStatus INT NOT NULL DEFAULT 200,
    Actor VARCHAR(80) NOT NULL DEFAULT 'abdm-desk',
    EncryptionUsed VARCHAR(40) NOT NULL DEFAULT 'TLS-1.3',
    PiiRedacted TINYINT(1) NOT NULL DEFAULT 1,
    PayloadSha256 VARCHAR(64) NOT NULL,
    Summary VARCHAR(255) NULL,
    INDEX idx_audit_hosp_ts (HospitalId, AuditId)
);

INSERT IGNORE INTO abdm_certin_audit_log
    (UtcTimestampIso, RequestId, HospitalId, HfrFacilityId, Milestone, Action, Endpoint, HttpMethod, HttpStatus, Actor, EncryptionUsed, PiiRedacted, PayloadSha256, Summary)
VALUES
    (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z'), UUID(), 1, 'IN2910004821', 'HFR', 'BRIDGE_SOFTWARE_LINKED', '/api/hiecm/gateway/v3/bridge/services', 'POST', 200, 'system-init', 'TLS-1.3', 1, SHA2('IN2910004821:FINTAL-CLOUD-BRIDGE-01', 256), 'Linked HFR IN2910004821 (Sanjeevini) to Master Bridge FINTAL-CLOUD-BRIDGE-01'),
    (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z'), UUID(), 2, 'IN2910005194', 'HFR', 'BRIDGE_SOFTWARE_LINKED', '/api/hiecm/gateway/v3/bridge/services', 'POST', 200, 'system-init', 'TLS-1.3', 1, SHA2('IN2910005194:FINTAL-CLOUD-BRIDGE-01', 256), 'Linked HFR IN2910005194 (Dhanush) to Master Bridge FINTAL-CLOUD-BRIDGE-01'),
    (DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-%dT%H:%i:%s.000Z'), UUID(), 3, 'IN2910006012', 'HFR', 'BRIDGE_SOFTWARE_LINKED', '/api/hiecm/gateway/v3/bridge/services', 'POST', 200, 'system-init', 'TLS-1.3', 1, SHA2('IN2910006012:FINTAL-CLOUD-BRIDGE-01', 256), 'Linked HFR IN2910006012 (Arogya) to Master Bridge FINTAL-CLOUD-BRIDGE-01');

SELECT 'rakya_abdm Schema Initialized Successfully' AS Status;
