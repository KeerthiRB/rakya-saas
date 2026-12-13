-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: rakya_platform
-- ------------------------------------------------------
-- Server version	8.0.37

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Current Database: `rakya_platform`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `rakya_platform` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `rakya_platform`;

--
-- Table structure for table `rt_access_table`
--

DROP TABLE IF EXISTS `rt_access_table`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_access_table` (
  `HospitalId` bigint NOT NULL,
  `Access_Code` int NOT NULL,
  `Description` varchar(100) NOT NULL,
  `FunctionalityID` text NOT NULL,
  `IsSystemRole` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`HospitalId`,`Access_Code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_access_table`
--

LOCK TABLES `rt_access_table` WRITE;
/*!40000 ALTER TABLE `rt_access_table` DISABLE KEYS */;
INSERT INTO `rt_access_table` VALUES (1,0,'Owner / Super Admin','1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79',1),(1,1,'Hospital Administrator','1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79',1),(1,2,'Reception & Billing Cashier','1,2,3,4,5,6,7,8,9,10,24,29,30,33,34,35,36,42,44,49,50,51,55,66,71,72,78',0),(1,3,'Lab & Diagnostic Operator','9,10,25,29,30,46,49,66,71,72',0),(1,4,'Accounts & Finance Manager','14,18,20,21,24,25,26,27,28,29,30,32,33,34,35,36,39,40,41,42,43,44,45,46,47,48,49,50,52,53,55,56,66,68,69,73,76,77,79',0),(1,5,'IPD & Ward Coordinator','1,2,3,4,5,8,10,23,31,34,35,36,37,38,51,54,62,66,71,72',0),(2,0,'Owner / Super Admin','1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,22,23,24,25,26,27,28,29,30,31,33,34,35,36,39,40,41,42,43,44,45,46,47,48,49,50,51,53,54,55,57,58,60,61,62,63,64,66,67,68,69,70,71,72,74,75,76,77,78,79',1),(2,1,'Hospital Administrator','1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,22,23,24,25,26,27,28,29,30,31,33,34,35,36,39,40,41,42,43,44,45,46,47,48,49,50,51,53,54,55,57,58,60,61,62,63,64,66,67,68,69,70,71,72,74,75,76,77,78,79',1),(2,2,'Front Desk Cashier','1,2,3,4,5,6,7,8,9,24,29,30,33,34,35,36,49,51,55,66,71,72,78',0),(2,3,'Lab & Diagnostic Operator','9,25,29,30,46,49,66,71,72',0),(2,4,'Accounts & Revenue Manager','14,18,24,25,26,28,29,30,33,34,35,36,39,40,41,42,43,44,45,46,47,48,49,53,55,66,68,69,76,77,79',0),(3,0,'Clinic Owner (Starter)','1,3,6,7,8,9,11,12,13,15,16,17,19,23,45,46,47,49,51,53,57,61,63,64,66,71,74,75',1);
/*!40000 ALTER TABLE `rt_access_table` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_functionality`
--

