-- =============================================================================
-- Migration 003: Complete Fintal Cloud SaaS Multi-Tenant Schema & Seed Data
-- Covers:
--   1. SaaS Commercial Packages (STARTER, PREMIUM, SUPER_PREMIUM), Licensing & RBAC
--   2. Complete IPD Lifecycle (Building/Floor/Ward/Room, Admission, Transfer, Discharge, Rent Cutoff)
--   3. Dues / Credit Settlement, Banks & Cheque Encashment
--   4. Expenditure Management, Multi-Account Splits, Account Closure & General Ledger
--   5. Patient SubGroups, Group Tariffs, Insurance/TPA Fixed Packages, Birth & Death Registers, Audit Logs
--   6. Reference Tenant #3 (Arogya Primary Care & Nursing Home — STARTER Package)
-- =============================================================================

USE fintal_billing;

-- -----------------------------------------------------------------------------
-- 1. SAAS COMMERCIAL PACKAGES, LICENSING & RBAC
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rt_saas_package (
    PackageCode VARCHAR(30) NOT NULL PRIMARY KEY,
    DisplayName VARCHAR(80) NOT NULL,
    Tagline VARCHAR(200) NOT NULL,
    MonthlyPriceInr DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    MaxUsers INT NOT NULL DEFAULT 1,
    MaxDeptsPerCategory INT NOT NULL DEFAULT 1,
    MaxBuildings INT NOT NULL DEFAULT 1,
    MaxFloors INT NOT NULL DEFAULT 1,
    MaxWards INT NOT NULL DEFAULT 1,
    DefaultReceiptQuota INT NOT NULL DEFAULT 2500,
    AllowCustomPidFormat TINYINT(1) NOT NULL DEFAULT 0,
    AllowFollowUpFeeDiff TINYINT(1) NOT NULL DEFAULT 0,
    FeaturesJson JSON NOT NULL,
    SortOrder INT NOT NULL DEFAULT 1
);

INSERT INTO rt_saas_package (
    PackageCode, DisplayName, Tagline, MonthlyPriceInr,
    MaxUsers, MaxDeptsPerCategory, MaxBuildings, MaxFloors, MaxWards,
    DefaultReceiptQuota, AllowCustomPidFormat, AllowFollowUpFeeDiff, FeaturesJson, SortOrder
) VALUES
(
    'STARTER',
    'Fintal Starter',
    'Single-desk clinic & small nursing home billing (OPD, Lab, Basic IPD)',
    1999.00,
    1, 1, 1, 1, 1,
    2500, 0, 0,
    JSON_OBJECT(
        'core_billing', true,
        'ipd_core', true,
        'patient_search_edit', false,
        'ipd_ward_transfer', false,
        'birth_death_register', false,
        'receipt_cancellation', false,
        'multi_user_rbac', false,
        'due_collection', false,
        'diagnosis_master', false,
        'receipt_report_titles', false,
        'reports_premium', false,
        'ipd_credit_investigation', false,
        'expenditure_module', false,
        'multi_account_ledger', false,
        'patient_group_tariffs', false,
        'insurance_tpa', false,
        'cheque_encashment', false,
        'checkin_checkout_policy', false,
        'reports_census_audit', false
    ),
    1
),
(
    'PREMIUM',
    'Fintal Premium',
    'Multi-user hospital ops with IPD Ward Transfers, Dues, Vital Registers & MIS Reports',
    4999.00,
    150, 100, 100, 100, 100,
    25000, 1, 1,
    JSON_OBJECT(
        'core_billing', true,
        'ipd_core', true,
        'patient_search_edit', true,
        'ipd_ward_transfer', true,
        'birth_death_register', true,
        'receipt_cancellation', true,
        'multi_user_rbac', true,
        'due_collection', true,
        'diagnosis_master', true,
        'receipt_report_titles', true,
        'reports_premium', true,
        'ipd_credit_investigation', false,
        'expenditure_module', false,
        'multi_account_ledger', false,
        'patient_group_tariffs', false,
        'insurance_tpa', false,
        'cheque_encashment', false,
        'checkin_checkout_policy', false,
        'reports_census_audit', false
    ),
    2
),
(
    'SUPER_PREMIUM',
    'Fintal Super Premium',
    'Enterprise multispeciality suite with Multi-Account Ledger, Expenditure, TPA/Insurance & Census Audit',
    9999.00,
    500, 500, 500, 500, 500,
    100000, 1, 1,
    JSON_OBJECT(
        'core_billing', true,
        'ipd_core', true,
        'patient_search_edit', true,
        'ipd_ward_transfer', true,
        'birth_death_register', true,
        'receipt_cancellation', true,
        'multi_user_rbac', true,
        'due_collection', true,
        'diagnosis_master', true,
        'receipt_report_titles', true,
        'reports_premium', true,
        'ipd_credit_investigation', true,
        'expenditure_module', true,
        'multi_account_ledger', true,
        'patient_group_tariffs', true,
        'insurance_tpa', true,
        'cheque_encashment', true,
        'checkin_checkout_policy', true,
        'reports_census_audit', true
    ),
    3
)
ON DUPLICATE KEY UPDATE
    DisplayName = VALUES(DisplayName),
    Tagline = VALUES(Tagline),
    MonthlyPriceInr = VALUES(MonthlyPriceInr),
    MaxUsers = VALUES(MaxUsers),
    MaxDeptsPerCategory = VALUES(MaxDeptsPerCategory),
    MaxBuildings = VALUES(MaxBuildings),
    MaxFloors = VALUES(MaxFloors),
    MaxWards = VALUES(MaxWards),
    DefaultReceiptQuota = VALUES(DefaultReceiptQuota),
    AllowCustomPidFormat = VALUES(AllowCustomPidFormat),
    AllowFollowUpFeeDiff = VALUES(AllowFollowUpFeeDiff),
    FeaturesJson = VALUES(FeaturesJson);

CREATE TABLE IF NOT EXISTS rt_tenant_license (
    HospitalId BIGINT NOT NULL PRIMARY KEY,
    PackageCode VARCHAR(30) NOT NULL DEFAULT 'STARTER',
    LicenseStatus VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    LicenseKey VARCHAR(100) NULL,
    MaxReceiptsAllowed INT NOT NULL DEFAULT 2500,
    BaseReceiptOffset INT NOT NULL DEFAULT 0,
    ActivatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ExpiresAt DATETIME NOT NULL DEFAULT (DATE_ADD(CURRENT_TIMESTAMP, INTERVAL 1 YEAR)),
    UpdatedBy VARCHAR(50) NOT NULL DEFAULT 'SaaS-Admin',
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rt_license_audit (
    AuditId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    OldPackageCode VARCHAR(30) NULL,
    NewPackageCode VARCHAR(30) NOT NULL,
    OldQuota INT NOT NULL DEFAULT 0,
    NewQuota INT NOT NULL DEFAULT 0,
    LicenseKeyUsed VARCHAR(100) NULL,
    Notes VARCHAR(255) NULL,
    ChangedBy VARCHAR(50) NOT NULL DEFAULT 'SaaS-Admin',
    ChangedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_lic_audit_hosp (HospitalId, ChangedAt)
);

CREATE TABLE IF NOT EXISTS rt_access_table (
    HospitalId BIGINT NOT NULL,
    Access_Code INT NOT NULL,
    Description VARCHAR(100) NOT NULL,
    FunctionalityID TEXT NOT NULL,
    IsSystemRole TINYINT(1) NOT NULL DEFAULT 0,
    PRIMARY KEY (HospitalId, Access_Code)
);

CREATE TABLE IF NOT EXISTS rt_user_accounts (
    HospitalId BIGINT NOT NULL,
    UserId INT NOT NULL,
    Username VARCHAR(50) NOT NULL,
    FullName VARCHAR(120) NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    Access_Code INT NOT NULL DEFAULT 2,
    Email VARCHAR(150) NULL,
    Phone VARCHAR(30) NULL,
    Status VARCHAR(15) NOT NULL DEFAULT 'Active',
    LastLoginAt DATETIME NULL,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (HospitalId, UserId),
    UNIQUE KEY uq_hosp_username (HospitalId, Username)
);

-- Extend rt_tenant_settings safely with Receipt/Report Titles & Check-In/Check-Out Cutoff Hours
DROP PROCEDURE IF EXISTS sp_add_col_if_missing;
DELIMITER $$
CREATE PROCEDURE sp_add_col_if_missing(IN p_table VARCHAR(64), IN p_col VARCHAR(64), IN p_def VARCHAR(255))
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

CALL sp_add_col_if_missing('rt_tenant_settings', 'ReportTitle', "VARCHAR(200) NULL");
CALL sp_add_col_if_missing('rt_tenant_settings', 'ConsultationReceiptTitle', "VARCHAR(120) NOT NULL DEFAULT 'OPD CONSULTATION RECEIPT'");
CALL sp_add_col_if_missing('rt_tenant_settings', 'OpdReceiptTitle', "VARCHAR(120) NOT NULL DEFAULT 'OPD PROCEDURE RECEIPT'");
CALL sp_add_col_if_missing('rt_tenant_settings', 'InvestigationReceiptTitle', "VARCHAR(120) NOT NULL DEFAULT 'DIAGNOSTIC & LAB RECEIPT'");
CALL sp_add_col_if_missing('rt_tenant_settings', 'IpdReceiptTitle', "VARCHAR(120) NOT NULL DEFAULT 'IPD FINAL DISCHARGE BILL'");
CALL sp_add_col_if_missing('rt_tenant_settings', 'AutoPrintReceipt', "TINYINT(1) NOT NULL DEFAULT 1");
CALL sp_add_col_if_missing('rt_tenant_settings', 'CheckInHour', "INT NOT NULL DEFAULT 12");
CALL sp_add_col_if_missing('rt_tenant_settings', 'CheckOutHour', "INT NOT NULL DEFAULT 12");
CALL sp_add_col_if_missing('rt_tenant_settings', 'EnableCheckInCheckOut', "TINYINT(1) NOT NULL DEFAULT 1");

DROP PROCEDURE IF EXISTS sp_add_col_if_missing;

-- -----------------------------------------------------------------------------
-- 2. IPD INFRASTRUCTURE, BED OCCUPANCY & LIFECYCLE TABLES
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rt_building (
    HospitalId BIGINT NOT NULL,
    Building_ID INT NOT NULL,
    Building_Name VARCHAR(120) NOT NULL,
    Building_Description VARCHAR(255) NULL,
    Building_Address VARCHAR(255) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, Building_ID)
);

