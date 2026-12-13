-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: patients_info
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
-- Current Database: `patients_info`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `patients_info` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `patients_info`;

--
-- Table structure for table `app_catalog`
--

DROP TABLE IF EXISTS `app_catalog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_catalog` (
  `ApplicationId` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `Code` varchar(50) NOT NULL,
  `Name` varchar(150) NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`ApplicationId`),
  UNIQUE KEY `UQ_App_Code` (`Code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `app_permission`
--

DROP TABLE IF EXISTS `app_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_permission` (
  `PermissionId` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `ApplicationId` binary(16) NOT NULL,
  `Code` varchar(100) NOT NULL,
  `Name` varchar(150) NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`PermissionId`),
  UNIQUE KEY `UQ_Perm_App_Code` (`ApplicationId`,`Code`),
  KEY `IX_Perm_IsActive` (`IsActive`),
  CONSTRAINT `FK_AppPerm_App` FOREIGN KEY (`ApplicationId`) REFERENCES `app_catalog` (`ApplicationId`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `app_role`
--

DROP TABLE IF EXISTS `app_role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_role` (
  `RoleId` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `ApplicationId` binary(16) NOT NULL,
  `Code` varchar(60) NOT NULL,
  `Name` varchar(120) NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`RoleId`),
  UNIQUE KEY `UQ_Role_App_Code` (`ApplicationId`,`Code`),
  KEY `IX_Role_IsActive` (`IsActive`),
  CONSTRAINT `FK_AppRole_App` FOREIGN KEY (`ApplicationId`) REFERENCES `app_catalog` (`ApplicationId`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `app_role_permission`
--

DROP TABLE IF EXISTS `app_role_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_role_permission` (
  `RoleId` binary(16) NOT NULL,
  `PermissionId` binary(16) NOT NULL,
  `Granted` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`RoleId`,`PermissionId`),
  KEY `FK_RolePerm_Perm` (`PermissionId`),
  CONSTRAINT `FK_RolePerm_Perm` FOREIGN KEY (`PermissionId`) REFERENCES `app_permission` (`PermissionId`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `FK_RolePerm_Role` FOREIGN KEY (`RoleId`) REFERENCES `app_role` (`RoleId`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `app_user`
--

DROP TABLE IF EXISTS `app_user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_user` (
  `UserId` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `HospitalId` bigint NOT NULL,
  `UserName` varchar(100) NOT NULL,
  `Email` varchar(254) DEFAULT NULL,
  `Phone` varchar(32) DEFAULT NULL,
  `PasswordHash` varchar(255) NOT NULL,
  `PasswordUpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `IsLocked` tinyint(1) NOT NULL DEFAULT '0',
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `MustChangePassword` tinyint(1) NOT NULL DEFAULT '0',
  `TwoFactorEnabled` tinyint(1) NOT NULL DEFAULT '0',
  `TwoFactorSecret` varbinary(128) DEFAULT NULL,
  `DisplayName` varchar(150) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`UserId`),
  UNIQUE KEY `UQ_AppUser_Hosp_UserName` (`HospitalId`,`UserName`),
  KEY `IX_AppUser_Email` (`Email`),
  KEY `IX_AppUser_IsActive` (`IsActive`),
  CONSTRAINT `FK_AppUser_Hospital` FOREIGN KEY (`HospitalId`) REFERENCES `hospitals` (`HospitalId`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `hospital_app_wallet`
--

DROP TABLE IF EXISTS `hospital_app_wallet`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hospital_app_wallet` (
  `WalletId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `ApplicationId` binary(16) NOT NULL,
  `Balance` decimal(18,2) NOT NULL DEFAULT '0.00',
  `LastUpdated` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`WalletId`),
  UNIQUE KEY `UX_Hospital_App` (`HospitalId`,`ApplicationId`),
  KEY `FK_Wallet_App` (`ApplicationId`),
  CONSTRAINT `FK_Wallet_App` FOREIGN KEY (`ApplicationId`) REFERENCES `app_catalog` (`ApplicationId`) ON DELETE CASCADE,
  CONSTRAINT `FK_Wallet_Hospital` FOREIGN KEY (`HospitalId`) REFERENCES `hospitals` (`HospitalId`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `hospital_app_wallet_recharge`
--

DROP TABLE IF EXISTS `hospital_app_wallet_recharge`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hospital_app_wallet_recharge` (
  `RechargeId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `ApplicationId` binary(16) NOT NULL,
  `Amount` decimal(18,2) NOT NULL,
  `RechargedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `Note` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`RechargeId`),
  KEY `IX_Recharge_Hospital_App` (`HospitalId`,`ApplicationId`),
  KEY `FK_Recharge_App` (`ApplicationId`),
  CONSTRAINT `FK_Recharge_App` FOREIGN KEY (`ApplicationId`) REFERENCES `app_catalog` (`ApplicationId`) ON DELETE CASCADE,
  CONSTRAINT `FK_Recharge_Hospital` FOREIGN KEY (`HospitalId`) REFERENCES `hospitals` (`HospitalId`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `hospitalclientcredential`
--

DROP TABLE IF EXISTS `hospitalclientcredential`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hospitalclientcredential` (
  `CredentialId` binary(16) NOT NULL,
  `HospitalId` bigint NOT NULL,
  `ClientId` binary(16) NOT NULL,
  `ClientSecretHash` char(64) NOT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`CredentialId`),
  UNIQUE KEY `UQ_ClientId` (`ClientId`),
  KEY `IX_HospCred_H` (`HospitalId`),
  CONSTRAINT `FK_HospCred_H` FOREIGN KEY (`HospitalId`) REFERENCES `hospitals` (`HospitalId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `hospitalpatientmap`
--

DROP TABLE IF EXISTS `hospitalpatientmap`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hospitalpatientmap` (
  `MapId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `PatientGuid` binary(16) NOT NULL,
  `HospitalPID` varchar(50) NOT NULL,
  `RegisteredAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `EffectiveFrom` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `EffectiveTo` datetime(6) DEFAULT NULL,
  `IsCurrent` tinyint GENERATED ALWAYS AS ((case when (`EffectiveTo` is null) then 1 else 0 end)) VIRTUAL,
  `Note` varchar(255) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`MapId`),
  UNIQUE KEY `UQ_Map_Current_HospPID` (`HospitalId`,`HospitalPID`,`IsCurrent`),
  UNIQUE KEY `UQ_Map_Current_HospPatient` (`HospitalId`,`PatientGuid`,`IsCurrent`),
  KEY `IX_Map_Patient` (`PatientGuid`,`HospitalId`,`EffectiveFrom`),
  KEY `IX_Map_HospitalPID` (`HospitalId`,`HospitalPID`),
  CONSTRAINT `FK_Map_Hospital` FOREIGN KEY (`HospitalId`) REFERENCES `hospitals` (`HospitalId`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `FK_Map_Patient` FOREIGN KEY (`PatientGuid`) REFERENCES `pi_master` (`PatientGuid`) ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=317365 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `hospitals`
--

DROP TABLE IF EXISTS `hospitals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `hospitals` (
  `HospitalId` bigint NOT NULL AUTO_INCREMENT,
  `Code` varchar(20) NOT NULL,
  `Name` varchar(200) NOT NULL,
  `CountryIso` char(2) NOT NULL DEFAULT 'IN',
  `StateId` int DEFAULT NULL,
  `DistrictId` int DEFAULT NULL,
  `TalukId` int DEFAULT NULL,
  `City` varchar(200) DEFAULT NULL,
  `AddressLine1` varchar(200) DEFAULT NULL,
  `AddressLine2` varchar(200) DEFAULT NULL,
  `PostalCode` varchar(20) DEFAULT NULL,
  `Phone` varchar(32) DEFAULT NULL,
  `Email` varchar(254) DEFAULT NULL,
  `IsActive` tinyint(1) NOT NULL DEFAULT '1',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`HospitalId`),
  UNIQUE KEY `UQ_Hospital_Code` (`Code`),
  KEY `FK_Hosp_State` (`StateId`),
  KEY `FK_Hosp_District` (`DistrictId`),
  KEY `FK_Hosp_Taluk` (`TalukId`),
  KEY `IX_Hosp_Name` (`Name`),
  KEY `FK_Hosp_City` (`City`),
  KEY `IX_Hosp_Location` (`CountryIso`,`StateId`,`DistrictId`,`TalukId`,`City`),
  CONSTRAINT `FK_Hosp_District` FOREIGN KEY (`DistrictId`) REFERENCES `pi_district` (`DistrictId`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `FK_Hosp_State` FOREIGN KEY (`StateId`) REFERENCES `pi_state` (`StateId`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `FK_Hosp_Taluk` FOREIGN KEY (`TalukId`) REFERENCES `pi_taluk` (`TalukId`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pi_address`
--

DROP TABLE IF EXISTS `pi_address`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pi_address` (
  `AddressId` bigint NOT NULL AUTO_INCREMENT,
  `PatientGuid` binary(16) NOT NULL,
  `AddressType` tinyint NOT NULL DEFAULT '1',
  `IsPrimary` tinyint(1) NOT NULL DEFAULT '1',
  `CountryIso` char(2) NOT NULL DEFAULT 'IN',
  `StateId` int DEFAULT NULL,
  `DistrictId` int DEFAULT NULL,
  `TalukId` int DEFAULT NULL,
  `City` varchar(100) DEFAULT NULL,
  `AddressLine1` varchar(200) DEFAULT NULL,
  `AddressLine2` varchar(200) DEFAULT NULL,
  `Landmark` varchar(150) DEFAULT NULL,
  `PostalCode` varchar(20) DEFAULT NULL,
  `FreeTextAddress` text,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`AddressId`),
  KEY `FK_Address_State` (`StateId`),
  KEY `FK_Address_District` (`DistrictId`),
  KEY `FK_Address_Taluk` (`TalukId`),
  KEY `IX_Address_Patient` (`PatientGuid`,`IsPrimary`,`AddressType`),
  KEY `IX_Address_Location` (`CountryIso`,`StateId`,`DistrictId`,`TalukId`),
  CONSTRAINT `FK_Address_District` FOREIGN KEY (`DistrictId`) REFERENCES `pi_district` (`DistrictId`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `FK_Address_Patient` FOREIGN KEY (`PatientGuid`) REFERENCES `pi_master` (`PatientGuid`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `FK_Address_State` FOREIGN KEY (`StateId`) REFERENCES `pi_state` (`StateId`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `FK_Address_Taluk` FOREIGN KEY (`TalukId`) REFERENCES `pi_taluk` (`TalukId`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=260104 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pi_contactnumber`
--

DROP TABLE IF EXISTS `pi_contactnumber`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pi_contactnumber` (
  `ContactId` bigint NOT NULL AUTO_INCREMENT,
  `PatientGuid` binary(16) NOT NULL,
  `Label` varchar(30) NOT NULL,
  `CountryIso` char(2) DEFAULT NULL,
  `NumberRaw` varchar(32) NOT NULL,
  `ExtRaw` varchar(10) DEFAULT NULL,
  `IsPrimary` tinyint(1) NOT NULL DEFAULT '0',
  `NumberDigits` varchar(32) GENERATED ALWAYS AS (regexp_replace(`NumberRaw`,_utf8mb4'[^0-9]',_utf8mb3'')) VIRTUAL,
  `ExtDigits` varchar(10) GENERATED ALWAYS AS (regexp_replace(coalesce(`ExtRaw`,_utf8mb4''),_utf8mb4'[^0-9]',_utf8mb3'')) VIRTUAL,
  `DigitsRev` varchar(32) GENERATED ALWAYS AS (reverse(`NumberDigits`)) VIRTUAL,
  `NormalizedE164` varchar(20) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`ContactId`),
  KEY `IX_Contact_Patient` (`PatientGuid`,`IsPrimary`,`Label`),
  KEY `IX_Contact_E164` (`NormalizedE164`),
  KEY `IX_Contact_Digits` (`NumberDigits`),
  KEY `IX_Contact_DigitsRev` (`DigitsRev`),
  CONSTRAINT `FK_Contact_Patient` FOREIGN KEY (`PatientGuid`) REFERENCES `pi_master` (`PatientGuid`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=260106 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pi_district`
--

DROP TABLE IF EXISTS `pi_district`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pi_district` (
  `DistrictId` int NOT NULL AUTO_INCREMENT,
  `StateId` int NOT NULL,
  `District` varchar(50) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`DistrictId`),
  KEY `IX_District_State` (`StateId`,`District`),
  CONSTRAINT `FK_District_State` FOREIGN KEY (`StateId`) REFERENCES `pi_state` (`StateId`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=43 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pi_master`
--

DROP TABLE IF EXISTS `pi_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pi_master` (
  `PatientGuid` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `FirstName` varchar(50) DEFAULT NULL,
  `LastName` varchar(50) DEFAULT NULL,
  `DOB` date DEFAULT NULL,
  `AgeYears` tinyint unsigned NOT NULL,
  `AgeRecordedAt` date NOT NULL DEFAULT (curdate()),
  `SexAtBirth` tinyint NOT NULL,
  `GenderIdentityCode` tinyint DEFAULT NULL,
  `Pronouns` varchar(32) DEFAULT NULL,
  `Email` varchar(254) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `NamePhon` varchar(32) DEFAULT NULL,
  PRIMARY KEY (`PatientGuid`),
  KEY `FK_PI_SexAtBirth` (`SexAtBirth`),
  KEY `FK_PI_GenderIdentity` (`GenderIdentityCode`),
  KEY `IX_PI_Email` (`Email`),
  KEY `IX_PI_Name` (`LastName`,`FirstName`),
  KEY `IX_PI_CreatedAt` (`CreatedAt`),
  CONSTRAINT `FK_PI_GenderIdentity` FOREIGN KEY (`GenderIdentityCode`) REFERENCES `ref_genderidentity` (`Code`) ON DELETE SET NULL ON UPDATE RESTRICT,
  CONSTRAINT `FK_PI_SexAtBirth` FOREIGN KEY (`SexAtBirth`) REFERENCES `ref_sexatbirth` (`Code`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `CK_PI_Age` CHECK ((`AgeYears` between 0 and 125))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pi_state`
--

DROP TABLE IF EXISTS `pi_state`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pi_state` (
  `StateId` int NOT NULL AUTO_INCREMENT,
  `CountryIso` char(2) NOT NULL DEFAULT 'IN',
  `State` varchar(225) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`StateId`),
  KEY `IX_State_Country_State` (`CountryIso`,`State`)
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `pi_taluk`
--

DROP TABLE IF EXISTS `pi_taluk`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `pi_taluk` (
  `TalukId` int NOT NULL AUTO_INCREMENT,
  `DistrictId` int NOT NULL,
  `TalukName` varchar(50) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `UpdatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`TalukId`),
  UNIQUE KEY `UQ_PI_Taluk_District_Taluk` (`DistrictId`,`TalukName`),
  KEY `IX_Taluk_District` (`DistrictId`,`TalukName`),
  CONSTRAINT `FK_Taluk_District` FOREIGN KEY (`DistrictId`) REFERENCES `pi_district` (`DistrictId`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=372 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `ref_districtalias`
--

DROP TABLE IF EXISTS `ref_districtalias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ref_districtalias` (
  `AliasId` bigint NOT NULL AUTO_INCREMENT,
  `StateId` int NOT NULL,
  `Alias` varchar(100) NOT NULL,
  `DistrictId` int NOT NULL,
  `IsActive` tinyint NOT NULL DEFAULT '1',
  `Notes` varchar(255) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`AliasId`),
  UNIQUE KEY `UQ_DistAlias` (`StateId`,`Alias`),
  KEY `IX_DistAlias_District` (`DistrictId`),
  CONSTRAINT `FK_DistAlias_District` FOREIGN KEY (`DistrictId`) REFERENCES `pi_district` (`DistrictId`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `FK_DistAlias_State` FOREIGN KEY (`StateId`) REFERENCES `pi_state` (`StateId`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `ref_genderidentity`
--

DROP TABLE IF EXISTS `ref_genderidentity`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ref_genderidentity` (
  `Code` tinyint NOT NULL,
  `Name` varchar(60) NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`Code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `ref_sexatbirth`
--

DROP TABLE IF EXISTS `ref_sexatbirth`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ref_sexatbirth` (
  `Code` tinyint NOT NULL,
  `Name` varchar(40) NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`Code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `ref_statealias`
--

DROP TABLE IF EXISTS `ref_statealias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ref_statealias` (
  `AliasId` bigint NOT NULL AUTO_INCREMENT,
  `CountryIso` char(2) NOT NULL DEFAULT 'IN',
  `Alias` varchar(225) NOT NULL,
  `StateId` int NOT NULL,
  `IsActive` tinyint NOT NULL DEFAULT '1',
  `Notes` varchar(255) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`AliasId`),
  UNIQUE KEY `UQ_StateAlias` (`CountryIso`,`Alias`),
  KEY `FK_StateAlias_State` (`StateId`),
  CONSTRAINT `FK_StateAlias_State` FOREIGN KEY (`StateId`) REFERENCES `pi_state` (`StateId`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `ref_talukalias`
--

DROP TABLE IF EXISTS `ref_talukalias`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ref_talukalias` (
  `AliasId` bigint NOT NULL AUTO_INCREMENT,
  `DistrictId` int NOT NULL,
  `Alias` varchar(100) NOT NULL,
  `TalukId` int NOT NULL,
  `IsActive` tinyint NOT NULL DEFAULT '1',
  `Notes` varchar(255) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`AliasId`),
  UNIQUE KEY `UQ_TalukAlias` (`DistrictId`,`Alias`),
  KEY `IX_TalukAlias_Taluk` (`TalukId`),
  CONSTRAINT `FK_TalukAlias_District` FOREIGN KEY (`DistrictId`) REFERENCES `pi_district` (`DistrictId`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `FK_TalukAlias_Taluk` FOREIGN KEY (`TalukId`) REFERENCES `pi_taluk` (`TalukId`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `user_app_permission`
--

DROP TABLE IF EXISTS `user_app_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_app_permission` (
  `UserId` binary(16) NOT NULL,
  `ApplicationId` binary(16) NOT NULL,
  `PermissionId` binary(16) NOT NULL,
  `Granted` tinyint(1) NOT NULL DEFAULT '1',
  `Note` varchar(255) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`UserId`,`ApplicationId`,`PermissionId`),
  KEY `FK_UAP_App` (`ApplicationId`),
  KEY `FK_UAP_Perm` (`PermissionId`),
  CONSTRAINT `FK_UAP_App` FOREIGN KEY (`ApplicationId`) REFERENCES `app_catalog` (`ApplicationId`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `FK_UAP_Perm` FOREIGN KEY (`PermissionId`) REFERENCES `app_permission` (`PermissionId`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `FK_UAP_User` FOREIGN KEY (`UserId`) REFERENCES `app_user` (`UserId`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `user_app_role`
--

DROP TABLE IF EXISTS `user_app_role`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_app_role` (
  `UserId` binary(16) NOT NULL,
  `ApplicationId` binary(16) NOT NULL,
  `RoleId` binary(16) NOT NULL,
  `AssignedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `AssignedBy` binary(16) DEFAULT NULL,
  PRIMARY KEY (`UserId`,`ApplicationId`,`RoleId`),
  KEY `FK_UAR_App` (`ApplicationId`),
  KEY `FK_UAR_Role` (`RoleId`),
  KEY `IX_UAR_User_App` (`UserId`,`ApplicationId`),
  CONSTRAINT `FK_UAR_App` FOREIGN KEY (`ApplicationId`) REFERENCES `app_catalog` (`ApplicationId`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `FK_UAR_Role` FOREIGN KEY (`RoleId`) REFERENCES `app_role` (`RoleId`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `FK_UAR_User` FOREIGN KEY (`UserId`) REFERENCES `app_user` (`UserId`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `user_login_audit`
--

DROP TABLE IF EXISTS `user_login_audit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_login_audit` (
  `AuditId` bigint NOT NULL AUTO_INCREMENT,
  `UserId` binary(16) NOT NULL,
  `ApplicationId` binary(16) DEFAULT NULL,
  `HospitalId` bigint NOT NULL,
  `Succeeded` tinyint(1) NOT NULL,
  `Reason` varchar(100) DEFAULT NULL,
  `IpAddress` varchar(45) DEFAULT NULL,
  `UserAgent` varchar(255) DEFAULT NULL,
  `CreatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`AuditId`),
  KEY `IX_LAudit_User` (`UserId`,`CreatedAt`),
  KEY `IX_LAudit_Hospital` (`HospitalId`,`CreatedAt`),
  CONSTRAINT `FK_LAudit_Hospital` FOREIGN KEY (`HospitalId`) REFERENCES `hospitals` (`HospitalId`) ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT `FK_LAudit_User` FOREIGN KEY (`UserId`) REFERENCES `app_user` (`UserId`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `user_refresh_token`
--

DROP TABLE IF EXISTS `user_refresh_token`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_refresh_token` (
  `TokenId` binary(16) NOT NULL DEFAULT (uuid_to_bin(uuid(),1)),
  `UserId` binary(16) NOT NULL,
  `ApplicationId` binary(16) NOT NULL,
  `TokenHash` varbinary(64) NOT NULL,
  `IssuedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `ExpiresAt` datetime(6) NOT NULL,
  `RevokedAt` datetime(6) DEFAULT NULL,
  `RevokedBy` binary(16) DEFAULT NULL,
  PRIMARY KEY (`TokenId`),
  KEY `FK_RT_App` (`ApplicationId`),
  KEY `IX_RT_User_App` (`UserId`,`ApplicationId`),
  KEY `IX_RT_Expires` (`ExpiresAt`),
  CONSTRAINT `FK_RT_App` FOREIGN KEY (`ApplicationId`) REFERENCES `app_catalog` (`ApplicationId`) ON DELETE CASCADE ON UPDATE RESTRICT,
  CONSTRAINT `FK_RT_User` FOREIGN KEY (`UserId`) REFERENCES `app_user` (`UserId`) ON DELETE CASCADE ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Temporary view structure for view `vw_hospitalpatientcurrent`
--

DROP TABLE IF EXISTS `vw_hospitalpatientcurrent`;
/*!50001 DROP VIEW IF EXISTS `vw_hospitalpatientcurrent`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_hospitalpatientcurrent` AS SELECT 
 1 AS `MapId`,
 1 AS `HospitalId`,
 1 AS `HospitalCode`,
 1 AS `HospitalName`,
 1 AS `PatientId`,
 1 AS `FirstName`,
 1 AS `LastName`,
 1 AS `Email`,
 1 AS `AgeYears`,
 1 AS `AgeRecordedAt`,
 1 AS `SexAtBirth`,
 1 AS `GenderIdentityCode`,
 1 AS `Pronouns`,
 1 AS `HospitalPID`,
 1 AS `RegisteredAt`,
 1 AS `EffectiveFrom`,
 1 AS `EffectiveTo`,
 1 AS `IsCurrent`,
 1 AS `Note`,
 1 AS `CreatedAt`,
 1 AS `UpdatedAt`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_patientphones`
--

DROP TABLE IF EXISTS `vw_patientphones`;
/*!50001 DROP VIEW IF EXISTS `vw_patientphones`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_patientphones` AS SELECT 
 1 AS `PatientId`,
 1 AS `FirstName`,
 1 AS `LastName`,
 1 AS `Email`,
 1 AS `AgeYears`,
 1 AS `AgeRecordedAt`,
 1 AS `SexAtBirth`,
 1 AS `GenderIdentityCode`,
 1 AS `Pronouns`,
 1 AS `PatientCreatedAt`,
 1 AS `PatientUpdatedAt`,
 1 AS `ContactId`,
 1 AS `Label`,
 1 AS `CountryIso`,
 1 AS `NumberRaw`,
 1 AS `ExtRaw`,
 1 AS `IsPrimary`,
 1 AS `NormalizedE164`,
 1 AS `NumberDigits`,
 1 AS `DigitsRev`,
 1 AS `ContactCreatedAt`,
 1 AS `ContactUpdatedAt`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `vw_resolvehospitalpid`
--

DROP TABLE IF EXISTS `vw_resolvehospitalpid`;
/*!50001 DROP VIEW IF EXISTS `vw_resolvehospitalpid`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `vw_resolvehospitalpid` AS SELECT 
 1 AS `HospitalId`,
 1 AS `HospitalCode`,
 1 AS `HospitalName`,
 1 AS `HospitalPID`,
 1 AS `PatientId`,
 1 AS `FirstName`,
 1 AS `LastName`,
 1 AS `Email`,
 1 AS `SexAtBirth`,
 1 AS `GenderIdentityCode`,
 1 AS `RegisteredAt`,
 1 AS `EffectiveFrom`*/;
SET character_set_client = @saved_cs_client;

--
-- Dumping routines for database 'patients_info'
--

--
-- Current Database: `patients_info`
--

USE `patients_info`;

--
-- Final view structure for view `vw_hospitalpatientcurrent`
--

/*!50001 DROP VIEW IF EXISTS `vw_hospitalpatientcurrent`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 @`localhost` */
/*!50001 VIEW `vw_hospitalpatientcurrent` AS select `hm`.`MapId` AS `MapId`,`h`.`HospitalId` AS `HospitalId`,`h`.`Code` AS `HospitalCode`,`h`.`Name` AS `HospitalName`,bin_to_uuid(`hm`.`PatientGuid`,1) AS `PatientId`,`m`.`FirstName` AS `FirstName`,`m`.`LastName` AS `LastName`,`m`.`Email` AS `Email`,`m`.`AgeYears` AS `AgeYears`,`m`.`AgeRecordedAt` AS `AgeRecordedAt`,`m`.`SexAtBirth` AS `SexAtBirth`,`m`.`GenderIdentityCode` AS `GenderIdentityCode`,`m`.`Pronouns` AS `Pronouns`,`hm`.`HospitalPID` AS `HospitalPID`,`hm`.`RegisteredAt` AS `RegisteredAt`,`hm`.`EffectiveFrom` AS `EffectiveFrom`,`hm`.`EffectiveTo` AS `EffectiveTo`,`hm`.`IsCurrent` AS `IsCurrent`,`hm`.`Note` AS `Note`,`hm`.`CreatedAt` AS `CreatedAt`,`hm`.`UpdatedAt` AS `UpdatedAt` from ((`hospitalpatientmap` `hm` join `hospitals` `h` on((`h`.`HospitalId` = `hm`.`HospitalId`))) join `pi_master` `m` on((`m`.`PatientGuid` = `hm`.`PatientGuid`))) where (`hm`.`IsCurrent` = 1) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_patientphones`
--

/*!50001 DROP VIEW IF EXISTS `vw_patientphones`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 @`localhost` */
/*!50001 VIEW `vw_patientphones` AS select bin_to_uuid(`m`.`PatientGuid`,1) AS `PatientId`,`m`.`FirstName` AS `FirstName`,`m`.`LastName` AS `LastName`,`m`.`Email` AS `Email`,`m`.`AgeYears` AS `AgeYears`,`m`.`AgeRecordedAt` AS `AgeRecordedAt`,`m`.`SexAtBirth` AS `SexAtBirth`,`m`.`GenderIdentityCode` AS `GenderIdentityCode`,`m`.`Pronouns` AS `Pronouns`,`m`.`CreatedAt` AS `PatientCreatedAt`,`m`.`UpdatedAt` AS `PatientUpdatedAt`,`c`.`ContactId` AS `ContactId`,`c`.`Label` AS `Label`,`c`.`CountryIso` AS `CountryIso`,`c`.`NumberRaw` AS `NumberRaw`,`c`.`ExtRaw` AS `ExtRaw`,`c`.`IsPrimary` AS `IsPrimary`,`c`.`NormalizedE164` AS `NormalizedE164`,`c`.`NumberDigits` AS `NumberDigits`,`c`.`DigitsRev` AS `DigitsRev`,`c`.`CreatedAt` AS `ContactCreatedAt`,`c`.`UpdatedAt` AS `ContactUpdatedAt` from (`pi_master` `m` join `pi_contactnumber` `c` on((`c`.`PatientGuid` = `m`.`PatientGuid`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `vw_resolvehospitalpid`
--

/*!50001 DROP VIEW IF EXISTS `vw_resolvehospitalpid`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb3 */;
/*!50001 SET character_set_results     = utf8mb3 */;
/*!50001 SET collation_connection      = utf8mb3_general_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 @`localhost` */
/*!50001 VIEW `vw_resolvehospitalpid` AS select `h`.`HospitalId` AS `HospitalId`,`h`.`Code` AS `HospitalCode`,`h`.`Name` AS `HospitalName`,`hm`.`HospitalPID` AS `HospitalPID`,bin_to_uuid(`hm`.`PatientGuid`,1) AS `PatientId`,`m`.`FirstName` AS `FirstName`,`m`.`LastName` AS `LastName`,`m`.`Email` AS `Email`,`m`.`SexAtBirth` AS `SexAtBirth`,`m`.`GenderIdentityCode` AS `GenderIdentityCode`,`hm`.`RegisteredAt` AS `RegisteredAt`,`hm`.`EffectiveFrom` AS `EffectiveFrom` from ((`hospitalpatientmap` `hm` join `hospitals` `h` on((`h`.`HospitalId` = `hm`.`HospitalId`))) join `pi_master` `m` on((`m`.`PatientGuid` = `hm`.`PatientGuid`))) where (`hm`.`IsCurrent` = 1) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 23:07:17

USE `patients_info`;
SET FOREIGN_KEY_CHECKS=0;
-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: patients_info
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
-- Dumping data for table `app_catalog`
--

LOCK TABLES `app_catalog` WRITE;
/*!40000 ALTER TABLE `app_catalog` DISABLE KEYS */;
INSERT INTO `app_catalog` VALUES (_binary '\ðœ\Â}„·‹¼4L_p†fX','PATIENT_INFO_UI','Patient Info UI','Manage patients and mappings',1,'2025-09-28 18:25:59.183141','2025-09-28 18:25:59.183141'),(_binary '\ðœ\Â}„¿c¼4L_p†fX','LAB_REPORTS_UI','Lab Reports UI','Read and manage lab reports',1,'2025-09-28 18:25:59.183141','2025-09-28 18:25:59.183141');
/*!40000 ALTER TABLE `app_catalog` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `app_permission`
--

LOCK TABLES `app_permission` WRITE;
/*!40000 ALTER TABLE `app_permission` DISABLE KEYS */;
/*!40000 ALTER TABLE `app_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `app_role`
--

LOCK TABLES `app_role` WRITE;
/*!40000 ALTER TABLE `app_role` DISABLE KEYS */;
INSERT INTO `app_role` VALUES (_binary 'Dzuv‡ð‘Š²Í¬,\\\\À',_binary '\ðœ\Â}„¿c¼4L_p†fX','doc','Doctors','Doctors to view Lab reports',1,'2025-10-11 03:43:58.672510','2025-10-11 03:43:58.672510'),(_binary 'IQ¨%¿<¸7\î!%b[¾',_binary '\ðœ\Â}„¿c¼4L_p†fX','labops','Lab Operators','Lab Operators work in labs',1,'2025-10-11 03:43:00.055424','2025-10-11 03:43:00.055424');
/*!40000 ALTER TABLE `app_role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `app_role_permission`
--

LOCK TABLES `app_role_permission` WRITE;
/*!40000 ALTER TABLE `app_role_permission` DISABLE KEYS */;
/*!40000 ALTER TABLE `app_role_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `app_user`
--

LOCK TABLES `app_user` WRITE;
/*!40000 ALTER TABLE `app_user` DISABLE KEYS */;
INSERT INTO `app_user` VALUES (_binary 'Js=²	€o§‚kŠ\è\Ä ¢',1,'admin','admin@admin.com',NULL,'PBKDF2$100000$UIeXrnH8OpKMieEoGkcyDw==$65ThI+iWw05cenGjHMDTu0Mi6GTfs3hcfJUBNi+hA9c=','2025-10-04 19:31:58.976964',0,1,0,0,NULL,'admin','2025-10-04 19:31:58.976964','2025-10-04 19:31:58.976964'),(_binary 'K}–ø¦\ñÃ™ûQã¿gD',1,'doctor','test@test.com',NULL,'PBKDF2$100000$nOmkTqEDiDiWrJctBXclDw==$v7LCdJquNQQZ3/ZlDOEmvQdarFhg1LEENp7Wn6AAZ2c=','2025-10-27 01:26:10.476310',0,1,0,0,NULL,'doctor','2025-10-27 01:26:10.476310','2025-10-27 01:26:10.476310');
/*!40000 ALTER TABLE `app_user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `hospital_app_wallet`
--

LOCK TABLES `hospital_app_wallet` WRITE;
/*!40000 ALTER TABLE `hospital_app_wallet` DISABLE KEYS */;
INSERT INTO `hospital_app_wallet` VALUES (1,1,_binary '\ðœ\Â}„¿c¼4L_p†fX',98.00,'2026-02-21 20:16:10.898467');
/*!40000 ALTER TABLE `hospital_app_wallet` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `hospital_app_wallet_recharge`
--

LOCK TABLES `hospital_app_wallet_recharge` WRITE;
/*!40000 ALTER TABLE `hospital_app_wallet_recharge` DISABLE KEYS */;
INSERT INTO `hospital_app_wallet_recharge` VALUES (1,1,_binary '\ðœ\Â}„¿c¼4L_p†fX',25.00,'2025-11-16 04:12:58.624007','Recharge: 25 | Price per balance: 5 Recharge adds 5 \r\n'),(2,1,_binary '\ðœ\Â}„¿c¼4L_p†fX',500.00,'2025-11-20 00:48:21.576932','Recharge: 500 | Price per balance: 5 Recharge adds 100 \r\n'),(3,1,_binary '\ðœ\Â}„¿c¼4L_p†fX',500.00,'2025-11-23 23:36:04.489845','Recharge: 500 | Price per balance: 5 Recharge adds 100 \r\nAdding for testing on October 23 2025 '),(4,1,_binary '\ðœ\Â}„¿c¼4L_p†fX',5000.00,'2025-11-29 04:30:19.706425','Recharge: 5000 | Price per balance: 5 Recharge adds 1000 \r\nStill for testing'),(5,1,_binary '\ðœ\Â}„¿c¼4L_p†fX',5000.00,'2026-01-22 19:26:31.070240','Recharge: 5000 | Price per balance: 5 Recharge adds 1000 \r\nStill in Testing phase ');
/*!40000 ALTER TABLE `hospital_app_wallet_recharge` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `hospitalclientcredential`
--

LOCK TABLES `hospitalclientcredential` WRITE;
/*!40000 ALTER TABLE `hospitalclientcredential` DISABLE KEYS */;
INSERT INTO `hospitalclientcredential` VALUES (_binary '\óZü \ëX)M‘9‰\ö\Ñ˜ ',1,_binary '\à6WAm³DƒÁSm«Lv','2c3b87af0b4e0b28dfa6bd33cd040e62d8fdc2c91201ca15041f7fe94c84afac','a','2025-09-20 00:40:32.947744');
/*!40000 ALTER TABLE `hospitalclientcredential` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `hospitals`
--

LOCK TABLES `hospitals` WRITE;
/*!40000 ALTER TABLE `hospitals` DISABLE KEYS */;
INSERT INTO `hospitals` VALUES (1,'SAN-BJP','SANJEEVINI SUPERSPECIALITY HOSPITAL','IN',11,29,313,'VIJAYAPUR','Behind Sriram automall, NH 50, Alamatti Road',NULL,'586109','9483098507',NULL,1,'2025-09-19 18:42:14.552764','2025-09-19 18:42:14.552764'),(2,'DHA-BGK','DHANUSH DIAGNOSTICS & MULTISPECIALITY HOSPITAL','IN',11,1,NULL,'BAGALKOT','Sector 24, Navanagar Main Road','Near District Hospital','587103','+91 8354-223344','desk@dhanushhospital.in',1,'2026-11-11 18:34:57.316990','2026-11-11 18:34:57.316990'),(3,'ARO-BLR','AROGYA PRIMARY CARE & NURSING HOME','IN',11,1,NULL,'BENGALURU','42, 4th Cross, Jayanagar 3rd Block','Near Cool Joint','560011','+91 80-26631122','care@arogyaclinic.in',1,'2026-12-11 23:37:13.521160','2026-12-11 23:37:13.521160');
/*!40000 ALTER TABLE `hospitals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `pi_district`
--

LOCK TABLES `pi_district` WRITE;
/*!40000 ALTER TABLE `pi_district` DISABLE KEYS */;
INSERT INTO `pi_district` VALUES (1,11,'Bagalkot','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(2,11,'Ballari','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(3,11,'Belagavi','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(4,11,'Bengaluru Rural','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(5,11,'Bengaluru Urban','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(6,11,'Bidar','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(7,11,'Chamarajanagar','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(8,11,'Chikkaballapur','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(9,11,'Chikkamagaluru','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(10,11,'Chitradurga','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(11,11,'Dakshina Kannada','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(12,11,'Davanagere','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(13,11,'Dharwad','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(14,11,'Gadag','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(15,11,'Hassan','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(16,11,'Haveri','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(17,11,'Kalaburagi','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(18,11,'Kodagu','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(19,11,'Kolar','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(20,11,'Koppal','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(21,11,'Mandya','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(22,11,'Mysuru','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(23,11,'Raichur','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(24,11,'Ramanagara','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(25,11,'Shivamogga','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(26,11,'Tumakuru','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(27,11,'Udupi','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(28,11,'Uttara Kannada','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(29,11,'Vijayapura','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(30,11,'Yadgir','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(31,11,'Vijayanagara','a','2025-09-14 09:14:15.819889','2025-09-14 09:14:15.819889'),(32,14,'Sangali','a','2025-09-23 20:41:19.656914','2025-09-23 20:41:19.656914'),(33,11,'/none','a','2025-09-23 20:51:10.201717','2025-09-23 20:51:10.201717'),(34,14,'Solapur','a','2025-09-24 07:13:24.671099','2025-09-24 07:13:24.671099'),(35,11,'Bangalore','a','2025-09-24 08:07:23.868922','2025-09-24 08:07:23.868922'),(36,14,'Latur','a','2025-09-24 08:28:43.658054','2025-09-24 08:28:43.658054'),(37,11,'karawar','a','2025-09-24 08:55:51.175461','2025-09-24 08:55:51.175461'),(38,14,'Pune','a','2025-09-24 11:31:25.444691','2025-09-24 11:31:25.444691'),(39,6,'Madagav','a','2025-09-24 17:00:36.604093','2025-09-24 17:00:36.604093'),(40,14,'Bombay','a','2025-09-24 17:20:36.203189','2025-09-24 17:20:36.203189'),(41,14,'Ahmed nagar','a','2025-09-28 17:39:52.020109','2025-09-28 17:39:52.020109'),(42,19,'Kalahaddi','a','2025-09-28 20:14:13.545256','2025-09-28 20:14:13.545256');
/*!40000 ALTER TABLE `pi_district` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `pi_state`
--

LOCK TABLES `pi_state` WRITE;
/*!40000 ALTER TABLE `pi_state` DISABLE KEYS */;
INSERT INTO `pi_state` VALUES (1,'IN','Andhra Pradesh','a','2025-09-14 08:24:46.000000','2025-09-14 08:24:51.000000'),(2,'IN','Arunachal Pradesh','a','2025-09-14 08:24:57.000000','2025-09-14 08:25:02.000000'),(3,'IN','Assam','a','2025-09-14 08:25:06.000000','2025-09-14 08:25:09.000000'),(4,'IN','Bihar','a','2025-09-14 08:25:15.000000','2025-09-14 08:25:18.000000'),(5,'IN','Chhattisgarh','a','2025-09-14 08:25:22.000000','2025-09-14 08:25:25.000000'),(6,'IN','Goa','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(7,'IN','Gujarat','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(8,'IN','Haryana','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(9,'IN','Himachal Pradesh','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(10,'IN','Jharkhand','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(11,'IN','Karnataka','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(12,'IN','Kerala','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(13,'IN','Madhya Pradesh','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(14,'IN','Maharashtra','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(15,'IN','Manipur','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(16,'IN','Meghalaya','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(17,'IN','Mizoram','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(18,'IN','Nagaland','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(19,'IN','Odisha','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(20,'IN','Punjab','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(21,'IN','Rajasthan','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(22,'IN','Sikkim','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(23,'IN','Tamil Nadu','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(24,'IN','Telangana','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(25,'IN','Tripura','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(26,'IN','Uttar Pradesh','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(27,'IN','Uttarakhand','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(28,'IN','West Bengal','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(29,'IN','Andaman and Nicobar Islands','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(30,'IN','Chandigarh','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(31,'IN','Dadra and Nagar Haveli and Daman and Diu','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(32,'IN','Delhi','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(33,'IN','Jammu and Kashmir','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(34,'IN','Ladakh','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(35,'IN','Lakshadweep','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439'),(36,'IN','Puducherry','a','2025-09-14 08:42:30.680439','2025-09-14 08:42:30.680439');
/*!40000 ALTER TABLE `pi_state` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `pi_taluk`
--

LOCK TABLES `pi_taluk` WRITE;
/*!40000 ALTER TABLE `pi_taluk` DISABLE KEYS */;
INSERT INTO `pi_taluk` VALUES (1,5,'Bengaluru North','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(2,5,'Bengaluru South','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(3,5,'Bengaluru East','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(4,5,'Yelahanka','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(5,5,'Anekal','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(6,4,'Devanahalli','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(7,4,'Doddaballapur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(8,4,'Hoskote','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(9,4,'Nelamangala','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(10,22,'Mysuru','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(11,22,'Hunsur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(12,22,'Nanjangud','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(13,22,'T. Narasipura','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(14,22,'H.D. Kote','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(15,22,'Krishnarajanagara','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(16,22,'Periyapatna','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(17,11,'Mangaluru','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(18,11,'Bantwal','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(19,11,'Puttur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(20,11,'Sullia','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(21,11,'Belthangady','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(22,27,'Udupi','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(23,27,'Kundapura','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(24,27,'Karkala','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(25,13,'Dharwad','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(26,13,'Hubballi','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(27,13,'Kalghatgi','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(28,13,'Kundgol','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(29,3,'Belagavi','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(30,3,'Bailhongal','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(31,3,'Savadatti','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(32,3,'Ramdurg','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(33,3,'Athani','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(34,3,'Chikkodi','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(35,3,'Gokak','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(36,3,'Hukkeri','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(37,3,'Raibag','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(38,3,'Khanapur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(39,25,'Shivamogga','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(40,25,'Bhadravati','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(41,25,'Sagar','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(42,25,'Thirthahalli','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(43,25,'Shikaripura','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(44,25,'Hosanagara','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(45,25,'Sorab','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(46,26,'Tumakuru','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(47,26,'Gubbi','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(48,26,'Kunigal','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(49,26,'Sira','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(50,26,'Tiptur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(51,26,'Turuvekere','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(52,26,'Koratagere','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(53,26,'Pavagada','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(54,26,'Madhugiri','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(55,26,'Chikkanayakanahalli','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(56,15,'Hassan','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(57,15,'Arsikere','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(58,15,'Belur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(59,15,'Channarayapatna','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(60,15,'Holenarsipura','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(61,15,'Sakleshpur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(62,15,'Alur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(63,9,'Chikkamagaluru','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(64,9,'Kadur','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(65,9,'Tarikere','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(66,9,'Mudigere','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(67,9,'Koppa','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(68,9,'Sringeri','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(69,9,'Narashimharajapura','a','2025-09-14 09:14:16.050160','2025-09-14 09:14:16.050160'),(128,1,'Badami','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(129,1,'Bagalkot','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(130,1,'Bilagi','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(131,1,'Hungund','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(132,1,'Jamkhandi','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(133,1,'Mudhol','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(134,1,'Ilkal','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(135,1,'Terdal','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(136,1,'Rabkavi Banhatti','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(137,1,'Guledgudda','a','2025-09-14 09:34:31.540275','2025-09-14 09:34:31.540275'),(143,2,'Ballari','a','2025-09-14 09:45:43.633853','2025-09-14 09:45:43.633853'),(144,2,'Kurugodu','a','2025-09-14 09:45:43.633853','2025-09-14 09:45:43.633853'),(145,2,'Kampli','a','2025-09-14 09:45:43.633853','2025-09-14 09:45:43.633853'),(146,2,'Sandur','a','2025-09-14 09:45:43.633853','2025-09-14 09:45:43.633853'),(147,2,'Siruguppa','a','2025-09-14 09:45:43.633853','2025-09-14 09:45:43.633853'),(150,3,'Raybag','a','2025-09-14 09:51:04.783274','2025-09-14 09:51:04.783274'),(151,3,'Saundatti','a','2025-09-14 09:51:04.783274','2025-09-14 09:51:04.783274'),(152,3,'Kittur','a','2025-09-14 09:51:04.783274','2025-09-14 09:51:04.783274'),(153,3,'Nippani','a','2025-09-14 09:51:04.783274','2025-09-14 09:51:04.783274'),(154,3,'Kagwad','a','2025-09-14 09:51:04.783274','2025-09-14 09:51:04.783274'),(155,3,'Mudalagi','a','2025-09-14 09:51:04.783274','2025-09-14 09:51:04.783274'),(156,3,'Yaragatti','a','2025-09-14 09:51:04.783274','2025-09-14 09:51:04.783274'),(157,6,'Aurad','a','2025-09-14 10:06:25.457818','2025-09-14 10:06:25.457818'),(158,6,'Basavakalyan','a','2025-09-14 10:06:25.457818','2025-09-14 10:06:25.457818'),(159,6,'Bhalki','a','2025-09-14 10:06:25.457818','2025-09-14 10:06:25.457818'),(160,6,'Bidar','a','2025-09-14 10:06:25.457818','2025-09-14 10:06:25.457818'),(161,6,'Humnabad','a','2025-09-14 10:06:25.457818','2025-09-14 10:06:25.457818'),(162,6,'Kamalnagar','a','2025-09-14 10:06:25.457818','2025-09-14 10:06:25.457818'),(163,6,'Chitguppa','a','2025-09-14 10:06:25.457818','2025-09-14 10:06:25.457818'),(164,6,'Hulsur','a','2025-09-14 10:06:25.457818','2025-09-14 10:06:25.457818'),(172,7,'Chamarajanagar','a','2025-09-14 10:09:35.498898','2025-09-14 10:09:35.498898'),(173,7,'Gundlupet','a','2025-09-14 10:09:35.498898','2025-09-14 10:09:35.498898'),(174,7,'Kollegal','a','2025-09-14 10:09:35.498898','2025-09-14 10:09:35.498898'),(175,7,'Yelandur','a','2025-09-14 10:09:35.498898','2025-09-14 10:09:35.498898'),(176,7,'Hanur','a','2025-09-14 10:09:35.498898','2025-09-14 10:09:35.498898'),(179,8,'Chikkaballapur','a','2025-09-14 10:12:26.735196','2025-09-14 10:12:26.735196'),(180,8,'Gauribidanur','a','2025-09-14 10:12:26.735196','2025-09-14 10:12:26.735196'),(181,8,'Bagepalli','a','2025-09-14 10:12:26.735196','2025-09-14 10:12:26.735196'),(182,8,'Chintamani','a','2025-09-14 10:12:26.735196','2025-09-14 10:12:26.735196'),(183,8,'Sidlaghatta','a','2025-09-14 10:12:26.735196','2025-09-14 10:12:26.735196'),(184,8,'Gudibande','a','2025-09-14 10:12:26.735196','2025-09-14 10:12:26.735196'),(185,8,'Manchenahalli','a','2025-09-14 10:12:26.735196','2025-09-14 10:12:26.735196'),(186,8,'Cheluru','a','2025-09-14 10:12:26.735196','2025-09-14 10:12:26.735196'),(194,9,'Narasimharajapura','a','2025-09-14 10:14:17.101505','2025-09-14 10:14:17.101505'),(195,10,'Chitradurga','a','2025-09-14 10:17:21.374101','2025-09-14 10:17:21.374101'),(196,10,'Challakere','a','2025-09-14 10:17:21.374101','2025-09-14 10:17:21.374101'),(197,10,'Hiriyur','a','2025-09-14 10:17:21.374101','2025-09-14 10:17:21.374101'),(198,10,'Holalkere','a','2025-09-14 10:17:21.374101','2025-09-14 10:17:21.374101'),(199,10,'Hosadurga','a','2025-09-14 10:17:21.374101','2025-09-14 10:17:21.374101'),(200,10,'Molakalmuru','a','2025-09-14 10:17:21.374101','2025-09-14 10:17:21.374101'),(202,11,'Moodbidri','a','2025-09-14 22:45:50.750599','2025-09-14 22:45:50.750599'),(203,11,'Kadaba','a','2025-09-14 22:45:50.750599','2025-09-14 22:45:50.750599'),(204,11,'Ullal','a','2025-09-14 22:45:50.750599','2025-09-14 22:45:50.750599'),(205,11,'Mulki','a','2025-09-14 22:45:50.750599','2025-09-14 22:45:50.750599'),(209,12,'Davanagere','a','2025-09-14 22:48:12.652426','2025-09-14 22:48:12.652426'),(210,12,'Harihara','a','2025-09-14 22:48:12.652426','2025-09-14 22:48:12.652426'),(211,12,'Jagalur','a','2025-09-14 22:48:12.652426','2025-09-14 22:48:12.652426'),(212,12,'Honnali','a','2025-09-14 22:48:12.652426','2025-09-14 22:48:12.652426'),(213,12,'Channagiri','a','2025-09-14 22:48:12.652426','2025-09-14 22:48:12.652426'),(214,12,'Nyamathi','a','2025-09-14 22:48:12.652426','2025-09-14 22:48:12.652426'),(216,13,'Navalgund','a','2025-09-14 22:49:05.624921','2025-09-14 22:49:05.624921'),(217,14,'Gadag','a','2025-09-14 22:50:09.570442','2025-09-14 22:50:09.570442'),(218,14,'Shirahatti','a','2025-09-14 22:50:09.570442','2025-09-14 22:50:09.570442'),(219,14,'Nargund','a','2025-09-14 22:50:09.570442','2025-09-14 22:50:09.570442'),(220,14,'Ron','a','2025-09-14 22:50:09.570442','2025-09-14 22:50:09.570442'),(221,14,'Mundargi','a','2025-09-14 22:50:09.570442','2025-09-14 22:50:09.570442'),(224,15,'Holenarasipura','a','2025-09-14 22:51:12.675687','2025-09-14 22:51:12.675687'),(225,15,'Arkalgud','a','2025-09-14 22:51:12.675687','2025-09-14 22:51:12.675687'),(227,16,'Haveri','a','2025-09-14 22:52:17.865359','2025-09-14 22:52:17.865359'),(228,16,'Byadgi','a','2025-09-14 22:52:17.865359','2025-09-14 22:52:17.865359'),(229,16,'Hangal','a','2025-09-14 22:52:17.865359','2025-09-14 22:52:17.865359'),(230,16,'Hirekerur','a','2025-09-14 22:52:17.865359','2025-09-14 22:52:17.865359'),(231,16,'Ranebennur','a','2025-09-14 22:52:17.865359','2025-09-14 22:52:17.865359'),(232,16,'Savanur','a','2025-09-14 22:52:17.865359','2025-09-14 22:52:17.865359'),(233,16,'Shiggaon','a','2025-09-14 22:52:17.865359','2025-09-14 22:52:17.865359'),(234,17,'Kalaburagi','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(235,17,'Aland','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(236,17,'Afzalpur','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(237,17,'Jewargi','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(238,17,'Sedam','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(239,17,'Chincholi','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(240,17,'Chittapur','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(241,17,'Kalagi','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(242,17,'Kamalapur','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(243,17,'Shahbad','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(244,17,'Yadrami','a','2025-09-14 22:55:09.516479','2025-09-14 22:55:09.516479'),(249,18,'Madikeri','a','2025-09-14 22:56:44.244728','2025-09-14 22:56:44.244728'),(250,18,'Somwarpet','a','2025-09-14 22:56:44.244728','2025-09-14 22:56:44.244728'),(251,18,'Virajpet','a','2025-09-14 22:56:44.244728','2025-09-14 22:56:44.244728'),(252,18,'Ponnampet','a','2025-09-14 22:56:44.244728','2025-09-14 22:56:44.244728'),(253,18,'Kushalnagar','a','2025-09-14 22:56:44.244728','2025-09-14 22:56:44.244728'),(256,19,'Bangarpet','a','2025-09-14 22:58:01.401532','2025-09-14 22:58:01.401532'),(257,19,'Kolar Gold Fields','a','2025-09-14 22:58:01.401532','2025-09-14 22:58:01.401532'),(258,19,'Kolar','a','2025-09-14 22:58:01.401532','2025-09-14 22:58:01.401532'),(259,19,'Malur','a','2025-09-14 22:58:01.401532','2025-09-14 22:58:01.401532'),(260,19,'Mulbagal','a','2025-09-14 22:58:01.401532','2025-09-14 22:58:01.401532'),(261,19,'Srinivaspur','a','2025-09-14 22:58:01.401532','2025-09-14 22:58:01.401532'),(263,20,'Koppal','a','2025-09-14 22:59:07.945444','2025-09-14 22:59:07.945444'),(264,20,'Gangavathi','a','2025-09-14 22:59:07.945444','2025-09-14 22:59:07.945444'),(265,20,'Kushtagi','a','2025-09-14 22:59:07.945444','2025-09-14 22:59:07.945444'),(266,20,'Yelburga','a','2025-09-14 22:59:07.945444','2025-09-14 22:59:07.945444'),(267,20,'Kanakagiri','a','2025-09-14 22:59:07.945444','2025-09-14 22:59:07.945444'),(268,20,'Kukanur','a','2025-09-14 22:59:07.945444','2025-09-14 22:59:07.945444'),(269,20,'Karatagi','a','2025-09-14 22:59:07.945444','2025-09-14 22:59:07.945444'),(270,21,'Mandya','a','2025-09-14 23:00:17.389750','2025-09-14 23:00:17.389750'),(271,21,'Maddur','a','2025-09-14 23:00:17.389750','2025-09-14 23:00:17.389750'),(272,21,'Malavalli','a','2025-09-14 23:00:17.389750','2025-09-14 23:00:17.389750'),(273,21,'Pandavapura','a','2025-09-14 23:00:17.389750','2025-09-14 23:00:17.389750'),(274,21,'Krishnarajapete','a','2025-09-14 23:00:17.389750','2025-09-14 23:00:17.389750'),(275,21,'Srirangapatna','a','2025-09-14 23:00:17.389750','2025-09-14 23:00:17.389750'),(276,21,'Nagamangala','a','2025-09-14 23:00:17.389750','2025-09-14 23:00:17.389750'),(277,23,'Raichur','a','2025-09-14 23:02:57.674026','2025-09-14 23:02:57.674026'),(278,23,'Devadurga','a','2025-09-14 23:02:57.674026','2025-09-14 23:02:57.674026'),(279,23,'Sindhanur','a','2025-09-14 23:02:57.674026','2025-09-14 23:02:57.674026'),(280,23,'Manvi','a','2025-09-14 23:02:57.674026','2025-09-14 23:02:57.674026'),(281,23,'Maski','a','2025-09-14 23:02:57.674026','2025-09-14 23:02:57.674026'),(282,23,'Sirwar','a','2025-09-14 23:02:57.674026','2025-09-14 23:02:57.674026'),(283,23,'Lingsugur','a','2025-09-14 23:02:57.674026','2025-09-14 23:02:57.674026'),(284,24,'Ramanagara','a','2025-09-14 23:04:47.640737','2025-09-14 23:04:47.640737'),(285,24,'Channapatna','a','2025-09-14 23:04:47.640737','2025-09-14 23:04:47.640737'),(286,24,'Kanakapura','a','2025-09-14 23:04:47.640737','2025-09-14 23:04:47.640737'),(287,24,'Magadi','a','2025-09-14 23:04:47.640737','2025-09-14 23:04:47.640737'),(288,24,'Harohalli','a','2025-09-14 23:04:47.640737','2025-09-14 23:04:47.640737'),(291,27,'Byndoor','a','2025-09-14 23:08:16.044719','2025-09-14 23:08:16.044719'),(292,27,'Brahmavar','a','2025-09-14 23:08:16.044719','2025-09-14 23:08:16.044719'),(293,27,'Kapu','a','2025-09-14 23:08:16.044719','2025-09-14 23:08:16.044719'),(294,27,'Hebri','a','2025-09-14 23:08:16.044719','2025-09-14 23:08:16.044719'),(298,28,'Karwar','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(299,28,'Ankola','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(300,28,'Kumta','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(301,28,'Honnavar','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(302,28,'Bhatkal','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(303,28,'Sirsi','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(304,28,'Siddapur','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(305,28,'Yellapur','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(306,28,'Mundgod','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(307,28,'Haliyal','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(308,28,'Joida','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(309,28,'Dandeli','a','2025-09-14 23:09:54.852373','2025-09-14 23:09:54.852373'),(313,29,'Vijayapura','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(314,29,'Basavan Bagewadi','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(315,29,'Muddebihal','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(316,29,'Babaleshwar','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(317,29,'Tikota','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(318,29,'Talikoti','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(319,29,'Kolhar','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(320,29,'Nidagundi','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(321,29,'Indi','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(322,29,'Sindagi','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(323,29,'Devar Hipparagi','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(324,29,'Chadachan','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(325,29,'Almel','a','2025-09-14 23:12:11.993648','2025-09-14 23:12:11.993648'),(328,30,'Yadgir','a','2025-09-14 23:13:25.137176','2025-09-14 23:13:25.137176'),(329,30,'Shahapur','a','2025-09-14 23:13:25.137176','2025-09-14 23:13:25.137176'),(330,30,'Shorapur','a','2025-09-14 23:13:25.137176','2025-09-14 23:13:25.137176'),(331,30,'Gurmitkal','a','2025-09-14 23:13:25.137176','2025-09-14 23:13:25.137176'),(332,30,'Hunasagi','a','2025-09-14 23:13:25.137176','2025-09-14 23:13:25.137176'),(333,30,'Wadgera','a','2025-09-14 23:13:25.137176','2025-09-14 23:13:25.137176'),(335,31,'Hosapete','a','2025-09-14 23:15:41.864684','2025-09-14 23:15:41.864684'),(336,31,'Harapanahalli','a','2025-09-14 23:15:41.864684','2025-09-14 23:15:41.864684'),(337,31,'Kudligi','a','2025-09-14 23:15:41.864684','2025-09-14 23:15:41.864684'),(338,31,'Hoovina Hadagali','a','2025-09-14 23:15:41.864684','2025-09-14 23:15:41.864684'),(339,31,'Hagaribommanahalli','a','2025-09-14 23:15:41.864684','2025-09-14 23:15:41.864684'),(340,31,'Kotturu','a','2025-09-14 23:15:41.864684','2025-09-14 23:15:41.864684'),(342,17,'Surapur','a','2025-09-23 20:41:19.267844','2025-09-23 20:41:19.267844'),(343,32,'Jatta','a','2025-09-23 20:41:19.680994','2025-09-23 20:41:19.680994'),(344,17,'Shahapur','a','2025-09-23 20:46:10.947903','2025-09-23 20:46:10.947903'),(345,33,'/none','a','2025-09-23 20:51:10.240919','2025-09-23 20:51:10.240919'),(346,12,'Haripanalli','a','2025-09-24 06:39:02.606040','2025-09-24 06:39:02.606040'),(347,23,'lingasur','a','2025-09-24 06:41:02.843904','2025-09-24 06:41:02.843904'),(348,34,'Solapur','a','2025-09-24 07:13:24.689116','2025-09-24 07:13:24.689116'),(349,13,'Hubli','a','2025-09-24 07:40:24.886791','2025-09-24 07:40:24.886791'),(350,17,'Gulbarga','a','2025-09-24 07:50:24.621790','2025-09-24 07:50:24.621790'),(351,17,'Yadagiri','a','2025-09-24 07:51:24.912787','2025-09-24 07:51:24.912787'),(352,35,'Bangalore','a','2025-09-24 08:07:23.885000','2025-09-24 08:07:23.885000'),(353,32,'Sangali','a','2025-09-24 08:11:04.742116','2025-09-24 08:11:04.742116'),(354,3,'Belgaum','a','2025-09-24 08:20:45.121416','2025-09-24 08:20:45.121416'),(355,34,'Akkalakot','a','2025-09-24 08:22:44.026568','2025-09-24 08:22:44.026568'),(356,2,'H Hadagali','a','2025-09-24 08:27:04.058511','2025-09-24 08:27:04.058511'),(357,36,'Latur','a','2025-09-24 08:28:43.682154','2025-09-24 08:28:43.682154'),(358,37,'Yallapur','a','2025-09-24 08:55:51.204144','2025-09-24 08:55:51.204144'),(359,34,'Mangalaveda','a','2025-09-24 10:08:46.742531','2025-09-24 10:08:46.742531'),(360,34,'Maval','a','2025-09-24 10:51:02.930791','2025-09-24 10:51:02.930791'),(361,2,'Hospet','a','2025-09-24 10:51:42.616876','2025-09-24 10:51:42.616876'),(362,38,'Gangakhed','a','2025-09-24 11:31:25.467988','2025-09-24 11:31:25.467988'),(363,2,'Kudalagi','a','2025-09-24 14:44:13.369165','2025-09-24 14:44:13.369165'),(364,32,'Miraj','a','2025-09-24 14:52:52.465157','2025-09-24 14:52:52.465157'),(365,37,'Ankola','a','2025-09-24 16:35:16.975286','2025-09-24 16:35:16.975286'),(366,37,'Halyal','a','2025-09-24 16:40:36.932131','2025-09-24 16:40:36.932131'),(367,39,'Gogal','a','2025-09-24 17:00:36.620017','2025-09-24 17:00:36.620017'),(368,40,'Bombay','a','2025-09-24 17:20:36.222267','2025-09-24 17:20:36.222267'),(369,2,'Hagaribommanahalli','a','2025-09-24 21:53:30.098377','2025-09-24 21:53:30.098377'),(370,41,'Ahmed Nagar','a','2025-09-28 17:39:52.037297','2025-09-28 17:39:52.037297'),(371,42,'Kalahaddi','a','2025-09-28 20:14:13.562175','2025-09-28 20:14:13.562175');
/*!40000 ALTER TABLE `pi_taluk` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `ref_districtalias`
--

LOCK TABLES `ref_districtalias` WRITE;
/*!40000 ALTER TABLE `ref_districtalias` DISABLE KEYS */;
INSERT INTO `ref_districtalias` VALUES (1,11,'Bijapur',29,1,'Legacy name â†’ Vijayapura','2025-09-15 12:52:36.149878'),(2,11,'Gulbarga',17,1,'Legacy name â†’ Kalaburagi','2025-09-15 12:52:36.171684'),(3,11,'Mysore',22,1,'Legacy name â†’ Mysuru','2025-09-15 12:52:36.179463'),(4,11,'Shimoga',25,1,'Legacy name â†’ Shivamogga','2025-09-15 12:52:36.188225'),(5,11,'Belgaum',3,1,'Legacy name â†’ Belagavi','2025-09-15 12:52:36.197338'),(6,11,'Tumkur',26,1,'Legacy name â†’ Tumakuru','2025-09-15 12:52:36.205909'),(7,11,'Bellary',2,1,'Legacy name â†’ Ballari','2025-09-15 12:52:36.214469');
/*!40000 ALTER TABLE `ref_districtalias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `ref_genderidentity`
--

LOCK TABLES `ref_genderidentity` WRITE;
/*!40000 ALTER TABLE `ref_genderidentity` DISABLE KEYS */;
INSERT INTO `ref_genderidentity` VALUES (1,'Woman','Woman'),(2,'Man','Man'),(3,'Transgender Woman','Transgender woman'),(4,'Transgender Man','Transgender man'),(5,'Non-binary','Non-binary'),(6,'Other','Other / self-described'),(9,'Prefer not to say','Prefer not to say / unknown');
/*!40000 ALTER TABLE `ref_genderidentity` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `ref_sexatbirth`
--

LOCK TABLES `ref_sexatbirth` WRITE;
/*!40000 ALTER TABLE `ref_sexatbirth` DISABLE KEYS */;
INSERT INTO `ref_sexatbirth` VALUES (1,'Female','Sex assigned at birth: Female'),(2,'Male','Sex assigned at birth: Male'),(3,'Intersex','Intersex variations'),(9,'Unknown','Not recorded / unknown');
/*!40000 ALTER TABLE `ref_sexatbirth` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `ref_statealias`
--

LOCK TABLES `ref_statealias` WRITE;
/*!40000 ALTER TABLE `ref_statealias` DISABLE KEYS */;
/*!40000 ALTER TABLE `ref_statealias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `ref_talukalias`
--

LOCK TABLES `ref_talukalias` WRITE;
/*!40000 ALTER TABLE `ref_talukalias` DISABLE KEYS */;
INSERT INTO `ref_talukalias` VALUES (1,3,'Savadatti',151,1,'Variant â†’ Saundatti','2025-09-15 12:52:36.228214'),(2,3,'Raibag',150,1,'Variant â†’ Raybag','2025-09-15 12:52:36.238643'),(3,14,'Shirhatti',218,1,'Variant â†’ Shirahatti','2025-09-15 12:52:36.246926'),(4,14,'Mundaragi',221,1,'Variant â†’ Mundargi','2025-09-15 12:52:36.252667'),(5,11,'Moodabidri',202,1,'Variant â†’ Moodbidri','2025-09-15 12:52:36.259914'),(6,17,'Shahabad',243,1,'Variant â†’ Shahbad','2025-09-15 12:52:36.273317'),(7,17,'Yedrami',244,1,'Variant â†’ Yadrami','2025-09-15 12:52:36.282269'),(8,30,'Surpur',330,1,'Variant â†’ Shorapur','2025-09-15 12:52:36.292748'),(9,30,'Hunsgi',332,1,'Variant â†’ Hunasagi','2025-09-15 12:52:36.300131'),(10,30,'Wadagera',333,1,'Variant â†’ Wadgera','2025-09-15 12:52:36.306526'),(11,29,'Bijapur',313,1,'Variant â†’ Vijayapura','2025-09-21 16:25:09.164166');
/*!40000 ALTER TABLE `ref_talukalias` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `user_app_permission`
--

LOCK TABLES `user_app_permission` WRITE;
/*!40000 ALTER TABLE `user_app_permission` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_app_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `user_app_role`
--

LOCK TABLES `user_app_role` WRITE;
/*!40000 ALTER TABLE `user_app_role` DISABLE KEYS */;
INSERT INTO `user_app_role` VALUES (_binary 'Js=²	€o§‚kŠ\è\Ä ¢',_binary '\ðœ\Â}„¿c¼4L_p†fX',_binary 'IQ¨%¿<¸7\î!%b[¾','2025-10-26 22:31:37.703505',NULL),(_binary 'K}–ø¦\ñÃ™ûQã¿gD',_binary '\ðœ\Â}„¿c¼4L_p†fX',_binary 'Dzuv‡ð‘Š²Í¬,\\\\À','2025-10-27 01:26:37.716124',NULL);
/*!40000 ALTER TABLE `user_app_role` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `user_login_audit`
--

LOCK TABLES `user_login_audit` WRITE;
/*!40000 ALTER TABLE `user_login_audit` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_login_audit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `user_refresh_token`
--

LOCK TABLES `user_refresh_token` WRITE;
/*!40000 ALTER TABLE `user_refresh_token` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_refresh_token` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 23:07:18

-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: patients_info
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
-- Dumping data for table `pi_master`
--
-- WHERE:  PatientGuid IN (SELECT PatientGuid FROM hospitalpatientmap WHERE HospitalPID IN ('SAN-BJP-85634','SAN26-1001','SAN26-1002','SAN26-1003','SAN26-1004','SAN26-1005','SAN26-1006','SAN26-1007','SAN26-1008','SAN26-1009','SAN26-1010','SAN26-1011','SAN26-1012','DHA-101','ARO-0001','ARO-0002'))

LOCK TABLES `pi_master` WRITE;
/*!40000 ALTER TABLE `pi_master` DISABLE KEYS */;
INSERT INTO `pi_master` VALUES (_binary 'H—F[»?Œ\å24|žÆž','DemoIpd','Patient',NULL,55,'2026-02-21',2,NULL,NULL,NULL,'2026-02-21 19:45:59.778151','2026-02-21 19:45:59.778151','MLPP'),(_binary 'H}\âWN\ò&\è·\Ã\Ù\àM\ÍR°','DemoPremium','Patient',NULL,26,'2011-10-07',1,NULL,NULL,NULL,'2025-09-28 20:29:33.654849','2025-09-28 20:29:33.654849','PKXR-PJXR'),(_binary 'D\è5@[?¨”{4Er7','Aishwarya','Desai','1997-05-15',29,'2026-11-11',1,NULL,NULL,'','2026-11-11 18:52:00.351406','2026-11-11 18:52:00.351406',NULL),(_binary '\ñ\õ\î!µØ›©þL_p†fX','Suresh','Hegde','1979-03-15',47,'2026-12-11',2,NULL,NULL,'suresh.hegde@example.in','2026-12-11 23:37:34.178322','2026-12-11 23:37:34.178322',NULL),(_binary '\ñ\õ\î!µØ·©þL_p†fX','Lakshmi','Narayan','1991-09-22',35,'2026-12-11',1,NULL,NULL,'lakshmi.n@example.in','2026-12-11 23:37:34.178322','2026-12-11 23:37:34.178322',NULL),(_binary 'C?¨\Z\ò4‰\ö˜\r\'p','SplitTest','Verification','1990-12-12',36,'2026-12-12',2,NULL,NULL,NULL,'2026-12-12 00:46:30.444438','2026-12-12 00:46:30.444438',NULL),(_binary 'JC\îW¡‰\íÉ…„«/\Ùx¹','SplitTest','Verification','1990-12-12',36,'2026-12-12',2,NULL,NULL,NULL,'2026-12-12 00:46:59.107353','2026-12-12 00:46:59.107353',NULL),(_binary 'H%AUŒ\ÍK  \ÐvM\n','Siddharth','Kulkarni','1991-12-12',35,'2026-12-12',2,NULL,NULL,NULL,'2026-12-12 08:41:36.153782','2026-12-12 08:41:36.153782',NULL),(_binary 'NF\í¡h´\Â\äNu\ïx_y','Siddharth','Kulkarni','1991-12-12',35,'2026-12-12',2,NULL,NULL,NULL,'2026-12-12 09:25:19.558400','2026-12-12 09:25:19.558400',NULL),(_binary 'G+\Ð\á›3°f½•o‰‰­v','Siddharth','Kulkarni','1991-12-12',35,'2026-12-12',2,NULL,NULL,NULL,'2026-12-12 09:26:33.331000','2026-12-12 09:26:33.331000',NULL),(_binary 'A\ê­\ã*ÇºŽ§>\ðEÛŽ\ã\Þ','Siddharth','Kulkarni','1991-12-12',35,'2026-12-12',2,NULL,NULL,NULL,'2026-12-12 12:21:35.852476','2026-12-12 12:21:35.852476',NULL),(_binary 'G/\ÛÝ V “o‘\ï\Ý\×','Aishwarya','Desai','1997-05-15',29,'2026-12-12',1,NULL,NULL,'','2026-12-12 12:23:10.459649','2026-12-12 12:40:54.385135',NULL),(_binary 'Cwœ³ƒ#3”†\õ„žX\Z','Basavaraj','Angadi','1984-12-12',42,'2026-12-12',2,NULL,NULL,NULL,'2026-12-12 12:31:17.168449','2026-12-12 12:31:17.168449',NULL),(_binary 'B}\×9\á+•ƒ>\Ä.½','Siddharth','Kulkarni','1991-12-12',35,'2026-12-12',2,NULL,NULL,NULL,'2026-12-12 12:39:38.940148','2026-12-12 12:39:38.940148',NULL),(_binary 'GO3\Ñ,\èˆ>§~\ñ\Úg\ö‡˜','Meenakshi','Patil','1994-01-01',32,'2026-12-12',1,NULL,NULL,'','2026-12-12 16:06:21.602914','2026-12-12 16:06:21.602914',NULL),(_binary 'EXø%”Tý mÒ±\É\ðq	','Raghavendra','Deshpande','1984-06-14',42,'2026-12-12',2,NULL,NULL,'','2026-12-12 22:02:38.296926','2026-12-12 22:02:38.296926',NULL);
/*!40000 ALTER TABLE `pi_master` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 23:07:18

-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: patients_info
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
-- Dumping data for table `hospitalpatientmap`
--
-- WHERE:  HospitalPID IN ('SAN-BJP-85634','SAN26-1001','SAN26-1002','SAN26-1003','SAN26-1004','SAN26-1005','SAN26-1006','SAN26-1007','SAN26-1008','SAN26-1009','SAN26-1010','SAN26-1011','SAN26-1012','DHA-101','ARO-0001','ARO-0002')

LOCK TABLES `hospitalpatientmap` WRITE;
/*!40000 ALTER TABLE `hospitalpatientmap` DISABLE KEYS */;
INSERT INTO `hospitalpatientmap` (`MapId`, `HospitalId`, `PatientGuid`, `HospitalPID`, `RegisteredAt`, `EffectiveFrom`, `EffectiveTo`, `Note`, `CreatedAt`, `UpdatedAt`) VALUES (317343,1,_binary 'H—F[»?Œ\å24|žÆž','SAN-BJP-85634','2026-02-21 19:45:59.802271','2026-02-21 19:45:59.802271',NULL,NULL,'2026-02-21 19:45:59.802271','2026-02-21 19:45:59.802271'),(317350,2,_binary 'H}\âWN\ò&\è·\Ã\Ù\àM\ÍR°','DHA-101','2026-11-11 18:35:44.699890','2026-11-11 18:35:44.699890',NULL,'Seeded for Dhanush Diagnostics','2026-11-11 18:35:44.699890','2026-11-11 18:35:44.699890'),(317351,1,_binary 'D\è5@[?¨”{4Er7','SAN26-1001','2026-11-11 18:52:00.359119','2026-11-11 18:52:00.359119',NULL,'Registered via Fintal SaaS','2026-11-11 18:52:00.359119','2026-11-11 18:52:00.359119'),(317352,3,_binary '\ñ\õ\î!µØ›©þL_p†fX','ARO-0001','2026-12-11 23:37:34.180853','2026-12-11 23:37:34.180853',NULL,NULL,'2026-12-11 23:37:34.180853','2026-12-11 23:37:34.180853'),(317353,3,_binary '\ñ\õ\î!µØ·©þL_p†fX','ARO-0002','2026-12-11 23:37:34.180853','2026-12-11 23:37:34.180853',NULL,NULL,'2026-12-11 23:37:34.180853','2026-12-11 23:37:34.180853'),(317354,1,_binary 'C?¨\Z\ò4‰\ö˜\r\'p','SAN26-1002','2026-12-12 00:46:30.448428','2026-12-12 00:46:30.448428',NULL,'Registered via Fintal SaaS','2026-12-12 00:46:30.448428','2026-12-12 00:46:30.448428'),(317355,1,_binary 'JC\îW¡‰\íÉ…„«/\Ùx¹','SAN26-1003','2026-12-12 00:46:59.109683','2026-12-12 00:46:59.109683',NULL,'Registered via Fintal SaaS','2026-12-12 00:46:59.109683','2026-12-12 00:46:59.109683'),(317356,1,_binary 'H%AUŒ\ÍK  \ÐvM\n','SAN26-1004','2026-12-12 08:41:36.169505','2026-12-12 08:41:36.169505',NULL,'Registered via Fintal SaaS','2026-12-12 08:41:36.169505','2026-12-12 08:41:36.169505'),(317357,1,_binary 'NF\í¡h´\Â\äNu\ïx_y','SAN26-1005','2026-12-12 09:25:19.573747','2026-12-12 09:25:19.573747',NULL,'Registered via rakya-patient-svc','2026-12-12 09:25:19.573747','2026-12-12 09:25:19.573747'),(317358,1,_binary 'G+\Ð\á›3°f½•o‰‰­v','SAN26-1006','2026-12-12 09:26:33.334073','2026-12-12 09:26:33.334073',NULL,'Registered via rakya-patient-svc','2026-12-12 09:26:33.334073','2026-12-12 09:26:33.334073'),(317359,1,_binary 'A\ê­\ã*ÇºŽ§>\ðEÛŽ\ã\Þ','SAN26-1007','2026-12-12 12:21:35.854952','2026-12-12 12:21:35.854952',NULL,'Registered via rakya-patient-svc','2026-12-12 12:21:35.854952','2026-12-12 12:21:35.854952'),(317360,1,_binary 'G/\ÛÝ V “o‘\ï\Ý\×','SAN26-1008','2026-12-12 12:23:10.461868','2026-12-12 12:23:10.461868',NULL,'Registered via rakya-patient-svc','2026-12-12 12:23:10.461868','2026-12-12 12:23:10.461868'),(317361,1,_binary 'Cwœ³ƒ#3”†\õ„žX\Z','SAN26-1009','2026-12-12 12:31:17.171198','2026-12-12 12:31:17.171198',NULL,'Registered via rakya-patient-svc','2026-12-12 12:31:17.171198','2026-12-12 12:31:17.171198'),(317362,1,_binary 'B}\×9\á+•ƒ>\Ä.½','SAN26-1010','2026-12-12 12:39:38.954408','2026-12-12 12:39:38.954408',NULL,'Registered via rakya-patient-svc','2026-12-12 12:39:38.954408','2026-12-12 12:39:38.954408'),(317363,1,_binary 'GO3\Ñ,\èˆ>§~\ñ\Úg\ö‡˜','SAN26-1011','2026-12-12 16:06:21.607852','2026-12-12 16:06:21.607852',NULL,'Registered via rakya-patient-svc','2026-12-12 16:06:21.607852','2026-12-12 16:06:21.607852'),(317364,1,_binary 'EXø%”Tý mÒ±\É\ðq	','SAN26-1012','2026-12-12 22:02:38.300705','2026-12-12 22:02:38.300705',NULL,'Registered via rakya-patient-svc','2026-12-12 22:02:38.300705','2026-12-12 22:02:38.300705');
/*!40000 ALTER TABLE `hospitalpatientmap` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 23:07:18

-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: patients_info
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
-- Dumping data for table `pi_address`
--
-- WHERE:  PatientGuid IN (SELECT PatientGuid FROM hospitalpatientmap WHERE HospitalPID IN ('SAN-BJP-85634','SAN26-1001','SAN26-1002','SAN26-1003','SAN26-1004','SAN26-1005','SAN26-1006','SAN26-1007','SAN26-1008','SAN26-1009','SAN26-1010','SAN26-1011','SAN26-1012','DHA-101','ARO-0001','ARO-0002'))

LOCK TABLES `pi_address` WRITE;
/*!40000 ALTER TABLE `pi_address` DISABLE KEYS */;
INSERT INTO `pi_address` VALUES (103933,_binary 'H}\âWN\ò&\è·\Ã\Ù\àM\ÍR°',1,1,'IN',11,1,130,'Horti','\n ',NULL,NULL,NULL,NULL,'2025-09-28 20:29:33.655979','2025-09-28 20:29:33.655979'),(260089,_binary 'H—F[»?Œ\å24|žÆž',1,1,'IN',11,29,321,'Lachyan','\n ',NULL,NULL,NULL,NULL,'2026-02-21 19:45:59.778597','2026-02-21 19:45:59.778597'),(260090,_binary 'D\è5@[?¨”{4Er7',1,1,'IN',11,1,128,'Vijayapur','Ward No 4, Ashram Road',NULL,NULL,'586101',NULL,'2026-11-11 18:52:00.365429','2026-11-11 18:52:00.365429'),(260091,_binary 'C?¨\Z\ò4‰\ö˜\r\'p',1,1,'IN',NULL,NULL,NULL,'Vijayapur',NULL,NULL,NULL,NULL,NULL,'2026-12-12 00:46:30.453614','2026-12-12 00:46:30.453614'),(260092,_binary 'JC\îW¡‰\íÉ…„«/\Ùx¹',1,1,'IN',NULL,NULL,NULL,'Vijayapur',NULL,NULL,NULL,NULL,NULL,'2026-12-12 00:46:59.112016','2026-12-12 00:46:59.112016'),(260093,_binary 'H%AUŒ\ÍK  \ÐvM\n',1,1,'IN',NULL,NULL,NULL,'Vijayapur','Vijayapur, Karnataka',NULL,NULL,NULL,NULL,'2026-12-12 08:41:36.188912','2026-12-12 08:41:36.188912'),(260094,_binary 'NF\í¡h´\Â\äNu\ïx_y',1,1,'IN',NULL,NULL,NULL,'Vijayapur','Vijayapur, Karnataka',NULL,NULL,NULL,NULL,'2026-12-12 09:25:19.583927','2026-12-12 09:25:19.583927'),(260095,_binary 'G+\Ð\á›3°f½•o‰‰­v',1,1,'IN',NULL,NULL,NULL,'Vijayapur','Vijayapur, Karnataka',NULL,NULL,NULL,NULL,'2026-12-12 09:26:33.338057','2026-12-12 09:26:33.338057'),(260096,_binary 'A\ê­\ã*ÇºŽ§>\ðEÛŽ\ã\Þ',1,1,'IN',NULL,NULL,NULL,'Vijayapur','Vijayapur, Karnataka',NULL,NULL,NULL,NULL,'2026-12-12 12:21:35.856982','2026-12-12 12:21:35.856982'),(260099,_binary 'Cwœ³ƒ#3”†\õ„žX\Z',1,1,'IN',NULL,NULL,NULL,'Vijayapur','Vijayapur, Karnataka',NULL,NULL,NULL,NULL,'2026-12-12 12:31:17.172960','2026-12-12 12:31:17.172960'),(260100,_binary 'B}\×9\á+•ƒ>\Ä.½',1,1,'IN',NULL,NULL,NULL,'Vijayapur','Vijayapur, Karnataka',NULL,NULL,NULL,NULL,'2026-12-12 12:39:38.969046','2026-12-12 12:39:38.969046'),(260101,_binary 'G/\ÛÝ V “o‘\ï\Ý\×',1,1,'IN',11,1,128,'Vijayapur','Ward No 4, Ashram Road - QA Edited',NULL,NULL,'586101',NULL,'2026-12-12 12:40:54.401812','2026-12-12 12:40:54.401812'),(260102,_binary 'GO3\Ñ,\èˆ>§~\ñ\Úg\ö‡˜',1,1,'IN',11,1,128,'Vijayapur','',NULL,NULL,'586101',NULL,'2026-12-12 16:06:21.618269','2026-12-12 16:06:21.618269'),(260103,_binary 'EXø%”Tý mÒ±\É\ðq	',1,1,'IN',11,1,128,'Vijayapur','Plot 24, BLDE Road, Near Gol Gumbaz',NULL,NULL,'586103',NULL,'2026-12-12 22:02:38.303893','2026-12-12 22:02:38.303893');
/*!40000 ALTER TABLE `pi_address` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 23:07:19

-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: patients_info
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
-- Dumping data for table `pi_contactnumber`
--
-- WHERE:  PatientGuid IN (SELECT PatientGuid FROM hospitalpatientmap WHERE HospitalPID IN ('SAN-BJP-85634','SAN26-1001','SAN26-1002','SAN26-1003','SAN26-1004','SAN26-1005','SAN26-1006','SAN26-1007','SAN26-1008','SAN26-1009','SAN26-1010','SAN26-1011','SAN26-1012','DHA-101','ARO-0001','ARO-0002'))

LOCK TABLES `pi_contactnumber` WRITE;
/*!40000 ALTER TABLE `pi_contactnumber` DISABLE KEYS */;
INSERT INTO `pi_contactnumber` (`ContactId`, `PatientGuid`, `Label`, `CountryIso`, `NumberRaw`, `ExtRaw`, `IsPrimary`, `NormalizedE164`, `CreatedAt`, `UpdatedAt`) VALUES (103933,_binary 'H}\âWN\ò&\è·\Ã\Ù\àM\ÍR°','Mobile','IN','',NULL,1,NULL,'2025-09-28 20:29:33.660727','2025-09-28 20:29:33.660727'),(260089,_binary 'H—F[»?Œ\å24|žÆž','Mobile','IN','9000000001',NULL,1,NULL,'2026-02-21 19:45:59.795138','2026-02-21 19:45:59.795138'),(260090,_binary 'D\è5@[?¨”{4Er7','Mobile','IN','9880456123',NULL,1,'+919880456123','2026-11-11 18:52:00.362055','2026-11-11 18:52:00.362055'),(260091,_binary '\ñ\õ\î!µØ›©þL_p†fX','MOBILE','IN','9845111222',NULL,1,'+919845111222','2026-12-11 23:37:34.183067','2026-12-11 23:37:34.183067'),(260092,_binary '\ñ\õ\î!µØ·©þL_p†fX','MOBILE','IN','9880222333',NULL,1,'+919880222333','2026-12-11 23:37:34.183067','2026-12-11 23:37:34.183067'),(260093,_binary 'C?¨\Z\ò4‰\ö˜\r\'p','Mobile','IN','9845001122',NULL,1,'+919845001122','2026-12-12 00:46:30.451085','2026-12-12 00:46:30.451085'),(260094,_binary 'JC\îW¡‰\íÉ…„«/\Ùx¹','Mobile','IN','9845001122',NULL,1,'+919845001122','2026-12-12 00:46:59.110986','2026-12-12 00:46:59.110986'),(260095,_binary 'H%AUŒ\ÍK  \ÐvM\n','Mobile','IN','9845778899',NULL,1,'+919845778899','2026-12-12 08:41:36.185017','2026-12-12 08:41:36.185017'),(260096,_binary 'NF\í¡h´\Â\äNu\ïx_y','Mobile','IN','9845778899',NULL,1,'+919845778899','2026-12-12 09:25:19.579328','2026-12-12 09:25:19.579328'),(260097,_binary 'G+\Ð\á›3°f½•o‰‰­v','Mobile','IN','9845778899',NULL,1,'+919845778899','2026-12-12 09:26:33.336448','2026-12-12 09:26:33.336448'),(260098,_binary 'A\ê­\ã*ÇºŽ§>\ðEÛŽ\ã\Þ','Mobile','IN','9845778899',NULL,1,'+919845778899','2026-12-12 12:21:35.855926','2026-12-12 12:21:35.855926'),(260101,_binary 'Cwœ³ƒ#3”†\õ„žX\Z','Mobile','IN','9845120412',NULL,1,'+919845120412','2026-12-12 12:31:17.171953','2026-12-12 12:31:17.171953'),(260102,_binary 'B}\×9\á+•ƒ>\Ä.½','Mobile','IN','9845778899',NULL,1,'+919845778899','2026-12-12 12:39:38.958567','2026-12-12 12:39:38.958567'),(260103,_binary 'G/\ÛÝ V “o‘\ï\Ý\×','Mobile','IN','9880456123',NULL,1,'+919880456123','2026-12-12 12:40:54.400797','2026-12-12 12:40:54.400797'),(260104,_binary 'GO3\Ñ,\èˆ>§~\ñ\Úg\ö‡˜','Mobile','IN','9845112233',NULL,1,'+919845112233','2026-12-12 16:06:21.613424','2026-12-12 16:06:21.613424'),(260105,_binary 'EXø%”Tý mÒ±\É\ðq	','Mobile','IN','9845210001',NULL,1,'+919845210001','2026-12-12 22:02:38.302244','2026-12-12 22:02:38.302244');
/*!40000 ALTER TABLE `pi_contactnumber` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-12 23:07:20

SET FOREIGN_KEY_CHECKS=1;