DROP TABLE IF EXISTS `rt_functionality`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_functionality` (
  `HospitalId` bigint NOT NULL DEFAULT '0',
  `FunctionalityID` int NOT NULL DEFAULT '0',
  `FunctionalityName` varchar(255) COLLATE utf8mb4_general_ci DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`FunctionalityID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_functionality`
--

LOCK TABLES `rt_functionality` WRITE;
/*!40000 ALTER TABLE `rt_functionality` DISABLE KEYS */;
INSERT INTO `rt_functionality` VALUES (1,1,'IPD Registration Entry'),(1,2,'IPD Change Ward'),(1,3,'IPD Advance'),(1,4,'Birth Register Entry'),(1,5,'Death Register Entry'),(1,6,'Consultation Billing Entry'),(1,7,'OPD Billing Entry'),(1,8,'IPD Billing Entry'),(1,9,'Investigation Billing Entry'),(1,10,'Credit Investigation Billing Entry'),(1,11,'Staff Job Types Entry'),(1,12,'Staff Qualification Entry'),(1,13,'Staff Information Entry'),(1,14,'Account Details Entry'),(1,15,'Department Details Entry'),(1,16,'Receipt Register Entry'),(1,17,'Receipt Register Department Relation Entry'),(1,18,'Account Department Relation Entry'),(1,19,'Service Details Entry'),(1,20,'Expenditure Service Details Entry'),(1,21,'Bank Name Entry'),(1,22,'User Accounts Entry'),(1,23,'Discharge Type Entry'),(1,24,'View Register - Consultation,OPD,Investigation,IPD'),(1,25,'View Canceled Receipts Reports'),(1,26,'Daily Summary Report'),(1,27,'Daily Patient Report'),(1,28,'Collection Summary Report'),(1,29,'Operator Collection Report - Details'),(1,30,'Operator Collection Report - Summary'),(1,31,'IPD Admission Details Report'),(1,32,'Expenditure Report'),(1,33,'Concession Details Report'),(1,34,'IPD Advance Report'),(1,35,'IPD Occupancy Report'),(1,36,'Room Report'),(1,37,'Census Report'),(1,38,'Staff wise Census Report'),(1,39,'Account Report'),(1,40,'Account Closure Report'),(1,41,'Patient wise Collection Report'),(1,42,'Payment Details Report'),(1,43,'Payment Mode Details Report - Summary'),(1,44,'Payment Mode Details Report - Details'),(1,45,'Servicewise OPD Report'),(1,46,'Servicewise Investigation Report'),(1,47,'Servicewise IPD Report'),(1,48,'Reference Report'),(1,49,'View Cash Receipt Report'),(1,50,'View Credit Receipt Report'),(1,51,'Admission Sheet Regeneration'),(1,52,'Expenditure Entry'),(1,53,'Service Amount Details Report'),(1,54,'Update Diagnosis'),(1,55,'Entry for Receipt Payments'),(1,56,'Entry for Encashed Payments'),(1,57,'Hospital Information Entry'),(1,58,'Receipt Title Entry'),(1,59,'Check In Check Out Entry'),(1,60,'Set Receipts Entry'),(1,61,'Address Information Entry'),(1,62,'Diagnosis Entry'),(1,63,'Patient Occupation Entry'),(1,64,'Room Service Entry'),(1,65,'Patient Group Entry'),(1,66,'Change Password facility'),(1,67,'User Levels facility'),(1,68,'Display list of operators for selection in Operator Collection Report'),(1,69,'Display amount in View register reports'),(1,70,'Report Title Entry'),(1,71,'Patient Registration Entry'),(1,72,'Allow to Update Patient Information'),(1,73,'Accountwise Report Title Entry'),(1,74,'OPD Register Entry'),(1,75,'OPD Register Department Relation Entry'),(1,76,'General Ledger - Cash Account Report'),(1,77,'Referring Doctor Contact Information Report'),(1,78,'Allow Credit / Non-Cash Billing Mode'),(1,79,'Receipts : Cancellation');
/*!40000 ALTER TABLE `rt_functionality` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_license_audit`
--

