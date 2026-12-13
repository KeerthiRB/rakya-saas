-- =============================================================================
-- Migration 004: Receipt Registers, OPD Registers, Hospital vs Doctor Account Splits,
--                Per-Register Receipt Titles, Cancellable Category Policy & Minor Masters
-- =============================================================================

USE fintal_billing;

-- -----------------------------------------------------------------------------
-- 1. ALIGN SAAS PACKAGE FEATURE FLAGS (PREMIUM & SUPER_PREMIUM BOTH SUPPORT
--    HOSPITAL vs DOCTOR ACCOUNT SPLITTING, ACCOUNTS & ACCOUNT CLOSURE!)
-- -----------------------------------------------------------------------------

UPDATE rt_saas_package
SET FeaturesJson = JSON_SET(
    FeaturesJson,
    '$.receipt_registries', true,
    '$.per_register_titles', false,
    '$.account_splitting', false,
    '$.multi_account_ledger', false,
    '$.accountwise_report_titles', false,
    '$.fin_year_ipd_reset', false
)
WHERE PackageCode = 'STARTER';

UPDATE rt_saas_package
SET FeaturesJson = JSON_SET(
    FeaturesJson,
    '$.receipt_registries', true,
    '$.per_register_titles', true,
    '$.account_splitting', true,
    '$.multi_account_ledger', true,
    '$.accountwise_report_titles', false,
    '$.fin_year_ipd_reset', true
)
WHERE PackageCode = 'PREMIUM';

UPDATE rt_saas_package
SET FeaturesJson = JSON_SET(
    FeaturesJson,
    '$.receipt_registries', true,
    '$.per_register_titles', true,
    '$.account_splitting', true,
    '$.multi_account_ledger', true,
    '$.accountwise_report_titles', true,
    '$.fin_year_ipd_reset', true
)
WHERE PackageCode = 'SUPER_PREMIUM';

-- Fix legacy rt_functionality ID 23 typo & add missing ID 78
UPDATE rt_functionality SET FunctionalityName = 'Discharge Type Entry' WHERE FunctionalityID = 23;
INSERT IGNORE INTO rt_functionality (HospitalId, FunctionalityID, FunctionalityName)
VALUES (1, 78, 'Allow Credit / Non-Cash Billing Mode');

-- -----------------------------------------------------------------------------
-- 2. RECEIPT REGISTERS, DEPT/STAFF MAPPING, PER-REGISTER TITLES & OPD REGISTERS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rt_receipt_register (
    HospitalId BIGINT NOT NULL,
    RR_ID INT NOT NULL,
    Name VARCHAR(120) NOT NULL,
    PrefixCode VARCHAR(20) NOT NULL DEFAULT 'GEN',
    Description VARCHAR(255) NULL,
    StartingNumber INT NOT NULL DEFAULT 1,
    LastReceiptNumber INT NOT NULL DEFAULT 0,
    Status VARCHAR(15) NOT NULL DEFAULT 'Active',
    PRIMARY KEY (HospitalId, RR_ID)
);

CREATE TABLE IF NOT EXISTS rt_register_department (
    HospitalId BIGINT NOT NULL,
    DC_ID INT NOT NULL,
    Department_ID INT NOT NULL,
    Staff_ID VARCHAR(20) NOT NULL DEFAULT '%',
    RR_ID INT NOT NULL,
    PRIMARY KEY (HospitalId, DC_ID, Department_ID, Staff_ID),
    INDEX idx_reg_dept_rr (HospitalId, RR_ID)
);

CREATE TABLE IF NOT EXISTS rt_receipt_title (
    HospitalId BIGINT NOT NULL,
    RR_ID INT NOT NULL,
    HeaderTitle VARCHAR(200) NOT NULL,
    SubTitle VARCHAR(250) NULL,
    AddressLine VARCHAR(300) NULL,
    City VARCHAR(100) NULL,
    PinCode VARCHAR(20) NULL,
    Phone VARCHAR(80) NULL,
    FooterText VARCHAR(255) NULL DEFAULT 'Authorized Signatory',
    Qualification VARCHAR(150) NULL,
    Specialisation VARCHAR(150) NULL,
    PRIMARY KEY (HospitalId, RR_ID)
);