CREATE TABLE IF NOT EXISTS rt_floor (
    HospitalId BIGINT NOT NULL,
    Floor_ID INT NOT NULL,
    Building_ID INT NOT NULL DEFAULT 1,
    Floor_Name VARCHAR(100) NOT NULL,
    Floor_Description VARCHAR(255) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, Floor_ID)
);

CREATE TABLE IF NOT EXISTS rt_ward (
    HospitalId BIGINT NOT NULL,
    Ward_ID INT NOT NULL,
    Ward_Name VARCHAR(120) NOT NULL,
    Ward_Description VARCHAR(255) NULL,
    Ward_Type VARCHAR(40) NOT NULL DEFAULT 'GENERAL',
    RegistrationDepartment_ID INT NOT NULL DEFAULT 1,
    RegistrationService_ID INT NOT NULL DEFAULT 1,
    RoomRentDeptID INT NOT NULL DEFAULT 1,
    RoomRentServiceID INT NOT NULL DEFAULT 1,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, Ward_ID)
);

CREATE TABLE IF NOT EXISTS rt_room (
    HospitalId BIGINT NOT NULL,
    Room_ID INT NOT NULL,
    Room_No VARCHAR(30) NOT NULL,
    Room_Name VARCHAR(80) NOT NULL,
    Room_Description VARCHAR(255) NULL,
    Building_ID INT NOT NULL DEFAULT 1,
    Floor_ID INT NOT NULL DEFAULT 1,
    Ward_ID INT NOT NULL DEFAULT 1,
    Room_Max_No_Beds INT NOT NULL DEFAULT 1,
    Admitted_Patients INT NOT NULL DEFAULT 0,
    Room_Rent DECIMAL(10,2) NOT NULL DEFAULT 500.00,
    Room_Status CHAR(1) NOT NULL DEFAULT 'e' COMMENT 'e=Available, a=Occupied/Full',
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, Room_ID),
    INDEX idx_room_hosp_ward (HospitalId, Building_ID, Floor_ID, Ward_ID)
);

CREATE TABLE IF NOT EXISTS rt_ipd_registration_no (
    HospitalId BIGINT NOT NULL,
    ScopeId INT NOT NULL COMMENT '0 = Global IPD_Registration_No, >0 = Building_ID IPD_Patient_No',
    LastNumber INT NOT NULL DEFAULT 0,
    PRIMARY KEY (HospitalId, ScopeId)
);

CREATE TABLE IF NOT EXISTS rt_discharge_type (
    HospitalId BIGINT NOT NULL,
    DischargeID INT NOT NULL,
    DischargeType VARCHAR(120) NOT NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, DischargeID)
);

CREATE TABLE IF NOT EXISTS rt_diagnosis_master (
    HospitalId BIGINT NOT NULL,
    DiagnosisId INT NOT NULL,
    DiagnosisCode VARCHAR(20) NULL,
    DiagnosisName VARCHAR(200) NOT NULL,
    Category VARCHAR(80) NULL DEFAULT 'General Medicine',
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, DiagnosisId)
);

CREATE TABLE IF NOT EXISTS rt_ipd_master (
    HospitalId BIGINT NOT NULL,
    IPD_Registration_No INT NOT NULL,
    IPD_Patient_No INT NOT NULL DEFAULT 1,
    PID VARCHAR(50) NOT NULL,
    DOA DATE NOT NULL,
    TOA TIME NOT NULL,
    DOD DATE NULL,
    TOD TIME NULL,
    Room_ID INT NOT NULL,
    Building_ID INT NOT NULL DEFAULT 1,
    IPD_Status CHAR(1) NOT NULL DEFAULT 'a' COMMENT 'a=Admitted, d=Discharged',
    IntRecptNo INT NULL COMMENT 'Final discharge receipt number',
    AdmissionIntRecptNo INT NULL COMMENT 'Initial admission receipt number',
    DischargeID INT NULL,
    DischargeNotes TEXT NULL,
    CreateUserID VARCHAR(60) NULL,
    CreateDate DATE NOT NULL DEFAULT (CURDATE()),
    CreateTime TIME NOT NULL DEFAULT (CURTIME()),
    UpdateUserID VARCHAR(60) NULL,
    UpdateDate DATE NULL,
    UpdateTime TIME NULL,
    PRIMARY KEY (HospitalId, IPD_Registration_No),
    INDEX idx_ipd_hosp_status (HospitalId, IPD_Status),
    INDEX idx_ipd_hosp_pid (HospitalId, PID)
);

CREATE TABLE IF NOT EXISTS rt_ipd_detail (
    DetailId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    IPD_Registration_No INT NOT NULL,
    Room_ID INT NOT NULL,
    Staff_ID VARCHAR(20) NOT NULL,
    DOA DATE NOT NULL,
    TOA TIME NOT NULL,
    DOD DATE NULL,
    TOD TIME NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a' COMMENT 'a=Active segment, c=Changed/Transferred, d=Discharged',
    PrimDiagId INT NULL,
    PrimDiagText VARCHAR(255) NULL,
    SecDiagId INT NULL,
    SecDiagText VARCHAR(255) NULL,
    ReferringDocId INT NOT NULL DEFAULT 1,
    TransferReason VARCHAR(255) NULL,
    INDEX idx_ipd_det_hosp_reg (HospitalId, IPD_Registration_No, Status)
);

-- -----------------------------------------------------------------------------
-- 3. DUES, PATIENT BALANCE, BANKS & CHEQUE ENCASHMENT
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rt_patient_balance (
    BalanceId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    PID VARCHAR(50) NOT NULL,
    BalanceDate DATE NOT NULL DEFAULT (CURDATE()),
    Amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    Description VARCHAR(255) NULL,
    DC_ID INT NOT NULL DEFAULT 4,
    Department_ID INT NOT NULL DEFAULT 1,
    Account_ID INT NOT NULL DEFAULT 1,
    Status CHAR(1) NOT NULL DEFAULT 'n' COMMENT 'n=Unpaid, p=Paid',
    SettledIntRecptNo INT NULL,
    InsertUserId VARCHAR(50) NULL,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_pat_bal (HospitalId, PID, Status)
);

CREATE TABLE IF NOT EXISTS rt_bank_name (
    HospitalId BIGINT NOT NULL,
    BankId INT NOT NULL,
    BankName VARCHAR(150) NOT NULL,
    BranchName VARCHAR(120) NULL,
    IfscPrefix VARCHAR(20) NULL,
    Status VARCHAR(15) NOT NULL DEFAULT 'Active',
    PRIMARY KEY (HospitalId, BankId)
);

CREATE TABLE IF NOT EXISTS rt_cheque_details (
    SerialNo BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    NonCashReceiptNo INT NOT NULL DEFAULT 1,
    IntRecptNo INT NOT NULL,
    RecptBillDate DATE NOT NULL DEFAULT (CURDATE()),
    PaymentMode VARCHAR(30) NOT NULL DEFAULT 'CHEQUE' COMMENT 'CHEQUE, DD, CARD, UPI, CASH',
    ChequeNumber VARCHAR(50) NULL,
    ChequeAmount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    RoundOff DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    ChequeDate DATE NULL,
    PayableName VARCHAR(150) NULL,
    Narration VARCHAR(255) NULL,
    BankId INT NULL,
    AccountId INT NOT NULL DEFAULT 1,
    EncashStatus CHAR(1) NOT NULL DEFAULT 'p' COMMENT 'p=Pending, e=Encashed',
    EncashDate DATE NULL,
    EncashEntryUser VARCHAR(50) NULL,
    EncashEntryDate DATE NULL,
    EncashIntRecptNo INT NOT NULL DEFAULT 0,
    CreateUserId VARCHAR(50) NULL,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cheque_hosp_status (HospitalId, EncashStatus),
    INDEX idx_cheque_hosp_recpt (HospitalId, IntRecptNo)
);

