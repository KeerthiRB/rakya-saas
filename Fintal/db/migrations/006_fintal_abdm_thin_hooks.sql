-- =============================================================================
-- Migration 006: Thin ABDM Identity & Event Outbox Hooks in Fintal Core
--                (Zero ABDM crypto/FHIR/webhook bloat inside Fintal!)
-- =============================================================================

USE fintal_billing;

-- Helper procedure for idempotent column additions on MySQL 8
DROP PROCEDURE IF EXISTS add_col_if_missing;
DELIMITER $$
CREATE PROCEDURE add_col_if_missing(
    IN p_table VARCHAR(64),
    IN p_col VARCHAR(64),
    IN p_def VARCHAR(255)
)
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = p_table AND column_name = p_col
    ) THEN
        SET @ddl = CONCAT('ALTER TABLE ', p_table, ' ADD COLUMN ', p_col, ' ', p_def);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END$$
DELIMITER ;

-- 1. Thin HFR / ABDM Bridge metadata on Tenant Settings
CALL add_col_if_missing('rt_tenant_settings', 'HfrFacilityId', 'VARCHAR(40) NULL');
CALL add_col_if_missing('rt_tenant_settings', 'AbdmEnabled', 'TINYINT(1) NOT NULL DEFAULT 1');
CALL add_col_if_missing('rt_tenant_settings', 'AbdmBridgeId', 'VARCHAR(60) NULL DEFAULT ''FINTAL-CLOUD-BRIDGE-01''');
CALL add_col_if_missing('rt_tenant_settings', 'AbdmDeskUrl', 'VARCHAR(200) NULL DEFAULT ''http://localhost:3001''');

-- 2. Thin HPR / Medical Council Reg IDs on Hospital Staff/Doctors
CALL add_col_if_missing('rt_staff', 'HprDoctorId', 'VARCHAR(40) NULL');
CALL add_col_if_missing('rt_staff', 'MedicalCouncilRegNo', 'VARCHAR(60) NULL');

-- 3. Thin Verified ABHA Address & Link Status on Patient Extension
CALL add_col_if_missing('rt_patient_registration_ext', 'AbhaAddress', 'VARCHAR(100) NULL');
CALL add_col_if_missing('rt_patient_registration_ext', 'AbhaVerificationStatus', 'VARCHAR(20) NOT NULL DEFAULT ''NONE''');
CALL add_col_if_missing('rt_patient_registration_ext', 'AbhaLinkedAt', 'DATETIME NULL');

-- 4. Standardized SchemeCode on Patient Groups (solves PM-JAY / AB-ArK reporting)
CALL add_col_if_missing('rt_patient_group', 'SchemeCode', 'VARCHAR(30) NOT NULL DEFAULT ''SELF''');

DROP PROCEDURE IF EXISTS add_col_if_missing;

-- 5. Lightweight Async Integration Outbox (Fintal -> Standalone ABDM Microservice)
CREATE TABLE IF NOT EXISTS rt_integration_outbox (
    OutboxId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    EventType VARCHAR(40) NOT NULL COMMENT 'OPD_CONSULTATION, DIAGNOSTIC_BILL, INVOICE_ISSUED, IPD_DISCHARGED, PATIENT_REGISTERED',
    AggregateRef VARCHAR(64) NOT NULL COMMENT 'ReceiptNo or IPDRegNo or HospitalPID',
    HospitalPID VARCHAR(50) NOT NULL,
    PatientName VARCHAR(160) NULL,
    AbhaNumber VARCHAR(25) NULL,
    AbhaAddress VARCHAR(100) NULL,
    DoctorName VARCHAR(160) NULL,
    HprDoctorId VARCHAR(40) NULL,
    SummaryText VARCHAR(255) NULL,
    NetAmount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    PayloadJson JSON NULL,
    DeliveryStatus VARCHAR(20) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING, SYNCED, IGNORED',
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    DeliveredAt DATETIME NULL,
    UNIQUE KEY uq_outbox_event (HospitalId, EventType, AggregateRef),
    INDEX idx_outbox_hosp_status (HospitalId, DeliveryStatus, CreatedAt)
);

-- Seed HFR Facility IDs & ABDM Desk URL for all 3 SaaS Hospitals
UPDATE rt_tenant_settings
SET HfrFacilityId = 'IN2910004821', AbdmEnabled = 1, AbdmBridgeId = 'FINTAL-CLOUD-BRIDGE-01', AbdmDeskUrl = 'http://localhost:3001'
WHERE HospitalId = 1;

UPDATE rt_tenant_settings
SET HfrFacilityId = 'IN2910005194', AbdmEnabled = 1, AbdmBridgeId = 'FINTAL-CLOUD-BRIDGE-01', AbdmDeskUrl = 'http://localhost:3001'
WHERE HospitalId = 2;

UPDATE rt_tenant_settings
SET HfrFacilityId = 'IN2910006012', AbdmEnabled = 1, AbdmBridgeId = 'FINTAL-CLOUD-BRIDGE-01', AbdmDeskUrl = 'http://localhost:3001'
WHERE HospitalId = 3;