CREATE TABLE IF NOT EXISTS rt_opd_register (
    HospitalId BIGINT NOT NULL,
    PR_ID INT NOT NULL,
    Name VARCHAR(120) NOT NULL,
    PrefixCode VARCHAR(20) NOT NULL DEFAULT 'OPD',
    Description VARCHAR(255) NULL,
    ResetPolicy VARCHAR(20) NOT NULL DEFAULT 'YEARLY' COMMENT 'NEVER, MONTHLY, YEARLY',
    LastCaseNumber INT NOT NULL DEFAULT 0,
    LastResetDate DATE NULL,
    Status VARCHAR(15) NOT NULL DEFAULT 'Active',
    PRIMARY KEY (HospitalId, PR_ID)
);

CREATE TABLE IF NOT EXISTS rt_opd_register_department (
    HospitalId BIGINT NOT NULL,
    DC_ID INT NOT NULL DEFAULT 1,
    Department_ID INT NOT NULL,
    PR_ID INT NOT NULL,
    PRIMARY KEY (HospitalId, DC_ID, Department_ID),
    INDEX idx_opd_reg_pr (HospitalId, PR_ID)
);

CREATE TABLE IF NOT EXISTS rt_opd_case_register (
    HospitalId BIGINT NOT NULL,
    IntRecptNo INT NOT NULL,
    PR_ID INT NOT NULL,
    PID VARCHAR(50) NOT NULL,
    Staff_ID VARCHAR(20) NOT NULL,
    OpdCaseNo VARCHAR(40) NOT NULL,
    IsReusedFollowUp TINYINT(1) NOT NULL DEFAULT 0,
    CaseDate DATE NOT NULL DEFAULT (CURDATE()),
    PRIMARY KEY (HospitalId, IntRecptNo),
    INDEX idx_opd_case_pid (HospitalId, PID, Staff_ID, CaseDate)
);

-- -----------------------------------------------------------------------------
-- 3. ACCOUNTWISE REPORT HEADERS, CANCELLABLE RECEIPT POLICY, MINOR MASTERS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rt_accountwise_reportheader (
    HospitalId BIGINT NOT NULL,
    Account_ID INT NOT NULL COMMENT '0 = All Accounts Consolidated Header, >0 = Specific Account Header',
    ReportHeader VARCHAR(200) NOT NULL,
    AddressLine VARCHAR(300) NULL,
    City VARCHAR(100) NULL,
    PinCode VARCHAR(20) NULL,
    Phone VARCHAR(80) NULL,
    ReportFooter VARCHAR(255) NULL,
    PRIMARY KEY (HospitalId, Account_ID)
);

CREATE TABLE IF NOT EXISTS rt_cancellable_receipt (
    HospitalId BIGINT NOT NULL,
    DC_ID INT NOT NULL,
    IsCancellable TINYINT(1) NOT NULL DEFAULT 1,
    UpdatedBy VARCHAR(50) NOT NULL DEFAULT 'Admin',
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (HospitalId, DC_ID)
);

CREATE TABLE IF NOT EXISTS rt_patient_occupation (
    HospitalId BIGINT NOT NULL,
    OccupationId INT NOT NULL,
    OccupationName VARCHAR(120) NOT NULL,
    Description VARCHAR(255) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, OccupationId)
);

CREATE TABLE IF NOT EXISTS rt_staff_visit (
    VisitId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    IPD_Registration_No INT NOT NULL,
    Staff_ID VARCHAR(20) NOT NULL,
    VisitDate DATE NOT NULL DEFAULT (CURDATE()),
    VisitTime TIME NOT NULL DEFAULT (CURTIME()),
    VisitAmount DECIMAL(10,2) NOT NULL DEFAULT 500.00,
    Notes VARCHAR(255) NULL,
    CreatedBy VARCHAR(50) NOT NULL DEFAULT 'Reception',
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_staff_visit_ipd (HospitalId, IPD_Registration_No)
);