-- -----------------------------------------------------------------------------
-- 4. EXPENDITURE, MULTI-ACCOUNT REVENUE SPLITTING & ACCOUNT CLOSURE
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rt_expenditure_groups (
    HospitalId BIGINT NOT NULL,
    Group_ID INT NOT NULL,
    Group_Name VARCHAR(120) NOT NULL,
    Group_Description VARCHAR(255) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, Group_ID)
);

CREATE TABLE IF NOT EXISTS rt_expenditure_agency_name (
    HospitalId BIGINT NOT NULL,
    AgencyID INT NOT NULL,
    Name VARCHAR(200) NOT NULL,
    Phone VARCHAR(30) NULL,
    GstNo VARCHAR(25) NULL,
    Description VARCHAR(255) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, AgencyID)
);

CREATE TABLE IF NOT EXISTS rt_expenditure_service (
    HospitalId BIGINT NOT NULL,
    Service_ID INT NOT NULL,
    Group_ID INT NOT NULL DEFAULT 1,
    Service_Name VARCHAR(150) NOT NULL,
    Service_Description VARCHAR(255) NULL,
    Default_Amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    Service_Unit VARCHAR(30) NOT NULL DEFAULT 'Nos',
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, Service_ID)
);

CREATE TABLE IF NOT EXISTS rt_expenditure_masters (
    HospitalId BIGINT NOT NULL,
    IntRecptNo INT NOT NULL,
    VoucherNo VARCHAR(40) NOT NULL,
    Billing_Date DATE NOT NULL DEFAULT (CURDATE()),
    Account_ID INT NOT NULL DEFAULT 1,
    Agency_ID INT NOT NULL DEFAULT 1,
    PaymentMode VARCHAR(30) NOT NULL DEFAULT 'CASH',
    ChequeOrRefNo VARCHAR(64) NULL,
    BankId INT NULL,
    Total_Amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    ExpDetails VARCHAR(500) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    Insert_UserID VARCHAR(50) NOT NULL DEFAULT 'Admin',
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (HospitalId, IntRecptNo),
    INDEX idx_exp_hosp_date (HospitalId, Billing_Date)
);

CREATE TABLE IF NOT EXISTS rt_expenditure_details (
    DetailId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    IntRecptNo INT NOT NULL,
    Group_ID INT NOT NULL DEFAULT 1,
    ExpService_ID INT NOT NULL DEFAULT 1,
    Service_Name VARCHAR(150) NOT NULL,
    Quantity DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    Unit_Amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    Line_Amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    Notes VARCHAR(255) NULL,
    Account_ID INT NOT NULL DEFAULT 1,
    INDEX idx_exp_det (HospitalId, IntRecptNo)
);

CREATE TABLE IF NOT EXISTS rt_account_department (
    HospitalId BIGINT NOT NULL,
    DC_ID INT NOT NULL,
    Department_ID INT NOT NULL,
    Account_ID INT NOT NULL DEFAULT 1,
    PRIMARY KEY (HospitalId, DC_ID, Department_ID)
);

CREATE TABLE IF NOT EXISTS rt_service_account_split (
    SplitId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    DC_ID INT NOT NULL,
    Department_ID INT NOT NULL,
    Service_ID INT NOT NULL,
    Staff_ID VARCHAR(20) NOT NULL DEFAULT '',
    Account_ID INT NOT NULL,
    Percentage DECIMAL(6,2) NOT NULL DEFAULT 100.00,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    CreatedBy VARCHAR(50) NOT NULL DEFAULT 'Admin',
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_srv_acct_split (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID)
);

CREATE TABLE IF NOT EXISTS rt_account_billing_details (
    LedgerId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    IntReceiptNo INT NOT NULL,
    Billing_Detail_Slno INT NOT NULL DEFAULT 1,
    Category_Id INT NOT NULL,
    Department_Id INT NOT NULL,
    Service_Id INT NOT NULL,
    Account_Id INT NOT NULL DEFAULT 1,
    Staff_Id VARCHAR(20) NULL,
    Percentage DECIMAL(6,2) NOT NULL DEFAULT 100.00,
    GrossAmount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    NetSplitAmount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    Billing_Date DATE NOT NULL DEFAULT (CURDATE()),
    Billing_Time TIME NOT NULL DEFAULT (CURTIME()),
    Status CHAR(1) NOT NULL DEFAULT 'a',
    INDEX idx_acct_bill_hosp_date (HospitalId, Account_Id, Billing_Date),
    INDEX idx_acct_bill_recpt (HospitalId, IntReceiptNo)
);

CREATE TABLE IF NOT EXISTS rt_account_close (
    ClosureId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    ClosedBy VARCHAR(60) NOT NULL,
    ClosureDate DATE NOT NULL DEFAULT (CURDATE()),
    ClosureTime TIME NOT NULL DEFAULT (CURTIME()),
    IntRecptNoPrevious INT NOT NULL DEFAULT 0,
    IntRecptNoFinal INT NOT NULL DEFAULT 0,
    CreditIntRecptNoPrevious INT NOT NULL DEFAULT 0,
    CreditIntRecptNoFinal INT NOT NULL DEFAULT 0,
    EncashIntRecptNoPrevious INT NOT NULL DEFAULT 0,
    EncashIntRecptNoFinal INT NOT NULL DEFAULT 0,
    ExpIntRecptNoPrevious INT NOT NULL DEFAULT 0,
    ExpIntRecptNoFinal INT NOT NULL DEFAULT 0,
    TotalCashInflow DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    TotalDigitalInflow DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    TotalEncashedInflow DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    TotalExpenditure DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    NetClosingBalance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    Notes VARCHAR(255) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    INDEX idx_acct_close_hosp (HospitalId, ClosureDate)
);

-- -----------------------------------------------------------------------------
-- 5. PATIENT SUBGROUPS, GROUP TARIFFS, INSURANCE/TPA, VITAL REGISTERS & AUDIT
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS rt_patient_subgroup (
    HospitalId BIGINT NOT NULL,
    SubGroupID INT NOT NULL,
    GroupID INT NOT NULL,
    SubGroupName VARCHAR(120) NOT NULL,
    Description VARCHAR(255) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, SubGroupID),
    INDEX idx_pat_subgrp (HospitalId, GroupID)
);

CREATE TABLE IF NOT EXISTS rt_service_patient_group (
    HospitalId BIGINT NOT NULL,
    DC_ID INT NOT NULL,
    Department_ID INT NOT NULL,
    Service_ID INT NOT NULL,
    PatientGrp_ID INT NOT NULL,
    PatientSubGrp_ID INT NOT NULL DEFAULT 0,
    Service_Amt DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    UpdatedBy VARCHAR(50) NULL DEFAULT 'Admin',
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (HospitalId, DC_ID, Department_ID, Service_ID, PatientGrp_ID, PatientSubGrp_ID)
);

CREATE TABLE IF NOT EXISTS rt_insurance_group (
    HospitalId BIGINT NOT NULL,
    InsuranceGrpID INT NOT NULL,
    InsuranceGrpName VARCHAR(150) NOT NULL,
    TpaCode VARCHAR(40) NULL,
    Description VARCHAR(255) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, InsuranceGrpID)
);

CREATE TABLE IF NOT EXISTS rt_insurance_subgroup (
    HospitalId BIGINT NOT NULL,
    InsuranceSubGrpID INT NOT NULL,
    InsuranceGrpID INT NOT NULL,
    InsuranceSubGrpName VARCHAR(150) NOT NULL,
    Description VARCHAR(255) NULL,
    PackageAmount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, InsuranceSubGrpID),
    INDEX idx_ins_subgrp (HospitalId, InsuranceGrpID)
);

CREATE TABLE IF NOT EXISTS rt_insurance_service_details (
    HospitalId BIGINT NOT NULL,
    InsuranceGrpID INT NOT NULL,
    InsuranceSubGrpID INT NOT NULL,
    DC_ID INT NOT NULL,
    Department_ID INT NOT NULL,
    Service_ID INT NOT NULL,
    CatalogAmount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    InsuranceServiceAmount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (HospitalId, InsuranceGrpID, InsuranceSubGrpID, DC_ID, Department_ID, Service_ID)
);

CREATE TABLE IF NOT EXISTS rt_birth_register (
    HospitalId BIGINT NOT NULL,
    SlNo INT NOT NULL,
    MotherHospitalPID VARCHAR(50) NULL,
    MotherName VARCHAR(150) NOT NULL,
    FatherName VARCHAR(150) NULL,
    BabyName VARCHAR(150) NULL,
    BirthDate DATE NOT NULL,
    BirthTime VARCHAR(20) NOT NULL,
    BabySex VARCHAR(15) NOT NULL DEFAULT 'Female',
    BabyWeightKg DECIMAL(5,2) NOT NULL DEFAULT 3.00,
    DeliveryType VARCHAR(50) NOT NULL DEFAULT 'Normal Vaginal Delivery',
    DoctorName VARCHAR(150) NULL,
    Address VARCHAR(300) NULL,
    MobileNo VARCHAR(25) NULL,
    CreatedBy VARCHAR(50) NULL DEFAULT 'Reception',
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (HospitalId, SlNo)
);