DROP TABLE IF EXISTS `rt_license_audit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_license_audit` (
  `AuditId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `OldPackageCode` varchar(30) DEFAULT NULL,
  `NewPackageCode` varchar(30) NOT NULL,
  `OldQuota` int NOT NULL DEFAULT '0',
  `NewQuota` int NOT NULL DEFAULT '0',
  `LicenseKeyUsed` varchar(100) DEFAULT NULL,
  `Notes` varchar(255) DEFAULT NULL,
  `ChangedBy` varchar(50) NOT NULL DEFAULT 'SaaS-Admin',
  `ChangedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`AuditId`),
  KEY `idx_lic_audit_hosp` (`HospitalId`,`ChangedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_license_audit`
--

LOCK TABLES `rt_license_audit` WRITE;
/*!40000 ALTER TABLE `rt_license_audit` DISABLE KEYS */;
/*!40000 ALTER TABLE `rt_license_audit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_saas_package`
--

DROP TABLE IF EXISTS `rt_saas_package`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_saas_package` (
  `PackageCode` varchar(30) NOT NULL,
  `DisplayName` varchar(80) NOT NULL,
  `Tagline` varchar(200) NOT NULL,
  `MonthlyPriceInr` decimal(10,2) NOT NULL DEFAULT '0.00',
  `MaxUsers` int NOT NULL DEFAULT '1',
  `MaxDeptsPerCategory` int NOT NULL DEFAULT '1',
  `MaxBuildings` int NOT NULL DEFAULT '1',
  `MaxFloors` int NOT NULL DEFAULT '1',
  `MaxWards` int NOT NULL DEFAULT '1',
  `DefaultReceiptQuota` int NOT NULL DEFAULT '2500',
  `AllowCustomPidFormat` tinyint(1) NOT NULL DEFAULT '0',
  `AllowFollowUpFeeDiff` tinyint(1) NOT NULL DEFAULT '0',
  `FeaturesJson` json NOT NULL,
  `SortOrder` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`PackageCode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_saas_package`
--

LOCK TABLES `rt_saas_package` WRITE;
/*!40000 ALTER TABLE `rt_saas_package` DISABLE KEYS */;
INSERT INTO `rt_saas_package` VALUES ('PREMIUM','Fintal Premium','Multi-user hospital ops with IPD Ward Transfers, Dues, Vital Registers & MIS Reports',4999.00,150,100,100,100,100,25000,1,1,'{\"ipd_core\": true, \"core_billing\": true, \"insurance_tpa\": false, \"due_collection\": true, \"multi_user_rbac\": true, \"reports_premium\": true, \"diagnosis_master\": true, \"account_splitting\": true, \"cheque_encashment\": false, \"ipd_ward_transfer\": true, \"expenditure_module\": false, \"fin_year_ipd_reset\": true, \"receipt_registries\": true, \"patient_search_edit\": true, \"per_register_titles\": true, \"birth_death_register\": true, \"multi_account_ledger\": true, \"receipt_cancellation\": true, \"reports_census_audit\": false, \"patient_group_tariffs\": false, \"receipt_report_titles\": true, \"checkin_checkout_policy\": false, \"ipd_credit_investigation\": false, \"accountwise_report_titles\": false}',2),('STARTER','Fintal Starter','Single-desk clinic & small nursing home billing (OPD, Lab, Basic IPD)',1999.00,1,1,1,1,1,2500,0,0,'{\"ipd_core\": true, \"core_billing\": true, \"insurance_tpa\": false, \"due_collection\": false, \"multi_user_rbac\": false, \"reports_premium\": false, \"diagnosis_master\": false, \"account_splitting\": false, \"cheque_encashment\": false, \"ipd_ward_transfer\": false, \"expenditure_module\": false, \"fin_year_ipd_reset\": false, \"receipt_registries\": true, \"patient_search_edit\": false, \"per_register_titles\": false, \"birth_death_register\": false, \"multi_account_ledger\": false, \"receipt_cancellation\": false, \"reports_census_audit\": false, \"patient_group_tariffs\": false, \"receipt_report_titles\": false, \"checkin_checkout_policy\": false, \"ipd_credit_investigation\": false, \"accountwise_report_titles\": false}',1),('SUPER_PREMIUM','Fintal Super Premium','Enterprise multispeciality suite with Multi-Account Ledger, Expenditure, TPA/Insurance & Census Audit',9999.00,500,500,500,500,500,100000,1,1,'{\"ipd_core\": true, \"core_billing\": true, \"insurance_tpa\": true, \"due_collection\": true, \"multi_user_rbac\": true, \"reports_premium\": true, \"diagnosis_master\": true, \"account_splitting\": true, \"cheque_encashment\": true, \"ipd_ward_transfer\": true, \"expenditure_module\": true, \"fin_year_ipd_reset\": true, \"receipt_registries\": true, \"patient_search_edit\": true, \"per_register_titles\": true, \"birth_death_register\": true, \"multi_account_ledger\": true, \"receipt_cancellation\": true, \"reports_census_audit\": true, \"patient_group_tariffs\": true, \"receipt_report_titles\": true, \"checkin_checkout_policy\": true, \"ipd_credit_investigation\": true, \"accountwise_report_titles\": true}',3);
/*!40000 ALTER TABLE `rt_saas_package` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_tenant_license`
--

DROP TABLE IF EXISTS `rt_tenant_license`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_tenant_license` (
  `HospitalId` bigint NOT NULL,
  `PackageCode` varchar(30) NOT NULL DEFAULT 'STARTER',
  `LicenseStatus` varchar(20) NOT NULL DEFAULT 'ACTIVE',
  `LicenseKey` varchar(100) DEFAULT NULL,
  `MaxReceiptsAllowed` int NOT NULL DEFAULT '2500',
  `BaseReceiptOffset` int NOT NULL DEFAULT '0',
  `ActivatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `ExpiresAt` datetime NOT NULL DEFAULT ((now() + interval 1 year)),
  `UpdatedBy` varchar(50) NOT NULL DEFAULT 'SaaS-Admin',
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`HospitalId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_tenant_license`
--

LOCK TABLES `rt_tenant_license` WRITE;
/*!40000 ALTER TABLE `rt_tenant_license` DISABLE KEYS */;
INSERT INTO `rt_tenant_license` VALUES (1,'SUPER_PREMIUM','ACTIVE','FINTAL-SUPR-SAN-100000',100000,0,'2026-12-11 23:37:13','2027-12-11 23:37:13','SaaS-Admin','2026-12-11 23:37:13'),(2,'PREMIUM','ACTIVE','FINTAL-PREM-DHA-025000',25000,0,'2026-12-11 23:37:13','2027-12-11 23:37:13','SaaS-Admin','2026-12-11 23:37:13'),(3,'STARTER','ACTIVE','FINTAL-STRT-ARO-002500',2500,0,'2026-12-11 23:37:13','2027-12-11 23:37:13','SaaS-Admin','2026-12-11 23:37:13');
/*!40000 ALTER TABLE `rt_tenant_license` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_tenant_settings`
--

DROP TABLE IF EXISTS `rt_tenant_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_tenant_settings` (
  `HospitalId` bigint NOT NULL,
  `HospitalCode` varchar(20) NOT NULL,
  `HospitalDisplayName` varchar(200) NOT NULL,
  `Tagline` varchar(250) DEFAULT NULL,
  `AddressLine` varchar(300) DEFAULT NULL,
  `City` varchar(100) DEFAULT NULL,
  `StateName` varchar(100) DEFAULT 'Karnataka',
  `PinCode` varchar(15) DEFAULT NULL,
  `Phone` varchar(50) DEFAULT NULL,
  `Email` varchar(150) DEFAULT NULL,
  `GstNumber` varchar(25) DEFAULT NULL,
  `ClinicalRegNumber` varchar(50) DEFAULT NULL,
  `UpiMerchantVpa` varchar(100) NOT NULL DEFAULT 'sanjeevinihospital@sbi',
  `UpiMerchantName` varchar(150) NOT NULL DEFAULT 'Sanjeevini Superspeciality Hospital',
  `ReceiptPrefix` varchar(20) NOT NULL DEFAULT 'SAN',
  `ConsultationChargesPolicy` varchar(30) NOT NULL DEFAULT 'SpecificDoctor',
  `DefaultStateId` int NOT NULL DEFAULT '11',
  `DefaultDistrictId` int NOT NULL DEFAULT '1',
  `DefaultTalukId` int DEFAULT NULL,
  `ThemePrimaryColor` varchar(20) NOT NULL DEFAULT '#0F766E',
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `ReportTitle` varchar(200) DEFAULT NULL,
  `ConsultationReceiptTitle` varchar(120) NOT NULL DEFAULT 'OPD CONSULTATION RECEIPT',
  `OpdReceiptTitle` varchar(120) NOT NULL DEFAULT 'OPD PROCEDURE RECEIPT',
  `InvestigationReceiptTitle` varchar(120) NOT NULL DEFAULT 'DIAGNOSTIC & LAB RECEIPT',
  `IpdReceiptTitle` varchar(120) NOT NULL DEFAULT 'IPD FINAL DISCHARGE BILL',
  `AutoPrintReceipt` tinyint(1) NOT NULL DEFAULT '1',
  `CheckInHour` int NOT NULL DEFAULT '12',
  `CheckOutHour` int NOT NULL DEFAULT '12',
  `EnableCheckInCheckOut` tinyint(1) NOT NULL DEFAULT '1',
  `FinStartDate` date NOT NULL DEFAULT '2026-04-01',
  `FinEndDate` date NOT NULL DEFAULT '2027-03-31',
  `AutoPrintCons` tinyint(1) NOT NULL DEFAULT '1',
  `AutoPrintOpd` tinyint(1) NOT NULL DEFAULT '1',
  `AutoPrintInv` tinyint(1) NOT NULL DEFAULT '1',
  `AutoPrintIpd` tinyint(1) NOT NULL DEFAULT '1',
  `HfrFacilityId` varchar(40) DEFAULT NULL,
  `AbdmEnabled` tinyint(1) NOT NULL DEFAULT '1',
  `AbdmBridgeId` varchar(60) DEFAULT 'FINTAL-CLOUD-BRIDGE-01',
  `AbdmDeskUrl` varchar(200) DEFAULT 'http://localhost:3001',
  PRIMARY KEY (`HospitalId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_tenant_settings`
--

LOCK TABLES `rt_tenant_settings` WRITE;
/*!40000 ALTER TABLE `rt_tenant_settings` DISABLE KEYS */;
INSERT INTO `rt_tenant_settings` VALUES (1,'SAN-BJP','Sanjeevini Superspeciality Hospital','24x7 Neuro, Paediatric, Urology, Ortho & Diagnostic Centre','Station Road, Near Gol Gumbaz Circle, Vijayapur','Vijayapur','Karnataka','586101','+91 8352-251234 / 9448123456','billing@sanjeevinihospital.in','29AABCS1429B1Z5','KPME/BJP/2018/00412','keerukee@okaxis','Sanjeevini Superspeciality Hospital','SAN','SpecificDoctor',11,1,NULL,'#0F766E','2026-12-12 09:15:51','Sanjeevini Superspeciality Hospital - Vijayapur (NABH Accredited)','OPD CONSULTATION RECEIPT','OPD PROCEDURE RECEIPT','DIAGNOSTIC & LAB RECEIPT','IPD FINAL DISCHARGE BILL',1,12,12,1,'2026-04-01','2027-03-31',1,1,1,1,'IN2910004821',1,'FINTAL-CLOUD-BRIDGE-01','http://localhost:5000/abdm'),(2,'DHA-BGK','Dhanush Diagnostics & Multispeciality','Advanced CT, 1.5T MRI, NABL Pathology & Specialty OPD','Sector 24, Navanagar Main Road, Bagalkot','Bagalkot','Karnataka','587103','+91 8354-223344 / 9880112233','desk@dhanushhospital.in','29AABCD9876K1Z2','KPME/BGK/2021/00891','dhanushdiagnostics@icici','Dhanush Diagnostics Bagalkot','DHA','SpecificDoctor',11,1,NULL,'#1D4ED8','2026-12-12 09:15:51','Dhanush Diagnostics & Multispeciality Hospital - Bagalkot','OPD CONSULTATION RECEIPT','OPD PROCEDURE RECEIPT','DIAGNOSTIC & LAB RECEIPT','IPD FINAL DISCHARGE BILL',1,12,12,1,'2026-04-01','2027-03-31',1,1,1,1,'IN2910005194',1,'FINTAL-CLOUD-BRIDGE-01','http://localhost:5000/abdm'),(3,'ARO-BLR','Arogya Primary Care & Nursing Home','Family Medicine, Day Care, Basic Lab & 6-Bed Nursing Home','42, 4th Cross, Jayanagar 3rd Block, Bengaluru','Bengaluru','Karnataka','560011','+91 80-26631122 / 9845098450','care@arogyaclinic.in','29AAACA5512N1Z9','KPME/BLR/2023/04192','arogyaprimarycare@hdfcbank','Arogya Primary Care Clinic','ARO','SpecificDoctor',11,1,NULL,'#047857','2026-12-12 09:15:51','Arogya Primary Care & Nursing Home - Jayanagar, Bengaluru','OPD CONSULTATION RECEIPT','OPD PROCEDURE RECEIPT','DIAGNOSTIC & LAB RECEIPT','IPD FINAL DISCHARGE BILL',1,12,12,0,'2026-04-01','2027-03-31',1,1,1,1,'IN2910006012',1,'FINTAL-CLOUD-BRIDGE-01','http://localhost:5000/abdm');
/*!40000 ALTER TABLE `rt_tenant_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_user_accounts`
--

DROP TABLE IF EXISTS `rt_user_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_user_accounts` (
  `HospitalId` bigint NOT NULL,
  `UserId` int NOT NULL,
  `Username` varchar(50) NOT NULL,
  `FullName` varchar(120) NOT NULL,
  `PasswordHash` varchar(255) NOT NULL,
  `Access_Code` int NOT NULL DEFAULT '2',
  `Email` varchar(150) DEFAULT NULL,
  `Phone` varchar(30) DEFAULT NULL,
  `Status` varchar(15) NOT NULL DEFAULT 'Active',
  `LastLoginAt` datetime DEFAULT NULL,
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`HospitalId`,`UserId`),
  UNIQUE KEY `uq_hosp_username` (`HospitalId`,`Username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_user_accounts`
--

LOCK TABLES `rt_user_accounts` WRITE;
/*!40000 ALTER TABLE `rt_user_accounts` DISABLE KEYS */;
INSERT INTO `rt_user_accounts` VALUES (1,1,'admin','Dr. S. B. Sonnad (Owner)','SHA256:admin123',0,'owner@sanjeevinihospital.in','9448123456','Active','2026-12-12 00:02:07','2026-12-11 23:37:13'),(1,2,'priya.desk01','Priya Kulkarni (Front Desk)','SHA256:desk123',2,'priya@sanjeevinihospital.in','9845011122','Active',NULL,'2026-12-11 23:37:13'),(1,3,'ravi.accounts','Ravi Deshpande (Finance)','SHA256:fin123',4,'accounts@sanjeevinihospital.in','9845022233','Active',NULL,'2026-12-11 23:37:13'),(1,4,'meera.lab','Meera Joshi (Lab Billing)','SHA256:lab123',3,'lab@sanjeevinihospital.in','9845033344','Active',NULL,'2026-12-11 23:37:13'),(1,5,'anita.ward','Anita Biradar (IPD Ward)','SHA256:fintal123',5,'ward@sanjeevini.in','9845112205','Active',NULL,'2026-12-12 06:27:28'),(2,1,'dhanush.admin','Dr. Arvind Deshpande (Admin)','SHA256:admin123',1,'admin@dhanushhospital.in','9880112233','Active',NULL,'2026-12-11 23:37:13'),(2,2,'kiran.desk02','Kiran Patil (Cashier)','SHA256:desk123',2,'desk@dhanushhospital.in','9880445566','Active',NULL,'2026-12-11 23:37:13'),(2,3,'sunita.lab02','Sunita Hegde (Lab Desk)','SHA256:fintal123',3,'lab@dhanush.in','9845223303','Active',NULL,'2026-12-12 06:27:28'),(2,4,'suresh.acc02','Suresh Kulkarni (Accounts)','SHA256:fintal123',4,'accounts@dhanush.in','9845223304','Active',NULL,'2026-12-12 06:27:28'),(3,1,'arogya.desk','Dr. Raghuveer Sharma (Starter)','SHA256:starter123',0,'care@arogyaclinic.in','9845098450','Active',NULL,'2026-12-11 23:37:13');
/*!40000 ALTER TABLE `rt_user_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'rakya_platform'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 23:07:16
