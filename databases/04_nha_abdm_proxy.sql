-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: nha_abdm_proxy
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
-- Current Database: `nha_abdm_proxy`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `nha_abdm_proxy` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `nha_abdm_proxy`;

--
-- Table structure for table `nha_abha_accounts`
--

DROP TABLE IF EXISTS `nha_abha_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nha_abha_accounts` (
  `AbhaPk` bigint NOT NULL AUTO_INCREMENT,
  `AbhaNumber` varchar(20) NOT NULL,
  `AbhaAddress` varchar(128) NOT NULL,
  `AadhaarSha256` varchar(64) NOT NULL,
  `AadhaarLast4` varchar(4) NOT NULL,
  `FullName` varchar(160) NOT NULL,
  `Gender` char(1) NOT NULL DEFAULT 'M',
  `DateOfBirth` date NOT NULL,
  `YearOfBirth` int NOT NULL,
  `MobileNumber` varchar(15) NOT NULL,
  `StateName` varchar(80) NOT NULL DEFAULT 'Karnataka',
  `DistrictName` varchar(80) NOT NULL DEFAULT 'Vijayapura',
  `City` varchar(80) NOT NULL DEFAULT 'Vijayapur',
  `AddressLine` varchar(255) NOT NULL,
  `PinCode` varchar(10) NOT NULL DEFAULT '586101',
  `KycStatus` varchar(24) NOT NULL DEFAULT 'VERIFIED',
  `AccountStatus` varchar(24) NOT NULL DEFAULT 'ACTIVE',
  `IssuedBy` varchar(64) NOT NULL DEFAULT 'NHA-ABDM-V3-PROXY',
  `CreatedAtUtc` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`AbhaPk`),
  UNIQUE KEY `AbhaNumber` (`AbhaNumber`),
  UNIQUE KEY `AbhaAddress` (`AbhaAddress`),
  KEY `idx_abha_aadhaar_hash` (`AadhaarSha256`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nha_abha_accounts`
--

LOCK TABLES `nha_abha_accounts` WRITE;
/*!40000 ALTER TABLE `nha_abha_accounts` DISABLE KEYS */;
INSERT INTO `nha_abha_accounts` VALUES (1,'91-7199-0825-4431','shilpakulkar1002@abdm','b71aa99f0825f443195b59f46e7f0aacaa2a0a17895b8a5b8551cf295026c098','1002','Shilpa Kulkarni','F','1991-03-22',1991,'9880410002','Karnataka','Vijayapura','Vijayapur','Ward 7, Ashram Road, Adarsh Nagar','586101','VERIFIED','ACTIVE','NHA-ABDM-V3-PROXY','2026-12-12 21:59:39'),(2,'91-3839-9468-4620','raghavendrad1001@abdm','3b8d3ee9b94b684c6209b006865f397fba8f43f62583c6ffcea76a75d5cf6339','1001','Raghavendra Deshpande','M','1984-06-14',1984,'9845210001','Karnataka','Vijayapura','Vijayapur','Plot 24, BLDE Road, Near Gol Gumbaz','586103','VERIFIED','ACTIVE','NHA-ABDM-V3-PROXY','2026-12-12 22:02:32');
/*!40000 ALTER TABLE `nha_abha_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nha_hiecm_care_contexts`
--

DROP TABLE IF EXISTS `nha_hiecm_care_contexts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nha_hiecm_care_contexts` (
  `Id` bigint NOT NULL AUTO_INCREMENT,
  `HipId` varchar(64) NOT NULL,
  `HfrFacilityId` varchar(64) NOT NULL,
  `AbhaAddress` varchar(128) NOT NULL,
  `CareContextRef` varchar(128) NOT NULL,
  `DisplayTitle` varchar(255) NOT NULL,
  `HiType` varchar(64) NOT NULL,
  `LinkedAtUtc` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`Id`),
  KEY `idx_cc_abha` (`AbhaAddress`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nha_hiecm_care_contexts`
--

LOCK TABLES `nha_hiecm_care_contexts` WRITE;
/*!40000 ALTER TABLE `nha_hiecm_care_contexts` DISABLE KEYS */;
/*!40000 ALTER TABLE `nha_hiecm_care_contexts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nha_hiecm_consents`
--

DROP TABLE IF EXISTS `nha_hiecm_consents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nha_hiecm_consents` (
  `ConsentId` varchar(64) NOT NULL,
  `HiuId` varchar(64) NOT NULL,
  `PatientAbhaAddress` varchar(128) NOT NULL,
  `PurposeCode` varchar(32) NOT NULL DEFAULT 'CAREMGT',
  `HiTypesJson` json NOT NULL,
  `Status` varchar(24) NOT NULL DEFAULT 'REQUESTED',
  `ExpiresAtUtc` datetime NOT NULL,
  `CreatedAtUtc` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAtUtc` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`ConsentId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nha_hiecm_consents`
--

LOCK TABLES `nha_hiecm_consents` WRITE;
/*!40000 ALTER TABLE `nha_hiecm_consents` DISABLE KEYS */;
INSERT INTO `nha_hiecm_consents` VALUES ('4d39028a-d6cc-41ca-b5b1-e9f25769958c','HIU-IN2910004821','raghavendrad1001@abdm','CAREMGT','[\"OPConsultation\", \"DiagnosticReport\", \"DischargeSummary\", \"Prescription\"]','GRANTED','2027-01-12 04:02:52','2026-12-12 22:02:52','2026-12-12 22:02:52');
/*!40000 ALTER TABLE `nha_hiecm_consents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nha_otp_transactions`
--

DROP TABLE IF EXISTS `nha_otp_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nha_otp_transactions` (
  `TxnId` varchar(64) NOT NULL,
  `AadhaarNumber` varchar(12) NOT NULL,
  `AadhaarLast4` varchar(4) NOT NULL,
  `OtpCode` varchar(6) NOT NULL DEFAULT '123456',
  `MaskedMobile` varchar(20) NOT NULL,
  `RequestingBridgeId` varchar(64) NOT NULL,
  `RequestingHfrId` varchar(64) DEFAULT NULL,
  `Status` varchar(24) NOT NULL DEFAULT 'PENDING',
  `ExpiresAtUtc` datetime NOT NULL,
  `CreatedAtUtc` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`TxnId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nha_otp_transactions`
--

LOCK TABLES `nha_otp_transactions` WRITE;
/*!40000 ALTER TABLE `nha_otp_transactions` DISABLE KEYS */;
INSERT INTO `nha_otp_transactions` VALUES ('42a3cefd-63e8-4f0e-9a30-eaa041ad39e2','421984751001','1001','123456','******0001','FINTAL-CLOUD-BRIDGE-01','IN2910004821','VERIFIED','2026-12-13 04:12:28','2026-12-12 22:02:28'),('6f8181c0-4337-4b71-82ed-55bbb8ee1b9d','421984751002','1002','123456','******0002','FINTAL-CLOUD-BRIDGE-01','IN2910004821','VERIFIED','2026-12-13 04:09:39','2026-12-12 21:59:39');
/*!40000 ALTER TABLE `nha_otp_transactions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nha_proxy_gateway_logs`
--

DROP TABLE IF EXISTS `nha_proxy_gateway_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nha_proxy_gateway_logs` (
  `LogId` bigint NOT NULL AUTO_INCREMENT,
  `UtcTimestamp` varchar(40) NOT NULL,
  `BridgeId` varchar(64) NOT NULL,
  `Endpoint` varchar(160) NOT NULL,
  `HttpMethod` varchar(10) NOT NULL,
  `HttpStatus` int NOT NULL,
  `CryptoMode` varchar(48) NOT NULL,
  `Summary` varchar(400) NOT NULL,
  PRIMARY KEY (`LogId`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nha_proxy_gateway_logs`
--

LOCK TABLES `nha_proxy_gateway_logs` WRITE;
/*!40000 ALTER TABLE `nha_proxy_gateway_logs` DISABLE KEYS */;
INSERT INTO `nha_proxy_gateway_logs` VALUES (1,'2026-12-13T03:59:38.832Z','FINTAL-CLOUD-BRIDGE-01','/abha/api/v3/profile/account/public/certificate','GET',200,'RSA-2048-PEM','Issued NHA V3 RSA-2048 public certificate'),(2,'2026-12-13T03:59:39.020Z','FINTAL-CLOUD-BRIDGE-01','/abha/api/v3/enrollment/request/otp','POST',200,'RSA-OAEP-2048','Decrypted Aadhaar XXXX-XXXX-1002 inside NHA Proxy; persisted UIDAI OTP txn 6f8181c0... (CitizenMatched=True)'),(3,'2026-12-13T03:59:39.081Z','FINTAL-CLOUD-BRIDGE-01','/abha/api/v3/profile/account/public/certificate','GET',200,'RSA-2048-PEM','Issued NHA V3 RSA-2048 public certificate'),(4,'2026-12-13T03:59:39.132Z','FINTAL-CLOUD-BRIDGE-01','/abha/api/v3/enrollment/enrol/byAadhaar','POST',200,'RSA-OAEP-2048','Issued NEW official 14-digit ABHA 91-7199-0825-4431 (shilpakulkar1002@abdm) for Shilpa Kulkarni in nha_abdm_proxy DB'),(5,'2026-12-13T04:02:28.935Z','FINTAL-CLOUD-BRIDGE-01','/abha/api/v3/profile/account/public/certificate','GET',200,'RSA-2048-PEM','Issued NHA V3 RSA-2048 public certificate'),(6,'2026-12-13T04:02:28.952Z','FINTAL-CLOUD-BRIDGE-01','/abha/api/v3/enrollment/request/otp','POST',200,'RSA-OAEP-2048','Decrypted Aadhaar XXXX-XXXX-1001 inside NHA Proxy; persisted UIDAI OTP txn 42a3cefd... (CitizenMatched=True)'),(7,'2026-12-13T04:02:32.823Z','FINTAL-CLOUD-BRIDGE-01','/abha/api/v3/profile/account/public/certificate','GET',200,'RSA-2048-PEM','Issued NHA V3 RSA-2048 public certificate'),(8,'2026-12-13T04:02:32.910Z','FINTAL-CLOUD-BRIDGE-01','/abha/api/v3/enrollment/enrol/byAadhaar','POST',200,'RSA-OAEP-2048','Issued NEW official 14-digit ABHA 91-3839-9468-4620 (raghavendrad1001@abdm) for Raghavendra Deshpande in nha_abdm_proxy DB'),(9,'2026-12-13T04:02:52.302Z','FINTAL-CLOUD-BRIDGE-01','/api/hiecm/gateway/v3/consent-requests/init','POST',202,'TLS-1.3','Registered M3 HIU consent 4d39028a... for raghavendrad1001@abdm'),(10,'2026-12-13T04:02:52.686Z','FINTAL-CLOUD-BRIDGE-01','/api/hiecm/gateway/v3/consents/4d39028a-d6cc-41ca-b5b1-e9f25769958c/action','POST',200,'ECDH-AES-256-GCM','HIE-CM consent 4d39028a... transitioned to GRANTED');
/*!40000 ALTER TABLE `nha_proxy_gateway_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nha_uidai_citizens`
--

DROP TABLE IF EXISTS `nha_uidai_citizens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nha_uidai_citizens` (
  `CitizenId` bigint NOT NULL AUTO_INCREMENT,
  `AadhaarNumber` varchar(12) NOT NULL,
  `AadhaarLast4` varchar(4) NOT NULL,
  `FullName` varchar(160) NOT NULL,
  `Gender` char(1) NOT NULL DEFAULT 'M',
  `DateOfBirth` date NOT NULL,
  `YearOfBirth` int NOT NULL,
  `MobileNumber` varchar(15) NOT NULL,
  `Email` varchar(160) DEFAULT NULL,
  `StateName` varchar(80) NOT NULL DEFAULT 'Karnataka',
  `DistrictName` varchar(80) NOT NULL DEFAULT 'Vijayapura',
  `City` varchar(80) NOT NULL DEFAULT 'Vijayapur',
  `AddressLine` varchar(255) NOT NULL,
  `PinCode` varchar(10) NOT NULL DEFAULT '586101',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`CitizenId`),
  UNIQUE KEY `AadhaarNumber` (`AadhaarNumber`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nha_uidai_citizens`
--

LOCK TABLES `nha_uidai_citizens` WRITE;
/*!40000 ALTER TABLE `nha_uidai_citizens` DISABLE KEYS */;
INSERT INTO `nha_uidai_citizens` VALUES (1,'421984751001','1001','Raghavendra Deshpande','M','1984-06-14',1984,'9845210001','raghavendra.d@example.in','Karnataka','Vijayapura','Vijayapur','Plot 24, BLDE Road, Near Gol Gumbaz','586103','2026-12-12 21:55:13'),(2,'421984751002','1002','Shilpa Kulkarni','F','1991-03-22',1991,'9880410002','shilpa.k@example.in','Karnataka','Vijayapura','Vijayapur','Ward 7, Ashram Road, Adarsh Nagar','586101','2026-12-12 21:55:13'),(3,'421984751003','1003','Prashant Patil','M','1978-11-08',1978,'9448110003','prashant.p@example.in','Karnataka','Bagalkote','Bagalkot','Sector 18, Navanagar','587103','2026-12-12 21:55:13'),(4,'421984751004','1004','Kavitha Biradar','F','1995-09-19',1995,'9900210004','kavitha.b@example.in','Karnataka','Belagavi','Belagavi','Tilakwadi 2nd Cross, Near RPD Circle','590006','2026-12-12 21:55:13'),(5,'421984751005','1005','Suresh Nadagouda','M','1967-01-30',1967,'9741010005','suresh.n@example.in','Karnataka','Vijayapura','Vijayapur','Station Road, Jalanagar','586101','2026-12-12 21:55:13');
/*!40000 ALTER TABLE `nha_uidai_citizens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'nha_abdm_proxy'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 23:07:17