CREATE TABLE IF NOT EXISTS rt_death_register (
    HospitalId BIGINT NOT NULL,
    SlNo INT NOT NULL,
    HospitalPID VARCHAR(50) NULL,
    IPD_Registration_No INT NULL,
    PatientName VARCHAR(150) NOT NULL,
    DeathDate DATE NOT NULL,
    DeathTime VARCHAR(20) NOT NULL,
    Sex VARCHAR(15) NOT NULL DEFAULT 'Male',
    AgeYears INT NOT NULL DEFAULT 0,
    AgeMonths INT NOT NULL DEFAULT 0,
    AgeDays INT NOT NULL DEFAULT 0,
    AgeHours INT NOT NULL DEFAULT 0,
    StayHours DECIMAL(8,1) NOT NULL DEFAULT 0.0,
    CauseOfDeath VARCHAR(500) NOT NULL,
    CertifyingDoctor VARCHAR(150) NULL,
    Address VARCHAR(300) NULL,
    CreatedBy VARCHAR(50) NULL DEFAULT 'Reception',
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (HospitalId, SlNo)
);

CREATE TABLE IF NOT EXISTS rt_patient_audit_log (
    AuditId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    HospitalPID VARCHAR(50) NOT NULL,
    FieldChanged VARCHAR(80) NOT NULL,
    OldValue VARCHAR(255) NULL,
    NewValue VARCHAR(255) NULL,
    UpdatedBy VARCHAR(50) NOT NULL DEFAULT 'Reception',
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pat_audit_hosp (HospitalId, UpdatedAt)
);

-- =============================================================================
-- 6. SEED TENANT #3: AROGYA PRIMARY CARE & NURSING HOME (STARTER PACKAGE)
-- =============================================================================

INSERT INTO patients_info.hospitals (
    HospitalId, Code, Name, CountryIso, StateId, DistrictId, TalukId, City,
    AddressLine1, AddressLine2, PostalCode, Phone, Email, IsActive, CreatedAt, UpdatedAt
) VALUES (
    3, 'ARO-BLR', 'AROGYA PRIMARY CARE & NURSING HOME', 'IN', 11, 1, NULL, 'BENGALURU',
    '42, 4th Cross, Jayanagar 3rd Block', 'Near Cool Joint', '560011',
    '+91 80-26631122', 'care@arogyaclinic.in', 1, NOW(6), NOW(6)
) ON DUPLICATE KEY UPDATE Name = VALUES(Name), City = VALUES(City), IsActive = 1;

INSERT INTO rt_tenant_settings (
    HospitalId, HospitalCode, HospitalDisplayName, Tagline, AddressLine, City, StateName, PinCode,
    Phone, Email, GstNumber, ClinicalRegNumber, UpiMerchantVpa, UpiMerchantName, ReceiptPrefix,
    ConsultationChargesPolicy, DefaultStateId, DefaultDistrictId, DefaultTalukId, ThemePrimaryColor,
    ReportTitle, CheckInHour, CheckOutHour, EnableCheckInCheckOut
) VALUES (
    3, 'ARO-BLR', 'Arogya Primary Care & Nursing Home',
    'Family Medicine, Day Care, Basic Lab & 6-Bed Nursing Home',
    '42, 4th Cross, Jayanagar 3rd Block, Bengaluru', 'Bengaluru', 'Karnataka', '560011',
    '+91 80-26631122 / 9845098450', 'care@arogyaclinic.in',
    '29AAACA5512N1Z9', 'KPME/BLR/2023/04192',
    'arogyaprimarycare@hdfcbank', 'Arogya Primary Care Clinic', 'ARO',
    'SpecificDoctor', 11, 1, NULL, '#047857',
    'Arogya Primary Care & Nursing Home - Jayanagar, Bengaluru', 12, 12, 0
) ON DUPLICATE KEY UPDATE
    HospitalDisplayName = VALUES(HospitalDisplayName),
    UpiMerchantVpa = VALUES(UpiMerchantVpa);

UPDATE rt_tenant_settings
SET ReportTitle = 'Sanjeevini Superspeciality Hospital - Vijayapur (NABH Accredited)'
WHERE HospitalId = 1 AND (ReportTitle IS NULL OR ReportTitle = '');

UPDATE rt_tenant_settings
SET ReportTitle = 'Dhanush Diagnostics & Multispeciality Hospital - Bagalkot'
WHERE HospitalId = 2 AND (ReportTitle IS NULL OR ReportTitle = '');

-- Assign Commercial Packages to the 3 Reference Hospitals
INSERT INTO rt_tenant_license (HospitalId, PackageCode, LicenseStatus, LicenseKey, MaxReceiptsAllowed, BaseReceiptOffset, ActivatedAt, ExpiresAt, UpdatedBy) VALUES
(1, 'SUPER_PREMIUM', 'ACTIVE', 'FINTAL-SUPR-SAN-100000', 100000, (SELECT COALESCE(COUNT(*), 0) FROM rt_billing_master WHERE HospitalId = 1) - 10, NOW(), DATE_ADD(NOW(), INTERVAL 1 YEAR), 'SaaS-Admin'),
(2, 'PREMIUM', 'ACTIVE', 'FINTAL-PREM-DHA-025000', 25000, 0, NOW(), DATE_ADD(NOW(), INTERVAL 1 YEAR), 'SaaS-Admin'),
(3, 'STARTER', 'ACTIVE', 'FINTAL-STRT-ARO-002500', 2500, 0, NOW(), DATE_ADD(NOW(), INTERVAL 1 YEAR), 'SaaS-Admin')
ON DUPLICATE KEY UPDATE
    PackageCode = VALUES(PackageCode),
    LicenseStatus = 'ACTIVE';

-- Ensure BaseReceiptOffset is never negative
UPDATE rt_tenant_license SET BaseReceiptOffset = 0 WHERE BaseReceiptOffset < 0;

-- Seed Starter Hospital #3 Departments (Strictly 1 non-consultation dept per category!)
INSERT IGNORE INTO rt_department (HospitalId, Department_ID, DC_ID, Department_Name, Department_Description, Status) VALUES
(3, 1, 1, 'Dr. Raghuveer Sharma', 'General Family Consultation', 'a'),
(3, 2, 1, 'Dr. Ananya Rao', 'Paediatrics & General OPD', 'a'),
(3, 1, 2, 'OPD Nursing & Dressing', 'ECG, Injection, Nebulisation, Dressing', 'a'),
(3, 1, 3, 'In-House Basic Lab', 'Routine Blood & Urine Diagnostics', 'a'),
(3, 1, 4, 'General Nursing Ward IPD', 'In-Patient Ward & Bed Charges', 'a'),
(3, 1, 5, 'IPD Advance', 'In-Patient Advance Receipts', 'a');

-- Seed Hospital #2 IPD & Advance Departments
INSERT IGNORE INTO rt_department (HospitalId, Department_ID, DC_ID, Department_Name, Department_Description, Status) VALUES
(2, 1, 4, 'IPD General & Specialty Ward', 'Admission, Bed Rent, Nursing & Procedure Charges', 'a'),
(2, 2, 4, 'Operation Theatre & Surgery', 'Surgeon, Anesthetist & OT Complex Charges', 'a'),
(2, 1, 5, 'IPD Advance', 'In-Patient Advance Deposits', 'a');

-- Seed Starter Hospital #3 Staff & Consultation Fees
INSERT IGNORE INTO rt_staff (HospitalId, staff_ID, staff_name, date_of_birth, sex, job_category_ID, status, create_user_ID, create_dt_tm, update_user_ID, update_dt_tm, Specialization, Qualification, Qual_ID) VALUES
(3, 'S1', 'Dr. Raghuveer Sharma', '1980-04-14', 'Male', 1, 'Active', 'admin', NOW(), 'admin', NOW(), 'Family Medicine & Diabetology', 'MBBS, DFM', 1),
(3, 'S2', 'Dr. Ananya Rao', '1986-08-22', 'Female', 1, 'Active', 'admin', NOW(), 'admin', NOW(), 'Paediatrics & General Care', 'MBBS, DCH', 1);

INSERT IGNORE INTO rt_consultation_fees (HospitalId, staff_ID, consultation_fee_1, consultation_fee_2, Max_Consultations, Max_Validation_Days, create_user_ID, FirstConstDeptID, FirstConstSerID, NextConstDeptID, NextConstSerID, create_dt_tm, update_user_ID, update_dt_tm) VALUES
(3, 'S1', 250.00, 250.00, 2, 7, 'admin', 1, 1, 1, 2, NOW(), 'admin', NOW()),
(3, 'S2', 300.00, 300.00, 2, 7, 'admin', 2, 1, 2, 2, NOW(), 'admin', NOW());