-- Extend rt_tenant_settings with Financial Year & Per-Module Auto-Print Flags
DROP PROCEDURE IF EXISTS sp_add_col_m004;
DELIMITER $$
CREATE PROCEDURE sp_add_col_m004(IN p_table VARCHAR(64), IN p_col VARCHAR(64), IN p_def VARCHAR(255))
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = 'fintal_billing' AND TABLE_NAME = p_table AND COLUMN_NAME = p_col
    ) THEN
        SET @q = CONCAT('ALTER TABLE ', p_table, ' ADD COLUMN ', p_col, ' ', p_def);
        PREPARE s FROM @q;
        EXECUTE s;
        DEALLOCATE PREPARE s;
    END IF;
END$$
DELIMITER ;

CALL sp_add_col_m004('rt_tenant_settings', 'FinStartDate', "DATE NOT NULL DEFAULT '2026-04-01'");
CALL sp_add_col_m004('rt_tenant_settings', 'FinEndDate', "DATE NOT NULL DEFAULT '2027-03-31'");
CALL sp_add_col_m004('rt_tenant_settings', 'AutoPrintCons', "TINYINT(1) NOT NULL DEFAULT 1");
CALL sp_add_col_m004('rt_tenant_settings', 'AutoPrintOpd', "TINYINT(1) NOT NULL DEFAULT 1");
CALL sp_add_col_m004('rt_tenant_settings', 'AutoPrintInv', "TINYINT(1) NOT NULL DEFAULT 1");
CALL sp_add_col_m004('rt_tenant_settings', 'AutoPrintIpd', "TINYINT(1) NOT NULL DEFAULT 1");
CALL sp_add_col_m004('rt_staff', 'DefaultAccountId', "INT NULL");

DROP PROCEDURE IF EXISTS sp_add_col_m004;

-- -----------------------------------------------------------------------------
-- 4. SEED RECEIPT REGISTERS, TITLES & OPD REGISTERS FOR ALL 3 HOSPITALS
-- -----------------------------------------------------------------------------

-- Hospital 1 (Sanjeevini — mirrors real production Sanjeevini registers!)
INSERT IGNORE INTO rt_receipt_register (HospitalId, RR_ID, Name, PrefixCode, Description, StartingNumber, LastReceiptNumber, Status) VALUES
(1, 1, 'Consultation Register', 'SAN-CONS', 'OPD Consultant Visit Receipts', 1, 0, 'Active'),
(1, 2, 'IPD Final & Admission Register', 'SAN-IPD', 'In-Patient Admission & Final Discharge Receipts', 1, 0, 'Active'),
(1, 3, 'Laboratory Register', 'SAN-LAB', 'Pathology, Biochemistry & Haematology Receipts', 1, 0, 'Active'),
(1, 4, 'OPD Procedure Register', 'SAN-OPD', 'Minor OT, Dressing, ECG & Day-Care Receipts', 1, 0, 'Active'),
(1, 5, 'IPD Advance Register', 'SAN-ADV', 'In-Patient Advance Deposit Receipts', 1, 0, 'Active'),
(1, 6, 'Scan & Ultrasound Register', 'SAN-SCAN', 'USG, X-Ray & Echo Center Receipts', 1, 0, 'Active'),
(1, 7, 'CT & MRI Scan Register', 'SAN-MRI', 'High-Field CT & MRI Imaging Receipts', 1, 0, 'Active');

INSERT IGNORE INTO rt_receipt_title (HospitalId, RR_ID, HeaderTitle, SubTitle, AddressLine, City, PinCode, Phone, FooterText) VALUES
(1, 1, 'SANJEEVINI SUPERSPECIALITY HOSPITAL', '24x7 Neuro, Paediatric, Urology, Ortho & OPD Centre', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'For Sanjeevini Superspeciality Hospital'),
(1, 2, 'SANJEEVINI SUPERSPECIALITY HOSPITAL', 'In-Patient Surgical, ICU & Critical Care Wing', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'For Sanjeevini IPD Billing Desk'),
(1, 3, 'SANJEEVINI DIAGNOSTIC LABORATORY', 'NABL Standard Pathology, Biochemistry & Microbiology', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'For Sanjeevini Laboratory'),
(1, 4, 'SANJEEVINI SUPERSPECIALITY HOSPITAL', 'OPD Procedures, Casualty & Day-Care Unit', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'For Sanjeevini OPD Counter'),
(1, 5, 'SANJEEVINI SUPERSPECIALITY HOSPITAL', 'In-Patient Advance Deposit Receipt', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'Adjust against Final IPD Discharge Bill'),
(1, 6, 'SANJEEVINI SCAN & USG CENTER', 'Digital X-Ray, Colour Doppler & 4D Ultrasound', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'For Sanjeevini Scan Center'),
(1, 7, 'SANJEEVINI CT & MRI SCAN CENTER', 'Multi-Slice Spiral CT & 1.5T MRI Imaging', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'For Sanjeevini MRI Center');

