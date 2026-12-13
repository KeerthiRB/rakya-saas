-- ============================================================================
-- FINTAL SAAS REDEVELOPMENT: DATABASE ENHANCEMENTS & MULTI-TENANT SEEDING
-- Target Schemas: fintal_billing, patients_info
-- ============================================================================

USE fintal_billing;

-- 1. SaaS Tenant Settings & Branding per Hospital
CREATE TABLE IF NOT EXISTS rt_tenant_settings (
    HospitalId BIGINT NOT NULL PRIMARY KEY,
    HospitalCode VARCHAR(20) NOT NULL,
    HospitalDisplayName VARCHAR(200) NOT NULL,
    Tagline VARCHAR(250) NULL,
    AddressLine VARCHAR(300) NULL,
    City VARCHAR(100) NULL,
    StateName VARCHAR(100) DEFAULT 'Karnataka',
    PinCode VARCHAR(15) NULL,
    Phone VARCHAR(50) NULL,
    Email VARCHAR(150) NULL,
    GstNumber VARCHAR(25) NULL,
    ClinicalRegNumber VARCHAR(50) NULL,
    UpiMerchantVpa VARCHAR(100) NOT NULL DEFAULT 'sanjeevinihospital@sbi',
    UpiMerchantName VARCHAR(150) NOT NULL DEFAULT 'Sanjeevini Superspeciality Hospital',
    ReceiptPrefix VARCHAR(20) NOT NULL DEFAULT 'SAN',
    DefaultStateId INT NOT NULL DEFAULT 11,
    DefaultDistrictId INT NOT NULL DEFAULT 1,
    DefaultTalukId INT NULL,
    ThemePrimaryColor VARCHAR(20) NOT NULL DEFAULT '#0F766E',
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Multi-Mode & Split Payment Ledger (Cash, Card, UPI, Split, Credit)
CREATE TABLE IF NOT EXISTS rt_billing_payment (
    PaymentId BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
    HospitalId BIGINT NOT NULL,
    IntRecptNo INT NOT NULL,
    ReceiptNumber INT NOT NULL,
    PaymentMode VARCHAR(25) NOT NULL COMMENT 'CASH, UPI, CARD, CHEQUE, CREDIT',
    Amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    CashTendered DECIMAL(12,2) NULL,
    ChangeReturned DECIMAL(12,2) NULL,
    UpiVpa VARCHAR(100) NULL,
    UpiApp VARCHAR(40) NULL COMMENT 'GPay, PhonePe, Paytm, BHIM, Other',
    UpiTransactionRef VARCHAR(64) NULL COMMENT '12-digit UTR / RRN',
    CardType VARCHAR(20) NULL COMMENT 'DEBIT, CREDIT',
    CardNetwork VARCHAR(30) NULL COMMENT 'RuPay, Visa, MasterCard, Amex',
    CardLast4 CHAR(4) NULL,
    CardAuthCode VARCHAR(32) NULL,
    CardTerminalId VARCHAR(50) NULL,
    ChequeOrBankRef VARCHAR(64) NULL,
    PaymentStatus VARCHAR(20) NOT NULL DEFAULT 'SUCCESS' COMMENT 'SUCCESS, PENDING, REFUNDED, CANCELLED',
    Notes VARCHAR(255) NULL,
    CollectedBy VARCHAR(50) NOT NULL DEFAULT 'Cashier',
    CollectedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_hosp_recpt (HospitalId, IntRecptNo),
    INDEX idx_hosp_date (HospitalId, CollectedAt)
);

-- 3. Extended Indian Hospital Patient Registration Metadata
CREATE TABLE IF NOT EXISTS rt_patient_registration_ext (
    HospitalId BIGINT NOT NULL,
    HospitalPID VARCHAR(50) NOT NULL,
    PatientGuid VARCHAR(36) NOT NULL,
    TitlePrefix VARCHAR(15) NOT NULL DEFAULT 'Mr.',
    IsNewbornBabyOf TINYINT(1) NOT NULL DEFAULT 0,
    GuardianOrMotherName VARCHAR(100) NULL,
    GuardianRelation VARCHAR(40) NULL,
    AbhaNumber VARCHAR(25) NULL COMMENT '14-digit Ayushman Bharat Health Account',
    AadhaarLast4 CHAR(4) NULL,
    BloodGroup VARCHAR(10) NULL,
    Occupation VARCHAR(80) NULL,
    PatientGroupId INT NOT NULL DEFAULT 1,
    PatientSubGroupId INT NOT NULL DEFAULT 1,
    SchemeCardNumber VARCHAR(60) NULL,
    AgeYears INT NOT NULL DEFAULT 0,
    AgeMonths INT NOT NULL DEFAULT 0,
    AgeDays INT NOT NULL DEFAULT 0,
    AgeHours INT NOT NULL DEFAULT 0,
    HeightCm DECIMAL(5,1) NULL,
    WeightKg DECIMAL(5,2) NULL,
    HeadCircumferenceCm DECIMAL(5,1) NULL,
    EmergencyContact VARCHAR(32) NULL,
    CreatedBy VARCHAR(50) NULL,
    CreatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (HospitalId, HospitalPID),
    INDEX idx_patient_guid (PatientGuid)
);

-- 4. Patient Groups / Govt & TPA Schemes per Hospital
CREATE TABLE IF NOT EXISTS rt_patient_group (
    HospitalId BIGINT NOT NULL,
    GroupID INT NOT NULL,
    GroupName VARCHAR(100) NOT NULL,
    SchemeType VARCHAR(30) NOT NULL DEFAULT 'SELF' COMMENT 'SELF, GOVT_SCHEME, TPA_INSURANCE, CORPORATE, PRIVILEGE',
    DefaultDiscountPercent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    AllowsCreditBilling TINYINT(1) NOT NULL DEFAULT 0,
    Status CHAR(1) NOT NULL DEFAULT 'a',
    PRIMARY KEY (HospitalId, GroupID)
);

-- 5. Referring Doctors Catalog per Hospital
CREATE TABLE IF NOT EXISTS rt_refdoctor_list (
    HospitalId BIGINT NOT NULL,
    DoctorId INT NOT NULL,
    DoctorName VARCHAR(120) NOT NULL,
    ClinicOrHospital VARCHAR(150) NULL,
    City VARCHAR(80) NULL,
    MobileNo VARCHAR(25) NULL,
    Specialization VARCHAR(100) NULL,
    Status CHAR(1) NOT NULL DEFAULT 'A',
    PRIMARY KEY (HospitalId, DoctorId)
);

-- 6. Daily Token Sequence Tracker per Doctor/Department
CREATE TABLE IF NOT EXISTS rt_daily_token (
    HospitalId BIGINT NOT NULL,
    TokenDate DATE NOT NULL,
    ScopeKey VARCHAR(40) NOT NULL COMMENT 'DOC_<staffId> or DEPT_<dcId>_<deptId>',
    LastTokenNo INT NOT NULL DEFAULT 0,
    IntRecptNo INT NULL,
    PRIMARY KEY (HospitalId, TokenDate, ScopeKey)
);

-- ============================================================================
-- SEED & FIX DATA FOR HOSPITAL 1 (Sanjeevini Superspeciality Hospital)
-- ============================================================================

INSERT INTO rt_tenant_settings (
    HospitalId, HospitalCode, HospitalDisplayName, Tagline, AddressLine, City, StateName, PinCode,
    Phone, Email, GstNumber, ClinicalRegNumber, UpiMerchantVpa, UpiMerchantName, ReceiptPrefix,
    DefaultStateId, DefaultDistrictId, DefaultTalukId, ThemePrimaryColor
) VALUES (
    1, 'SAN-BJP', 'Sanjeevini Superspeciality Hospital',
    '24x7 Neuro, Paediatric, Urology, Ortho & Diagnostic Centre',
    'Station Road, Near Gol Gumbaz Circle, Vijayapur', 'Vijayapur', 'Karnataka', '586101',
    '+91 8352-251234 / 9448123456', 'billing@sanjeevinihospital.in',
    '29AABCS1429B1Z5', 'KPME/BJP/2018/00412',
    'sanjeevinihospital@sbi', 'Sanjeevini Superspeciality Hospital', 'SAN',
    11, 1, NULL, '#0F766E'
) ON DUPLICATE KEY UPDATE
    HospitalDisplayName = VALUES(HospitalDisplayName),
    Tagline = VALUES(Tagline),
    UpiMerchantVpa = VALUES(UpiMerchantVpa),
    GstNumber = VALUES(GstNumber);

-- Sync consultation_fee_1 and consultation_fee_2 in rt_consultation_fees from linked rt_service or sensible defaults
UPDATE rt_consultation_fees cf
LEFT JOIN rt_service s1 ON cf.HospitalId = s1.HospitalId AND s1.DC_ID = 1 AND cf.FirstConstDeptID = s1.Department_ID AND cf.FirstConstSerID = s1.Service_ID
LEFT JOIN rt_service s2 ON cf.HospitalId = s2.HospitalId AND s2.DC_ID = 1 AND cf.NextConstDeptID = s2.Department_ID AND cf.NextConstSerID = s2.Service_ID
SET
    cf.consultation_fee_1 = CASE
        WHEN cf.consultation_fee_1 > 0 THEN cf.consultation_fee_1
        WHEN s1.Service_Amount IS NOT NULL AND s1.Service_Amount > 0 THEN s1.Service_Amount
        ELSE 300.00
    END,
    cf.consultation_fee_2 = CASE
        WHEN cf.consultation_fee_2 > 0 THEN cf.consultation_fee_2
        WHEN s2.Service_Amount IS NOT NULL AND s2.Service_Amount > 0 THEN s2.Service_Amount
        ELSE 150.00
    END,
    cf.Max_Validation_Days = CASE WHEN cf.Max_Validation_Days <= 0 THEN 7 ELSE cf.Max_Validation_Days END,
    cf.Max_Consultations = CASE WHEN cf.Max_Consultations <= 0 THEN 2 ELSE cf.Max_Consultations END
WHERE cf.HospitalId = 1;

-- Ensure active Lab & OPD services with 0.00 amount get realistic Indian Hospital tariffs
UPDATE rt_service SET Service_Amount = 120.00, AllowConcession = 'Y' WHERE HospitalId = 1 AND DC_ID = 3 AND Department_ID = 2 AND Service_Name IN ('Hb', 'ESR', 'BTCT', 'Urine Routine') AND Service_Amount = 0;
UPDATE rt_service SET Service_Amount = 280.00, AllowConcession = 'Y' WHERE HospitalId = 1 AND DC_ID = 3 AND Department_ID = 2 AND Service_Name IN ('CBC', 'Widal', 'MP', 'AEC', 'CRP') AND Service_Amount = 0;
UPDATE rt_service SET Service_Amount = 200.00, AllowConcession = 'Y' WHERE HospitalId = 1 AND DC_ID = 3 AND Department_ID = 2 AND Service_Amount = 0 AND Status = 'a';
UPDATE rt_service SET Service_Amount = 150.00, AllowConcession = 'Y' WHERE HospitalId = 1 AND DC_ID = 2 AND Service_Amount = 0 AND Status = 'a';

-- Seed Patient Groups / Schemes for Hospital 1
INSERT INTO rt_patient_group (HospitalId, GroupID, GroupName, SchemeType, DefaultDiscountPercent, AllowsCreditBilling, Status) VALUES
(1, 1, 'General (Self Pay)', 'SELF', 0.00, 0, 'a'),
(1, 2, 'Ayushman Bharat (AB-PMJAY)', 'GOVT_SCHEME', 0.00, 1, 'a'),
(1, 3, 'Yashashwini Co-op Scheme', 'GOVT_SCHEME', 15.00, 1, 'a'),
(1, 4, 'Vajpayee Arogyashree', 'GOVT_SCHEME', 0.00, 1, 'a'),
(1, 5, 'Star Health & Allied TPA', 'TPA_INSURANCE', 0.00, 1, 'a'),
(1, 6, 'Vidal Health TPA', 'TPA_INSURANCE', 0.00, 1, 'a'),
(1, 7, 'Senior Citizen (10% Care)', 'PRIVILEGE', 10.00, 0, 'a'),
(1, 8, 'Hospital Staff / Family', 'PRIVILEGE', 25.00, 0, 'a')
ON DUPLICATE KEY UPDATE GroupName = VALUES(GroupName), DefaultDiscountPercent = VALUES(DefaultDiscountPercent), AllowsCreditBilling = VALUES(AllowsCreditBilling);

-- Seed Referring Doctors for Hospital 1
INSERT INTO rt_refdoctor_list (HospitalId, DoctorId, DoctorName, ClinicOrHospital, City, MobileNo, Specialization, Status) VALUES
(1, 1, 'Self / Walk-In', 'Direct Walk-in', 'Vijayapur', NULL, 'General', 'A'),
(1, 2, 'Dr. Girish Sangam', 'Sangam Clinic', 'Bagalkot', '9845011223', 'General Physician', 'A'),
(1, 3, 'Dr. Ramesh Kulkarni', 'Kulkarni Nursing Home', 'Vijayapur', '8867200235', 'MD Medicine', 'A'),
(1, 4, 'Dr. Shobha Sikkerimath', 'Sikkerimath Maternity Care', 'Bagalkot', '9448109876', 'OBG & Gynaecology', 'A'),
(1, 5, 'Dr. Prakash Chinnanavar', 'Ashray Hospital', 'Mudhol', '9900112233', 'Orthopaedics', 'A'),
(1, 6, 'Dr. Gopal B. Bajaj', 'Spandana Hospital', 'Bagalkot', '9448055443', 'Paediatrics', 'A')
ON DUPLICATE KEY UPDATE DoctorName = VALUES(DoctorName), ClinicOrHospital = VALUES(ClinicOrHospital);

-- ============================================================================
-- SEED HOSPITAL 2 (Dhanush Diagnostics & Multispeciality Hospital, Bagalkot)
-- FOR MULTI-TENANT SAAS SWITCHING
-- ============================================================================

INSERT INTO patients_info.hospitals (
    HospitalId, Code, Name, CountryIso, StateId, DistrictId, TalukId, City,
    AddressLine1, AddressLine2, PostalCode, Phone, Email, IsActive, CreatedAt, UpdatedAt
) VALUES (
    2, 'DHA-BGK', 'DHANUSH DIAGNOSTICS & MULTISPECIALITY HOSPITAL', 'IN', 11, 1, NULL, 'BAGALKOT',
    'Sector 24, Navanagar Main Road', 'Near District Hospital', '587103',
    '+91 8354-223344', 'desk@dhanushhospital.in', 1, NOW(6), NOW(6)
) ON DUPLICATE KEY UPDATE Name = VALUES(Name), City = VALUES(City), IsActive = 1;

INSERT INTO rt_tenant_settings (
    HospitalId, HospitalCode, HospitalDisplayName, Tagline, AddressLine, City, StateName, PinCode,
    Phone, Email, GstNumber, ClinicalRegNumber, UpiMerchantVpa, UpiMerchantName, ReceiptPrefix,
    DefaultStateId, DefaultDistrictId, DefaultTalukId, ThemePrimaryColor
) VALUES (
    2, 'DHA-BGK', 'Dhanush Diagnostics & Multispeciality',
    'Advanced CT, 1.5T MRI, NABL Pathology & Specialty OPD',
    'Sector 24, Navanagar Main Road, Bagalkot', 'Bagalkot', 'Karnataka', '587103',
    '+91 8354-223344 / 9880112233', 'desk@dhanushhospital.in',
    '29AABCD9876K1Z2', 'KPME/BGK/2021/00891',
    'dhanushdiagnostics@icici', 'Dhanush Diagnostics Bagalkot', 'DHA',
    11, 1, NULL, '#1D4ED8'
) ON DUPLICATE KEY UPDATE
    HospitalDisplayName = VALUES(HospitalDisplayName),
    UpiMerchantVpa = VALUES(UpiMerchantVpa);

-- Seed Departments for Hospital 2
INSERT INTO rt_department (HospitalId, Department_ID, DC_ID, Department_Name, Department_Description, Status) VALUES
(2, 1, 1, 'General & Specialty Consultation', 'OPD Doctor Consultations', 'a'),
(2, 1, 2, 'OPD Procedures & Day Care', 'ECG, Dressing, Nebulisation, Minor Procedures', 'a'),
(2, 1, 3, 'NABL Clinical Laboratory', 'Biochemistry, Haematology, Microbiology, Serology', 'a'),
(2, 2, 3, 'Radiology & Digital X-Ray / USG', 'Ultrasound, Doppler, Digital X-Ray', 'a'),
(2, 3, 3, 'Advanced CT & 1.5T MRI Centre', 'High-Resolution CT & MRI Imaging', 'a')
ON DUPLICATE KEY UPDATE Department_Name = VALUES(Department_Name), Status = 'a';

-- Seed Staff (Doctors) for Hospital 2
INSERT INTO rt_staff (HospitalId, staff_ID, staff_name, date_of_birth, sex, job_category_ID, status, create_user_ID, create_dt_tm, update_user_ID, update_dt_tm, Specialization, Qualification, Qual_ID) VALUES
(2, 'D101', 'Dr. Arvind Deshpande', '1978-05-12', 'Male', 1, 'Active', 'admin', NOW(), 'admin', NOW(), 'General Medicine & Diabetology', 'MBBS, MD (Internal Medicine)', 1),
(2, 'D102', 'Dr. Kavita Nadkarni', '1983-09-20', 'Female', 1, 'Active', 'admin', NOW(), 'admin', NOW(), 'Obstetrics & Gynaecology', 'MBBS, MS (OBG), FMAS', 1),
(2, 'D103', 'Dr. Mahesh Patil', '1975-11-04', 'Male', 1, 'Active', 'admin', NOW(), 'admin', NOW(), 'Orthopaedics & Joint Replacement', 'MBBS, MS (Ortho), DNB', 1),
(2, 'D104', 'Dr. Sneha Kulkarni', '1988-02-15', 'Female', 1, 'Active', 'admin', NOW(), 'admin', NOW(), 'Paediatrics & Neonatology', 'MBBS, MD (Paed), IAP Fellow', 1),
(2, 'D105', 'Dr. Rajeshwar Rao', '1972-07-28', 'Male', 1, 'Active', 'admin', NOW(), 'admin', NOW(), 'Cardiology & Non-Invasive Echo', 'MBBS, MD, DM (Cardiology)', 1)
ON DUPLICATE KEY UPDATE staff_name = VALUES(staff_name), Specialization = VALUES(Specialization), Qualification = VALUES(Qualification), status = 'Active';

-- Seed Consultation Fees for Hospital 2
INSERT INTO rt_consultation_fees (HospitalId, staff_ID, consultation_fee_1, consultation_fee_2, Max_Consultations, Max_Validation_Days, create_user_ID, FirstConstDeptID, FirstConstSerID, NextConstDeptID, NextConstSerID, create_dt_tm, update_user_ID, update_dt_tm) VALUES
(2, 'D101', 350.00, 150.00, 2, 7, 'admin', 1, 1, 1, 2, NOW(), 'admin', NOW()),
(2, 'D102', 400.00, 200.00, 2, 10, 'admin', 1, 1, 1, 2, NOW(), 'admin', NOW()),
(2, 'D103', 400.00, 200.00, 2, 7, 'admin', 1, 1, 1, 2, NOW(), 'admin', NOW()),
(2, 'D104', 300.00, 150.00, 3, 7, 'admin', 1, 1, 1, 2, NOW(), 'admin', NOW()),
(2, 'D105', 600.00, 300.00, 2, 14, 'admin', 1, 1, 1, 2, NOW(), 'admin', NOW())
ON DUPLICATE KEY UPDATE consultation_fee_1 = VALUES(consultation_fee_1), consultation_fee_2 = VALUES(consultation_fee_2);

-- Seed Services for Hospital 2 (Consultation, OPD, Investigation)
INSERT INTO rt_service (HospitalId, Department_ID, Service_ID, DC_ID, Service_Name, Service_Description, Service_Quantity, Service_Unit, Service_Amount, Status, Amount_Editable, TakeAdvance, Margin, marginStatus, AllowConcession) VALUES
(2, 1, 1, 1, 'First Consultation', 'Initial Specialist OPD Consultation', 1, 'Visit', 350.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 2, 1, 'Follow-up Consultation', 'Follow-up Review Consultation', 1, 'Visit', 150.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 1, 2, '12-Lead Digital ECG', 'Resting Electrocardiogram with Report', 1, 'Test', 250.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(2, 1, 2, 2, 'Nebulisation Charge', 'Bronchodilator Nebulisation Session', 1, 'Session', 100.00, 'a', 'Y', 'N', 0, 'n', 'N'),
(2, 1, 3, 2, 'Wound Dressing (Major)', 'Sterile Surgical Dressing', 1, 'Proc', 300.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 4, 2, 'IV Cannulation & Infusion', 'Day-care IV Fluid Administration', 1, 'Proc', 200.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 1, 1, 3, 'Complete Blood Count (CBC + ESR)', 'Automated 5-Part Differential CBC', 1, 'Test', 350.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(2, 1, 2, 3, 'HbA1c (Glycosylated Haemoglobin)', 'HPLC Method Diabetic Control', 1, 'Test', 550.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(2, 1, 3, 3, 'Lipid Profile (Complete)', 'Cholesterol, Triglycerides, HDL, LDL, VLDL', 1, 'Panel', 650.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(2, 1, 4, 3, 'Liver Function Test (LFT)', 'Bilirubin, SGOT, SGPT, ALP, Proteins', 1, 'Panel', 600.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(2, 1, 5, 3, 'Renal Function Test (KFT / RFT)', 'Urea, Creatinine, Uric Acid, Electrolytes', 1, 'Panel', 550.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(2, 1, 6, 3, 'Thyroid Profile (T3, T4, TSH)', 'CLIA Quantitative Assay', 1, 'Panel', 500.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(2, 2, 1, 3, 'USG Abdomen & Pelvis', 'Whole Abdomen Ultrasound Scan', 1, 'Scan', 1100.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 2, 2, 3, 'Digital X-Ray Chest PA View', 'CR/DR High Definition Chest X-Ray', 1, 'View', 400.00, 'a', 'N', 'N', 0, 'n', 'Y'),
(2, 2, 3, 3, '2D Echo with Colour Doppler', 'Cardiac Echocardiography', 1, 'Scan', 1600.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 3, 1, 3, 'CT Brain (Plain)', 'Multi-Slice Spiral CT Head', 1, 'Scan', 1800.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 3, 2, 3, 'HRCT Thorax (Chest)', 'High-Resolution Chest CT', 1, 'Scan', 3200.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 3, 3, 3, '1.5T MRI Brain Plain', 'High-Field MRI Brain Study', 1, 'Scan', 4200.00, 'a', 'Y', 'N', 0, 'n', 'Y'),
(2, 3, 4, 3, '1.5T MRI Lumbar Spine (L-S Spine)', 'MRI Lumbo-Sacral Spine', 1, 'Scan', 4500.00, 'a', 'Y', 'N', 0, 'n', 'Y')
ON DUPLICATE KEY UPDATE Service_Name = VALUES(Service_Name), Service_Amount = VALUES(Service_Amount), Status = 'a';

-- Seed Patient Groups & Referring Doctors for Hospital 2
INSERT INTO rt_patient_group (HospitalId, GroupID, GroupName, SchemeType, DefaultDiscountPercent, AllowsCreditBilling, Status) VALUES
(2, 1, 'General (Self Pay)', 'SELF', 0.00, 0, 'a'),
(2, 2, 'Ayushman Bharat (AB-PMJAY)', 'GOVT_SCHEME', 0.00, 1, 'a'),
(2, 3, 'Star Health Insurance TPA', 'TPA_INSURANCE', 0.00, 1, 'a'),
(2, 4, 'Senior Citizen Privilege (10%)', 'PRIVILEGE', 10.00, 0, 'a')
ON DUPLICATE KEY UPDATE GroupName = VALUES(GroupName);

INSERT INTO rt_refdoctor_list (HospitalId, DoctorId, DoctorName, ClinicOrHospital, City, MobileNo, Specialization, Status) VALUES
(2, 1, 'Self / Walk-In', 'Direct Walk-in', 'Bagalkot', NULL, 'General', 'A'),
(2, 2, 'Dr. Vasanad Goura', 'Spandana Hospital', 'Bagalkot', '9448122334', 'General Surgery', 'A'),
(2, 3, 'Dr. Sangamesh Malaji', 'Malaji Clinic', 'Ilkal', '9845233445', 'Family Physician', 'A')
ON DUPLICATE KEY UPDATE DoctorName = VALUES(DoctorName);