-- Seed Services for Hospital #3 (Starter) + IPD Services for Hospitals #1, #2, #3
INSERT IGNORE INTO rt_service (HospitalId, Department_ID, Service_ID, DC_ID, Service_Name, Service_Description, Service_Quantity, Service_Unit, Service_Amount, Status, Amount_Editable, TakeAdvance, Margin, marginStatus, AllowConcession) VALUES
-- Hospital 3 Starter Services
(3, 1, 1, 1, 'First Consultation', 'General Consultation', 1, 'Visit', 250.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 1, 2, 1, 'Follow-up Consultation', 'Follow-up Consultation', 1, 'Visit', 250.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 2, 1, 1, 'First Consultation', 'Paediatric Consultation', 1, 'Visit', 300.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 2, 2, 1, 'Follow-up Consultation', 'Paediatric Follow-up', 1, 'Visit', 300.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 1, 1, 2, 'IM / IV Injection', 'Single Injection Administration', 1, 'Proc', 80.00, 'a', 'Y', 'N', 0, 'n', 'N'),
(3, 1, 2, 2, 'Dressing (Minor)', 'Sterile Wound Dressing', 1, 'Proc', 150.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 1, 3, 2, '12-Lead ECG', 'Resting ECG', 1, 'Test', 200.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(3, 1, 1, 3, 'Complete Blood Count (CBC)', 'Routine Haemogram', 1, 'Test', 280.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(3, 1, 2, 3, 'Fasting Blood Sugar (FBS)', 'Glucometer / Lab FBS', 1, 'Test', 90.00, 'a', 'N', 'N', 0, 'n', 'N'),
(3, 1, 3, 3, 'Urine Routine Microscopy', 'Urine Routine Analysis', 1, 'Test', 120.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(3, 1, 1, 4, 'IPD Admission Fee', 'In-Patient Admission Registration', 1, 'Admit', 250.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 1, 2, 4, 'General Bed Rent', 'Daily Bed & Nursing Stay Charge', 1, 'Day', 800.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 1, 3, 4, 'Doctor Daily Rounds', 'In-Patient Consultant Visit', 1, 'Visit', 350.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 1, 4, 4, 'IV Infusion & Monitoring', '24-Hr Ward Nursing Care', 1, 'Day', 400.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(3, 1, 1, 5, 'IPD Advance Deposit', 'Generic IPD Advance Payment', 1, 'Receipt', 2000.00, 'a', 'Y', 'Y', 0, 'n', 'N'),
-- Hospital 2 IPD Services
(2, 1, 1, 4, 'IPD Admission Charges', 'In-Patient File & Admission Fee', 1, 'Admit', 500.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 2, 4, 'General Ward Room Rent', 'General Ward Bed per Day', 1, 'Day', 1200.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 3, 4, 'Private / Deluxe Room Rent', 'AC Private Room per Day', 1, 'Day', 2800.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 4, 4, 'ICU Bed & Ventilator Care', 'Intensive Care Unit per Day', 1, 'Day', 4500.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 5, 4, 'Consultant Daily Rounds', 'Specialist IPD Visit', 1, 'Visit', 500.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 6, 4, 'Nursing & Monitor Charges', 'Daily Ward Nursing & Vitals', 1, 'Day', 600.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 2, 1, 4, 'Operation Theatre Charges', 'Modular OT Facility', 1, 'Proc', 8500.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 2, 2, 4, 'Surgeon Professional Fee', 'Primary Operating Surgeon', 1, 'Proc', 12000.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 2, 3, 4, 'Anaesthetist Charges', 'Peri-Operative Anaesthesia', 1, 'Proc', 3500.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 1, 5, 'IPD Advance Deposit', 'Generic IPD Advance', 1, 'Receipt', 5000.00, 'a', 'Y', 'Y', 0, 'n', 'N'),
-- Hospital 1 key IPD services ensured realistic rates
(1, 1, 23, 4, 'IPD Admission & File Charges', 'Hospital Admission Registration', 1, 'Admit', 500.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(1, 1, 24, 4, 'Special Room Rent (AC)', 'Private AC Room per Day', 1, 'Day', 2500.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(1, 1, 25, 4, 'NICU / PICU Bed Rent', 'Neonatal/Paediatric ICU per Day', 1, 'Day', 3800.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(1, 1, 26, 4, 'Consultant Daily Visit', 'In-Patient Doctor Rounds', 1, 'Visit', 500.00, 'a', 'Y', 'N', 0, 'n', 'Y');

UPDATE rt_service SET Service_Amount = 1000.00 WHERE HospitalId = 1 AND DC_ID = 4 AND Department_ID = 1 AND Service_ID = 1 AND Service_Amount = 0;
UPDATE rt_service SET Service_Amount = 15000.00 WHERE HospitalId = 1 AND DC_ID = 4 AND Department_ID = 2 AND Service_ID = 1 AND Service_Amount = 0;

-- Seed Hospital #3 Patient Groups & Ref Doctors
INSERT IGNORE INTO rt_patient_group (HospitalId, GroupID, GroupName, SchemeType, DefaultDiscountPercent, AllowsCreditBilling, Status) VALUES
(3, 1, 'General (Self Pay)', 'SELF', 0.00, 0, 'a'),
(3, 2, 'Senior Citizen Care', 'PRIVILEGE', 10.00, 0, 'a');

INSERT IGNORE INTO rt_refdoctor_list (HospitalId, DoctorId, DoctorName, ClinicOrHospital, City, MobileNo, Specialization, Status) VALUES
(3, 1, 'Self / Walk-In', 'Direct Walk-in', 'Bengaluru', NULL, 'General', 'A'),
(3, 2, 'Dr. Mohan Kini', 'Kini Family Clinic', 'Bengaluru', '9845123456', 'General Physician', 'A');

-- -----------------------------------------------------------------------------
-- 7. SEED RBAC ROLES & USERS ACROSS ALL 3 TENANTS
-- -----------------------------------------------------------------------------

INSERT INTO rt_access_table (HospitalId, Access_Code, Description, FunctionalityID, IsSystemRole) VALUES
-- Hospital 1 (SuperPremium)
(1, 0, 'Owner / Super Admin', '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,79', 1),
(1, 1, 'Hospital Administrator', '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,79', 1),
(1, 2, 'Reception & Billing Cashier', '1,2,3,4,5,6,7,8,9,10,24,29,30,33,34,35,36,42,44,49,50,51,55,66,71,72,79', 0),
(1, 3, 'Lab & Diagnostic Operator', '9,10,25,29,30,46,49,66,71,72', 0),
(1, 4, 'Accounts & Finance Manager', '14,18,20,21,24,25,26,28,29,30,32,33,34,39,40,41,42,43,44,52,55,56,66,68,69,76,79', 0),
-- Hospital 2 (Premium)
(2, 0, 'Owner / Super Admin', '1,2,3,4,5,6,7,8,9,11,12,13,15,16,17,19,22,23,24,25,26,27,28,29,30,31,33,34,35,36,41,42,45,46,47,48,49,50,51,53,54,55,57,58,60,61,62,63,64,66,67,68,69,70,71,72,74,75,77,79', 1),
(2, 1, 'Hospital Administrator', '1,2,3,4,5,6,7,8,9,11,12,13,15,16,17,19,22,23,24,25,26,27,28,29,30,31,33,34,35,36,41,42,45,46,47,48,49,50,51,53,54,55,57,58,60,61,62,63,64,66,67,68,69,70,71,72,74,75,77,79', 1),
(2, 2, 'Front Desk Cashier', '1,2,3,4,5,6,7,8,9,24,29,30,33,34,35,36,49,51,55,66,71,72,79', 0),
-- Hospital 3 (Starter — 1 User Quota)
(3, 0, 'Clinic Owner (Starter)', '1,3,6,7,8,9,11,12,13,15,19,23,45,46,47,49,51,53,57,61,63,64,66,71', 1)
ON DUPLICATE KEY UPDATE Description = VALUES(Description), FunctionalityID = VALUES(FunctionalityID);

INSERT IGNORE INTO rt_user_accounts (HospitalId, UserId, Username, FullName, PasswordHash, Access_Code, Email, Phone, Status) VALUES
(1, 1, 'admin', 'Dr. S. B. Sonnad (Owner)', 'SHA256:admin123', 0, 'owner@sanjeevinihospital.in', '9448123456', 'Active'),
(1, 2, 'priya.desk01', 'Priya Kulkarni (Front Desk)', 'SHA256:desk123', 2, 'priya@sanjeevinihospital.in', '9845011122', 'Active'),
(1, 3, 'ravi.accounts', 'Ravi Deshpande (Finance)', 'SHA256:fin123', 4, 'accounts@sanjeevinihospital.in', '9845022233', 'Active'),
(1, 4, 'meera.lab', 'Meera Joshi (Lab Billing)', 'SHA256:lab123', 3, 'lab@sanjeevinihospital.in', '9845033344', 'Active'),
(2, 1, 'dhanush.admin', 'Dr. Arvind Deshpande (Admin)', 'SHA256:admin123', 1, 'admin@dhanushhospital.in', '9880112233', 'Active'),
(2, 2, 'kiran.desk02', 'Kiran Patil (Cashier)', 'SHA256:desk123', 2, 'desk@dhanushhospital.in', '9880445566', 'Active'),
(3, 1, 'arogya.desk', 'Dr. Raghuveer Sharma (Starter)', 'SHA256:starter123', 0, 'care@arogyaclinic.in', '9845098450', 'Active');

-- -----------------------------------------------------------------------------
-- 8. SEED BUILDINGS, FLOORS, WARDS, ROOMS/BEDS, DISCHARGE TYPES & DIAGNOSES
-- -----------------------------------------------------------------------------

-- Buildings
INSERT IGNORE INTO rt_building (HospitalId, Building_ID, Building_Name, Building_Description, Building_Address, Status) VALUES
(1, 1, 'Main Superspeciality Block', 'OPD, Wards, Modular OT & ICU', 'Station Road, Vijayapur', 'a'),
(1, 2, 'Paediatric & NICU Wing', 'Bal Sanjeevini Mother & Child Block', 'Station Road, Vijayapur', 'a'),
(2, 1, 'Dhanush Multispeciality Tower', 'Diagnostic & IPD Surgical Wing', 'Navanagar, Bagalkot', 'a'),
(3, 1, 'Arogya Main Clinic Building', 'Ground Floor OPD & 6-Bed Nursing Ward', 'Jayanagar, Bengaluru', 'a');

-- Floors
INSERT IGNORE INTO rt_floor (HospitalId, Floor_ID, Building_ID, Floor_Name, Floor_Description, Status) VALUES
(1, 1, 1, 'Ground Floor', 'Casualty, General Ward & Diagnostics', 'a'),
(1, 2, 1, 'First Floor', 'ICU, Surgical & Special AC Rooms', 'a'),
(1, 3, 2, 'First Floor (Child Wing)', 'NICU & PICU Complex', 'a'),
(2, 1, 1, 'First Floor', 'General Ward & Deluxe Rooms', 'a'),
(2, 2, 1, 'Second Floor', 'ICU & OT Complex', 'a'),
(3, 1, 1, 'Ground Floor', 'OPD & Nursing Beds', 'a');

-- Wards
INSERT IGNORE INTO rt_ward (HospitalId, Ward_ID, Ward_Name, Ward_Description, Ward_Type, RegistrationDepartment_ID, RegistrationService_ID, RoomRentDeptID, RoomRentServiceID, Status) VALUES
(1, 1, 'General Ward', 'Multi-bed Male & Female General Ward', 'GENERAL', 1, 23, 1, 1, 'a'),
(1, 2, 'Special AC Ward', 'Private Air-Conditioned Suites', 'PRIVATE', 1, 23, 1, 24, 'a'),
(1, 3, 'Adult ICU', '24x7 Intensive Care with Ventilators', 'ICU', 1, 23, 1, 2, 'a'),
(1, 4, 'NICU / PICU', 'Neonatal & Paediatric Critical Care', 'NICU', 1, 23, 1, 25, 'a'),
(2, 1, 'General Ward', 'General In-Patient Ward', 'GENERAL', 1, 1, 1, 2, 'a'),
(2, 2, 'Deluxe Private Rooms', 'AC Private Suites with Attendant Couch', 'PRIVATE', 1, 1, 1, 3, 'a'),
(2, 3, 'Cardiac & Surgical ICU', 'Monitored Critical Care Beds', 'ICU', 1, 1, 1, 4, 'a'),
(3, 1, 'General Nursing Ward', '6-Bed Short-Stay Nursing Ward', 'GENERAL', 1, 1, 1, 2, 'a');

-- Rooms / Beds
INSERT IGNORE INTO rt_room (HospitalId, Room_ID, Room_No, Room_Name, Room_Description, Building_ID, Floor_ID, Ward_ID, Room_Max_No_Beds, Admitted_Patients, Room_Rent, Room_Status, Status) VALUES
-- Hospital 1 (14 beds across 4 wards)
(1, 1, 'GW-01', 'General Bed 1', 'General Ward Bed 1', 1, 1, 1, 1, 0, 1000.00, 'e', 'a'),
(1, 2, 'GW-02', 'General Bed 2', 'General Ward Bed 2', 1, 1, 1, 1, 0, 1000.00, 'e', 'a'),
(1, 3, 'GW-03', 'General Bed 3', 'General Ward Bed 3', 1, 1, 1, 1, 0, 1000.00, 'e', 'a'),
(1, 4, 'GW-04', 'General Bed 4', 'General Ward Bed 4', 1, 1, 1, 1, 0, 1000.00, 'e', 'a'),
(1, 5, 'SP-101', 'Special AC 101', 'Private AC Room with TV & Bath', 1, 2, 2, 1, 0, 2500.00, 'e', 'a'),
(1, 6, 'SP-102', 'Special AC 102', 'Private AC Room with TV & Bath', 1, 2, 2, 1, 0, 2500.00, 'e', 'a'),
(1, 7, 'SP-103', 'Deluxe Suite 103', 'Corner Deluxe Suite', 1, 2, 2, 1, 0, 3200.00, 'e', 'a'),
(1, 8, 'ICU-01', 'ICU Bed 1', 'Ventilator Equipped Bed', 1, 2, 3, 1, 0, 4500.00, 'e', 'a'),
(1, 9, 'ICU-02', 'ICU Bed 2', 'Ventilator Equipped Bed', 1, 2, 3, 1, 0, 4500.00, 'e', 'a'),
(1, 10, 'ICU-03', 'ICU Bed 3', 'Step-Down Monitor Bed', 1, 2, 3, 1, 0, 4000.00, 'e', 'a'),
(1, 11, 'NICU-01', 'NICU Warmer 1', 'Neonatal Radiant Warmer', 2, 3, 4, 1, 0, 3800.00, 'e', 'a'),
(1, 12, 'NICU-02', 'NICU Warmer 2', 'Neonatal Phototherapy Bed', 2, 3, 4, 1, 0, 3800.00, 'e', 'a'),
-- Hospital 2 (8 beds across 3 wards)
(2, 1, 'D-GW1', 'Gen Bed 1', 'General Ward Bed 1', 1, 1, 1, 1, 0, 1200.00, 'e', 'a'),
(2, 2, 'D-GW2', 'Gen Bed 2', 'General Ward Bed 2', 1, 1, 1, 1, 0, 1200.00, 'e', 'a'),
(2, 3, 'D-GW3', 'Gen Bed 3', 'General Ward Bed 3', 1, 1, 1, 1, 0, 1200.00, 'e', 'a'),
(2, 4, 'D-DLX1', 'Deluxe 201', 'Private AC Suite', 1, 1, 2, 1, 0, 2800.00, 'e', 'a'),
(2, 5, 'D-DLX2', 'Deluxe 202', 'Private AC Suite', 1, 1, 2, 1, 0, 2800.00, 'e', 'a'),
(2, 6, 'D-ICU1', 'ICU Bed 1', 'Cardiac ICU Bed', 1, 2, 3, 1, 0, 4500.00, 'e', 'a'),
(2, 7, 'D-ICU2', 'ICU Bed 2', 'Surgical ICU Bed', 1, 2, 3, 1, 0, 4500.00, 'e', 'a'),
-- Hospital 3 Starter (6 beds inside 1 Ward)
(3, 1, 'B-01', 'Nursing Bed 1', 'General Nursing Bed 1', 1, 1, 1, 1, 0, 800.00, 'e', 'a'),
(3, 2, 'B-02', 'Nursing Bed 2', 'General Nursing Bed 2', 1, 1, 1, 1, 0, 800.00, 'e', 'a'),
(3, 3, 'B-03', 'Nursing Bed 3', 'General Nursing Bed 3', 1, 1, 1, 1, 0, 800.00, 'e', 'a'),
(3, 4, 'B-04', 'Nursing Bed 4', 'General Nursing Bed 4', 1, 1, 1, 1, 0, 800.00, 'e', 'a');

-- Discharge Types for all 3 hospitals
INSERT IGNORE INTO rt_discharge_type (HospitalId, DischargeID, DischargeType, Status) VALUES
(1, 1, 'Cured / Recovered', 'a'), (1, 2, 'Improved', 'a'), (1, 3, 'Status Quo', 'a'), (1, 4, 'DAMA / AMA (Against Medical Advice)', 'a'), (1, 5, 'Referred to Higher Centre', 'a'), (1, 6, 'Expired', 'a'),
(2, 1, 'Cured / Recovered', 'a'), (2, 2, 'Improved', 'a'), (2, 3, 'Status Quo', 'a'), (2, 4, 'DAMA / AMA (Against Medical Advice)', 'a'), (2, 5, 'Referred to Higher Centre', 'a'), (2, 6, 'Expired', 'a'),
(3, 1, 'Cured / Recovered', 'a'), (3, 2, 'Improved', 'a'), (3, 3, 'DAMA / AMA', 'a'), (3, 4, 'Referred', 'a');

-- Clinical Diagnoses Master
INSERT IGNORE INTO rt_diagnosis_master (HospitalId, DiagnosisId, DiagnosisCode, DiagnosisName, Category, Status) VALUES
(1, 1, 'A90', 'Dengue Fever with Thrombocytopenia', 'General Medicine', 'a'),
(1, 2, 'I10', 'Essential Hypertension / Hypertensive Urgency', 'Cardiology', 'a'),
(1, 3, 'E11', 'Type 2 Diabetes Mellitus with Ketoacidosis', 'Endocrinology', 'a'),
(1, 4, 'J18', 'Community Acquired Pneumonia (LRTI)', 'Pulmonology', 'a'),
(1, 5, 'K35', 'Acute Appendicitis (Post-Appendectomy)', 'General Surgery', 'a'),
(1, 6, 'S72', 'Fracture Neck of Femur (ORIF)', 'Orthopaedics', 'a'),
(1, 7, 'O80', 'Full-Term Normal Delivery / LSCS', 'OBG', 'a'),
(1, 8, 'P59', 'Neonatal Hyperbilirubinaemia (Jaundice)', 'Paediatrics / NICU', 'a'),
(1, 9, 'N20', 'Renal Calculi / Ureteric Colic', 'Urology', 'a'),
(1, 10, 'I63', 'Acute Ischaemic Stroke / CVA', 'Neurology', 'a'),
(2, 1, 'A90', 'Acute Febrile Illness / Dengue', 'General Medicine', 'a'),
(2, 2, 'O82', 'LSCS / Maternity Care', 'OBG', 'a'),
(2, 3, 'S82', 'Tibia Fracture - Orthopaedic Fixation', 'Orthopaedics', 'a'),
(2, 4, 'I21', 'Acute Coronary Syndrome', 'Cardiology', 'a'),
(3, 1, 'A09', 'Acute Gastroenteritis & Dehydration', 'Family Medicine', 'a'),
(3, 2, 'J06', 'Viral Fever / URTI', 'Family Medicine', 'a');

-- -----------------------------------------------------------------------------
-- 9. SEED BANKS, EXPENDITURE MASTERS, ACCOUNTS, PATIENT SUBGROUPS & INSURANCE
-- -----------------------------------------------------------------------------

INSERT IGNORE INTO rt_bank_name (HospitalId, BankId, BankName, BranchName, IfscPrefix, Status) VALUES
(1, 1, 'State Bank of India (SBI)', 'Station Road Vijayapur', 'SBIN000', 'Active'),
(1, 2, 'HDFC Bank', 'MG Road Vijayapur', 'HDFC000', 'Active'),
(1, 3, 'ICICI Bank', 'BLDE Road Vijayapur', 'ICIC000', 'Active'),
(1, 4, 'Canara Bank', 'Main Branch Vijayapur', 'CNRB000', 'Active'),
(2, 1, 'ICICI Bank', 'Navanagar Bagalkot', 'ICIC000', 'Active'),
(2, 2, 'State Bank of India (SBI)', 'Bagalkot Main', 'SBIN000', 'Active'),
(3, 1, 'HDFC Bank', 'Jayanagar 3rd Block', 'HDFC000', 'Active');

-- Financial Accounts for Hospital 2 & 3 (Hospital 1 already has rt_account rows!)
INSERT IGNORE INTO rt_account (HospitalId, Account_ID, Account_Number, Account_Name, Account_type, Account_Description, Status) VALUES
(2, 1, 'DHA-001', 'Dhanush Hospital Main Account', 'HOSPITAL', 'Primary Hospital Collection Account', 'a'),
(2, 2, 'DHA-002', 'Dhanush Imaging & MRI Trust', 'DIAGNOSTIC', 'CT & 1.5T MRI Revenue Account', 'a'),
(3, 1, 'ARO-001', 'Arogya Primary Care Main Account', 'HOSPITAL', 'Clinic Operating Account', 'a');

-- Sample Service Account Split for Hospital 1 (SuperPremium — sums to 100%)
INSERT IGNORE INTO rt_service_account_split (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID, Account_ID, Percentage, Status, CreatedBy) VALUES
(1, 4, 2, 1, '', 1, 40.00, 'a', 'admin'),
(1, 4, 2, 1, '', 2, 60.00, 'a', 'admin');

-- Expenditure Groups, Agencies & Expense Heads for Hospital 1 (SuperPremium)
INSERT IGNORE INTO rt_expenditure_groups (HospitalId, Group_ID, Group_Name, Group_Description, Status) VALUES
(1, 1, 'Surgicals & Consumables', 'OT gloves, sutures, gauze, syringes', 'a'),
(1, 2, 'Electricity & Generator Fuel', 'HESCOM / KEB power bills & DG diesel', 'a'),
(1, 3, 'Lab Reagents & X-Ray Films', 'Biochemistry kits, haematology reagents, CR films', 'a'),
(1, 4, 'Medical Oxygen & Gases', 'Liquid oxygen & nitrous oxide cylinders', 'a'),
(1, 5, 'Hospital Maintenance & AMC', 'Biomedical AMC, AC, plumbing, housekeeping', 'a'),
(1, 6, 'Stationery & Printing', 'OPD books, receipt rolls, lab report sheets', 'a'),
(1, 7, 'Staff Welfare & Tea/Snacks', 'Duty staff refreshments & uniforms', 'a'),
(1, 8, 'Bio-Medical Waste Management', 'Monthly BMW pickup & compliance', 'a');

INSERT IGNORE INTO rt_expenditure_agency_name (HospitalId, AgencyID, Name, Phone, GstNo, Description, Status) VALUES
(1, 1, 'Cash / Petty Expense', NULL, NULL, 'Direct counter petty cash expenses', 'a'),
(1, 2, 'Surgecon Medical Enterprises', '9845077112', '29AABCS4412D1Z1', 'Surgical consumables & OT kits supplier', 'a'),
(1, 3, 'Vathsa Medi Systems', '9448088223', '29AAACV8821K1Z8', 'Lab reagents & biomedical AMC partner', 'a'),
(1, 4, 'HESCOM Utility Vijayapur', '1912', NULL, 'Electricity utility board', 'a'),
(1, 5, 'Kaveri Medical Oxygen Agencies', '9900155442', '29AADCK1122M1Z4', 'O2 & Nitrous cylinders supplier', 'a');

INSERT IGNORE INTO rt_expenditure_service (HospitalId, Service_ID, Group_ID, Service_Name, Service_Description, Default_Amount, Service_Unit, Status) VALUES
(1, 1, 1, 'OT Surgical Consumables Kit', 'Sterile OT consumables batch', 2500.00, 'Kit', 'a'),
(1, 2, 2, 'DG Generator Diesel Refill', 'High-speed diesel for backup DG', 3500.00, 'Can', 'a'),
(1, 3, 2, 'Monthly Electricity Bill (HESCOM)', 'Hospital power tariff bill', 18500.00, 'Bill', 'a'),
(1, 4, 3, 'CBC & Biochemistry Reagent Pack', 'Automated analyser reagent pack', 4200.00, 'Pack', 'a'),
(1, 5, 4, 'Jumbo Medical Oxygen Cylinder', 'Type-D O2 Cylinder Refill', 650.00, 'Cyl', 'a'),
(1, 6, 5, 'Housekeeping & Disinfectants', 'Phenyl, bleach, OT sanitizers', 1200.00, 'Lot', 'a'),
(1, 7, 6, 'Thermal Rolls & A4 Letterheads', 'Billing counter printing stock', 950.00, 'Box', 'a'),
(1, 8, 7, 'Staff Duty Tea & Refreshments', 'Daily counter & nursing staff tea', 450.00, 'Day', 'a');

-- Patient Sub-Groups for Hospital 1 (SuperPremium)
INSERT IGNORE INTO rt_patient_subgroup (HospitalId, SubGroupID, GroupID, SubGroupName, Description, Status) VALUES
(1, 1, 1, 'Walk-In General', 'Standard retail tariff', 'a'),
(1, 2, 2, 'AB-PMJAY BPL Card', 'Ayushman Bharat cashless scheme', 'a'),
(1, 3, 2, 'AB-PMJAY APL Co-Pay', 'Ayushman Bharat APL 30% co-pay', 'a'),
(1, 4, 3, 'Yashashwini Rural Co-op', 'Karnataka Co-operative Farmer Scheme', 'a'),
(1, 5, 5, 'Star Health Gold Plan', 'Star Health TPA cashless', 'a'),
(1, 6, 7, 'Senior Citizen 60+', '10% Senior Citizen Concession', 'a'),
(1, 7, 8, 'Hospital Staff & Dependents', '25% Staff Privilege Tariff', 'a');

-- Sample Group Tariff Overrides (Hospital 1)
INSERT IGNORE INTO rt_service_patient_group (HospitalId, DC_ID, Department_ID, Service_ID, PatientGrp_ID, PatientSubGrp_ID, Service_Amt, Status, UpdatedBy) VALUES
(1, 3, 2, 1, 8, 7, 90.00, 'a', 'admin'),
(1, 3, 2, 2, 8, 7, 150.00, 'a', 'admin'),
(1, 4, 1, 1, 7, 6, 850.00, 'a', 'admin'),
(1, 4, 1, 24, 5, 5, 2200.00, 'a', 'admin');

-- Insurance / TPA Companies & Fixed Packages with Prorated Services (Hospital 1)
INSERT IGNORE INTO rt_insurance_group (HospitalId, InsuranceGrpID, InsuranceGrpName, TpaCode, Description, Status) VALUES
(1, 1, 'Star Health & Allied Insurance', 'STAR-TPA', 'Cashless & Reimbursement TPA', 'a'),
(1, 2, 'Ayushman Bharat (AB-PMJAY)', 'AB-PMJAY', 'National Health Authority Govt Package', 'a'),
(1, 3, 'Sanjeevini Preventive Health Packages', 'SAN-WELL', 'Fixed-price Master Health Checkup Packages', 'a');

INSERT IGNORE INTO rt_insurance_subgroup (HospitalId, InsuranceSubGrpID, InsuranceGrpID, InsuranceSubGrpName, Description, PackageAmount, Status) VALUES
(1, 1, 3, 'Master Diabetic & Cardiac Checkup', 'Bundled CBC, Hb, Urine & ECG Panel', 450.00, 'a'),
(1, 2, 1, 'Star Maternity Normal Package', 'All-inclusive 3-day maternity stay & delivery', 18000.00, 'a'),
(1, 3, 2, 'AB-PMJAY General Ward Medical Pkg', 'Fixed govt medical management package', 6500.00, 'a');

-- Seed sample Vital Register entries for Hospital 1 so Birth/Death UI looks immediately alive
INSERT IGNORE INTO rt_birth_register (HospitalId, SlNo, MotherHospitalPID, MotherName, FatherName, BabyName, BirthDate, BirthTime, BabySex, BabyWeightKg, DeliveryType, DoctorName, Address, MobileNo, CreatedBy) VALUES
(1, 1, NULL, 'Smt. Kavita Mahantesh Patil', 'Sri Mahantesh Patil', 'B/O Kavita Patil', DATE_SUB(CURDATE(), INTERVAL 2 DAY), '06:42 AM', 'Female', 3.15, 'Normal Vaginal Delivery', 'Dr. Meenakshi Sonnad', 'BLDE Road, Vijayapur', '9845112233', 'priya.desk01'),
(1, 2, NULL, 'Smt. Rajeshwari Basavaraj Biradar', 'Sri Basavaraj Biradar', 'B/O Rajeshwari Biradar', DATE_SUB(CURDATE(), INTERVAL 1 DAY), '02:15 PM', 'Male', 3.40, 'LSCS (Caesarean)', 'Dr. Meenakshi Sonnad', 'Station Road, Vijayapur', '9448556677', 'priya.desk01');

INSERT IGNORE INTO rt_death_register (HospitalId, SlNo, HospitalPID, IPD_Registration_No, PatientName, DeathDate, DeathTime, Sex, AgeYears, AgeMonths, AgeDays, AgeHours, StayHours, CauseOfDeath, CertifyingDoctor, Address, CreatedBy) VALUES
(1, 1, NULL, NULL, 'Sri Ningappa Mallappa Goudar', DATE_SUB(CURDATE(), INTERVAL 5 DAY), '11:20 PM', 'Male', 74, 0, 0, 0, 36.0, 'Cardiorespiratory Arrest secondary to Acute Myocardial Infarction', 'Dr. R. B. Biradar', 'Indi Road, Vijayapur', 'admin');

-- Seed 2 sample Expenditure Vouchers for Hospital 1 so Expenditure & Ledger screens show live data
INSERT IGNORE INTO rt_expenditure_masters (HospitalId, IntRecptNo, VoucherNo, Billing_Date, Account_ID, Agency_ID, PaymentMode, ChequeOrRefNo, BankId, Total_Amount, ExpDetails, Status, Insert_UserID) VALUES
(1, 1, 'SAN-EXP-0001', CURDATE(), 1, 2, 'CASH', NULL, NULL, 2500.00, 'OT Surgical Consumables Kit purchased for morning theatre list', 'a', 'ravi.accounts'),
(1, 2, 'SAN-EXP-0002', CURDATE(), 1, 5, 'UPI', '431209876543', 1, 1300.00, '2x Jumbo Medical Oxygen Cylinders refilled for ICU', 'a', 'ravi.accounts');

INSERT IGNORE INTO rt_expenditure_details (HospitalId, IntRecptNo, Group_ID, ExpService_ID, Service_Name, Quantity, Unit_Amount, Line_Amount, Notes, Account_ID)
SELECT 1, 1, 1, 1, 'OT Surgical Consumables Kit', 1, 2500.00, 2500.00, 'Morning OT stock', 1
WHERE NOT EXISTS (SELECT 1 FROM rt_expenditure_details WHERE HospitalId = 1 AND IntRecptNo = 1);

INSERT IGNORE INTO rt_expenditure_details (HospitalId, IntRecptNo, Group_ID, ExpService_ID, Service_Name, Quantity, Unit_Amount, Line_Amount, Notes, Account_ID)
SELECT 1, 2, 4, 5, 'Jumbo Medical Oxygen Cylinder', 2, 650.00, 1300.00, 'ICU backup cylinders', 1
WHERE NOT EXISTS (SELECT 1 FROM rt_expenditure_details WHERE HospitalId = 1 AND IntRecptNo = 2);

-- Seed 2 Starter patients in patients_info for Hospital 3 (Arogya Primary Care) if none exist
SET @h3_pat_cnt := (SELECT COUNT(*) FROM patients_info.hospitalpatientmap WHERE HospitalId = 3);
-- We will let the API / migration seed Starter patients cleanly below using stored proc
DROP PROCEDURE IF EXISTS sp_seed_starter_patients;
DELIMITER $$
CREATE PROCEDURE sp_seed_starter_patients()
BEGIN
    DECLARE v_guid1 BINARY(16);
    DECLARE v_guid2 BINARY(16);
    IF (SELECT COUNT(*) FROM patients_info.hospitalpatientmap WHERE HospitalId = 3) = 0 THEN
        SET v_guid1 = UUID_TO_BIN(UUID(), 1);
        SET v_guid2 = UUID_TO_BIN(UUID(), 1);

        INSERT INTO patients_info.pi_master (PatientGuid, FirstName, LastName, DOB, AgeYears, SexAtBirth, Email, CreatedAt, UpdatedAt)
        VALUES
        (v_guid1, 'Suresh', 'Hegde', '1979-03-15', 47, 2, 'suresh.hegde@example.in', NOW(6), NOW(6)),
        (v_guid2, 'Lakshmi', 'Narayan', '1991-09-22', 35, 1, 'lakshmi.n@example.in', NOW(6), NOW(6));

        INSERT INTO patients_info.hospitalpatientmap (HospitalId, PatientGuid, HospitalPID, RegisteredAt, EffectiveFrom, CreatedAt, UpdatedAt)
        VALUES
        (3, v_guid1, 'ARO-0001', NOW(6), NOW(6), NOW(6), NOW(6)),
        (3, v_guid2, 'ARO-0002', NOW(6), NOW(6), NOW(6), NOW(6));

        INSERT INTO patients_info.pi_contactnumber (PatientGuid, Label, CountryIso, NumberRaw, IsPrimary, NormalizedE164, CreatedAt, UpdatedAt)
        VALUES
        (v_guid1, 'MOBILE', 'IN', '9845111222', 1, '+919845111222', NOW(6), NOW(6)),
        (v_guid2, 'MOBILE', 'IN', '9880222333', 1, '+919880222333', NOW(6), NOW(6));

        INSERT INTO fintal_billing.rt_patient_registration_ext (HospitalId, HospitalPID, PatientGuid, TitlePrefix, AgeYears, PatientGroupId, PatientSubGroupId, CreatedBy)
        VALUES
        (3, 'ARO-0001', BIN_TO_UUID(v_guid1, 1), 'Mr.', 47, 1, 1, 'arogya.desk'),
        (3, 'ARO-0002', BIN_TO_UUID(v_guid2, 1), 'Mrs.', 35, 1, 1, 'arogya.desk');
    END IF;
END$$
DELIMITER ;

CALL sp_seed_starter_patients();
DROP PROCEDURE IF EXISTS sp_seed_starter_patients;

-- Seed 2 sample services inside Hospital 1's Preventive Health Package (InsuranceSubGrpID = 1, ₹450)
INSERT IGNORE INTO rt_insurance_service_details (HospitalId, InsuranceGrpID, InsuranceSubGrpID, DC_ID, Department_ID, Service_ID, CatalogAmount, InsuranceServiceAmount, Status)
SELECT 1, 3, 1, s.DC_ID, s.Department_ID, s.Service_ID, s.Service_Amount,
       ROUND(450.00 * (s.Service_Amount / GREATEST(1, (SELECT SUM(Service_Amount) FROM rt_service WHERE HospitalId = 1 AND DC_ID = 3 AND Department_ID = 2 AND Status = 'a' AND Service_Amount > 0 AND Service_ID IN (1, 2, 3)))), 2),
       'a'
FROM rt_service s
WHERE s.HospitalId = 1 AND s.DC_ID = 3 AND s.Department_ID = 2 AND s.Status = 'a' AND s.Service_Amount > 0 AND s.Service_ID IN (1, 2, 3);

SELECT 'Migration 003 Completed Successfully' AS Status;