-- Map all active Hospital 1 departments into their Receipt Registers
INSERT IGNORE INTO rt_register_department (HospitalId, DC_ID, Department_ID, Staff_ID, RR_ID)
SELECT 1, d.DC_ID, d.Department_ID, '%',
       CASE
           WHEN d.DC_ID = 1 THEN 1
           WHEN d.DC_ID = 2 THEN 4
           WHEN d.DC_ID = 3 AND UPPER(d.Department_Name) LIKE '%CT%' THEN 7
           WHEN d.DC_ID = 3 AND UPPER(d.Department_Name) LIKE '%MRI%' THEN 7
           WHEN d.DC_ID = 3 AND (UPPER(d.Department_Name) LIKE '%SCAN%' OR UPPER(d.Department_Name) LIKE '%X-RAY%' OR UPPER(d.Department_Name) LIKE '%USG%') THEN 6
           WHEN d.DC_ID = 3 THEN 3
           WHEN d.DC_ID = 4 THEN 2
           WHEN d.DC_ID = 5 THEN 5
           ELSE 1
       END
FROM rt_department d
WHERE d.HospitalId = 1 AND d.DC_ID IN (1, 2, 3, 4, 5);

-- Hospital 2 (Dhanush — PREMIUM) Receipt Registers & Titles
INSERT IGNORE INTO rt_receipt_register (HospitalId, RR_ID, Name, PrefixCode, Description, StartingNumber, LastReceiptNumber, Status) VALUES
(2, 1, 'Dhanush OPD & Consultation Book', 'DHA-OPD', 'OPD Consultation & Procedure Receipts', 1, 0, 'Active'),
(2, 2, 'Dhanush NABL Lab Book', 'DHA-LAB', 'Pathology & Biochemistry Laboratory Receipts', 1, 0, 'Active'),
(2, 3, 'Dhanush CT & MRI Imaging Book', 'DHA-IMG', 'USG, X-Ray, CT & 1.5T MRI Scan Receipts', 1, 0, 'Active'),
(2, 4, 'Dhanush IPD & Advance Book', 'DHA-IPD', 'In-Patient Admission, Advance & Discharge Receipts', 1, 0, 'Active');

INSERT IGNORE INTO rt_receipt_title (HospitalId, RR_ID, HeaderTitle, SubTitle, AddressLine, City, PinCode, Phone, FooterText) VALUES
(2, 1, 'DHANUSH MULTISPECIALITY HOSPITAL', 'Specialty OPD & Day-Care Consultation Wing', 'Sector 24, Navanagar Main Road', 'Bagalkot', '587103', '+91 8354-223344', 'For Dhanush Multispeciality Hospital'),
(2, 2, 'DHANUSH NABL CLINICAL LABORATORY', 'Automated 5-Part Pathology & CLIA Biochemistry', 'Sector 24, Navanagar Main Road', 'Bagalkot', '587103', '+91 8354-223344', 'For Dhanush NABL Lab'),
(2, 3, 'DHANUSH ADVANCED CT & 1.5T MRI CENTRE', 'High-Resolution CT, MRI, Colour Doppler & Digital X-Ray', 'Sector 24, Navanagar Main Road', 'Bagalkot', '587103', '+91 8354-223344', 'For Dhanush Imaging Centre'),
(2, 4, 'DHANUSH MULTISPECIALITY HOSPITAL', 'In-Patient Surgical, ICU & Ward Billing Desk', 'Sector 24, Navanagar Main Road', 'Bagalkot', '587103', '+91 8354-223344', 'For Dhanush IPD Billing');