-- Seed HPR Doctor IDs & KMC Numbers for Hospital 1 & 2 doctors
UPDATE rt_staff SET HprDoctorId = CONCAT('19-4821-00', LPAD(HospitalId, 2, '0'), '-', LPAD(staff_ID, 4, '0')),
                    MedicalCouncilRegNo = CONCAT('KMC-', 64000 + (HospitalId * 100) + CAST(IFNULL(NULLIF(REGEXP_REPLACE(staff_ID, '[^0-9]', ''), ''), '1') AS UNSIGNED))
WHERE HprDoctorId IS NULL;

-- Standardize Scheme Codes for clean Government Scheme / PM-JAY MIS filtering
UPDATE rt_patient_group SET SchemeCode = 'SELF' WHERE SchemeType = 'SELF';
UPDATE rt_patient_group SET SchemeCode = 'AB_PMJAY' WHERE GroupName LIKE '%Ayushman%' OR GroupName LIKE '%PMJAY%' OR GroupName LIKE '%Arogya%';
UPDATE rt_patient_group SET SchemeCode = 'YASHASHWINI' WHERE GroupName LIKE '%Yashashwini%';
UPDATE rt_patient_group SET SchemeCode = 'VAJPAYEE' WHERE GroupName LIKE '%Vajpayee%';
UPDATE rt_patient_group SET SchemeCode = 'TPA_INSURANCE' WHERE SchemeType = 'TPA_INSURANCE';
UPDATE rt_patient_group SET SchemeCode = 'PRIVILEGE' WHERE SchemeType = 'PRIVILEGE';

-- Mark any patient with an existing 14-digit ABHA number cleanly
UPDATE rt_patient_registration_ext
SET AbhaVerificationStatus = 'VERIFIED',
    AbhaAddress = COALESCE(AbhaAddress, CONCAT(LOWER(REPLACE(HospitalPID, '-', '')), '@abdm')),
    AbhaLinkedAt = COALESCE(AbhaLinkedAt, NOW())
WHERE AbhaNumber IS NOT NULL AND CHAR_LENGTH(REPLACE(AbhaNumber, '-', '')) >= 14;

-- Backfill recent active billing receipts into rt_integration_outbox so ABDM M2 Care-Context sync works immediately
INSERT IGNORE INTO rt_integration_outbox
    (HospitalId, EventType, AggregateRef, HospitalPID, PatientName, AbhaNumber, AbhaAddress, DoctorName, HprDoctorId, SummaryText, NetAmount, PayloadJson, DeliveryStatus, CreatedAt)
SELECT
    bm.HospitalId,
    CASE bm.DC_ID
        WHEN 1 THEN 'OPD_CONSULTATION'
        WHEN 3 THEN 'DIAGNOSTIC_BILL'
        WHEN 4 THEN 'IPD_DISCHARGED'
        ELSE 'INVOICE_ISSUED'
    END AS EventType,
    CONCAT('RCPT-', bm.IntRecptNo) AS AggregateRef,
    bm.PID AS HospitalPID,
    TRIM(CONCAT_WS(' ', pe.TitlePrefix, m.FirstName, m.LastName)) AS PatientName,
    pe.AbhaNumber,
    pe.AbhaAddress,
    COALESCE(st.staff_name, 'Duty Consultant') AS DoctorName,
    st.HprDoctorId,
    CONCAT(
        CASE bm.DC_ID WHEN 1 THEN 'OPD Consultation' WHEN 2 THEN 'OPD Procedure' WHEN 3 THEN 'Lab / Investigation' WHEN 4 THEN 'IPD Final Bill' ELSE 'Hospital Bill' END,
        ' • Receipt #', bm.Receipt_Number, ' • ', COALESCE(NULLIF(bm.Billing_Description, ''), 'Clinical Service')
    ) AS SummaryText,
    bm.Total_Amount AS NetAmount,
    JSON_OBJECT(
        'intRecptNo', bm.IntRecptNo,
        'receiptNo', bm.Receipt_Number,
        'dcId', bm.DC_ID,
        'billingDate', DATE_FORMAT(COALESCE(bm.Billing_Date, CURDATE()), '%Y-%m-%dT00:00:00Z'),
        'netAmount', bm.Total_Amount,
        'paymentMode', COALESCE(bm.Transaction_Mode, 'Cash'),
        'patientGroupId', bm.PI_GroupID,
        'description', COALESCE(NULLIF(bm.Billing_Description, ''), 'Hospital Billing Visit')
    ) AS PayloadJson,
    'PENDING',
    COALESCE(TIMESTAMP(bm.Billing_Date, COALESCE(bm.Billing_Time, '09:00:00')), NOW())
FROM rt_billing_master bm
LEFT JOIN rt_patient_registration_ext pe ON pe.HospitalId = bm.HospitalId AND pe.HospitalPID = bm.PID
LEFT JOIN patients_info.pi_master m ON m.PatientGuid = UUID_TO_BIN(pe.PatientGuid, 1)
LEFT JOIN rt_staff st ON st.HospitalId = bm.HospitalId AND st.staff_ID = bm.Staff_ID
WHERE bm.Status = 'a'
ORDER BY bm.Billing_Date DESC, bm.IntRecptNo DESC
LIMIT 25;

SELECT 'Migration 006 Completed Successfully' AS Status;
