-- =============================================================================
-- Migration 002: Admin & Tariff Master + Legacy First/Follow-up Consultation Sync
-- =============================================================================
USE fintal_billing;

-- 1. Add ConsultationChargesPolicy ('SpecificDoctor' or 'HospitalWide') to rt_tenant_settings
SET @col_exists := (
    SELECT COUNT(*)
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = 'fintal_billing'
      AND TABLE_NAME = 'rt_tenant_settings'
      AND COLUMN_NAME = 'ConsultationChargesPolicy'
);
SET @sql_stmt := IF(
    @col_exists = 0,
    'ALTER TABLE rt_tenant_settings ADD COLUMN ConsultationChargesPolicy VARCHAR(30) NOT NULL DEFAULT ''SpecificDoctor'' AFTER ReceiptPrefix;',
    'SELECT 1;'
);
PREPARE stmt FROM @sql_stmt;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- 2. Ensure every active Doctor in HospitalId=1 has proper First/Second Consultation Services in DC_ID=1
INSERT IGNORE INTO rt_service
(HospitalId, Department_ID, Service_ID, DC_ID, Service_Name, Service_Description, Service_Quantity, Service_Unit, Service_Amount, Status, Amount_Editable, ServBuilding_Name, ServBuilding_ID, TakeAdvance, Margin, marginStatus, AllowConcession, Create_UserID, Create_Date, Create_Time)
VALUES
(1, 4, 2, 1, 'Second Cons', 'Follow-up Consultation', 1, 'Visit', 150.00, 'a', 'Y', 'Main Block', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(1, 14, 1, 1, 'First Cons', 'First Visit Consultation', 1, 'Visit', 300.00, 'a', 'Y', 'Main Block', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(1, 14, 2, 1, 'Second Cons', 'Follow-up Consultation', 1, 'Visit', 150.00, 'a', 'Y', 'Main Block', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(1, 18, 1, 1, 'First Cons', 'First Visit Consultation', 1, 'Visit', 200.00, 'a', 'Y', 'Main Block', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(1, 18, 2, 1, 'Second Cons', 'Follow-up Consultation', 1, 'Visit', 150.00, 'a', 'Y', 'Main Block', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(1, 20, 1, 1, 'First Cons', 'First Visit Consultation', 1, 'Visit', 300.00, 'a', 'Y', 'Main Block', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(1, 20, 2, 1, 'Second Cons', 'Follow-up Consultation', 1, 'Visit', 150.00, 'a', 'Y', 'Main Block', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME());

UPDATE rt_department SET Status = 'a' WHERE HospitalId = 1 AND DC_ID = 1 AND Department_ID IN (4, 6, 7, 8, 10, 12, 14, 16, 17, 18, 20, 23);

UPDATE rt_service SET Service_Amount = 300.00 WHERE HospitalId = 1 AND DC_ID = 1 AND Department_ID IN (7, 16, 23) AND Service_ID = 1 AND Service_Amount = 0;
UPDATE rt_service SET Service_Amount = 150.00 WHERE HospitalId = 1 AND DC_ID = 1 AND Department_ID IN (7, 16, 23) AND Service_ID = 2 AND Service_Amount = 0;

UPDATE rt_consultation_fees SET FirstConstDeptID = 4, FirstConstSerID = 1, NextConstDeptID = 4, NextConstSerID = 2, consultation_fee_1 = 200.00, consultation_fee_2 = 150.00 WHERE HospitalId = 1 AND staff_ID = '4';
UPDATE rt_consultation_fees SET FirstConstDeptID = 18, FirstConstSerID = 1, NextConstDeptID = 18, NextConstSerID = 2, consultation_fee_1 = 200.00, consultation_fee_2 = 150.00 WHERE HospitalId = 1 AND staff_ID = '17';
UPDATE rt_consultation_fees SET FirstConstDeptID = 20, FirstConstSerID = 1, NextConstDeptID = 20, NextConstSerID = 2, consultation_fee_1 = 300.00, consultation_fee_2 = 150.00 WHERE HospitalId = 1 AND staff_ID = '19';

-- 3. Ensure every Doctor in HospitalId=2 (D101..D105) has dedicated DC_ID=1 Department & First/Second Consultation Services
INSERT IGNORE INTO rt_department (HospitalId, Department_ID, DC_ID, Department_Name, Department_Description, Status)
VALUES
(2, 101, 1, 'Dr. Arvind Deshpande', 'General Medicine Consultation', 'a'),
(2, 102, 1, 'Dr. Kavita Nadkarni', 'OBG Consultation', 'a'),
(2, 103, 1, 'Dr. Mahesh Patil', 'Orthopaedics Consultation', 'a'),
(2, 104, 1, 'Dr. Sneha Kulkarni', 'Paediatrics Consultation', 'a'),
(2, 105, 1, 'Dr. Rajeshwar Rao', 'Cardiology Consultation', 'a');

INSERT IGNORE INTO rt_service
(HospitalId, Department_ID, Service_ID, DC_ID, Service_Name, Service_Description, Service_Quantity, Service_Unit, Service_Amount, Status, Amount_Editable, ServBuilding_Name, ServBuilding_ID, TakeAdvance, Margin, marginStatus, AllowConcession, Create_UserID, Create_Date, Create_Time)
VALUES
(2, 101, 1, 1, 'First Consultation', 'First OPD Visit Consultation', 1, 'Visit', 350.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 101, 2, 1, 'Follow-up Consultation', 'Follow-up OPD Visit Consultation', 1, 'Visit', 150.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 102, 1, 1, 'First Consultation', 'First OPD Visit Consultation', 1, 'Visit', 400.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 102, 2, 1, 'Follow-up Consultation', 'Follow-up OPD Visit Consultation', 1, 'Visit', 200.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 103, 1, 1, 'First Consultation', 'First OPD Visit Consultation', 1, 'Visit', 400.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 103, 2, 1, 'Follow-up Consultation', 'Follow-up OPD Visit Consultation', 1, 'Visit', 200.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 104, 1, 1, 'First Consultation', 'First OPD Visit Consultation', 1, 'Visit', 300.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 104, 2, 1, 'Follow-up Consultation', 'Follow-up OPD Visit Consultation', 1, 'Visit', 150.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 105, 1, 1, 'First Consultation', 'First OPD Visit Consultation', 1, 'Visit', 600.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME()),
(2, 105, 2, 1, 'Follow-up Consultation', 'Follow-up OPD Visit Consultation', 1, 'Visit', 300.00, 'a', 'Y', 'OPD Wing', 1, 'N', 0.00, 'r', 'Y', '1', CURDATE(), CURTIME());

UPDATE rt_consultation_fees SET FirstConstDeptID = 101, FirstConstSerID = 1, NextConstDeptID = 101, NextConstSerID = 2 WHERE HospitalId = 2 AND staff_ID = 'D101';
UPDATE rt_consultation_fees SET FirstConstDeptID = 102, FirstConstSerID = 1, NextConstDeptID = 102, NextConstSerID = 2 WHERE HospitalId = 2 AND staff_ID = 'D102';
UPDATE rt_consultation_fees SET FirstConstDeptID = 103, FirstConstSerID = 1, NextConstDeptID = 103, NextConstSerID = 2 WHERE HospitalId = 2 AND staff_ID = 'D103';
UPDATE rt_consultation_fees SET FirstConstDeptID = 104, FirstConstSerID = 1, NextConstDeptID = 104, NextConstSerID = 2 WHERE HospitalId = 2 AND staff_ID = 'D104';
UPDATE rt_consultation_fees SET FirstConstDeptID = 105, FirstConstSerID = 1, NextConstDeptID = 105, NextConstSerID = 2 WHERE HospitalId = 2 AND staff_ID = 'D105';
