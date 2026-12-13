-- =============================================================================
-- Migration 005: Legacy-Authentic RBAC Roles (rt_access_table) & Multi-Role Users
--                Aligned with Legacy mdiBilling.vb 79 FunctionalityIDs & Packages
-- =============================================================================

USE fintal_billing;

-- Ensure all 79 functionalities exist cleanly for HospitalId=1 (shared reference catalog)
UPDATE rt_functionality SET FunctionalityName = 'Discharge Type Entry' WHERE FunctionalityID = 23;
INSERT IGNORE INTO rt_functionality (HospitalId, FunctionalityID, FunctionalityName)
VALUES (1, 78, 'Allow Credit / Non-Cash Billing Mode');

-- -----------------------------------------------------------------------------
-- 1. HOSPITAL 1 (SAN-BJP — SUPER_PREMIUM): 6 Distinct Legacy Roles + 5 Active Users
-- -----------------------------------------------------------------------------
INSERT INTO rt_access_table (HospitalId, Access_Code, Description, FunctionalityID, IsSystemRole) VALUES
(1, 0, 'Owner / Super Admin',
 '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79', 1),
(1, 1, 'Hospital Administrator',
 '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79', 1),
(1, 2, 'Reception & Billing Cashier',
 '1,2,3,4,5,6,7,8,9,10,24,29,30,33,34,35,36,42,44,49,50,51,55,66,71,72,78', 0),
(1, 3, 'Lab & Diagnostic Operator',
 '9,10,25,29,30,46,49,66,71,72', 0),
(1, 4, 'Accounts & Finance Manager',
 '14,18,20,21,24,25,26,27,28,29,30,32,33,34,35,36,39,40,41,42,43,44,45,46,47,48,49,50,52,53,55,56,66,68,69,73,76,77,79', 0),
(1, 5, 'IPD & Ward Coordinator',
 '1,2,3,4,5,8,10,23,31,34,35,36,37,38,51,54,62,66,71,72', 0)
ON DUPLICATE KEY UPDATE
 Description = VALUES(Description),
 FunctionalityID = VALUES(FunctionalityID),
 IsSystemRole = VALUES(IsSystemRole);

-- Add 5th active user on Hospital 1 for IPD & Ward Coordinator testing
INSERT IGNORE INTO rt_user_accounts (HospitalId, UserId, Username, FullName, PasswordHash, Access_Code, Email, Phone, Status)
VALUES (1, 5, 'anita.ward', 'Anita Biradar (IPD Ward)', 'SHA256:fintal123', 5, 'ward@sanjeevini.in', '9845112205', 'Active');

-- -----------------------------------------------------------------------------
-- 2. HOSPITAL 2 (DHA-BGK — PREMIUM): 5 Legacy Roles (incl. Account Splitting!) + 4 Active Users
-- -----------------------------------------------------------------------------
INSERT INTO rt_access_table (HospitalId, Access_Code, Description, FunctionalityID, IsSystemRole) VALUES
(2, 0, 'Owner / Super Admin',
 '1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,22,23,24,25,26,27,28,29,30,31,33,34,35,36,39,40,41,42,43,44,45,46,47,48,49,50,51,53,54,55,57,58,60,61,62,63,64,66,67,68,69,70,71,72,74,75,76,77,78,79', 1),
(2, 1, 'Hospital Administrator',
 '1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,22,23,24,25,26,27,28,29,30,31,33,34,35,36,39,40,41,42,43,44,45,46,47,48,49,50,51,53,54,55,57,58,60,61,62,63,64,66,67,68,69,70,71,72,74,75,76,77,78,79', 1),
(2, 2, 'Front Desk Cashier',
 '1,2,3,4,5,6,7,8,9,24,29,30,33,34,35,36,49,51,55,66,71,72,78', 0),
(2, 3, 'Lab & Diagnostic Operator',
 '9,25,29,30,46,49,66,71,72', 0),
(2, 4, 'Accounts & Revenue Manager',
 '14,18,24,25,26,28,29,30,33,34,35,36,39,40,41,42,43,44,45,46,47,48,49,53,55,66,68,69,76,77,79', 0)
ON DUPLICATE KEY UPDATE
 Description = VALUES(Description),
 FunctionalityID = VALUES(FunctionalityID),
 IsSystemRole = VALUES(IsSystemRole);

INSERT IGNORE INTO rt_user_accounts (HospitalId, UserId, Username, FullName, PasswordHash, Access_Code, Email, Phone, Status) VALUES
(2, 3, 'sunita.lab02', 'Sunita Hegde (Lab Desk)', 'SHA256:fintal123', 3, 'lab@dhanush.in', '9845223303', 'Active'),
(2, 4, 'suresh.acc02', 'Suresh Kulkarni (Accounts)', 'SHA256:fintal123', 4, 'accounts@dhanush.in', '9845223304', 'Active');

-- -----------------------------------------------------------------------------
-- 3. HOSPITAL 3 (ARO-BLR — STARTER): Single Clinic Owner Role
-- -----------------------------------------------------------------------------
INSERT INTO rt_access_table (HospitalId, Access_Code, Description, FunctionalityID, IsSystemRole) VALUES
(3, 0, 'Clinic Owner (Starter)',
 '1,3,6,7,8,9,11,12,13,15,16,17,19,23,45,46,47,49,51,53,57,61,63,64,66,71,74,75', 1)
ON DUPLICATE KEY UPDATE
 Description = VALUES(Description),
 FunctionalityID = VALUES(FunctionalityID),
 IsSystemRole = VALUES(IsSystemRole);

SELECT 'Migration 005 Completed Successfully' AS Status;