INSERT IGNORE INTO rt_register_department (HospitalId, DC_ID, Department_ID, Staff_ID, RR_ID)
SELECT 2, d.DC_ID, d.Department_ID, '%',
       CASE
           WHEN d.DC_ID IN (1, 2) THEN 1
           WHEN d.DC_ID = 3 AND d.Department_ID = 1 THEN 2
           WHEN d.DC_ID = 3 THEN 3
           ELSE 4
       END
FROM rt_department d
WHERE d.HospitalId = 2 AND d.DC_ID IN (1, 2, 3, 4, 5);

-- Hospital 3 (Arogya — STARTER) Receipt Registers
INSERT IGNORE INTO rt_receipt_register (HospitalId, RR_ID, Name, PrefixCode, Description, StartingNumber, LastReceiptNumber, Status) VALUES
(3, 1, 'Arogya Main Clinic Receipt Book', 'ARO', 'Unified Clinic OPD, Lab & Nursing Receipts', 1, 0, 'Active');

INSERT IGNORE INTO rt_register_department (HospitalId, DC_ID, Department_ID, Staff_ID, RR_ID)
SELECT 3, d.DC_ID, d.Department_ID, '%', 1
FROM rt_department d
WHERE d.HospitalId = 3 AND d.DC_ID IN (1, 2, 3, 4, 5);

-- OPD Registers (PR_ID) for all 3 hospitals
INSERT IGNORE INTO rt_opd_register (HospitalId, PR_ID, Name, PrefixCode, Description, ResetPolicy, LastCaseNumber, LastResetDate, Status) VALUES
(1, 1, 'General & Specialty OPD Register', 'OPD', 'Annual Outpatient Consultation Case Register', 'YEARLY', 0, CURDATE(), 'Active'),
(1, 2, 'Paediatric & NICU OPD Register', 'PAED', 'Dedicated Mother & Child Outpatient Register', 'MONTHLY', 0, CURDATE(), 'Active'),
(2, 1, 'Dhanush Main OPD Register', 'DOPD', 'Dhanush Annual Outpatient Register', 'YEARLY', 0, CURDATE(), 'Active'),
(3, 1, 'Arogya Daily OPD Register', 'AOPD', 'Primary Care Outpatient Register', 'MONTHLY', 0, CURDATE(), 'Active');

INSERT IGNORE INTO rt_opd_register_department (HospitalId, DC_ID, Department_ID, PR_ID)
SELECT HospitalId, 1, Department_ID, 1
FROM rt_department
WHERE DC_ID = 1 AND HospitalId IN (1, 2, 3);

-- -----------------------------------------------------------------------------
-- 5. SEED HOSPITAL vs DOCTOR ACCOUNTS & REALISTIC REVENUE SPLITS
--    FOR BOTH HOSPITAL 1 (SUPER_PREMIUM) & HOSPITAL 2 (PREMIUM)!
-- -----------------------------------------------------------------------------

-- Normalize legacy Hospital 1 rt_account Account_type (Hospital vs Doctor vs Trust)
UPDATE rt_account
SET Account_type = 'HOSPITAL',
    Account_Number = COALESCE(NULLIF(TRIM(Account_Number), ''), CONCAT('SAN-HOSP-', Account_ID))
WHERE HospitalId = 1 AND Account_ID = 1;

UPDATE rt_account
SET Account_type = 'DOCTOR',
    Account_Number = COALESCE(NULLIF(TRIM(Account_Number), ''), CONCAT('SAN-DOC-', Account_ID))
WHERE HospitalId = 1 AND Account_ID > 1
  AND (UPPER(TRIM(Account_Name)) LIKE 'DR%' OR Account_ID IN (2, 3, 4, 5, 6, 8, 9, 16));

UPDATE rt_account
SET Account_type = 'TRUST',
    Account_Number = COALESCE(NULLIF(TRIM(Account_Number), ''), CONCAT('SAN-ACC-', Account_ID))
WHERE HospitalId = 1 AND (Account_type IS NULL OR TRIM(Account_type) = '');

-- Ensure Hospital 2 (PREMIUM) has Individual Doctor Accounts in rt_account
INSERT IGNORE INTO rt_account (HospitalId, Account_ID, Account_Number, Account_Name, Account_type, Account_Description, Status) VALUES
(2, 3, 'DHA-D101', 'Dr. Arvind Deshpande Account', 'DOCTOR', 'Internal Medicine Consultant Share Account', 'a'),
(2, 4, 'DHA-D102', 'Dr. Kavita Nadkarni Account', 'DOCTOR', 'OBG Consultant Share Account', 'a'),
(2, 5, 'DHA-D103', 'Dr. Mahesh Patil Account', 'DOCTOR', 'Orthopaedics Consultant Share Account', 'a'),
(2, 6, 'DHA-D104', 'Dr. Sneha Kulkarni Account', 'DOCTOR', 'Paediatrics Consultant Share Account', 'a'),
(2, 7, 'DHA-D105', 'Dr. Rajeshwar Rao Account', 'DOCTOR', 'Cardiology Consultant Share Account', 'a');

-- Link Hospital 1 & Hospital 2 doctors to their DefaultAccountId on rt_staff
UPDATE rt_staff SET DefaultAccountId = 2 WHERE HospitalId = 1 AND staff_ID = '2';
UPDATE rt_staff SET DefaultAccountId = 3 WHERE HospitalId = 1 AND staff_ID = '3';
UPDATE rt_staff SET DefaultAccountId = 4 WHERE HospitalId = 1 AND staff_ID = '4';
UPDATE rt_staff SET DefaultAccountId = 5 WHERE HospitalId = 1 AND staff_ID = '5';
UPDATE rt_staff SET DefaultAccountId = 6 WHERE HospitalId = 1 AND staff_ID = '6';
UPDATE rt_staff SET DefaultAccountId = 8 WHERE HospitalId = 1 AND staff_ID = '8';
UPDATE rt_staff SET DefaultAccountId = 9 WHERE HospitalId = 1 AND staff_ID = '9';
UPDATE rt_staff SET DefaultAccountId = 16 WHERE HospitalId = 1 AND staff_ID = '16';

UPDATE rt_staff SET DefaultAccountId = 3 WHERE HospitalId = 2 AND staff_ID = 'D101';
UPDATE rt_staff SET DefaultAccountId = 4 WHERE HospitalId = 2 AND staff_ID = 'D102';
UPDATE rt_staff SET DefaultAccountId = 5 WHERE HospitalId = 2 AND staff_ID = 'D103';
UPDATE rt_staff SET DefaultAccountId = 6 WHERE HospitalId = 2 AND staff_ID = 'D104';
UPDATE rt_staff SET DefaultAccountId = 7 WHERE HospitalId = 2 AND staff_ID = 'D105';

-- Seed Default Staff-Level Hospital vs Doctor Revenue Splits (DC_ID=0, Dept=0, Service=0, Staff_ID=<doc>)
-- Hospital 1 (Sanjeevini real production split: 35% Hospital Acc + 65% Doctor Acc!)
INSERT INTO rt_service_account_split (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID, Account_ID, Percentage, Status, CreatedBy)
SELECT 1, 0, 0, 0, s.staff_ID, 1, 35.00, 'a', 'admin'
FROM rt_staff s
WHERE s.HospitalId = 1 AND s.DefaultAccountId IS NOT NULL AND s.DefaultAccountId > 1
  AND NOT EXISTS (SELECT 1 FROM rt_service_account_split x WHERE x.HospitalId = 1 AND x.DC_ID = 0 AND x.Department_ID = 0 AND x.Service_ID = 0 AND x.Staff_ID = s.staff_ID AND x.Account_ID = 1);

INSERT INTO rt_service_account_split (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID, Account_ID, Percentage, Status, CreatedBy)
SELECT 1, 0, 0, 0, s.staff_ID, s.DefaultAccountId, 65.00, 'a', 'admin'
FROM rt_staff s
WHERE s.HospitalId = 1 AND s.DefaultAccountId IS NOT NULL AND s.DefaultAccountId > 1
  AND NOT EXISTS (SELECT 1 FROM rt_service_account_split x WHERE x.HospitalId = 1 AND x.DC_ID = 0 AND x.Department_ID = 0 AND x.Service_ID = 0 AND x.Staff_ID = s.staff_ID AND x.Account_ID = s.DefaultAccountId);

-- Hospital 2 (Dhanush PREMIUM: 30% Hospital Main Account + 70% Consultant Doctor Account!)
INSERT INTO rt_service_account_split (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID, Account_ID, Percentage, Status, CreatedBy)
SELECT 2, 0, 0, 0, s.staff_ID, 1, 30.00, 'a', 'dhanush.admin'
FROM rt_staff s
WHERE s.HospitalId = 2 AND s.DefaultAccountId IS NOT NULL AND s.DefaultAccountId > 1
  AND NOT EXISTS (SELECT 1 FROM rt_service_account_split x WHERE x.HospitalId = 2 AND x.DC_ID = 0 AND x.Department_ID = 0 AND x.Service_ID = 0 AND x.Staff_ID = s.staff_ID AND x.Account_ID = 1);

INSERT INTO rt_service_account_split (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID, Account_ID, Percentage, Status, CreatedBy)
SELECT 2, 0, 0, 0, s.staff_ID, s.DefaultAccountId, 70.00, 'a', 'dhanush.admin'
FROM rt_staff s
WHERE s.HospitalId = 2 AND s.DefaultAccountId IS NOT NULL AND s.DefaultAccountId > 1
  AND NOT EXISTS (SELECT 1 FROM rt_service_account_split x WHERE x.HospitalId = 2 AND x.DC_ID = 0 AND x.Department_ID = 0 AND x.Service_ID = 0 AND x.Staff_ID = s.staff_ID AND x.Account_ID = s.DefaultAccountId);

-- Department Default Accounts (rt_account_department)
INSERT IGNORE INTO rt_account_department (HospitalId, DC_ID, Department_ID, Account_ID) VALUES
(1, 3, 2, 1), (1, 4, 1, 1), (1, 6, 1, 1),
(2, 3, 1, 1), (2, 3, 2, 2), (2, 3, 3, 2), (2, 4, 1, 1);

-- Account-Wise Custom Report Headers (rt_accountwise_reportheader)
INSERT IGNORE INTO rt_accountwise_reportheader (HospitalId, Account_ID, ReportHeader, AddressLine, City, PinCode, Phone, ReportFooter) VALUES
(1, 0, 'SANJEEVINI SUPERSPECIALITY HOSPITAL - CONSOLIDATED ACCOUNTS', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'Verified by Accounts & Finance Desk'),
(1, 1, 'SANJEEVINI HOSPITAL MAIN OPERATING ACCOUNT', 'Station Road, Near Gol Gumbaz Circle', 'Vijayapur', '586101', '+91 8352-251234', 'Hospital Share Statement'),
(1, 4, 'DR. M. M. PATIL - CONSULTANT ACCOUNT STATEMENT', 'Sanjeevini Superspeciality Hospital', 'Vijayapur', '586101', '+91 8352-251234', 'Consultant Doctor Share Payout Statement'),
(2, 0, 'DHANUSH DIAGNOSTICS & MULTISPECIALITY - ACCOUNTS STATEMENT', 'Sector 24, Navanagar Main Road', 'Bagalkot', '587103', '+91 8354-223344', 'Accounts Department'),
(2, 2, 'DHANUSH ADVANCED CT & 1.5T MRI TRUST ACCOUNT', 'Sector 24, Navanagar Main Road', 'Bagalkot', '587103', '+91 8354-223344', 'Imaging Division Statement');

-- -----------------------------------------------------------------------------
-- 6. SEED CANCELLABLE RECEIPT POLICY & MINOR MASTERS
-- -----------------------------------------------------------------------------

-- Legacy rt_cancellable_receipt default: Consultation(1), OPD(2), Inv(3) allowed; IPD(4) & Advance(5) protected!
INSERT IGNORE INTO rt_cancellable_receipt (HospitalId, DC_ID, IsCancellable, UpdatedBy) VALUES
(1, 1, 1, 'admin'), (1, 2, 1, 'admin'), (1, 3, 1, 'admin'), (1, 4, 0, 'admin'), (1, 5, 0, 'admin'),
(2, 1, 1, 'dhanush.admin'), (2, 2, 1, 'dhanush.admin'), (2, 3, 1, 'dhanush.admin'), (2, 4, 0, 'dhanush.admin'), (2, 5, 0, 'dhanush.admin'),
(3, 1, 0, 'arogya.desk'), (3, 2, 0, 'arogya.desk'), (3, 3, 0, 'arogya.desk'), (3, 4, 0, 'arogya.desk'), (3, 5, 0, 'arogya.desk');

-- Patient Occupations Master (all 3 hospitals)
INSERT IGNORE INTO rt_patient_occupation (HospitalId, OccupationId, OccupationName, Description, Status) VALUES
(1, 1, 'Agriculture / Farmer', 'Rural farming sector', 'a'),
(1, 2, 'Government Employee', 'State / Central Govt staff', 'a'),
(1, 3, 'Private Sector / IT', 'Salaried private employee', 'a'),
(1, 4, 'Business / Self-Employed', 'Trade & commerce', 'a'),
(1, 5, 'Student', 'School / College student', 'a'),
(1, 6, 'Homemaker', 'Household management', 'a'),
(1, 7, 'Retired / Senior Citizen', 'Pensioner / Senior', 'a'),
(2, 1, 'Agriculture / Farmer', 'Farming sector', 'a'),
(2, 2, 'Government Employee', 'Govt sector', 'a'),
(2, 3, 'Private / Corporate', 'Private sector', 'a'),
(2, 4, 'Student', 'Student', 'a'),
(3, 1, 'Private / IT Employee', 'Urban salaried', 'a'),
(3, 2, 'Business / Self-Employed', 'Self-employed', 'a'),
(3, 3, 'Senior Citizen / Retired', 'Senior citizen', 'a');

-- Seed Job Categories & Qualifications for Hospital 2 & 3 (Hospital 1 already seeded)
INSERT IGNORE INTO rt_job_category (HospitalId, category_ID, Category_Name, Category_Description, Create_User_ID, Create_Dt_Tm, Update_User_ID, Update_Dt_Tm) VALUES
(2, 1, 'Internal Doctor', 'Full-time Hospital Consultant', 'admin', NOW(), 'admin', NOW()),
(2, 2, 'Visiting Specialist', 'Visiting / On-call Consultant', 'admin', NOW(), 'admin', NOW()),
(2, 3, 'Pathologist / Radiologist', 'Diagnostic Specialist', 'admin', NOW(), 'admin', NOW()),
(2, 4, 'Billing & Front Desk', 'Reception & Cashier Staff', 'admin', NOW(), 'admin', NOW()),
(3, 1, 'Internal Doctor', 'Resident Physician', 'admin', NOW(), 'admin', NOW()),
(3, 2, 'Nursing & Reception', 'Clinic Support Staff', 'admin', NOW(), 'admin', NOW());

INSERT IGNORE INTO rt_staffqualification (HospitalId, StaffQual_ID, StaffQual_Name, StaffQual_Description, CreateUser, CreateDate, CreateTime, UpdateUser, UpdateDate, UpdateTime) VALUES
(2, 1, 'MBBS', 'Bachelor of Medicine & Surgery', 'admin', CURDATE(), CURTIME(), 'admin', CURDATE(), CURTIME()),
(2, 2, 'MBBS, MD (Internal Medicine)', 'General Medicine Specialist', 'admin', CURDATE(), CURTIME(), 'admin', CURDATE(), CURTIME()),
(2, 3, 'MBBS, MS (Ortho)', 'Orthopaedic Surgeon', 'admin', CURDATE(), CURTIME(), 'admin', CURDATE(), CURTIME()),
(2, 4, 'MBBS, MS (OBG)', 'Obstetrics & Gynaecology', 'admin', CURDATE(), CURTIME(), 'admin', CURDATE(), CURTIME()),
(2, 5, 'MBBS, MD, DM (Cardiology)', 'Super-Specialist Cardiologist', 'admin', CURDATE(), CURTIME(), 'admin', CURDATE(), CURTIME()),
(3, 1, 'MBBS, DFM', 'Family Medicine Physician', 'admin', CURDATE(), CURTIME(), 'admin', CURDATE(), CURTIME()),
(3, 2, 'MBBS, DCH', 'Paediatrics Specialist', 'admin', CURDATE(), CURTIME(), 'admin', CURDATE(), CURTIME());

SELECT 'Migration 004 Completed Successfully' AS Status;
