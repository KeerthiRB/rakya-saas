-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: fintal_billing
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
-- Current Database: `fintal_billing`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `fintal_billing` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci */ /*!80016 DEFAULT ENCRYPTION='N' */;

USE `fintal_billing`;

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
-- Table structure for table `rt_account`
--

DROP TABLE IF EXISTS `rt_account`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_account` (
  `HospitalId` bigint NOT NULL DEFAULT '0',
  `Account_ID` int NOT NULL DEFAULT '0',
  `Account_Number` varchar(10) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `Account_Name` varchar(50) COLLATE utf8mb4_general_ci NOT NULL DEFAULT '',
  `Account_type` varchar(50) COLLATE utf8mb4_general_ci DEFAULT NULL,
  `Account_Description` text COLLATE utf8mb4_general_ci,
  `Status` char(1) COLLATE utf8mb4_general_ci NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`Account_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_account`
--

LOCK TABLES `rt_account` WRITE;
/*!40000 ALTER TABLE `rt_account` DISABLE KEYS */;
INSERT INTO `rt_account` VALUES (1,1,'SAN-HOSP-1','Hospital Acc','HOSPITAL','','a'),(1,2,'SAN-DOC-2','Dr Babugouda Nyamannavar','DOCTOR',NULL,'a'),(1,3,'SAN-DOC-3','Dr Vinay Kundaragi','DOCTOR',NULL,'a'),(1,4,'SAN-DOC-4','DR M M PATIL','DOCTOR',NULL,'a'),(1,5,'SAN-DOC-5','DR R B BIRADAR','DOCTOR',NULL,'a'),(1,6,'SAN-DOC-6','Dr Meenakshi Sonnad','DOCTOR',NULL,'a'),(1,7,'SAN-ACC-7','balsanjeevini','TRUST','','a'),(1,8,'SAN-DOC-8','Dr NITHIN TIKARE','DOCTOR','','a'),(1,9,'SAN-DOC-9','Dr.Santosh Byakod','DOCTOR',NULL,'a'),(1,10,'SAN-DOC-10','Dr SBS','DOCTOR','','d'),(1,11,'SAN-DOC-11','Dr BMN','DOCTOR','','d'),(1,12,'SAN-DOC-12','Dr VSK','DOCTOR','','d'),(1,13,'SAN-DOC-13','Dr MMP','DOCTOR','','d'),(1,14,'SAN-DOC-14','Dr N T','DOCTOR','','d'),(1,15,'SAN-DOC-15','Dr.SUNIL ROUDAGI','DOCTOR','','a'),(1,16,'SAN-DOC-16','Dr Siddu Sonnad','DOCTOR','(NULL)','a'),(1,17,'SAN-DOC-17','Dr. Sunil Roodagi','DOCTOR','','a'),(1,18,'SAN-DOC-18','Dr sunil Roudagi','DOCTOR','','a'),(1,19,'SAN-DOC-19','Dr sanjeevini','DOCTOR','','a'),(2,1,'DHA-001','Dhanush Hospital Main Account','HOSPITAL','Primary Hospital Collection Account','a'),(2,2,'DHA-002','Dhanush Imaging & MRI Trust','DIAGNOSTIC','CT & 1.5T MRI Revenue Account','a'),(2,3,'DHA-D101','Dr. Arvind Deshpande Account','DOCTOR','Internal Medicine Consultant Share Account','a'),(2,4,'DHA-D102','Dr. Kavita Nadkarni Account','DOCTOR','OBG Consultant Share Account','a'),(2,5,'DHA-D103','Dr. Mahesh Patil Account','DOCTOR','Orthopaedics Consultant Share Account','a'),(2,6,'DHA-D104','Dr. Sneha Kulkarni Account','DOCTOR','Paediatrics Consultant Share Account','a'),(2,7,'DHA-D105','Dr. Rajeshwar Rao Account','DOCTOR','Cardiology Consultant Share Account','a'),(3,1,'ARO-001','Arogya Primary Care Main Account','HOSPITAL','Clinic Operating Account','a');
/*!40000 ALTER TABLE `rt_account` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_account_billing_details`
--

DROP TABLE IF EXISTS `rt_account_billing_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_account_billing_details` (
  `LedgerId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `IntReceiptNo` int NOT NULL,
  `Billing_Detail_Slno` int NOT NULL DEFAULT '1',
  `Category_Id` int NOT NULL,
  `Department_Id` int NOT NULL,
  `Service_Id` int NOT NULL,
  `Account_Id` int NOT NULL DEFAULT '1',
  `Staff_Id` varchar(20) DEFAULT NULL,
  `Percentage` decimal(6,2) NOT NULL DEFAULT '100.00',
  `GrossAmount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `NetSplitAmount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `Billing_Date` date NOT NULL DEFAULT (curdate()),
  `Billing_Time` time NOT NULL DEFAULT (curtime()),
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`LedgerId`),
  KEY `idx_acct_bill_hosp_date` (`HospitalId`,`Account_Id`,`Billing_Date`),
  KEY `idx_acct_bill_recpt` (`HospitalId`,`IntReceiptNo`)
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_account_billing_details`
--

LOCK TABLES `rt_account_billing_details` WRITE;
/*!40000 ALTER TABLE `rt_account_billing_details` DISABLE KEYS */;
INSERT INTO `rt_account_billing_details` VALUES (1,1,4,1,4,1,23,1,'4',100.00,500.00,500.00,'2026-12-11','23:47:03','a'),(2,1,5,1,5,1,1,1,'4',100.00,3000.00,3000.00,'2026-12-11','23:47:03','a'),(3,1,6,1,5,1,1,1,'4',100.00,2000.00,2000.00,'2026-12-11','23:47:03','a'),(4,1,7,1,4,1,1,1,'4',100.00,1000.00,1000.00,'2026-12-11','23:47:03','a'),(5,1,7,2,4,1,24,1,'4',100.00,2500.00,2500.00,'2026-12-11','23:47:03','a'),(6,1,7,3,3,2,1,1,'4',100.00,350.00,350.00,'2026-12-11','23:47:03','a'),(7,1,7,4,3,2,2,1,'4',100.00,600.00,600.00,'2026-12-11','23:47:03','a'),(8,1,7,5,4,1,26,1,'4',100.00,1500.00,1500.00,'2026-12-11','23:47:04','a'),(9,1,7,6,5,1,1,1,'4',100.00,-5000.00,-5000.00,'2026-12-11','23:47:04','a'),(10,1,8,1,4,1,23,1,'4',100.00,500.00,500.00,'2026-12-11','23:47:04','a'),(11,1,9,1,5,1,1,1,'4',100.00,5000.00,5000.00,'2026-12-11','23:47:04','a'),(12,1,10,1,1,1,1,1,'4',35.00,500.00,175.00,'2026-12-12','00:46:30','a'),(13,1,10,1,1,1,1,4,'4',65.00,500.00,325.00,'2026-12-12','00:46:30','a'),(14,1,11,1,1,1,2,1,'4',35.00,150.00,49.00,'2026-12-12','00:46:30','a'),(15,1,11,1,1,1,2,4,'4',65.00,150.00,91.00,'2026-12-12','00:46:30','a'),(16,1,12,1,3,2,1,1,'4',70.00,450.00,315.00,'2026-12-12','00:46:30','c'),(17,1,12,1,3,2,1,2,'4',30.00,450.00,135.00,'2026-12-12','00:46:30','c'),(18,2,1,1,1,1,1,1,'D101',30.00,400.00,120.00,'2026-12-12','00:46:30','a'),(19,2,1,1,1,1,1,3,'D101',70.00,400.00,280.00,'2026-12-12','00:46:30','a'),(20,3,1,1,1,1,1,1,'1',100.00,200.00,200.00,'2026-12-12','00:46:30','a'),(21,1,13,1,1,1,1,1,'4',35.00,500.00,175.00,'2026-12-12','00:46:59','a'),(22,1,13,1,1,1,1,4,'4',65.00,500.00,325.00,'2026-12-12','00:46:59','a'),(23,1,14,1,1,1,2,1,'4',35.00,150.00,49.00,'2026-12-12','00:46:59','a'),(24,1,14,1,1,1,2,4,'4',65.00,150.00,91.00,'2026-12-12','00:46:59','a'),(25,1,15,1,3,2,1,1,'4',70.00,450.00,315.00,'2026-12-12','00:46:59','c'),(26,1,15,1,3,2,1,2,'4',30.00,450.00,135.00,'2026-12-12','00:46:59','c'),(27,2,2,1,1,1,1,1,'D101',30.00,400.00,120.00,'2026-12-12','00:46:59','a'),(28,2,2,1,1,1,1,3,'D101',70.00,400.00,280.00,'2026-12-12','00:46:59','a'),(29,3,2,1,1,1,1,1,'1',100.00,200.00,200.00,'2026-12-12','00:46:59','a'),(30,1,16,1,1,6,1,1,'6',35.00,150.00,52.50,'2026-12-12','11:46:24','a'),(31,1,16,1,1,6,1,6,'6',65.00,150.00,97.50,'2026-12-12','11:46:24','a'),(32,1,17,1,3,1,1,1,'6',100.00,1500.00,1500.00,'2026-12-12','11:47:12','a'),(33,1,18,1,3,1,1,1,'6',100.00,1500.00,1500.00,'2026-12-12','11:47:45','a'),(34,1,19,1,1,8,1,1,'8',35.00,200.00,70.00,'2026-12-12','11:49:06','a'),(35,1,19,1,1,8,1,8,'8',65.00,200.00,130.00,'2026-12-12','11:49:06','a'),(36,1,20,1,1,8,1,1,'8',35.00,200.00,70.00,'2026-12-12','11:55:15','a'),(37,1,20,1,1,8,1,8,'8',65.00,200.00,130.00,'2026-12-12','11:55:15','a'),(38,1,21,1,1,4,1,1,'4',35.00,200.00,70.00,'2026-12-12','12:23:50','a'),(39,1,21,1,1,4,1,4,'4',65.00,200.00,130.00,'2026-12-12','12:23:50','a'),(40,1,22,1,3,2,1,1,'1',70.00,240.00,161.54,'2026-12-12','12:24:19','a'),(41,1,22,1,3,2,1,2,'1',30.00,240.00,69.23,'2026-12-12','12:24:19','a'),(42,1,22,2,3,2,2,1,'1',100.00,280.00,269.23,'2026-12-12','12:24:19','a'),(43,1,23,1,2,1,1,1,'1',100.00,100.00,100.00,'2026-12-12','12:24:46','c'),(44,1,24,1,1,4,1,1,'4',35.00,200.00,70.00,'2026-12-12','12:54:13','a'),(45,1,24,1,1,4,1,4,'4',65.00,200.00,130.00,'2026-12-12','12:54:13','a'),(46,1,25,1,3,1,3,1,'1',100.00,1700.00,1700.00,'2026-12-12','12:54:40','a'),(47,1,26,1,1,10,1,1,'2',35.00,350.00,122.50,'2026-12-12','22:03:17','a'),(48,1,26,1,1,10,1,2,'2',65.00,350.00,227.50,'2026-12-12','22:03:17','a'),(49,1,27,1,2,1,1,1,'1',100.00,100.00,100.00,'2026-12-12','22:03:40','a'),(50,1,27,2,2,1,2,1,'1',100.00,50.00,50.00,'2026-12-12','22:03:40','a'),(51,1,28,1,3,1,1,1,'1',100.00,1500.00,1478.57,'2026-12-12','22:04:18','a'),(52,1,28,2,3,1,2,1,'1',100.00,2000.00,1971.43,'2026-12-12','22:04:18','a'),(53,1,29,1,4,1,23,1,'2',100.00,500.00,500.00,'2026-12-12','22:05:55','a'),(54,1,30,1,5,1,1,1,'2',100.00,3000.00,3000.00,'2026-12-12','22:05:55','a'),(55,1,31,1,5,1,1,1,'2',100.00,2000.00,2000.00,'2026-12-12','22:06:12','a'),(56,1,32,1,4,1,1,1,'2',100.00,1000.00,1000.00,'2026-12-12','22:07:00','a'),(57,1,32,2,3,1,1,1,'2',100.00,1500.00,1500.00,'2026-12-12','22:07:00','a'),(58,1,32,3,3,2,2,1,'2',100.00,280.00,280.00,'2026-12-12','22:07:00','a'),(59,1,32,4,4,3,5,1,'2',100.00,300.00,300.00,'2026-12-12','22:07:00','a'),(60,1,32,5,5,1,1,1,'2',100.00,-5000.00,-5000.00,'2026-12-12','22:07:00','a');
/*!40000 ALTER TABLE `rt_account_billing_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_account_close`
--

DROP TABLE IF EXISTS `rt_account_close`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_account_close` (
  `ClosureId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `ClosedBy` varchar(60) NOT NULL,
  `ClosureDate` date NOT NULL DEFAULT (curdate()),
  `ClosureTime` time NOT NULL DEFAULT (curtime()),
  `IntRecptNoPrevious` int NOT NULL DEFAULT '0',
  `IntRecptNoFinal` int NOT NULL DEFAULT '0',
  `CreditIntRecptNoPrevious` int NOT NULL DEFAULT '0',
  `CreditIntRecptNoFinal` int NOT NULL DEFAULT '0',
  `EncashIntRecptNoPrevious` int NOT NULL DEFAULT '0',
  `EncashIntRecptNoFinal` int NOT NULL DEFAULT '0',
  `ExpIntRecptNoPrevious` int NOT NULL DEFAULT '0',
  `ExpIntRecptNoFinal` int NOT NULL DEFAULT '0',
  `TotalCashInflow` decimal(14,2) NOT NULL DEFAULT '0.00',
  `TotalDigitalInflow` decimal(14,2) NOT NULL DEFAULT '0.00',
  `TotalEncashedInflow` decimal(14,2) NOT NULL DEFAULT '0.00',
  `TotalExpenditure` decimal(14,2) NOT NULL DEFAULT '0.00',
  `NetClosingBalance` decimal(14,2) NOT NULL DEFAULT '0.00',
  `Notes` varchar(255) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`ClosureId`),
  KEY `idx_acct_close_hosp` (`HospitalId`,`ClosureDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_account_close`
--

LOCK TABLES `rt_account_close` WRITE;
/*!40000 ALTER TABLE `rt_account_close` DISABLE KEYS */;
/*!40000 ALTER TABLE `rt_account_close` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_account_department`
--

DROP TABLE IF EXISTS `rt_account_department`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_account_department` (
  `HospitalId` bigint NOT NULL,
  `DC_ID` int NOT NULL,
  `Department_ID` int NOT NULL,
  `Account_ID` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`HospitalId`,`DC_ID`,`Department_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_account_department`
--

LOCK TABLES `rt_account_department` WRITE;
/*!40000 ALTER TABLE `rt_account_department` DISABLE KEYS */;
INSERT INTO `rt_account_department` VALUES (1,3,2,1),(1,4,1,1),(1,6,1,1),(2,3,1,1),(2,3,2,2),(2,3,3,2),(2,4,1,1);
/*!40000 ALTER TABLE `rt_account_department` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_accountwise_reportheader`
--

DROP TABLE IF EXISTS `rt_accountwise_reportheader`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_accountwise_reportheader` (
  `HospitalId` bigint NOT NULL,
  `Account_ID` int NOT NULL COMMENT '0 = All Accounts Consolidated Header, >0 = Specific Account Header',
  `ReportHeader` varchar(200) NOT NULL,
  `AddressLine` varchar(300) DEFAULT NULL,
  `City` varchar(100) DEFAULT NULL,
  `PinCode` varchar(20) DEFAULT NULL,
  `Phone` varchar(80) DEFAULT NULL,
  `ReportFooter` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`Account_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_accountwise_reportheader`
--

LOCK TABLES `rt_accountwise_reportheader` WRITE;
/*!40000 ALTER TABLE `rt_accountwise_reportheader` DISABLE KEYS */;
INSERT INTO `rt_accountwise_reportheader` VALUES (1,0,'SANJEEVINI SUPERSPECIALITY HOSPITAL - CONSOLIDATED ACCOUNTS','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','Verified by Accounts & Finance Desk'),(1,1,'SANJEEVINI HOSPITAL MAIN OPERATING ACCOUNT','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','Hospital Share Statement'),(1,4,'DR. M. M. PATIL - CONSULTANT PAYOUT STATEMENT','Station Road','Vijayapur',NULL,'+91 8352-251234','Verified by Finance'),(2,0,'DHANUSH DIAGNOSTICS & MULTISPECIALITY - ACCOUNTS STATEMENT','Sector 24, Navanagar Main Road','Bagalkot','587103','+91 8354-223344','Accounts Department'),(2,2,'DHANUSH ADVANCED CT & 1.5T MRI TRUST ACCOUNT','Sector 24, Navanagar Main Road','Bagalkot','587103','+91 8354-223344','Imaging Division Statement');
/*!40000 ALTER TABLE `rt_accountwise_reportheader` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_bank_name`
--

DROP TABLE IF EXISTS `rt_bank_name`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_bank_name` (
  `HospitalId` bigint NOT NULL,
  `BankId` int NOT NULL,
  `BankName` varchar(150) NOT NULL,
  `BranchName` varchar(120) DEFAULT NULL,
  `IfscPrefix` varchar(20) DEFAULT NULL,
  `Status` varchar(15) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`HospitalId`,`BankId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_bank_name`
--

LOCK TABLES `rt_bank_name` WRITE;
/*!40000 ALTER TABLE `rt_bank_name` DISABLE KEYS */;
INSERT INTO `rt_bank_name` VALUES (1,1,'State Bank of India (SBI)','Station Road Vijayapur','SBIN000','Active'),(1,2,'HDFC Bank','MG Road Vijayapur','HDFC000','Active'),(1,3,'ICICI Bank','BLDE Road Vijayapur','ICIC000','Active'),(1,4,'Canara Bank','Main Branch Vijayapur','CNRB000','Active'),(2,1,'ICICI Bank','Navanagar Bagalkot','ICIC000','Active'),(2,2,'State Bank of India (SBI)','Bagalkot Main','SBIN000','Active'),(3,1,'HDFC Bank','Jayanagar 3rd Block','HDFC000','Active');
/*!40000 ALTER TABLE `rt_bank_name` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_billing_credit_detail`
--

DROP TABLE IF EXISTS `rt_billing_credit_detail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_billing_credit_detail` (
  `HospitalId` bigint NOT NULL,
  `IntRecptNo` int NOT NULL DEFAULT '0',
  `Service_Slno` int NOT NULL DEFAULT '0',
  `DC_ID` int NOT NULL DEFAULT '0',
  `Department_ID` int NOT NULL DEFAULT '0',
  `Service_ID` int NOT NULL DEFAULT '0',
  `Notes` text,
  `Service_Amount` decimal(7,2) NOT NULL DEFAULT '0.00',
  `Discount` decimal(7,2) NOT NULL DEFAULT '0.00',
  `Account_Transaction_ID` text,
  `Account_ID` int NOT NULL DEFAULT '0',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `Percentage` int NOT NULL DEFAULT '100',
  `ADVANCE` decimal(10,2) DEFAULT '0.00',
  `Margin` double(3,2) NOT NULL DEFAULT '0.00',
  `doc_id` int NOT NULL DEFAULT '0',
  `serviceConcStatus` char(1) NOT NULL DEFAULT 'i',
  `serviceAdvance` decimal(10,2) NOT NULL DEFAULT '0.00',
  `serviceAdvanceStatus` char(1) NOT NULL DEFAULT 'i',
  `ServiceUnitAmt` double(10,2) NOT NULL DEFAULT '0.00',
  `ServiceQty` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`HospitalId`,`IntRecptNo`,`Service_Slno`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_billing_credit_detail`
--

LOCK TABLES `rt_billing_credit_detail` WRITE;
/*!40000 ALTER TABLE `rt_billing_credit_detail` DISABLE KEYS */;
INSERT INTO `rt_billing_credit_detail` VALUES (1,1,1,3,2,1,'CBC + Platelet Count',350.00,0.00,NULL,1,'a',100,0.00,0.00,0,'i',0.00,'i',350.00,1),(1,1,2,3,2,2,'NS1 Antigen Rapid',600.00,0.00,NULL,1,'a',100,0.00,0.00,0,'i',0.00,'i',600.00,1),(1,2,1,3,1,1,'CT SCAN BRAIN P',1500.00,0.00,NULL,1,'a',100,0.00,0.00,0,'i',0.00,'i',1500.00,1),(1,2,2,3,2,2,'CBC',280.00,0.00,NULL,1,'a',100,0.00,0.00,0,'i',0.00,'i',280.00,1);
/*!40000 ALTER TABLE `rt_billing_credit_detail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_billing_credit_master`
--

DROP TABLE IF EXISTS `rt_billing_credit_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_billing_credit_master` (
  `HospitalId` bigint NOT NULL,
  `IntRecptNo` int NOT NULL,
  `PID` varchar(50) NOT NULL DEFAULT '',
  `Billing_Date` date DEFAULT NULL,
  `Billing_Time` time DEFAULT NULL,
  `Receipt_Number` int NOT NULL DEFAULT '0',
  `Staff_ID` varchar(10) DEFAULT NULL,
  `Total_Amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Billing_Description` text,
  `DC_ID` int NOT NULL DEFAULT '0',
  `Insert_UserID` varchar(50) DEFAULT NULL,
  `Update_UserID` varchar(50) DEFAULT NULL,
  `Advance` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `IPD_Registration_No` int DEFAULT NULL,
  `RR_ID` int DEFAULT '1',
  `Percentage` int NOT NULL DEFAULT '100',
  `SerReceiptNo` int DEFAULT '0',
  `Ref_Doctor` int NOT NULL DEFAULT '1',
  `PI_GroupID` int NOT NULL DEFAULT '0',
  `PI_SubGroupID` int NOT NULL DEFAULT '0',
  `cancelNote` text,
  `cancelDate` date DEFAULT NULL,
  `CanceledUserID` varchar(50) DEFAULT NULL,
  `recptaddstatus` char(1) NOT NULL DEFAULT 'A',
  `ConvertedIntRecptno` int NOT NULL DEFAULT '0',
  `ConvertedDate` date DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`IntRecptNo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_billing_credit_master`
--

LOCK TABLES `rt_billing_credit_master` WRITE;
/*!40000 ALTER TABLE `rt_billing_credit_master` DISABLE KEYS */;
INSERT INTO `rt_billing_credit_master` VALUES (1,1,'SAN26-1001','2026-12-11','23:47:03',1,'4',950.00,'Bedside Dengue Lab Panel',7,'meera.lab','meera.lab',0.00,'d',1,1,100,1,1,1,1,NULL,NULL,NULL,'c',7,'2026-12-11'),(1,2,'SAN26-1012','2026-12-12','22:06:24',2,'2',1780.00,'IPD Credit Lab Order — Bed GW-01',7,'dhanush.admin','dhanush.admin',0.00,'d',3,1,100,2,1,1,1,NULL,NULL,NULL,'c',32,'2026-12-12');
/*!40000 ALTER TABLE `rt_billing_credit_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_billing_detail`
--

DROP TABLE IF EXISTS `rt_billing_detail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_billing_detail` (
  `HospitalId` bigint NOT NULL,
  `IntRecptNo` int NOT NULL DEFAULT '0',
  `Service_Slno` int NOT NULL DEFAULT '0',
  `DC_ID` int NOT NULL DEFAULT '0',
  `Department_ID` int NOT NULL DEFAULT '0',
  `Service_ID` int NOT NULL DEFAULT '0',
  `Notes` text,
  `Service_Amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `Discount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `Account_Transaction_ID` text,
  `Account_ID` int NOT NULL DEFAULT '0',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `Percentage` int NOT NULL DEFAULT '100',
  `ADVANCE` decimal(10,2) DEFAULT '0.00',
  `Margin` double(3,2) NOT NULL DEFAULT '0.00',
  `Doc_ID` int NOT NULL DEFAULT '0',
  `present` char(1) DEFAULT NULL,
  `InsuranceGroupID` int NOT NULL DEFAULT '0',
  `InsuranceSubGrpID` int NOT NULL DEFAULT '0',
  `serviceConcStatus` char(1) NOT NULL DEFAULT 'i',
  `serviceAdvance` decimal(10,2) NOT NULL DEFAULT '0.00',
  `serviceAdvanceStatus` char(1) NOT NULL DEFAULT 'i',
  `ServiceUnitAmt` double(10,2) NOT NULL DEFAULT '0.00',
  `ServiceQty` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`HospitalId`,`IntRecptNo`,`Service_Slno`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_billing_detail`
--

LOCK TABLES `rt_billing_detail` WRITE;
/*!40000 ALTER TABLE `rt_billing_detail` DISABLE KEYS */;
INSERT INTO `rt_billing_detail` VALUES (1,1,1,1,17,1,'First Consultation - Dr Siddu Sonnad - First Consultation',250.00,0.00,NULL,1,'a',100,0.00,0.00,16,NULL,1,1,'i',0.00,'i',250.00,1),(1,2,1,3,1,6,'CT SCAN ABDOMEN',3700.00,0.00,NULL,1,'a',100,0.00,0.00,16,NULL,1,1,'i',0.00,'i',3700.00,1),(1,2,2,3,1,1,'CT SCAN BRAIN P',1500.00,0.00,NULL,1,'a',100,0.00,0.00,16,NULL,1,1,'i',0.00,'i',1500.00,1),(1,3,1,3,1,1,'CT SCAN BRAIN P',1500.00,0.00,NULL,1,'a',100,0.00,0.00,2,NULL,1,1,'i',0.00,'i',1500.00,1),(1,3,2,3,1,4,'CT SCAN CHEST',3200.00,0.00,NULL,1,'a',100,0.00,0.00,2,NULL,1,1,'i',0.00,'i',3200.00,1),(1,4,1,4,1,23,'Rgistration fees - IPD #1',500.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',500.00,1),(1,5,1,5,1,1,'IPD Advance Deposit (IPD #1) - Initial IPD Admission Advance',3000.00,0.00,NULL,1,'a',100,3000.00,0.00,4,NULL,1,1,'i',0.00,'i',3000.00,1),(1,6,1,5,1,1,'IPD Advance Deposit (IPD #1) - Second Interim Advance',2000.00,0.00,NULL,1,'a',100,2000.00,0.00,4,NULL,1,1,'i',0.00,'i',2000.00,1),(1,7,1,4,1,1,'Room Rent - General Ward (GW-01: 11-Dec to 11-Dec)',1000.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',1000.00,1),(1,7,2,4,1,24,'Room Rent - Special AC Ward (SP-101: 11-Dec to 11-Dec)',2500.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',2500.00,1),(1,7,3,3,2,1,'CBC + Platelet Count [Credit #1]',350.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',350.00,1),(1,7,4,3,2,2,'NS1 Antigen Rapid [Credit #1]',600.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',600.00,1),(1,7,5,4,1,26,'Consultant Daily Rounds (3 days)',1500.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',500.00,3),(1,7,6,5,1,1,'Less: IPD Advances Adjusted (Accounting Offset)',-5000.00,0.00,NULL,1,'a',100,5000.00,0.00,0,NULL,1,1,'i',0.00,'i',-5000.00,1),(1,8,1,4,1,23,'Rgistration fees - IPD #2',500.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',500.00,1),(1,9,1,5,1,1,'IPD Advance Deposit (IPD #2) - Initial IPD Admission Advance',5000.00,0.00,NULL,1,'a',100,5000.00,0.00,4,NULL,1,1,'i',0.00,'i',5000.00,1),(1,10,1,1,1,1,'First Consultation - Dr. M M Patil',500.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',500.00,1),(1,11,1,1,1,2,'Follow-Up Consultation - Dr. M M Patil',150.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',150.00,1),(1,12,1,3,2,1,'Complete Blood Count (CBC)',450.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',450.00,1),(1,13,1,1,1,1,'First Consultation - Dr. M M Patil',500.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',500.00,1),(1,14,1,1,1,2,'Follow-Up Consultation - Dr. M M Patil',150.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',150.00,1),(1,15,1,3,2,1,'Complete Blood Count (CBC)',450.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',450.00,1),(1,16,1,1,6,1,'First Consultation - Dr Meenakshi Sonnad - First Consultation',150.00,0.00,NULL,1,'a',100,0.00,0.00,6,NULL,1,1,'i',0.00,'i',150.00,1),(1,17,1,3,1,1,'CT SCAN BRAIN P',1500.00,0.00,NULL,1,'a',100,0.00,0.00,6,NULL,1,1,'i',0.00,'i',1500.00,1),(1,18,1,3,1,1,'CT SCAN BRAIN P',1500.00,0.00,NULL,1,'a',100,0.00,0.00,6,NULL,1,1,'i',0.00,'i',1500.00,1),(1,19,1,1,8,1,'First Consultation - Dr NITHIN TIKARE - First Consultation',200.00,0.00,NULL,1,'a',100,0.00,0.00,8,NULL,1,1,'i',0.00,'i',200.00,1),(1,20,1,1,8,1,'First Consultation - Dr NITHIN TIKARE - First Consultation',200.00,0.00,NULL,1,'a',100,0.00,0.00,8,NULL,1,1,'i',0.00,'i',200.00,1),(1,21,1,1,4,1,'First Consultation - DR M M PATIL - First Consultation',200.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',200.00,1),(1,22,1,3,2,1,'Hb',240.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',120.00,2),(1,22,2,3,2,2,'CBC',280.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',280.00,1),(1,23,1,2,1,1,'Dressing Charge Major',100.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',100.00,1),(1,24,1,1,4,1,'First Consultation - DR M M PATIL - First Consultation',200.00,0.00,NULL,1,'a',100,0.00,0.00,4,NULL,1,1,'i',0.00,'i',200.00,1),(1,25,1,3,1,3,'CT SCAN BRAIN P MLC',1700.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',1700.00,1),(1,26,1,1,10,1,'First Consultation - Dr Babugouda Nyamannavar - First Consultation',350.00,0.00,NULL,1,'a',100,0.00,0.00,2,NULL,1,1,'i',0.00,'i',350.00,1),(1,27,1,2,1,1,'Dressing Charge Major',100.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',100.00,1),(1,27,2,2,1,2,'Dressing Charge Minor',50.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',50.00,1),(1,28,1,3,1,1,'CT SCAN BRAIN P',1500.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',1500.00,1),(1,28,2,3,1,2,'CT SCAN BRAIN (P+C)',2000.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',2000.00,1),(1,29,1,4,1,23,'Rgistration fees - IPD #3',500.00,0.00,NULL,1,'a',100,0.00,0.00,2,NULL,1,1,'i',0.00,'i',500.00,1),(1,30,1,5,1,1,'IPD Advance Deposit (IPD #3) - Initial IPD Admission Advance',3000.00,0.00,NULL,1,'a',100,3000.00,0.00,2,NULL,1,1,'i',0.00,'i',3000.00,1),(1,31,1,5,1,1,'IPD Advance Deposit (IPD #3) - IPD Interim Advance (Bed GW-01)',2000.00,0.00,NULL,1,'a',100,2000.00,0.00,2,NULL,1,1,'i',0.00,'i',2000.00,1),(1,32,1,4,1,1,'Room Rent — General Ward (GW-01: 12-Dec to 12-Dec) - 1 day(s) @ ₹1,000/day',1000.00,0.00,NULL,1,'a',100,0.00,0.00,2,NULL,1,1,'i',0.00,'i',1000.00,1),(1,32,2,3,1,1,'CT SCAN BRAIN P [Credit #2] - Converted from Credit Inv #2',1500.00,0.00,NULL,1,'a',100,0.00,0.00,2,NULL,1,1,'i',0.00,'i',1500.00,1),(1,32,3,3,2,2,'CBC [Credit #2] - Converted from Credit Inv #2',280.00,0.00,NULL,1,'a',100,0.00,0.00,2,NULL,1,1,'i',0.00,'i',280.00,1),(1,32,4,4,3,5,'Multipara monitor',300.00,0.00,NULL,1,'a',100,0.00,0.00,2,NULL,1,1,'i',0.00,'i',300.00,1),(1,32,5,5,1,1,'Less: IPD Advances Adjusted (Accounting Offset)',-5000.00,0.00,NULL,1,'a',100,5000.00,0.00,0,NULL,1,1,'i',0.00,'i',-5000.00,1),(2,1,1,1,1,1,'First Consultation - Dr. Arvind Deshpande',400.00,0.00,NULL,1,'a',100,0.00,0.00,101,NULL,1,1,'i',0.00,'i',400.00,1),(2,2,1,1,1,1,'First Consultation - Dr. Arvind Deshpande',400.00,0.00,NULL,1,'a',100,0.00,0.00,101,NULL,1,1,'i',0.00,'i',400.00,1),(3,1,1,1,1,1,'OPD Consultation',200.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',200.00,1),(3,2,1,1,1,1,'OPD Consultation',200.00,0.00,NULL,1,'a',100,0.00,0.00,1,NULL,1,1,'i',0.00,'i',200.00,1);
/*!40000 ALTER TABLE `rt_billing_detail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_billing_master`
--

DROP TABLE IF EXISTS `rt_billing_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_billing_master` (
  `HospitalId` bigint NOT NULL,
  `IntRecptNo` int NOT NULL,
  `PID` varchar(50) NOT NULL DEFAULT '',
  `Billing_Date` date DEFAULT NULL,
  `Billing_Time` time DEFAULT NULL,
  `Receipt_Number` int NOT NULL DEFAULT '0',
  `Staff_ID` varchar(10) DEFAULT NULL,
  `Total_Amount` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Billing_Description` varchar(255) DEFAULT NULL,
  `DC_ID` int NOT NULL DEFAULT '0',
  `Detail_ServiceAmount2` int DEFAULT NULL,
  `Transaction_Mode` varchar(100) NOT NULL DEFAULT 'Cash',
  `Insert_UserID` varchar(50) DEFAULT NULL,
  `Update_UserID` varchar(50) DEFAULT NULL,
  `Advance` decimal(10,2) NOT NULL DEFAULT '0.00',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `IPD_Registration_No` int DEFAULT NULL,
  `RR_ID` int DEFAULT '1',
  `Percentage` int NOT NULL DEFAULT '100',
  `SerReceiptNo` int DEFAULT '0',
  `Ref_Doctor` int NOT NULL DEFAULT '1',
  `PI_GroupID` int NOT NULL DEFAULT '0',
  `PI_SubGroupID` int NOT NULL DEFAULT '0',
  `cancelNote` text,
  `cancelDate` date DEFAULT NULL,
  `CanceledUserID` varchar(50) DEFAULT NULL,
  `PayStatus` char(1) DEFAULT 'f',
  `DischargeID` int DEFAULT NULL,
  `ReducedPercentage` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`HospitalId`,`IntRecptNo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_billing_master`
--

LOCK TABLES `rt_billing_master` WRITE;
/*!40000 ALTER TABLE `rt_billing_master` DISABLE KEYS */;
INSERT INTO `rt_billing_master` VALUES (1,1,'SAN26-1001','2026-11-11','18:52:18',1,'16',250.00,'OPD Consultation',1,1,'UPI','priya.desk01','priya.desk01',0.00,'a',NULL,1,100,1,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,2,'SAN26-1001','2026-11-11','18:53:17',2,'16',5200.00,'Diagnostic Investigation',3,2,'SPLIT (CASH+UPI)','priya.desk01','priya.desk01',0.00,'a',NULL,1,100,2,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,3,'SAN26-1001','2026-11-11','19:42:18',3,'2',4700.00,'Diagnostic Investigation',3,1,'CASH','admin.supervisor','admin.supervisor',0.00,'a',NULL,1,100,3,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,4,'SAN26-1001','2026-12-11','23:47:03',4,'4',500.00,'IPD Admission Charge (IPD #1)',4,1,'UPI','priya.desk01','priya.desk01',0.00,'a',1,1,100,4,2,1,1,NULL,NULL,NULL,'f',NULL,0),(1,5,'SAN26-1001','2026-12-11','23:47:03',5,'4',3000.00,'Initial IPD Admission Advance',5,2,'UPI','priya.desk01','priya.desk01',3000.00,'a',1,1,100,5,2,1,1,NULL,NULL,NULL,'f',NULL,0),(1,6,'SAN26-1001','2026-12-11','23:47:03',6,'4',2000.00,'Second Interim Advance',5,3,'CASH','priya.desk01','priya.desk01',2000.00,'a',1,1,100,6,2,1,1,NULL,NULL,NULL,'f',NULL,0),(1,7,'SAN26-1001','2026-12-11','23:47:03',7,'4',5750.00,'IPD Final Discharge Bill (IPD #1 | Bed SP-101)',4,4,'CREDIT','priya.desk01','priya.desk01',5000.00,'a',1,1,100,7,2,1,1,NULL,NULL,NULL,'f',1,3),(1,8,'SAN-BJP-85634','2026-12-11','23:47:04',8,'4',500.00,'IPD Admission Charge (IPD #2)',4,5,'CASH','priya.desk01','priya.desk01',0.00,'a',2,1,100,8,3,1,1,NULL,NULL,NULL,'f',NULL,0),(1,9,'SAN-BJP-85634','2026-12-11','23:47:04',9,'4',5000.00,'Initial IPD Admission Advance',5,6,'CASH','priya.desk01','priya.desk01',5000.00,'a',2,1,100,9,3,1,1,NULL,NULL,NULL,'f',NULL,0),(1,10,'SAN26-1002','2026-12-12','00:46:30',1,'4',500.00,'First Consultation Split Test',1,1,'UPI','priya.desk01','priya.desk01',0.00,'a',NULL,1,100,10,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,11,'SAN26-1002','2026-12-12','00:46:30',2,'4',140.00,'Follow-Up Consultation Split + Discount Proration Test',1,2,'CASH','priya.desk01','priya.desk01',0.00,'a',NULL,1,100,11,1,1,1,NULL,NULL,NULL,'f',NULL,7),(1,12,'SAN26-1002','2026-12-12','00:46:30',1,'4',450.00,'Lab Register & Letterhead Test',3,3,'CASH','priya.desk01','priya.desk01',0.00,'c',NULL,3,100,12,1,1,1,'Duplicate test entry','2026-12-12','admin','f',NULL,0),(1,13,'SAN26-1003','2026-12-12','00:46:59',3,'4',500.00,'First Consultation Split Test',1,4,'UPI','priya.desk01','priya.desk01',0.00,'a',NULL,1,100,13,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,14,'SAN26-1003','2026-12-12','00:46:59',4,'4',140.00,'Follow-Up Consultation Split + Discount Proration Test',1,5,'CASH','priya.desk01','priya.desk01',0.00,'a',NULL,1,100,14,1,1,1,NULL,NULL,NULL,'f',NULL,7),(1,15,'SAN26-1003','2026-12-12','00:46:59',2,'4',450.00,'Lab Register & Letterhead Test',3,6,'CASH','priya.desk01','priya.desk01',0.00,'c',NULL,3,100,15,1,1,1,'Duplicate test entry','2026-12-12','admin','f',NULL,0),(1,16,'SAN26-1006','2026-12-12','11:46:24',5,'6',150.00,'OPD Consultation',1,1,'CASH','admin','admin',0.00,'a',NULL,1,100,16,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,17,'SAN26-1006','2026-12-12','11:47:12',1,'6',1500.00,'Diagnostic Investigation',3,2,'CASH','admin','admin',0.00,'a',NULL,6,100,17,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,18,'SAN26-1006','2026-12-12','11:47:45',2,'6',1500.00,'Diagnostic Investigation',3,3,'CASH','admin','admin',0.00,'a',NULL,6,100,18,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,19,'SAN26-1001','2026-12-12','11:49:06',6,'8',200.00,'OPD Consultation',1,1,'UPI','admin','admin',0.00,'a',NULL,1,100,19,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,20,'SAN26-1006','2026-12-12','11:55:15',7,'8',200.00,'OPD Consultation',1,2,'CASH','admin','admin',0.00,'a',NULL,1,100,20,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,21,'SAN26-1008','2026-12-12','12:23:50',8,'4',200.00,'OPD Consultation',1,7,'SPLIT (CASH+UPI)','admin','admin',0.00,'a',NULL,1,100,21,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,22,'SAN26-1008','2026-12-12','12:24:19',3,'1',500.00,'QA Credit Lab Bill',3,1,'CREDIT','admin','admin',0.00,'a',NULL,3,100,22,1,1,1,NULL,NULL,NULL,'f',NULL,4),(1,23,'SAN26-1008','2026-12-12','12:24:46',1,'1',100.00,'OPD Procedure',2,2,'CARD','admin','admin',0.00,'c',NULL,4,100,23,1,1,1,'QA Test Cancellation','2026-12-12','admin','f',NULL,0),(1,24,'SAN26-1009','2026-12-12','12:54:13',9,'4',200.00,'OPD Consultation',1,8,'CASH','admin','admin',0.00,'a',NULL,1,100,24,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,25,'SAN26-1009','2026-12-12','12:54:40',3,'1',1700.00,'Diagnostic Investigation',3,3,'CASH','admin','admin',0.00,'a',NULL,6,100,25,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,26,'SAN26-1012','2026-12-12','22:03:17',10,'2',350.00,'OPD Consultation',1,1,'UPI','dhanush.admin','dhanush.admin',0.00,'a',NULL,1,100,26,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,27,'SAN26-1012','2026-12-12','22:03:40',2,'1',150.00,'OPD Procedure',2,4,'CASH','dhanush.admin','dhanush.admin',0.00,'a',NULL,4,100,27,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,28,'SAN26-1012','2026-12-12','22:04:18',4,'1',3450.00,'Diagnostic Investigation',3,5,'CARD','dhanush.admin','dhanush.admin',0.00,'a',NULL,6,100,28,1,1,1,NULL,NULL,NULL,'f',NULL,1),(1,29,'SAN26-1012','2026-12-12','22:05:55',1,'2',500.00,'IPD Admission Charge (IPD #3)',4,2,'CASH','dhanush.admin','dhanush.admin',0.00,'a',3,2,100,0,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,30,'SAN26-1012','2026-12-12','22:05:55',1,'2',3000.00,'Initial IPD Admission Advance',5,3,'CASH','dhanush.admin','dhanush.admin',3000.00,'a',3,5,100,30,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,31,'SAN26-1012','2026-12-12','22:06:12',2,'2',2000.00,'IPD Interim Advance (Bed GW-01)',5,4,'UPI','dhanush.admin','dhanush.admin',2000.00,'a',3,5,100,31,1,1,1,NULL,NULL,NULL,'f',NULL,0),(1,32,'SAN26-1012','2026-12-12','22:07:00',2,'2',3080.00,'IPD Final Discharge Bill (IPD #3 | Bed GW-01)',4,5,'CASH','dhanush.admin','dhanush.admin',5000.00,'a',3,2,100,1,1,1,1,NULL,NULL,NULL,'f',1,0),(2,1,'DHA-101','2026-12-12','00:46:30',1,'D101',400.00,'Dhanush PREMIUM Hospital vs Doctor Split Test',1,1,'UPI','dhanush.admin','dhanush.admin',0.00,'a',NULL,1,100,1,1,1,1,NULL,NULL,NULL,'f',NULL,0),(2,2,'DHA-101','2026-12-12','00:46:59',2,'D101',400.00,'Dhanush PREMIUM Hospital vs Doctor Split Test',1,2,'UPI','dhanush.admin','dhanush.admin',0.00,'a',NULL,1,100,2,1,1,1,NULL,NULL,NULL,'f',NULL,0),(3,1,'ARO-0002','2026-12-12','00:46:30',1,'1',200.00,'Starter Single Account Test',1,1,'CASH','arogya.desk','arogya.desk',0.00,'a',NULL,1,100,1,1,1,1,NULL,NULL,NULL,'f',NULL,0),(3,2,'ARO-0002','2026-12-12','00:46:59',2,'1',200.00,'Starter Single Account Test',1,2,'CASH','arogya.desk','arogya.desk',0.00,'a',NULL,1,100,2,1,1,1,NULL,NULL,NULL,'f',NULL,0);
/*!40000 ALTER TABLE `rt_billing_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_billing_payment`
--

DROP TABLE IF EXISTS `rt_billing_payment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_billing_payment` (
  `PaymentId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `IntRecptNo` int NOT NULL,
  `ReceiptNumber` int NOT NULL,
  `PaymentMode` varchar(25) NOT NULL COMMENT 'CASH, UPI, CARD, CHEQUE, CREDIT',
  `Amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `CashTendered` decimal(12,2) DEFAULT NULL,
  `ChangeReturned` decimal(12,2) DEFAULT NULL,
  `UpiVpa` varchar(100) DEFAULT NULL,
  `UpiApp` varchar(40) DEFAULT NULL COMMENT 'GPay, PhonePe, Paytm, BHIM, Other',
  `UpiTransactionRef` varchar(64) DEFAULT NULL COMMENT '12-digit UTR / RRN',
  `CardType` varchar(20) DEFAULT NULL COMMENT 'DEBIT, CREDIT',
  `CardNetwork` varchar(30) DEFAULT NULL COMMENT 'RuPay, Visa, MasterCard, Amex',
  `CardLast4` char(4) DEFAULT NULL,
  `CardAuthCode` varchar(32) DEFAULT NULL,
  `CardTerminalId` varchar(50) DEFAULT NULL,
  `ChequeOrBankRef` varchar(64) DEFAULT NULL,
  `PaymentStatus` varchar(20) NOT NULL DEFAULT 'SUCCESS' COMMENT 'SUCCESS, PENDING, REFUNDED, CANCELLED',
  `Notes` varchar(255) DEFAULT NULL,
  `CollectedBy` varchar(50) NOT NULL DEFAULT 'Cashier',
  `CollectedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`PaymentId`),
  KEY `idx_hosp_recpt` (`HospitalId`,`IntRecptNo`),
  KEY `idx_hosp_date` (`HospitalId`,`CollectedAt`)
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_billing_payment`
--

LOCK TABLES `rt_billing_payment` WRITE;
/*!40000 ALTER TABLE `rt_billing_payment` DISABLE KEYS */;
INSERT INTO `rt_billing_payment` VALUES (1,1,1,1,'UPI',250.00,NULL,NULL,'sanjeevinihospital@sbi','GPay','431630307494',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-11-11 18:52:18'),(2,1,2,2,'CASH',2600.00,2600.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-11-11 18:53:17'),(3,1,2,2,'UPI',2600.00,NULL,NULL,'sanjeevinihospital@sbi','PhonePe','431698765432',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-11-11 18:53:17'),(4,1,3,3,'CASH',4700.00,4700.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin.supervisor','2026-11-11 19:42:18'),(5,1,4,4,'UPI',500.00,NULL,NULL,NULL,NULL,'UTR432109876543',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-11 23:47:03'),(6,1,5,5,'UPI',3000.00,NULL,NULL,NULL,NULL,'UTR432109876543',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-11 23:47:03'),(7,1,6,6,'CASH',2000.00,2000.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-11 23:47:03'),(8,1,7,7,'CREDIT',750.00,750.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'PENDING','IPD Final Settlement','priya.desk01','2026-12-11 23:47:04'),(9,1,7,7,'CHEQUE',750.00,NULL,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'CHQ-884512','SUCCESS','Due Collection #1 - IPD Discharge Balance Cheque','ravi.accounts','2026-12-11 23:47:04'),(10,1,8,8,'CASH',500.00,500.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-11 23:47:04'),(11,1,9,9,'CASH',5000.00,5000.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-11 23:47:04'),(12,1,10,1,'UPI',500.00,NULL,NULL,NULL,'GPay','UTR-H1-SPLIT-01',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-12 00:46:30'),(13,1,11,2,'CASH',140.00,200.00,60.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-12 00:46:30'),(14,1,12,1,'CASH',450.00,450.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'CANCELLED',NULL,'priya.desk01','2026-12-12 00:46:30'),(15,2,1,1,'UPI',400.00,NULL,NULL,NULL,'PhonePe','UTR-H2-PREM-01',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'dhanush.admin','2026-12-12 00:46:30'),(16,3,1,1,'CASH',200.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'arogya.desk','2026-12-12 00:46:30'),(17,1,13,3,'UPI',500.00,NULL,NULL,NULL,'GPay','UTR-H1-SPLIT-01',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-12 00:46:59'),(18,1,14,4,'CASH',140.00,200.00,60.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'priya.desk01','2026-12-12 00:46:59'),(19,1,15,2,'CASH',450.00,450.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'CANCELLED',NULL,'priya.desk01','2026-12-12 00:46:59'),(20,2,2,2,'UPI',400.00,NULL,NULL,NULL,'PhonePe','UTR-H2-PREM-01',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'dhanush.admin','2026-12-12 00:46:59'),(21,3,2,2,'CASH',200.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'arogya.desk','2026-12-12 00:46:59'),(22,1,16,5,'CASH',150.00,150.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 11:46:24'),(23,1,17,1,'CASH',1500.00,1500.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 11:47:12'),(24,1,18,2,'CASH',1500.00,1500.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 11:47:45'),(25,1,19,6,'UPI',200.00,NULL,NULL,'keerukee@okaxis','BHIM UPI','UPI97746065',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 11:49:06'),(26,1,20,7,'CASH',200.00,200.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 11:55:15'),(27,1,21,8,'CASH',100.00,100.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 12:23:50'),(28,1,21,8,'UPI',100.00,NULL,NULL,'keerukee@okaxis','PhonePe','',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 12:23:50'),(29,1,22,3,'CREDIT',500.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'PENDING','Scheme: General (Self Pay)','admin','2026-12-12 12:24:19'),(30,1,23,1,'CARD',100.00,NULL,NULL,NULL,NULL,NULL,'DEBIT','RuPay','4242','AUTH991','POS-DESK-01',NULL,'CANCELLED',NULL,'admin','2026-12-12 12:24:46'),(31,1,22,22,'CASH',500.00,500.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS','Due Collection #2 - Due Collection Settlement','admin','2026-12-12 12:26:13'),(32,1,24,9,'CASH',200.00,200.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 12:54:13'),(33,1,25,3,'CASH',1700.00,1700.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'admin','2026-12-12 12:54:40'),(34,1,26,10,'UPI',350.00,NULL,NULL,'keerukee@okaxis','BHIM UPI','431695128338',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'dhanush.admin','2026-12-12 22:03:17'),(35,1,27,2,'CASH',150.00,150.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'dhanush.admin','2026-12-12 22:03:40'),(36,1,28,4,'CARD',3450.00,NULL,NULL,NULL,NULL,NULL,'DEBIT','RuPay','4210','AUTH7815','POS-DESK-01',NULL,'SUCCESS',NULL,'dhanush.admin','2026-12-12 22:04:18'),(37,1,29,1,'CASH',500.00,500.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'dhanush.admin','2026-12-12 22:05:55'),(38,1,30,1,'CASH',3000.00,3000.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'dhanush.admin','2026-12-12 22:05:55'),(39,1,31,2,'UPI',2000.00,NULL,NULL,NULL,NULL,'431695129999',NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS',NULL,'dhanush.admin','2026-12-12 22:06:12'),(40,1,32,2,'CASH',0.00,0.00,0.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'SUCCESS','Excess Advance Refunded: ₹1,920.00','dhanush.admin','2026-12-12 22:07:00');
/*!40000 ALTER TABLE `rt_billing_payment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_birth_register`
--

DROP TABLE IF EXISTS `rt_birth_register`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_birth_register` (
  `HospitalId` bigint NOT NULL,
  `SlNo` int NOT NULL,
  `MotherHospitalPID` varchar(50) DEFAULT NULL,
  `MotherName` varchar(150) NOT NULL,
  `FatherName` varchar(150) DEFAULT NULL,
  `BabyName` varchar(150) DEFAULT NULL,
  `BirthDate` date NOT NULL,
  `BirthTime` varchar(20) NOT NULL,
  `BabySex` varchar(15) NOT NULL DEFAULT 'Female',
  `BabyWeightKg` decimal(5,2) NOT NULL DEFAULT '3.00',
  `DeliveryType` varchar(50) NOT NULL DEFAULT 'Normal Vaginal Delivery',
  `DoctorName` varchar(150) DEFAULT NULL,
  `Address` varchar(300) DEFAULT NULL,
  `MobileNo` varchar(25) DEFAULT NULL,
  `CreatedBy` varchar(50) DEFAULT 'Reception',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`HospitalId`,`SlNo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_birth_register`
--

LOCK TABLES `rt_birth_register` WRITE;
/*!40000 ALTER TABLE `rt_birth_register` DISABLE KEYS */;
INSERT INTO `rt_birth_register` VALUES (1,1,NULL,'Smt. Kavita Mahantesh Patil','Sri Mahantesh Patil','B/O Kavita Patil','2026-12-09','06:42 AM','Female',3.15,'Normal Vaginal Delivery','Dr. Meenakshi Sonnad','BLDE Road, Vijayapur','9845112233','priya.desk01','2026-12-11 23:37:13'),(1,2,NULL,'Smt. Rajeshwari Basavaraj Biradar','Sri Basavaraj Biradar','B/O Rajeshwari Biradar','2026-12-10','02:15 PM','Male',3.40,'LSCS (Caesarean)','Dr. Meenakshi Sonnad','Station Road, Vijayapur','9448556677','priya.desk01','2026-12-11 23:37:13');
/*!40000 ALTER TABLE `rt_birth_register` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_building`
--

DROP TABLE IF EXISTS `rt_building`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_building` (
  `HospitalId` bigint NOT NULL,
  `Building_ID` int NOT NULL,
  `Building_Name` varchar(120) NOT NULL,
  `Building_Description` varchar(255) DEFAULT NULL,
  `Building_Address` varchar(255) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`Building_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_building`
--

LOCK TABLES `rt_building` WRITE;
/*!40000 ALTER TABLE `rt_building` DISABLE KEYS */;
INSERT INTO `rt_building` VALUES (1,1,'Main Superspeciality Block','OPD, Wards, Modular OT & ICU','Station Road, Vijayapur','a'),(1,2,'Paediatric & NICU Wing','Bal Sanjeevini Mother & Child Block','Station Road, Vijayapur','a'),(2,1,'Dhanush Multispeciality Tower','Diagnostic & IPD Surgical Wing','Navanagar, Bagalkot','a'),(3,1,'Arogya Main Clinic Building','Ground Floor OPD & 6-Bed Nursing Ward','Jayanagar, Bengaluru','a');
/*!40000 ALTER TABLE `rt_building` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_cancellable_receipt`
--

DROP TABLE IF EXISTS `rt_cancellable_receipt`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_cancellable_receipt` (
  `HospitalId` bigint NOT NULL,
  `DC_ID` int NOT NULL,
  `IsCancellable` tinyint(1) NOT NULL DEFAULT '1',
  `UpdatedBy` varchar(50) NOT NULL DEFAULT 'Admin',
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`HospitalId`,`DC_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_cancellable_receipt`
--

LOCK TABLES `rt_cancellable_receipt` WRITE;
/*!40000 ALTER TABLE `rt_cancellable_receipt` DISABLE KEYS */;
INSERT INTO `rt_cancellable_receipt` VALUES (1,1,1,'admin','2026-12-12 00:31:40'),(1,2,1,'admin','2026-12-12 00:31:40'),(1,3,1,'admin','2026-12-12 00:31:40'),(1,4,0,'admin','2026-12-12 00:31:40'),(1,5,0,'admin','2026-12-12 00:31:40'),(2,1,1,'dhanush.admin','2026-12-12 00:31:40'),(2,2,1,'dhanush.admin','2026-12-12 00:31:40'),(2,3,1,'dhanush.admin','2026-12-12 00:31:40'),(2,4,0,'dhanush.admin','2026-12-12 00:31:40'),(2,5,0,'dhanush.admin','2026-12-12 00:31:40'),(3,1,0,'arogya.desk','2026-12-12 00:31:40'),(3,2,0,'arogya.desk','2026-12-12 00:31:40'),(3,3,0,'arogya.desk','2026-12-12 00:31:40'),(3,4,0,'arogya.desk','2026-12-12 00:31:40'),(3,5,0,'arogya.desk','2026-12-12 00:31:40');
/*!40000 ALTER TABLE `rt_cancellable_receipt` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_cheque_details`
--

DROP TABLE IF EXISTS `rt_cheque_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_cheque_details` (
  `SerialNo` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `NonCashReceiptNo` int NOT NULL DEFAULT '1',
  `IntRecptNo` int NOT NULL,
  `RecptBillDate` date NOT NULL DEFAULT (curdate()),
  `PaymentMode` varchar(30) NOT NULL DEFAULT 'CHEQUE' COMMENT 'CHEQUE, DD, CARD, UPI, CASH',
  `ChequeNumber` varchar(50) DEFAULT NULL,
  `ChequeAmount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `RoundOff` decimal(10,2) NOT NULL DEFAULT '0.00',
  `ChequeDate` date DEFAULT NULL,
  `PayableName` varchar(150) DEFAULT NULL,
  `Narration` varchar(255) DEFAULT NULL,
  `BankId` int DEFAULT NULL,
  `AccountId` int NOT NULL DEFAULT '1',
  `EncashStatus` char(1) NOT NULL DEFAULT 'p' COMMENT 'p=Pending, e=Encashed',
  `EncashDate` date DEFAULT NULL,
  `EncashEntryUser` varchar(50) DEFAULT NULL,
  `EncashEntryDate` date DEFAULT NULL,
  `EncashIntRecptNo` int NOT NULL DEFAULT '0',
  `CreateUserId` varchar(50) DEFAULT NULL,
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`SerialNo`),
  KEY `idx_cheque_hosp_status` (`HospitalId`,`EncashStatus`),
  KEY `idx_cheque_hosp_recpt` (`HospitalId`,`IntRecptNo`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_cheque_details`
--

LOCK TABLES `rt_cheque_details` WRITE;
/*!40000 ALTER TABLE `rt_cheque_details` DISABLE KEYS */;
INSERT INTO `rt_cheque_details` VALUES (1,1,1,7,'2026-12-11','CHEQUE','CHQ-884512',750.00,0.00,'2026-12-11','Mrs. Aishwarya Desai','IPD Discharge Balance Cheque',1,1,'e','2026-12-11','ravi.accounts','2026-12-11',1,'ravi.accounts','2026-12-11 23:47:04'),(2,1,2,22,'2026-12-12','CASH','DUE-2',500.00,0.00,'2026-12-12','Mrs. Aishwarya Desai','Due Collection Settlement',NULL,1,'e','2026-12-12','admin','2026-12-12',0,'admin','2026-12-12 12:26:13');
/*!40000 ALTER TABLE `rt_cheque_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_consultation_fees`
--

DROP TABLE IF EXISTS `rt_consultation_fees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_consultation_fees` (
  `HospitalId` bigint NOT NULL,
  `staff_ID` varchar(10) NOT NULL DEFAULT '',
  `consultation_fee_1` float(15,2) NOT NULL DEFAULT '0.00',
  `consultation_fee_2` float(15,2) NOT NULL DEFAULT '0.00',
  `Max_Consultations` int NOT NULL DEFAULT '0',
  `Max_Validation_Days` int NOT NULL DEFAULT '30',
  `create_user_ID` varchar(50) NOT NULL DEFAULT '',
  `FirstConstDeptID` int DEFAULT NULL,
  `FirstConstSerID` int DEFAULT NULL,
  `NextConstDeptID` int DEFAULT NULL,
  `NextConstSerID` int DEFAULT NULL,
  `create_dt_tm` datetime DEFAULT NULL,
  `update_user_ID` varchar(50) NOT NULL DEFAULT '',
  `update_dt_tm` datetime DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`staff_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_consultation_fees`
--

LOCK TABLES `rt_consultation_fees` WRITE;
/*!40000 ALTER TABLE `rt_consultation_fees` DISABLE KEYS */;
INSERT INTO `rt_consultation_fees` VALUES (1,'1',200.00,100.00,15,30,'admin',1,1,1,2,'2005-04-01 12:44:11','admin','2014-01-01 16:31:02'),(1,'10',300.00,150.00,2,7,'admin',1,0,1,0,'2013-11-27 15:11:57','admin','2016-02-25 11:11:09'),(1,'11',300.00,150.00,2,7,'admin',0,0,0,0,'2013-11-27 15:13:28','admin','2016-02-25 11:11:18'),(1,'12',300.00,150.00,2,7,'admin',0,1,0,1,'2013-11-27 15:14:40','admin','2016-02-25 11:11:23'),(1,'13',300.00,200.00,2,7,'admin',1,0,1,1,'2013-11-27 15:15:46','admin','2016-02-25 11:11:28'),(1,'14',300.00,150.00,15,30,'admin',14,1,14,2,'2013-11-28 16:33:04','admin','2014-01-15 13:42:36'),(1,'15',300.00,150.00,15,30,'admin',16,1,16,2,'2013-12-07 13:18:58','admin','2019-01-22 18:50:28'),(1,'16',250.00,150.00,15,30,'admin',17,1,17,2,'2014-01-01 10:14:00','rakya','2023-05-08 12:23:53'),(1,'17',200.00,150.00,2,4,'admin',18,1,18,2,'2014-12-25 18:53:10','admin','2014-12-25 18:53:10'),(1,'18',300.00,150.00,2,4,'admin',1,0,1,0,'2014-12-25 19:14:56','admin','2018-12-15 12:41:51'),(1,'19',300.00,150.00,2,2,'admin',20,1,20,2,'2014-12-25 19:16:24','admin','2014-12-25 19:16:24'),(1,'2',350.00,180.00,15,30,'admin',10,1,10,2,'2009-01-19 15:13:33','priya.desk01','2026-11-11 20:33:47'),(1,'20',300.00,150.00,2,4,'admin',1,0,1,0,'2015-10-30 16:45:41','admin','2018-12-15 12:41:16'),(1,'21',300.00,150.00,2,30,'admin',22,0,22,0,'2019-01-22 17:55:04','admin','2019-01-22 18:56:02'),(1,'3',250.00,150.00,15,30,'admin',12,1,12,2,'2011-08-31 09:50:20','admin','2013-12-07 13:43:00'),(1,'4',200.00,150.00,15,30,'admin',4,1,4,2,'2011-09-26 19:16:07','admin','2011-09-27 12:27:29'),(1,'5',200.00,200.00,15,30,'admin',5,1,5,1,'2011-10-11 17:40:00','admin','2013-10-26 16:03:00'),(1,'6',150.00,75.00,12,6,'admin',6,1,6,2,'2013-03-08 13:23:11','admin','2013-03-08 13:49:36'),(1,'7',300.00,150.00,1,30,'admin',7,1,7,2,'2013-09-25 16:44:16','rakya','2023-05-08 13:18:56'),(1,'8',200.00,100.00,15,30,'admin',8,1,8,2,'2013-10-26 10:49:43','admin','2018-12-15 12:43:15'),(1,'9',300.00,150.00,15,30,'admin',9,1,9,2,'2013-10-26 16:04:20','admin','2013-10-26 16:05:16'),(2,'D101',350.00,150.00,2,7,'admin',101,1,101,2,'2026-11-11 18:34:57','admin','2026-11-11 18:34:57'),(2,'D102',400.00,200.00,2,10,'admin',102,1,102,2,'2026-11-11 18:34:57','admin','2026-11-11 18:34:57'),(2,'D103',400.00,200.00,2,7,'admin',103,1,103,2,'2026-11-11 18:34:57','admin','2026-11-11 18:34:57'),(2,'D104',300.00,150.00,3,7,'admin',104,1,104,2,'2026-11-11 18:34:57','admin','2026-11-11 18:34:57'),(2,'D105',600.00,300.00,2,14,'admin',105,1,105,2,'2026-11-11 18:34:57','admin','2026-11-11 18:34:57'),(3,'S1',250.00,250.00,2,7,'admin',1,1,1,2,'2026-12-11 23:37:13','admin','2026-12-11 23:37:13'),(3,'S2',300.00,300.00,2,7,'admin',2,1,2,2,'2026-12-11 23:37:13','admin','2026-12-11 23:37:13');
/*!40000 ALTER TABLE `rt_consultation_fees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_daily_token`
--

DROP TABLE IF EXISTS `rt_daily_token`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_daily_token` (
  `HospitalId` bigint NOT NULL,
  `TokenDate` date NOT NULL,
  `ScopeKey` varchar(40) NOT NULL COMMENT 'DOC_<staffId> or DEPT_<dcId>_<deptId>',
  `LastTokenNo` int NOT NULL DEFAULT '0',
  `IntRecptNo` int DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`TokenDate`,`ScopeKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_daily_token`
--

LOCK TABLES `rt_daily_token` WRITE;
/*!40000 ALTER TABLE `rt_daily_token` DISABLE KEYS */;
INSERT INTO `rt_daily_token` VALUES (1,'2026-11-11','DOC_16',2,2),(1,'2026-11-11','DOC_2',1,3),(1,'2026-12-11','DOC_4',6,9),(1,'2026-12-12','DOC_1',5,28),(1,'2026-12-12','DOC_2',5,32),(1,'2026-12-12','DOC_4',8,24),(1,'2026-12-12','DOC_6',3,18),(1,'2026-12-12','DOC_8',2,20),(2,'2026-12-12','DOC_D101',2,2),(3,'2026-12-12','DOC_1',2,2);
/*!40000 ALTER TABLE `rt_daily_token` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_death_register`
--

DROP TABLE IF EXISTS `rt_death_register`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_death_register` (
  `HospitalId` bigint NOT NULL,
  `SlNo` int NOT NULL,
  `HospitalPID` varchar(50) DEFAULT NULL,
  `IPD_Registration_No` int DEFAULT NULL,
  `PatientName` varchar(150) NOT NULL,
  `DeathDate` date NOT NULL,
  `DeathTime` varchar(20) NOT NULL,
  `Sex` varchar(15) NOT NULL DEFAULT 'Male',
  `AgeYears` int NOT NULL DEFAULT '0',
  `AgeMonths` int NOT NULL DEFAULT '0',
  `AgeDays` int NOT NULL DEFAULT '0',
  `AgeHours` int NOT NULL DEFAULT '0',
  `StayHours` decimal(8,1) NOT NULL DEFAULT '0.0',
  `CauseOfDeath` varchar(500) NOT NULL,
  `CertifyingDoctor` varchar(150) DEFAULT NULL,
  `Address` varchar(300) DEFAULT NULL,
  `CreatedBy` varchar(50) DEFAULT 'Reception',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`HospitalId`,`SlNo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_death_register`
--

LOCK TABLES `rt_death_register` WRITE;
/*!40000 ALTER TABLE `rt_death_register` DISABLE KEYS */;
INSERT INTO `rt_death_register` VALUES (1,1,NULL,NULL,'Sri Ningappa DemoIpd Goudar','2026-12-06','11:20 PM','Male',74,0,0,0,36.0,'Cardiorespiratory Arrest secondary to Acute Myocardial Infarction','Dr. R. B. Biradar','Indi Road, Vijayapur','admin','2026-12-11 23:37:13');
/*!40000 ALTER TABLE `rt_death_register` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_department`
--

DROP TABLE IF EXISTS `rt_department`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_department` (
  `HospitalId` bigint NOT NULL,
  `Department_ID` int NOT NULL DEFAULT '0',
  `DC_ID` int NOT NULL DEFAULT '0',
  `Department_Name` varchar(50) NOT NULL DEFAULT '',
  `Department_Description` text,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`Department_ID`,`DC_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_department`
--

LOCK TABLES `rt_department` WRITE;
/*!40000 ALTER TABLE `rt_department` DISABLE KEYS */;
INSERT INTO `rt_department` VALUES (1,1,1,'Hospital acc','Only one dept allowed','a'),(1,1,2,'OPD Dept','Only one dept allowed','a'),(1,1,3,'C T SCAN','Only one dept allowed','a'),(1,1,4,'IPD Dept','Only one dept allowed','a'),(1,1,5,'IPD ADVANCE','','a'),(1,1,6,'EXP','','a'),(1,1,8,'Balsanjeevini','','a'),(1,2,1,'dr bmn','Only one dept is allowed\n','d'),(1,2,2,'AMBULANCE SERVICE CHARGE','','d'),(1,2,3,'LAB','','a'),(1,2,4,'NEUROSURGERY','','a'),(1,3,1,'dr vsk1','','d'),(1,3,2,'Procedure Charges','','d'),(1,3,3,'MRI SCAN','','a'),(1,3,4,'Balasajeevini Bill','','a'),(1,4,1,'DR M M PATIL','','a'),(1,4,4,'OPerative Charges','','d'),(1,5,1,'DR R B BIRADAR','','a'),(1,5,4,'Free Facilities','','d'),(1,6,1,'Dr Meenakshi Sonnad','','a'),(1,6,4,'VAJAPAYEE AROGYASHREE','','a'),(1,7,1,'Balasanjeevini','','a'),(1,8,1,'Dr Nithin Tikare','','a'),(1,9,1,'Dr Santhosh Byakod','','a'),(1,10,1,'Dr Babugouda Nyamannavar','','a'),(1,11,1,'Dr SBS','','d'),(1,12,1,'Dr Vinay Kundaragi','','a'),(1,13,1,'Dr M M P','','d'),(1,14,1,'Dr N T','','a'),(1,15,1,'Dr S B','','d'),(1,16,1,'Dr.SUNIL ROUDAGI','','a'),(1,17,1,'Dr Siddu Sonnad','','a'),(1,18,1,'Dr.Bagewadi','','a'),(1,19,1,'Dr. Bentoor','','a'),(1,20,1,'Dr.Maralasiddappa','','a'),(1,21,1,'Dr. Sunil roodagi','','d'),(1,22,1,'Dr Sunil Roudgi','','d'),(1,23,1,'Dr sanjeevini','','a'),(2,1,1,'General & Specialty Consultation','OPD Doctor Consultations','a'),(2,1,2,'OPD Procedures & Day Care','ECG, Dressing, Nebulisation, Minor Procedures','a'),(2,1,3,'NABL Clinical Laboratory','Biochemistry, Haematology, Microbiology, Serology','a'),(2,1,4,'IPD General & Specialty Ward','Admission, Bed Rent, Nursing & Procedure Charges','a'),(2,1,5,'IPD Advance','In-Patient Advance Deposits','a'),(2,2,3,'Radiology & Digital X-Ray / USG','Ultrasound, Doppler, Digital X-Ray','a'),(2,2,4,'Operation Theatre & Surgery','Surgeon, Anesthetist & OT Complex Charges','a'),(2,3,3,'Advanced CT & 1.5T MRI Centre','High-Resolution CT & MRI Imaging','a'),(2,101,1,'Dr. Arvind Deshpande','General Medicine Consultation','a'),(2,102,1,'Dr. Kavita Nadkarni','OBG Consultation','a'),(2,103,1,'Dr. Mahesh Patil','Orthopaedics Consultation','a'),(2,104,1,'Dr. Sneha Kulkarni','Paediatrics Consultation','a'),(2,105,1,'Dr. Rajeshwar Rao','Cardiology Consultation','a'),(3,1,1,'Dr. Raghuveer Sharma','General Family Consultation','a'),(3,1,2,'OPD Nursing & Dressing','ECG, Injection, Nebulisation, Dressing','a'),(3,1,3,'In-House Basic Lab','Routine Blood & Urine Diagnostics','a'),(3,1,4,'General Nursing Ward IPD','In-Patient Ward & Bed Charges','a'),(3,1,5,'IPD Advance','In-Patient Advance Receipts','a'),(3,2,1,'Dr. Ananya Rao','Paediatrics & General OPD','a');
/*!40000 ALTER TABLE `rt_department` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_department_category`
--

DROP TABLE IF EXISTS `rt_department_category`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_department_category` (
  `DC_ID` int NOT NULL,
  `DC_Name` varchar(50) NOT NULL DEFAULT '',
  `DC_Description` text,
  `DC_Visible` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`DC_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_department_category`
--

LOCK TABLES `rt_department_category` WRITE;
/*!40000 ALTER TABLE `rt_department_category` DISABLE KEYS */;
INSERT INTO `rt_department_category` VALUES (1,'Consultation','','a'),(2,'OPD','','a'),(3,'Investigation','','a'),(4,'IPD','','a'),(5,'IPD Advance','','a'),(6,'Expenditure','Expenditure Details','d'),(7,'IPD Credit','IPD Credit','d'),(8,'Investigation_Credit','Investigation_Credit','d');
/*!40000 ALTER TABLE `rt_department_category` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_diagnosis_master`
--

DROP TABLE IF EXISTS `rt_diagnosis_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_diagnosis_master` (
  `HospitalId` bigint NOT NULL,
  `DiagnosisId` int NOT NULL,
  `DiagnosisCode` varchar(20) DEFAULT NULL,
  `DiagnosisName` varchar(200) NOT NULL,
  `Category` varchar(80) DEFAULT 'General Medicine',
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`DiagnosisId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_diagnosis_master`
--

LOCK TABLES `rt_diagnosis_master` WRITE;
/*!40000 ALTER TABLE `rt_diagnosis_master` DISABLE KEYS */;
INSERT INTO `rt_diagnosis_master` VALUES (1,1,'A90','Dengue Fever with Thrombocytopenia','General Medicine','a'),(1,2,'I10','Essential Hypertension / Hypertensive Urgency','Cardiology','a'),(1,3,'E11','Type 2 Diabetes Mellitus with Ketoacidosis','Endocrinology','a'),(1,4,'J18','Community Acquired Pneumonia (LRTI)','Pulmonology','a'),(1,5,'K35','Acute Appendicitis (Post-Appendectomy)','General Surgery','a'),(1,6,'S72','Fracture Neck of Femur (ORIF)','Orthopaedics','a'),(1,7,'O80','Full-Term Normal Delivery / LSCS','OBG','a'),(1,8,'P59','Neonatal Hyperbilirubinaemia (Jaundice)','Paediatrics / NICU','a'),(1,9,'N20','Renal Calculi / Ureteric Colic','Urology','a'),(1,10,'I63','Acute Ischaemic Stroke / CVA','Neurology','a'),(2,1,'A90','Acute Febrile Illness / Dengue','General Medicine','a'),(2,2,'O82','LSCS / Maternity Care','OBG','a'),(2,3,'S82','Tibia Fracture - Orthopaedic Fixation','Orthopaedics','a'),(2,4,'I21','Acute Coronary Syndrome','Cardiology','a'),(3,1,'A09','Acute Gastroenteritis & Dehydration','Family Medicine','a'),(3,2,'J06','Viral Fever / URTI','Family Medicine','a');
/*!40000 ALTER TABLE `rt_diagnosis_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_discharge_type`
--

DROP TABLE IF EXISTS `rt_discharge_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_discharge_type` (
  `HospitalId` bigint NOT NULL,
  `DischargeID` int NOT NULL,
  `DischargeType` varchar(120) NOT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`DischargeID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_discharge_type`
--

LOCK TABLES `rt_discharge_type` WRITE;
/*!40000 ALTER TABLE `rt_discharge_type` DISABLE KEYS */;
INSERT INTO `rt_discharge_type` VALUES (1,1,'Cured / Recovered','a'),(1,2,'Improved','a'),(1,3,'Status Quo','a'),(1,4,'DAMA / AMA (Against Medical Advice)','a'),(1,5,'Referred to Higher Centre','a'),(1,6,'Expired','a'),(2,1,'Cured / Recovered','a'),(2,2,'Improved','a'),(2,3,'Status Quo','a'),(2,4,'DAMA / AMA (Against Medical Advice)','a'),(2,5,'Referred to Higher Centre','a'),(2,6,'Expired','a'),(3,1,'Cured / Recovered','a'),(3,2,'Improved','a'),(3,3,'DAMA / AMA','a'),(3,4,'Referred','a');
/*!40000 ALTER TABLE `rt_discharge_type` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_expenditure_agency_name`
--

DROP TABLE IF EXISTS `rt_expenditure_agency_name`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_expenditure_agency_name` (
  `HospitalId` bigint NOT NULL,
  `AgencyID` int NOT NULL,
  `Name` varchar(200) NOT NULL,
  `Phone` varchar(30) DEFAULT NULL,
  `GstNo` varchar(25) DEFAULT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`AgencyID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_expenditure_agency_name`
--

LOCK TABLES `rt_expenditure_agency_name` WRITE;
/*!40000 ALTER TABLE `rt_expenditure_agency_name` DISABLE KEYS */;
INSERT INTO `rt_expenditure_agency_name` VALUES (1,1,'Cash / Petty Expense',NULL,NULL,'Direct counter petty cash expenses','a'),(1,2,'Surgecon Medical Enterprises','9845077112','29AABCS4412D1Z1','Surgical consumables & OT kits supplier','a'),(1,3,'Vathsa Medi Systems','9448088223','29AAACV8821K1Z8','Lab reagents & biomedical AMC partner','a'),(1,4,'HESCOM Utility Vijayapur','1912',NULL,'Electricity utility board','a'),(1,5,'Kaveri Medical Oxygen Agencies','9900155442','29AADCK1122M1Z4','O2 & Nitrous cylinders supplier','a');
/*!40000 ALTER TABLE `rt_expenditure_agency_name` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_expenditure_details`
--

DROP TABLE IF EXISTS `rt_expenditure_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_expenditure_details` (
  `DetailId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `IntRecptNo` int NOT NULL,
  `Group_ID` int NOT NULL DEFAULT '1',
  `ExpService_ID` int NOT NULL DEFAULT '1',
  `Service_Name` varchar(150) NOT NULL,
  `Quantity` decimal(10,2) NOT NULL DEFAULT '1.00',
  `Unit_Amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `Line_Amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `Notes` varchar(255) DEFAULT NULL,
  `Account_ID` int NOT NULL DEFAULT '1',
  PRIMARY KEY (`DetailId`),
  KEY `idx_exp_det` (`HospitalId`,`IntRecptNo`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_expenditure_details`
--

LOCK TABLES `rt_expenditure_details` WRITE;
/*!40000 ALTER TABLE `rt_expenditure_details` DISABLE KEYS */;
INSERT INTO `rt_expenditure_details` VALUES (1,1,1,1,1,'OT Surgical Consumables Kit',1.00,2500.00,2500.00,'Morning OT stock',1),(2,1,2,4,5,'Jumbo Medical Oxygen Cylinder',2.00,650.00,1300.00,'ICU backup cylinders',1),(3,1,3,7,8,'Staff Duty Tea & Refreshments',1.00,150.00,150.00,NULL,1);
/*!40000 ALTER TABLE `rt_expenditure_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_expenditure_groups`
--

DROP TABLE IF EXISTS `rt_expenditure_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_expenditure_groups` (
  `HospitalId` bigint NOT NULL,
  `Group_ID` int NOT NULL,
  `Group_Name` varchar(120) NOT NULL,
  `Group_Description` varchar(255) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`Group_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_expenditure_groups`
--

LOCK TABLES `rt_expenditure_groups` WRITE;
/*!40000 ALTER TABLE `rt_expenditure_groups` DISABLE KEYS */;
INSERT INTO `rt_expenditure_groups` VALUES (1,1,'Surgicals & Consumables','OT gloves, sutures, gauze, syringes','a'),(1,2,'Electricity & Generator Fuel','HESCOM / KEB power bills & DG diesel','a'),(1,3,'Lab Reagents & X-Ray Films','Biochemistry kits, haematology reagents, CR films','a'),(1,4,'Medical Oxygen & Gases','Liquid oxygen & nitrous oxide cylinders','a'),(1,5,'Hospital Maintenance & AMC','Biomedical AMC, AC, plumbing, housekeeping','a'),(1,6,'Stationery & Printing','OPD books, receipt rolls, lab report sheets','a'),(1,7,'Staff Welfare & Tea/Snacks','Duty staff refreshments & uniforms','a'),(1,8,'Bio-Medical Waste Management','Monthly BMW pickup & compliance','a');
/*!40000 ALTER TABLE `rt_expenditure_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_expenditure_masters`
--

DROP TABLE IF EXISTS `rt_expenditure_masters`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_expenditure_masters` (
  `HospitalId` bigint NOT NULL,
  `IntRecptNo` int NOT NULL,
  `VoucherNo` varchar(40) NOT NULL,
  `Billing_Date` date NOT NULL DEFAULT (curdate()),
  `Account_ID` int NOT NULL DEFAULT '1',
  `Agency_ID` int NOT NULL DEFAULT '1',
  `PaymentMode` varchar(30) NOT NULL DEFAULT 'CASH',
  `ChequeOrRefNo` varchar(64) DEFAULT NULL,
  `BankId` int DEFAULT NULL,
  `Total_Amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `ExpDetails` varchar(500) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  `Insert_UserID` varchar(50) NOT NULL DEFAULT 'Admin',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`HospitalId`,`IntRecptNo`),
  KEY `idx_exp_hosp_date` (`HospitalId`,`Billing_Date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_expenditure_masters`
--

LOCK TABLES `rt_expenditure_masters` WRITE;
/*!40000 ALTER TABLE `rt_expenditure_masters` DISABLE KEYS */;
INSERT INTO `rt_expenditure_masters` VALUES (1,1,'SAN-EXP-0001','2026-12-11',1,2,'CASH',NULL,NULL,2500.00,'OT Surgical Consumables Kit purchased for morning theatre list','a','ravi.accounts','2026-12-11 23:37:13'),(1,2,'SAN-EXP-0002','2026-12-11',1,5,'UPI','431209876543',1,1300.00,'2x Jumbo Medical Oxygen Cylinders refilled for ICU','a','ravi.accounts','2026-12-11 23:37:13'),(1,3,'SAN-EXP-0003','2026-12-12',1,1,'CASH',NULL,NULL,150.00,'QA Audit Test Tea Voucher','a','priya.desk01','2026-12-12 00:01:05');
/*!40000 ALTER TABLE `rt_expenditure_masters` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_expenditure_service`
--

DROP TABLE IF EXISTS `rt_expenditure_service`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_expenditure_service` (
  `HospitalId` bigint NOT NULL,
  `Service_ID` int NOT NULL,
  `Group_ID` int NOT NULL DEFAULT '1',
  `Service_Name` varchar(150) NOT NULL,
  `Service_Description` varchar(255) DEFAULT NULL,
  `Default_Amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `Service_Unit` varchar(30) NOT NULL DEFAULT 'Nos',
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`Service_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_expenditure_service`
--

LOCK TABLES `rt_expenditure_service` WRITE;
/*!40000 ALTER TABLE `rt_expenditure_service` DISABLE KEYS */;
INSERT INTO `rt_expenditure_service` VALUES (1,1,1,'OT Surgical Consumables Kit','Sterile OT consumables batch',2500.00,'Kit','a'),(1,2,2,'DG Generator Diesel Refill','High-speed diesel for backup DG',3500.00,'Can','a'),(1,3,2,'Monthly Electricity Bill (HESCOM)','Hospital power tariff bill',18500.00,'Bill','a'),(1,4,3,'CBC & Biochemistry Reagent Pack','Automated analyser reagent pack',4200.00,'Pack','a'),(1,5,4,'Jumbo Medical Oxygen Cylinder','Type-D O2 Cylinder Refill',650.00,'Cyl','a'),(1,6,5,'Housekeeping & Disinfectants','Phenyl, bleach, OT sanitizers',1200.00,'Lot','a'),(1,7,6,'Thermal Rolls & A4 Letterheads','Billing counter printing stock',950.00,'Box','a'),(1,8,7,'Staff Duty Tea & Refreshments','Daily counter & nursing staff tea',450.00,'Day','a');
/*!40000 ALTER TABLE `rt_expenditure_service` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_floor`
--

DROP TABLE IF EXISTS `rt_floor`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_floor` (
  `HospitalId` bigint NOT NULL,
  `Floor_ID` int NOT NULL,
  `Building_ID` int NOT NULL DEFAULT '1',
  `Floor_Name` varchar(100) NOT NULL,
  `Floor_Description` varchar(255) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`Floor_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_floor`
--

LOCK TABLES `rt_floor` WRITE;
/*!40000 ALTER TABLE `rt_floor` DISABLE KEYS */;
INSERT INTO `rt_floor` VALUES (1,1,1,'Ground Floor','Casualty, General Ward & Diagnostics','a'),(1,2,1,'First Floor','ICU, Surgical & Special AC Rooms','a'),(1,3,2,'First Floor (Child Wing)','NICU & PICU Complex','a'),(2,1,1,'First Floor','General Ward & Deluxe Rooms','a'),(2,2,1,'Second Floor','ICU & OT Complex','a'),(3,1,1,'Ground Floor','OPD & Nursing Beds','a');
/*!40000 ALTER TABLE `rt_floor` ENABLE KEYS */;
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
-- Table structure for table `rt_insurance_group`
--

DROP TABLE IF EXISTS `rt_insurance_group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_insurance_group` (
  `HospitalId` bigint NOT NULL,
  `InsuranceGrpID` int NOT NULL,
  `InsuranceGrpName` varchar(150) NOT NULL,
  `TpaCode` varchar(40) DEFAULT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`InsuranceGrpID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_insurance_group`
--

LOCK TABLES `rt_insurance_group` WRITE;
/*!40000 ALTER TABLE `rt_insurance_group` DISABLE KEYS */;
INSERT INTO `rt_insurance_group` VALUES (1,1,'Star Health & Allied Insurance','STAR-TPA','Cashless & Reimbursement TPA','a'),(1,2,'Ayushman Bharat (AB-PMJAY)','AB-PMJAY','National Health Authority Govt Package','a'),(1,3,'Sanjeevini Preventive Health Packages','SAN-WELL','Fixed-price Master Health Checkup Packages','a');
/*!40000 ALTER TABLE `rt_insurance_group` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_insurance_service_details`
--

DROP TABLE IF EXISTS `rt_insurance_service_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_insurance_service_details` (
  `HospitalId` bigint NOT NULL,
  `InsuranceGrpID` int NOT NULL,
  `InsuranceSubGrpID` int NOT NULL,
  `DC_ID` int NOT NULL,
  `Department_ID` int NOT NULL,
  `Service_ID` int NOT NULL,
  `CatalogAmount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `InsuranceServiceAmount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`HospitalId`,`InsuranceGrpID`,`InsuranceSubGrpID`,`DC_ID`,`Department_ID`,`Service_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_insurance_service_details`
--

LOCK TABLES `rt_insurance_service_details` WRITE;
/*!40000 ALTER TABLE `rt_insurance_service_details` DISABLE KEYS */;
INSERT INTO `rt_insurance_service_details` VALUES (1,3,1,3,2,1,120.00,90.00,'a','2026-12-11 23:37:34'),(1,3,1,3,2,2,280.00,210.00,'a','2026-12-11 23:37:34'),(1,3,1,3,2,3,200.00,150.00,'a','2026-12-11 23:37:34');
/*!40000 ALTER TABLE `rt_insurance_service_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_insurance_subgroup`
--

DROP TABLE IF EXISTS `rt_insurance_subgroup`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_insurance_subgroup` (
  `HospitalId` bigint NOT NULL,
  `InsuranceSubGrpID` int NOT NULL,
  `InsuranceGrpID` int NOT NULL,
  `InsuranceSubGrpName` varchar(150) NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `PackageAmount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`InsuranceSubGrpID`),
  KEY `idx_ins_subgrp` (`HospitalId`,`InsuranceGrpID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_insurance_subgroup`
--

LOCK TABLES `rt_insurance_subgroup` WRITE;
/*!40000 ALTER TABLE `rt_insurance_subgroup` DISABLE KEYS */;
INSERT INTO `rt_insurance_subgroup` VALUES (1,1,3,'Master Diabetic & Cardiac Checkup','Bundled CBC, Hb, Urine & ECG Panel',450.00,'a'),(1,2,1,'Star Maternity Normal Package','All-inclusive 3-day maternity stay & delivery',18000.00,'a'),(1,3,2,'AB-PMJAY General Ward Medical Pkg','Fixed govt medical management package',6500.00,'a');
/*!40000 ALTER TABLE `rt_insurance_subgroup` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_integration_outbox`
--

DROP TABLE IF EXISTS `rt_integration_outbox`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_integration_outbox` (
  `OutboxId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `EventType` varchar(40) NOT NULL COMMENT 'OPD_CONSULTATION, DIAGNOSTIC_BILL, INVOICE_ISSUED, IPD_DISCHARGED, PATIENT_REGISTERED',
  `AggregateRef` varchar(64) NOT NULL COMMENT 'ReceiptNo or IPDRegNo or HospitalPID',
  `HospitalPID` varchar(50) NOT NULL,
  `PatientName` varchar(160) DEFAULT NULL,
  `AbhaNumber` varchar(25) DEFAULT NULL,
  `AbhaAddress` varchar(100) DEFAULT NULL,
  `DoctorName` varchar(160) DEFAULT NULL,
  `HprDoctorId` varchar(40) DEFAULT NULL,
  `SummaryText` varchar(255) DEFAULT NULL,
  `NetAmount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `PayloadJson` json DEFAULT NULL,
  `DeliveryStatus` varchar(20) NOT NULL DEFAULT 'PENDING' COMMENT 'PENDING, SYNCED, IGNORED',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `DeliveredAt` datetime DEFAULT NULL,
  PRIMARY KEY (`OutboxId`),
  UNIQUE KEY `uq_outbox_event` (`HospitalId`,`EventType`,`AggregateRef`),
  KEY `idx_outbox_hosp_status` (`HospitalId`,`DeliveryStatus`,`CreatedAt`)
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_integration_outbox`
--

LOCK TABLES `rt_integration_outbox` WRITE;
/*!40000 ALTER TABLE `rt_integration_outbox` DISABLE KEYS */;
INSERT INTO `rt_integration_outbox` VALUES (1,1,'OPD_CONSULTATION','RCPT-14','SAN26-1003','Mr. SplitTest Verification','91-1594-5626-6418','mrsplittestv9927@abdm','DR M M PATIL','19-4821-0001-0004','OPD Consultation • Receipt #4 • Follow-Up Consultation Split + Discount Proration Test',140.00,'{\"dcId\": 1, \"netAmount\": 140.00, \"receiptNo\": 4, \"intRecptNo\": 14, \"billingDate\": \"2026-12-12T00:00:00Z\", \"description\": \"Follow-Up Consultation Split + Discount Proration Test\", \"paymentMode\": \"CASH\", \"patientGroupId\": 1}','SYNCED','2026-12-12 00:46:59','2026-12-12 08:41:36'),(2,1,'OPD_CONSULTATION','RCPT-13','SAN26-1003','Mr. SplitTest Verification','91-1594-5626-6418','mrsplittestv9927@abdm','DR M M PATIL','19-4821-0001-0004','OPD Consultation • Receipt #3 • First Consultation Split Test',500.00,'{\"dcId\": 1, \"netAmount\": 500.00, \"receiptNo\": 3, \"intRecptNo\": 13, \"billingDate\": \"2026-12-12T00:00:00Z\", \"description\": \"First Consultation Split Test\", \"paymentMode\": \"UPI\", \"patientGroupId\": 1}','SYNCED','2026-12-12 00:46:59','2026-12-12 08:41:36'),(3,1,'OPD_CONSULTATION','RCPT-11','SAN26-1002','Mr. SplitTest Verification',NULL,NULL,'DR M M PATIL','19-4821-0001-0004','OPD Consultation • Receipt #2 • Follow-Up Consultation Split + Discount Proration Test',140.00,'{\"dcId\": 1, \"netAmount\": 140.00, \"receiptNo\": 2, \"intRecptNo\": 11, \"billingDate\": \"2026-12-12T00:00:00Z\", \"description\": \"Follow-Up Consultation Split + Discount Proration Test\", \"paymentMode\": \"CASH\", \"patientGroupId\": 1}','SYNCED','2026-12-12 00:46:30','2026-12-12 08:41:36'),(4,1,'OPD_CONSULTATION','RCPT-10','SAN26-1002','Mr. SplitTest Verification',NULL,NULL,'DR M M PATIL','19-4821-0001-0004','OPD Consultation • Receipt #1 • First Consultation Split Test',500.00,'{\"dcId\": 1, \"netAmount\": 500.00, \"receiptNo\": 1, \"intRecptNo\": 10, \"billingDate\": \"2026-12-12T00:00:00Z\", \"description\": \"First Consultation Split Test\", \"paymentMode\": \"UPI\", \"patientGroupId\": 1}','SYNCED','2026-12-12 00:46:30','2026-12-12 08:41:36'),(5,2,'OPD_CONSULTATION','RCPT-2','DHA-101','',NULL,NULL,'Dr. Arvind Deshpande','19-4821-0002-D101','OPD Consultation • Receipt #2 • Dhanush PREMIUM Hospital vs Doctor Split Test',400.00,'{\"dcId\": 1, \"netAmount\": 400.00, \"receiptNo\": 2, \"intRecptNo\": 2, \"billingDate\": \"2026-12-12T00:00:00Z\", \"description\": \"Dhanush PREMIUM Hospital vs Doctor Split Test\", \"paymentMode\": \"UPI\", \"patientGroupId\": 1}','PENDING','2026-12-12 00:46:59',NULL),(6,3,'OPD_CONSULTATION','RCPT-2','ARO-0002','Mrs. Lakshmi Narayan',NULL,NULL,'Duty Consultant',NULL,'OPD Consultation • Receipt #2 • Starter Single Account Test',200.00,'{\"dcId\": 1, \"netAmount\": 200.00, \"receiptNo\": 2, \"intRecptNo\": 2, \"billingDate\": \"2026-12-12T00:00:00Z\", \"description\": \"Starter Single Account Test\", \"paymentMode\": \"CASH\", \"patientGroupId\": 1}','PENDING','2026-12-12 00:46:59',NULL),(7,2,'OPD_CONSULTATION','RCPT-1','DHA-101','',NULL,NULL,'Dr. Arvind Deshpande','19-4821-0002-D101','OPD Consultation • Receipt #1 • Dhanush PREMIUM Hospital vs Doctor Split Test',400.00,'{\"dcId\": 1, \"netAmount\": 400.00, \"receiptNo\": 1, \"intRecptNo\": 1, \"billingDate\": \"2026-12-12T00:00:00Z\", \"description\": \"Dhanush PREMIUM Hospital vs Doctor Split Test\", \"paymentMode\": \"UPI\", \"patientGroupId\": 1}','PENDING','2026-12-12 00:46:30',NULL),(8,3,'OPD_CONSULTATION','RCPT-1','ARO-0002','Mrs. Lakshmi Narayan',NULL,NULL,'Duty Consultant',NULL,'OPD Consultation • Receipt #1 • Starter Single Account Test',200.00,'{\"dcId\": 1, \"netAmount\": 200.00, \"receiptNo\": 1, \"intRecptNo\": 1, \"billingDate\": \"2026-12-12T00:00:00Z\", \"description\": \"Starter Single Account Test\", \"paymentMode\": \"CASH\", \"patientGroupId\": 1}','PENDING','2026-12-12 00:46:30',NULL),(9,1,'INVOICE_ISSUED','RCPT-9','SAN-BJP-85634','',NULL,NULL,'DR M M PATIL','19-4821-0001-0004','Hospital Bill • Receipt #9 • Initial IPD Admission Advance',5000.00,'{\"dcId\": 5, \"netAmount\": 5000.00, \"receiptNo\": 9, \"intRecptNo\": 9, \"billingDate\": \"2026-12-11T00:00:00Z\", \"description\": \"Initial IPD Admission Advance\", \"paymentMode\": \"CASH\", \"patientGroupId\": 1}','SYNCED','2026-12-11 23:47:04','2026-12-12 08:41:36'),(10,1,'IPD_DISCHARGED','RCPT-8','SAN-BJP-85634','',NULL,NULL,'DR M M PATIL','19-4821-0001-0004','IPD Final Bill • Receipt #8 • IPD Admission Charge (IPD #2)',500.00,'{\"dcId\": 4, \"netAmount\": 500.00, \"receiptNo\": 8, \"intRecptNo\": 8, \"billingDate\": \"2026-12-11T00:00:00Z\", \"description\": \"IPD Admission Charge (IPD #2)\", \"paymentMode\": \"CASH\", \"patientGroupId\": 1}','SYNCED','2026-12-11 23:47:04','2026-12-12 08:41:36'),(11,1,'IPD_DISCHARGED','RCPT-7','SAN26-1001','Mrs. Aishwarya Desai','91-6729-1840-5521','san261001@abdm','DR M M PATIL','19-4821-0001-0004','IPD Final Bill • Receipt #7 • IPD Final Discharge Bill (IPD #1 | Bed SP-101)',5750.00,'{\"dcId\": 4, \"netAmount\": 5750.00, \"receiptNo\": 7, \"intRecptNo\": 7, \"billingDate\": \"2026-12-11T00:00:00Z\", \"description\": \"IPD Final Discharge Bill (IPD #1 | Bed SP-101)\", \"paymentMode\": \"CREDIT\", \"patientGroupId\": 1}','SYNCED','2026-12-11 23:47:03','2026-12-12 08:41:36'),(12,1,'INVOICE_ISSUED','RCPT-6','SAN26-1001','Mrs. Aishwarya Desai','91-6729-1840-5521','san261001@abdm','DR M M PATIL','19-4821-0001-0004','Hospital Bill • Receipt #6 • Second Interim Advance',2000.00,'{\"dcId\": 5, \"netAmount\": 2000.00, \"receiptNo\": 6, \"intRecptNo\": 6, \"billingDate\": \"2026-12-11T00:00:00Z\", \"description\": \"Second Interim Advance\", \"paymentMode\": \"CASH\", \"patientGroupId\": 1}','SYNCED','2026-12-11 23:47:03','2026-12-12 08:41:36'),(13,1,'INVOICE_ISSUED','RCPT-5','SAN26-1001','Mrs. Aishwarya Desai','91-6729-1840-5521','san261001@abdm','DR M M PATIL','19-4821-0001-0004','Hospital Bill • Receipt #5 • Initial IPD Admission Advance',3000.00,'{\"dcId\": 5, \"netAmount\": 3000.00, \"receiptNo\": 5, \"intRecptNo\": 5, \"billingDate\": \"2026-12-11T00:00:00Z\", \"description\": \"Initial IPD Admission Advance\", \"paymentMode\": \"UPI\", \"patientGroupId\": 1}','SYNCED','2026-12-11 23:47:03','2026-12-12 08:41:36'),(14,1,'IPD_DISCHARGED','RCPT-4','SAN26-1001','Mrs. Aishwarya Desai','91-6729-1840-5521','san261001@abdm','DR M M PATIL','19-4821-0001-0004','IPD Final Bill • Receipt #4 • IPD Admission Charge (IPD #1)',500.00,'{\"dcId\": 4, \"netAmount\": 500.00, \"receiptNo\": 4, \"intRecptNo\": 4, \"billingDate\": \"2026-12-11T00:00:00Z\", \"description\": \"IPD Admission Charge (IPD #1)\", \"paymentMode\": \"UPI\", \"patientGroupId\": 1}','SYNCED','2026-12-11 23:47:03','2026-12-12 08:41:36'),(15,1,'DIAGNOSTIC_BILL','RCPT-3','SAN26-1001','Mrs. Aishwarya Desai','91-6729-1840-5521','san261001@abdm','Dr Babugouda Nyamannavar','19-4821-0001-0002','Lab / Investigation • Receipt #3 • Diagnostic Investigation',4700.00,'{\"dcId\": 3, \"netAmount\": 4700.00, \"receiptNo\": 3, \"intRecptNo\": 3, \"billingDate\": \"2026-11-11T00:00:00Z\", \"description\": \"Diagnostic Investigation\", \"paymentMode\": \"CASH\", \"patientGroupId\": 1}','SYNCED','2026-11-11 19:42:18','2026-12-12 08:41:36'),(16,1,'DIAGNOSTIC_BILL','RCPT-2','SAN26-1001','Mrs. Aishwarya Desai','91-6729-1840-5521','san261001@abdm','Dr Siddu Sonnad','19-4821-0001-0016','Lab / Investigation • Receipt #2 • Diagnostic Investigation',5200.00,'{\"dcId\": 3, \"netAmount\": 5200.00, \"receiptNo\": 2, \"intRecptNo\": 2, \"billingDate\": \"2026-11-11T00:00:00Z\", \"description\": \"Diagnostic Investigation\", \"paymentMode\": \"SPLIT (CASH+UPI)\", \"patientGroupId\": 1}','SYNCED','2026-11-11 18:53:17','2026-12-12 08:41:36'),(17,1,'OPD_CONSULTATION','RCPT-1','SAN26-1001','Mrs. Aishwarya Desai','91-6729-1840-5521','san261001@abdm','Dr Siddu Sonnad','19-4821-0001-0016','OPD Consultation • Receipt #1 • OPD Consultation',250.00,'{\"dcId\": 1, \"netAmount\": 250.00, \"receiptNo\": 1, \"intRecptNo\": 1, \"billingDate\": \"2026-11-11T00:00:00Z\", \"description\": \"OPD Consultation\", \"paymentMode\": \"UPI\", \"patientGroupId\": 1}','SYNCED','2026-11-11 18:52:18','2026-12-12 08:41:36'),(32,1,'OPD_CONSULTATION','RCPT-16','SAN26-1006','Mr. Siddharth Kulkarni','91-3253-9587-1377','mrsiddharthk9927@abdm','Dr Meenakshi Sonnad','19-4821-0001-0006','OPD Consultation • Receipt #5 • First Consultation - Dr Meenakshi Sonnad',150.00,'{\"dcId\": 1, \"netAmount\": 150, \"receiptNo\": 5, \"intRecptNo\": 16, \"billingDate\": \"2026-12-12T17:46:24Z\", \"description\": \"First Consultation - Dr Meenakshi Sonnad\", \"grossAmount\": 150, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','SYNCED','2026-12-12 11:46:24','2026-12-12 12:21:35'),(33,1,'DIAGNOSTIC_BILL','RCPT-17','SAN26-1006','Mr. Siddharth Kulkarni','91-3253-9587-1377','mrsiddharthk9927@abdm','Dr Meenakshi Sonnad','19-4821-0001-0006','Lab / Investigation • Receipt #1 • CT SCAN BRAIN P',1500.00,'{\"dcId\": 3, \"netAmount\": 1500, \"receiptNo\": 1, \"intRecptNo\": 17, \"billingDate\": \"2026-12-12T17:47:12Z\", \"description\": \"CT SCAN BRAIN P\", \"grossAmount\": 1500, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','SYNCED','2026-12-12 11:47:12','2026-12-12 12:21:35'),(34,1,'DIAGNOSTIC_BILL','RCPT-18','SAN26-1006','Mr. Siddharth Kulkarni','91-3253-9587-1377','mrsiddharthk9927@abdm','Dr Meenakshi Sonnad','19-4821-0001-0006','Lab / Investigation • Receipt #2 • CT SCAN BRAIN P',1500.00,'{\"dcId\": 3, \"netAmount\": 1500, \"receiptNo\": 2, \"intRecptNo\": 18, \"billingDate\": \"2026-12-12T17:47:45Z\", \"description\": \"CT SCAN BRAIN P\", \"grossAmount\": 1500, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','SYNCED','2026-12-12 11:47:45','2026-12-12 12:21:35'),(35,1,'OPD_CONSULTATION','RCPT-19','SAN26-1001','Mrs. Aishwarya Desai','91-6729-1840-5521','san261001@abdm','Dr NITHIN TIKARE','19-4821-0001-0008','OPD Consultation • Receipt #6 • First Consultation - Dr NITHIN TIKARE',200.00,'{\"dcId\": 1, \"netAmount\": 200, \"receiptNo\": 6, \"intRecptNo\": 19, \"billingDate\": \"2026-12-12T17:49:06Z\", \"description\": \"First Consultation - Dr NITHIN TIKARE\", \"grossAmount\": 200, \"paymentMode\": \"UPI\", \"discountAmount\": 0, \"patientGroupId\": 1}','SYNCED','2026-12-12 11:49:06','2026-12-12 12:21:35'),(36,1,'OPD_CONSULTATION','RCPT-20','SAN26-1006','Mr. Siddharth Kulkarni','91-3253-9587-1377','mrsiddharthk9927@abdm','Dr NITHIN TIKARE','19-4821-0001-0008','OPD Consultation • Receipt #7 • First Consultation - Dr NITHIN TIKARE',200.00,'{\"dcId\": 1, \"netAmount\": 200, \"receiptNo\": 7, \"intRecptNo\": 20, \"billingDate\": \"2026-12-12T17:55:15Z\", \"description\": \"First Consultation - Dr NITHIN TIKARE\", \"grossAmount\": 200, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','SYNCED','2026-12-12 11:55:15','2026-12-12 12:21:35'),(37,1,'OPD_CONSULTATION','RCPT-21','SAN26-1008','Mrs. Aishwarya Desai','91-0369-3678-3298','rameshpatil7741@abdm','DR M M PATIL','19-4821-0001-0004','OPD Consultation • Receipt #8 • First Consultation - DR M M PATIL',200.00,'{\"dcId\": 1, \"netAmount\": 200, \"receiptNo\": 8, \"intRecptNo\": 21, \"billingDate\": \"2026-12-12T18:23:50Z\", \"description\": \"First Consultation - DR M M PATIL\", \"grossAmount\": 200, \"paymentMode\": \"SPLIT (CASH+UPI)\", \"discountAmount\": 0, \"patientGroupId\": 1}','SYNCED','2026-12-12 12:23:50','2026-12-12 12:31:43'),(38,1,'DIAGNOSTIC_BILL','RCPT-22','SAN26-1008','Mrs. Aishwarya Desai','91-0369-3678-3298','rameshpatil7741@abdm','Hospital Acc','19-4821-0001-0001','Lab / Investigation • Receipt #3 • Hb, CBC',500.00,'{\"dcId\": 3, \"netAmount\": 500, \"receiptNo\": 3, \"intRecptNo\": 22, \"billingDate\": \"2026-12-12T18:24:19Z\", \"description\": \"Hb, CBC\", \"grossAmount\": 520, \"paymentMode\": \"CREDIT\", \"discountAmount\": 20, \"patientGroupId\": 1}','SYNCED','2026-12-12 12:24:19','2026-12-12 12:31:43'),(39,1,'INVOICE_ISSUED','RCPT-23','SAN26-1008','Mrs. Aishwarya Desai','91-0369-3678-3298','rameshpatil7741@abdm','Hospital Acc','19-4821-0001-0001','Hospital Bill • Receipt #1 • Dressing Charge Major',100.00,'{\"dcId\": 2, \"netAmount\": 100, \"receiptNo\": 1, \"intRecptNo\": 23, \"billingDate\": \"2026-12-12T18:24:46Z\", \"description\": \"Dressing Charge Major\", \"grossAmount\": 100, \"paymentMode\": \"CARD\", \"discountAmount\": 0, \"patientGroupId\": 1}','SYNCED','2026-12-12 12:24:46','2026-12-12 12:31:43'),(40,1,'OPD_CONSULTATION','RCPT-24','SAN26-1009','Mr. Basavaraj Angadi','91-4463-1354-8231','mrbasavaraja9927@abdm','DR M M PATIL','19-4821-0001-0004','OPD Consultation • Receipt #9 • First Consultation - DR M M PATIL',200.00,'{\"dcId\": 1, \"netAmount\": 200, \"receiptNo\": 9, \"intRecptNo\": 24, \"billingDate\": \"2026-12-12T18:54:13Z\", \"description\": \"First Consultation - DR M M PATIL\", \"grossAmount\": 200, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','PENDING','2026-12-12 12:54:13',NULL),(41,1,'DIAGNOSTIC_BILL','RCPT-25','SAN26-1009','Mr. Basavaraj Angadi','91-4463-1354-8231','mrbasavaraja9927@abdm','Hospital Acc','19-4821-0001-0001','Lab / Investigation • Receipt #3 • CT SCAN BRAIN P MLC',1700.00,'{\"dcId\": 3, \"netAmount\": 1700, \"receiptNo\": 3, \"intRecptNo\": 25, \"billingDate\": \"2026-12-12T18:54:40Z\", \"description\": \"CT SCAN BRAIN P MLC\", \"grossAmount\": 1700, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','PENDING','2026-12-12 12:54:40',NULL),(42,1,'OPD_CONSULTATION','RCPT-26','SAN26-1012','Mr. Raghavendra Deshpande','91-3839-9468-4620','raghavendrad1001@abdm','Dr Babugouda Nyamannavar','19-4821-0001-0002','OPD Consultation • Receipt #10 • First Consultation - Dr Babugouda Nyamannavar',350.00,'{\"dcId\": 1, \"netAmount\": 350, \"receiptNo\": 10, \"intRecptNo\": 26, \"billingDate\": \"2026-12-13T04:03:17Z\", \"description\": \"First Consultation - Dr Babugouda Nyamannavar\", \"grossAmount\": 350, \"paymentMode\": \"UPI\", \"discountAmount\": 0, \"patientGroupId\": 1}','PENDING','2026-12-12 22:03:17',NULL),(43,1,'INVOICE_ISSUED','RCPT-27','SAN26-1012','Mr. Raghavendra Deshpande','91-3839-9468-4620','raghavendrad1001@abdm','Hospital Acc','19-4821-0001-0001','Hospital Bill • Receipt #2 • Dressing Charge Major, Dressing Charge Minor',150.00,'{\"dcId\": 2, \"netAmount\": 150, \"receiptNo\": 2, \"intRecptNo\": 27, \"billingDate\": \"2026-12-13T04:03:40Z\", \"description\": \"Dressing Charge Major, Dressing Charge Minor\", \"grossAmount\": 150, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','PENDING','2026-12-12 22:03:40',NULL),(44,1,'DIAGNOSTIC_BILL','RCPT-28','SAN26-1012','Mr. Raghavendra Deshpande','91-3839-9468-4620','raghavendrad1001@abdm','Hospital Acc','19-4821-0001-0001','Lab / Investigation • Receipt #4 • CT SCAN BRAIN P, CT SCAN BRAIN (P+C)',3450.00,'{\"dcId\": 3, \"netAmount\": 3450, \"receiptNo\": 4, \"intRecptNo\": 28, \"billingDate\": \"2026-12-13T04:04:18Z\", \"description\": \"CT SCAN BRAIN P, CT SCAN BRAIN (P+C)\", \"grossAmount\": 3500, \"paymentMode\": \"CARD\", \"discountAmount\": 50, \"patientGroupId\": 1}','PENDING','2026-12-12 22:04:18',NULL),(45,1,'IPD_DISCHARGED','RCPT-29','SAN26-1012','Mr. Raghavendra Deshpande','91-3839-9468-4620','raghavendrad1001@abdm','Dr Babugouda Nyamannavar','19-4821-0001-0002','Hospital Bill • Receipt #1 • Rgistration fees',500.00,'{\"dcId\": 4, \"netAmount\": 500, \"receiptNo\": 1, \"intRecptNo\": 29, \"billingDate\": \"2026-12-13T04:05:55Z\", \"description\": \"Rgistration fees\", \"grossAmount\": 500, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','PENDING','2026-12-12 22:05:55',NULL),(46,1,'INVOICE_ISSUED','RCPT-30','SAN26-1012','Mr. Raghavendra Deshpande','91-3839-9468-4620','raghavendrad1001@abdm','Dr Babugouda Nyamannavar','19-4821-0001-0002','Hospital Bill • Receipt #1 • IPD Advance Deposit (IPD #3)',3000.00,'{\"dcId\": 5, \"netAmount\": 3000, \"receiptNo\": 1, \"intRecptNo\": 30, \"billingDate\": \"2026-12-13T04:05:55Z\", \"description\": \"IPD Advance Deposit (IPD #3)\", \"grossAmount\": 3000, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','PENDING','2026-12-12 22:05:55',NULL),(47,1,'INVOICE_ISSUED','RCPT-31','SAN26-1012','Mr. Raghavendra Deshpande','91-3839-9468-4620','raghavendrad1001@abdm','Dr Babugouda Nyamannavar','19-4821-0001-0002','Hospital Bill • Receipt #2 • IPD Advance Deposit (IPD #3)',2000.00,'{\"dcId\": 5, \"netAmount\": 2000, \"receiptNo\": 2, \"intRecptNo\": 31, \"billingDate\": \"2026-12-13T04:06:12Z\", \"description\": \"IPD Advance Deposit (IPD #3)\", \"grossAmount\": 2000, \"paymentMode\": \"UPI\", \"discountAmount\": 0, \"patientGroupId\": 1}','PENDING','2026-12-12 22:06:12',NULL),(48,1,'IPD_DISCHARGED','RCPT-32','SAN26-1012','Mr. Raghavendra Deshpande','91-3839-9468-4620','raghavendrad1001@abdm','Dr Babugouda Nyamannavar','19-4821-0001-0002','Hospital Bill • Receipt #2 • Room Rent — General Ward (GW-01: 12-Dec to 12-Dec), CT SCAN BRAIN P [Credit #2], CBC [Credit #2]',3080.00,'{\"dcId\": 4, \"netAmount\": 3080, \"receiptNo\": 2, \"intRecptNo\": 32, \"billingDate\": \"2026-12-13T04:07:00Z\", \"description\": \"Room Rent — General Ward (GW-01: 12-Dec to 12-Dec), CT SCAN BRAIN P [Credit #2], CBC [Credit #2]\", \"grossAmount\": 3080, \"paymentMode\": \"CASH\", \"discountAmount\": 0, \"patientGroupId\": 1}','PENDING','2026-12-12 22:07:00',NULL);
/*!40000 ALTER TABLE `rt_integration_outbox` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_ipd_detail`
--

DROP TABLE IF EXISTS `rt_ipd_detail`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_ipd_detail` (
  `DetailId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `IPD_Registration_No` int NOT NULL,
  `Room_ID` int NOT NULL,
  `Staff_ID` varchar(20) NOT NULL,
  `DOA` date NOT NULL,
  `TOA` time NOT NULL,
  `DOD` date DEFAULT NULL,
  `TOD` time DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a' COMMENT 'a=Active segment, c=Changed/Transferred, d=Discharged',
  `PrimDiagId` int DEFAULT NULL,
  `PrimDiagText` varchar(255) DEFAULT NULL,
  `SecDiagId` int DEFAULT NULL,
  `SecDiagText` varchar(255) DEFAULT NULL,
  `ReferringDocId` int NOT NULL DEFAULT '1',
  `TransferReason` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`DetailId`),
  KEY `idx_ipd_det_hosp_reg` (`HospitalId`,`IPD_Registration_No`,`Status`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_ipd_detail`
--

LOCK TABLES `rt_ipd_detail` WRITE;
/*!40000 ALTER TABLE `rt_ipd_detail` DISABLE KEYS */;
INSERT INTO `rt_ipd_detail` VALUES (1,1,1,1,'4','2026-12-11','23:47:04','2026-12-11','23:47:04','c',1,'Dengue Fever with Thrombocytopenia',NULL,NULL,2,'Patient requested Private AC Suite'),(2,1,1,5,'4','2026-12-11','23:47:04','2026-12-11','23:47:04','d',1,'Dengue Fever with Thrombocytopenia',1,'Dengue Recovered',2,NULL),(3,1,2,6,'4','2026-12-11','23:47:04',NULL,NULL,'a',4,'Community Acquired Pneumonia (LRTI)',NULL,NULL,3,NULL),(4,1,3,1,'2','2026-12-12','22:05:55','2026-12-12','22:07:01','d',NULL,'Acute Febrile Illness / Observation',NULL,'Acute Febrile Illness / Observation',1,NULL);
/*!40000 ALTER TABLE `rt_ipd_detail` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_ipd_master`
--

DROP TABLE IF EXISTS `rt_ipd_master`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_ipd_master` (
  `HospitalId` bigint NOT NULL,
  `IPD_Registration_No` int NOT NULL,
  `IPD_Patient_No` int NOT NULL DEFAULT '1',
  `PID` varchar(50) NOT NULL,
  `DOA` date NOT NULL,
  `TOA` time NOT NULL,
  `DOD` date DEFAULT NULL,
  `TOD` time DEFAULT NULL,
  `Room_ID` int NOT NULL,
  `Building_ID` int NOT NULL DEFAULT '1',
  `IPD_Status` char(1) NOT NULL DEFAULT 'a' COMMENT 'a=Admitted, d=Discharged',
  `IntRecptNo` int DEFAULT NULL COMMENT 'Final discharge receipt number',
  `AdmissionIntRecptNo` int DEFAULT NULL COMMENT 'Initial admission receipt number',
  `DischargeID` int DEFAULT NULL,
  `DischargeNotes` text,
  `CreateUserID` varchar(60) DEFAULT NULL,
  `CreateDate` date NOT NULL DEFAULT (curdate()),
  `CreateTime` time NOT NULL DEFAULT (curtime()),
  `UpdateUserID` varchar(60) DEFAULT NULL,
  `UpdateDate` date DEFAULT NULL,
  `UpdateTime` time DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`IPD_Registration_No`),
  KEY `idx_ipd_hosp_status` (`HospitalId`,`IPD_Status`),
  KEY `idx_ipd_hosp_pid` (`HospitalId`,`PID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_ipd_master`
--

LOCK TABLES `rt_ipd_master` WRITE;
/*!40000 ALTER TABLE `rt_ipd_master` DISABLE KEYS */;
INSERT INTO `rt_ipd_master` VALUES (1,1,1,'SAN26-1001','2026-12-11','23:47:04','2026-12-11','23:47:04',5,1,'d',7,4,1,'Afebrile, platelet count normalized. Discharged in stable condition.','priya.desk01','2026-12-11','23:47:03','priya.desk01','2026-12-11','23:47:04'),(1,2,2,'SAN-BJP-85634','2026-12-11','23:47:04',NULL,NULL,6,1,'a',NULL,8,NULL,NULL,'priya.desk01','2026-12-11','23:47:04',NULL,NULL,NULL),(1,3,1,'SAN26-1012','2026-12-12','22:05:55','2026-12-12','22:07:01',1,1,'d',32,29,1,'Afebrile, vitals stable; follow-up in 5 days.','dhanush.admin','2026-12-12','22:05:54','dhanush.admin','2026-12-12','22:07:00');
/*!40000 ALTER TABLE `rt_ipd_master` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_ipd_registration_no`
--

DROP TABLE IF EXISTS `rt_ipd_registration_no`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_ipd_registration_no` (
  `HospitalId` bigint NOT NULL,
  `ScopeId` int NOT NULL COMMENT '0 = Global IPD_Registration_No, >0 = Building_ID IPD_Patient_No',
  `LastNumber` int NOT NULL DEFAULT '0',
  PRIMARY KEY (`HospitalId`,`ScopeId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_ipd_registration_no`
--

LOCK TABLES `rt_ipd_registration_no` WRITE;
/*!40000 ALTER TABLE `rt_ipd_registration_no` DISABLE KEYS */;
INSERT INTO `rt_ipd_registration_no` VALUES (1,0,3),(1,1,1);
/*!40000 ALTER TABLE `rt_ipd_registration_no` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_job_category`
--

DROP TABLE IF EXISTS `rt_job_category`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_job_category` (
  `HospitalId` bigint NOT NULL,
  `category_ID` int NOT NULL DEFAULT '0',
  `Category_Name` varchar(100) NOT NULL DEFAULT '',
  `Category_Description` text,
  `Create_User_ID` varchar(50) NOT NULL DEFAULT '',
  `Create_Dt_Tm` datetime DEFAULT NULL,
  `Update_User_ID` varchar(50) NOT NULL DEFAULT '',
  `Update_Dt_Tm` datetime DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`category_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_job_category`
--

LOCK TABLES `rt_job_category` WRITE;
/*!40000 ALTER TABLE `rt_job_category` DISABLE KEYS */;
INSERT INTO `rt_job_category` VALUES (1,1,'Internal Doctor','He is the one who owns the Hospital or related with the internal operation of the hospital.','chetan','2003-08-04 09:56:01','admin','2013-03-08 13:19:26'),(1,2,'Aneasthesist','He is visiting faculty member.','chetan','2003-08-04 09:56:21','Yogesh','2003-08-25 22:45:51'),(1,3,'Pathologists','He is visiting faculty member.','chetan','2003-08-04 09:56:48','chetan','2003-08-04 09:56:48'),(1,4,'Administrator','Takes care of over all operation of the hospital.','chetan','2003-08-04 10:00:28','chetan','2003-08-04 10:00:28'),(1,5,'Supritendent','One who maintains the complete security information.','chetan','2003-08-04 10:00:54','rakya','2003-11-27 10:34:10'),(1,6,'Head Clerk','One who manages the accounting information.','Yogesh','2003-08-20 11:57:57','Yogesh','2003-08-20 11:57:57'),(1,7,'Cashier','One who collects/pays the cash.','Yogesh','2003-08-20 11:58:40','Yogesh','2003-08-20 13:10:00'),(1,12,'Nursing Orderly',' ','Yogesh','2003-08-20 12:01:52','Yogesh','2003-08-20 12:01:52'),(1,13,'ANM',' ','Yogesh','2003-08-20 12:02:16','Yogesh','2003-08-20 12:02:16'),(1,14,'Sweeper','Cleans the floor, Beds, Walls.','Yogesh','2003-08-20 12:02:42','chetan','2003-08-26 13:56:24'),(1,15,'Junior Clerk','Assitant for head clerk.','Yogesh','2003-08-20 12:03:16','Yogesh','2003-08-20 12:03:16'),(1,16,'Lab Assitant','One who maintains the laboratory materials.','Yogesh','2003-08-20 12:04:03','Yogesh','2003-08-20 12:04:03'),(1,17,'External Doctor','He is a visiting doctor from outside. He himself does not belong to this hospital.','Yogesh','2003-08-21 15:54:34','Yogesh','2003-08-21 15:54:34'),(1,18,'OT Assitant','','admin','2006-02-23 20:12:00','admin','2006-02-23 20:12:00'),(1,19,'Staff Nurse','Includes both Male and Female','admin','2011-09-04 15:24:26','admin','2019-01-22 17:54:19'),(1,20,'WardBoy/Ayas','Includes both wardboys and Ayas','admin','2011-09-04 15:25:01','admin','2011-09-04 15:25:01'),(1,21,'Pharmacists','Pharmacist','admin','2011-09-04 15:25:17','admin','2011-09-04 15:25:17'),(1,22,'Group D','Group D Employees','admin','2011-09-04 15:25:34','admin','2011-09-04 15:25:34'),(1,23,'Senior Intensivist','ICU Head','Admin','2026-12-12 00:45:56','Admin','2026-12-12 00:45:56'),(1,24,'Senior Intensivist','ICU Head','Admin','2026-12-12 00:46:31','Admin','2026-12-12 00:46:31'),(1,25,'Senior Intensivist','ICU Head','Admin','2026-12-12 00:46:59','Admin','2026-12-12 00:46:59'),(2,1,'Internal Doctor','Full-time Hospital Consultant','admin','2026-12-12 00:31:40','admin','2026-12-12 00:31:40'),(2,2,'Visiting Specialist','Visiting / On-call Consultant','admin','2026-12-12 00:31:40','admin','2026-12-12 00:31:40'),(2,3,'Pathologist / Radiologist','Diagnostic Specialist','admin','2026-12-12 00:31:40','admin','2026-12-12 00:31:40'),(2,4,'Billing & Front Desk','Reception & Cashier Staff','admin','2026-12-12 00:31:40','admin','2026-12-12 00:31:40'),(3,1,'Internal Doctor','Resident Physician','admin','2026-12-12 00:31:40','admin','2026-12-12 00:31:40'),(3,2,'Nursing & Reception','Clinic Support Staff','admin','2026-12-12 00:31:40','admin','2026-12-12 00:31:40');
/*!40000 ALTER TABLE `rt_job_category` ENABLE KEYS */;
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
-- Table structure for table `rt_opd_case_register`
--

DROP TABLE IF EXISTS `rt_opd_case_register`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_opd_case_register` (
  `HospitalId` bigint NOT NULL,
  `IntRecptNo` int NOT NULL,
  `PR_ID` int NOT NULL,
  `PID` varchar(50) NOT NULL,
  `Staff_ID` varchar(20) NOT NULL,
  `OpdCaseNo` varchar(40) NOT NULL,
  `IsReusedFollowUp` tinyint(1) NOT NULL DEFAULT '0',
  `CaseDate` date NOT NULL DEFAULT (curdate()),
  PRIMARY KEY (`HospitalId`,`IntRecptNo`),
  KEY `idx_opd_case_pid` (`HospitalId`,`PID`,`Staff_ID`,`CaseDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_opd_case_register`
--

LOCK TABLES `rt_opd_case_register` WRITE;
/*!40000 ALTER TABLE `rt_opd_case_register` DISABLE KEYS */;
INSERT INTO `rt_opd_case_register` VALUES (1,10,1,'SAN26-1002','4','OPD-0001',0,'2026-12-12'),(1,11,1,'SAN26-1002','4','OPD-0001',1,'2026-12-12'),(1,13,1,'SAN26-1003','4','OPD-0002',0,'2026-12-12'),(1,14,1,'SAN26-1003','4','OPD-0002',1,'2026-12-12'),(1,16,1,'SAN26-1006','6','OPD-0003',0,'2026-12-12'),(1,19,1,'SAN26-1001','8','OPD-0004',0,'2026-12-12'),(1,20,1,'SAN26-1006','8','OPD-0005',0,'2026-12-12'),(1,21,1,'SAN26-1008','4','OPD-0006',0,'2026-12-12'),(1,24,1,'SAN26-1009','4','OPD-0007',0,'2026-12-12'),(1,26,1,'SAN26-1012','2','OPD-0008',0,'2026-12-12'),(2,1,1,'DHA-101','D101','DOPD-0001',0,'2026-12-12'),(2,2,1,'DHA-101','D101','DOPD-0001',1,'2026-12-12'),(3,1,1,'ARO-0002','1','AOPD-0001',0,'2026-12-12'),(3,2,1,'ARO-0002','1','AOPD-0001',1,'2026-12-12');
/*!40000 ALTER TABLE `rt_opd_case_register` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_opd_register`
--

DROP TABLE IF EXISTS `rt_opd_register`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_opd_register` (
  `HospitalId` bigint NOT NULL,
  `PR_ID` int NOT NULL,
  `Name` varchar(120) NOT NULL,
  `PrefixCode` varchar(20) NOT NULL DEFAULT 'OPD',
  `Description` varchar(255) DEFAULT NULL,
  `ResetPolicy` varchar(20) NOT NULL DEFAULT 'YEARLY' COMMENT 'NEVER, MONTHLY, YEARLY',
  `LastCaseNumber` int NOT NULL DEFAULT '0',
  `LastResetDate` date DEFAULT NULL,
  `Status` varchar(15) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`HospitalId`,`PR_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_opd_register`
--

LOCK TABLES `rt_opd_register` WRITE;
/*!40000 ALTER TABLE `rt_opd_register` DISABLE KEYS */;
INSERT INTO `rt_opd_register` VALUES (1,1,'General & Specialty OPD Register','OPD','Annual Outpatient Consultation Case Register','YEARLY',8,'2026-12-12','Active'),(1,2,'Paediatric & NICU OPD Register','PAED','Dedicated Mother & Child Outpatient Register','MONTHLY',0,'2026-12-12','Active'),(2,1,'Dhanush Main OPD Register','DOPD','Dhanush Annual Outpatient Register','YEARLY',1,'2026-12-12','Active'),(3,1,'Arogya Daily OPD Register','AOPD','Primary Care Outpatient Register','MONTHLY',1,'2026-12-12','Active');
/*!40000 ALTER TABLE `rt_opd_register` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_opd_register_department`
--

DROP TABLE IF EXISTS `rt_opd_register_department`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_opd_register_department` (
  `HospitalId` bigint NOT NULL,
  `DC_ID` int NOT NULL DEFAULT '1',
  `Department_ID` int NOT NULL,
  `PR_ID` int NOT NULL,
  PRIMARY KEY (`HospitalId`,`DC_ID`,`Department_ID`),
  KEY `idx_opd_reg_pr` (`HospitalId`,`PR_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_opd_register_department`
--

LOCK TABLES `rt_opd_register_department` WRITE;
/*!40000 ALTER TABLE `rt_opd_register_department` DISABLE KEYS */;
INSERT INTO `rt_opd_register_department` VALUES (1,1,1,1),(1,1,2,1),(1,1,3,1),(1,1,4,1),(1,1,5,1),(1,1,6,1),(1,1,7,1),(1,1,8,1),(1,1,9,1),(1,1,10,1),(1,1,11,1),(1,1,12,1),(1,1,13,1),(1,1,14,1),(1,1,15,1),(1,1,16,1),(1,1,17,1),(1,1,18,1),(1,1,19,1),(1,1,20,1),(1,1,21,1),(1,1,22,1),(1,1,23,1),(2,1,1,1),(2,1,101,1),(2,1,102,1),(2,1,103,1),(2,1,104,1),(2,1,105,1),(3,1,1,1),(3,1,2,1);
/*!40000 ALTER TABLE `rt_opd_register_department` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_patient_audit_log`
--

DROP TABLE IF EXISTS `rt_patient_audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_patient_audit_log` (
  `AuditId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `HospitalPID` varchar(50) NOT NULL,
  `FieldChanged` varchar(80) NOT NULL,
  `OldValue` varchar(255) DEFAULT NULL,
  `NewValue` varchar(255) DEFAULT NULL,
  `UpdatedBy` varchar(50) NOT NULL DEFAULT 'Reception',
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`AuditId`),
  KEY `idx_pat_audit_hosp` (`HospitalId`,`UpdatedAt`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_patient_audit_log`
--

LOCK TABLES `rt_patient_audit_log` WRITE;
/*!40000 ALTER TABLE `rt_patient_audit_log` DISABLE KEYS */;
INSERT INTO `rt_patient_audit_log` VALUES (1,1,'SAN26-1008','City','Vijayapur Edited','Vijayapur','admin','2026-12-12 12:40:54'),(2,1,'SAN26-1010','ABDM M2 Share Consent','OPTED_IN','OPTED_OUT','admin','2026-12-12 16:03:53'),(3,1,'SAN26-1010','ABDM M2 Share Consent','OPTED_OUT','OPTED_IN','admin','2026-12-12 16:03:53'),(4,1,'SAN26-1010','ABDM M2 Share Consent','OPTED_IN','OPTED_OUT','admin','2026-12-12 16:04:36'),(5,1,'SAN26-1010','ABDM M2 Share Consent','OPTED_OUT','OPTED_IN','admin','2026-12-12 16:04:36'),(6,1,'SAN26-1011','ABDM M2 Share Consent','OPTED_IN','OPTED_OUT','admin','2026-12-12 16:06:42'),(7,1,'SAN26-1011','ABDM M2 Share Consent','OPTED_OUT','OPTED_IN','admin','2026-12-12 16:06:43');
/*!40000 ALTER TABLE `rt_patient_audit_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_patient_balance`
--

DROP TABLE IF EXISTS `rt_patient_balance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_patient_balance` (
  `BalanceId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `PID` varchar(50) NOT NULL,
  `BalanceDate` date NOT NULL DEFAULT (curdate()),
  `Amount` decimal(12,2) NOT NULL DEFAULT '0.00',
  `Description` varchar(255) DEFAULT NULL,
  `DC_ID` int NOT NULL DEFAULT '4',
  `Department_ID` int NOT NULL DEFAULT '1',
  `Account_ID` int NOT NULL DEFAULT '1',
  `Status` char(1) NOT NULL DEFAULT 'n' COMMENT 'n=Unpaid, p=Paid',
  `SettledIntRecptNo` int DEFAULT NULL,
  `InsertUserId` varchar(50) DEFAULT NULL,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`BalanceId`),
  KEY `idx_pat_bal` (`HospitalId`,`PID`,`Status`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_patient_balance`
--

LOCK TABLES `rt_patient_balance` WRITE;
/*!40000 ALTER TABLE `rt_patient_balance` DISABLE KEYS */;
INSERT INTO `rt_patient_balance` VALUES (1,1,'SAN26-1002','2026-12-12',350.00,'Pharmacy carry-forward balance',4,1,1,'n',NULL,'admin','2026-12-12 00:46:31'),(2,1,'SAN26-1003','2026-12-12',350.00,'Pharmacy carry-forward balance',4,1,1,'n',NULL,'admin','2026-12-12 00:46:59');
/*!40000 ALTER TABLE `rt_patient_balance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_patient_group`
--

DROP TABLE IF EXISTS `rt_patient_group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_patient_group` (
  `HospitalId` bigint NOT NULL,
  `GroupID` int NOT NULL,
  `GroupName` varchar(100) NOT NULL,
  `SchemeType` varchar(30) NOT NULL DEFAULT 'SELF' COMMENT 'SELF, GOVT_SCHEME, TPA_INSURANCE, CORPORATE, PRIVILEGE',
  `DefaultDiscountPercent` decimal(5,2) NOT NULL DEFAULT '0.00',
  `AllowsCreditBilling` tinyint(1) NOT NULL DEFAULT '0',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `SchemeCode` varchar(30) NOT NULL DEFAULT 'SELF',
  PRIMARY KEY (`HospitalId`,`GroupID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_patient_group`
--

LOCK TABLES `rt_patient_group` WRITE;
/*!40000 ALTER TABLE `rt_patient_group` DISABLE KEYS */;
INSERT INTO `rt_patient_group` VALUES (1,1,'General (Self Pay)','SELF',0.00,0,'a','SELF'),(1,2,'Ayushman Bharat (AB-PMJAY)','GOVT_SCHEME',0.00,1,'a','AB_PMJAY'),(1,3,'Yashashwini Co-op Scheme','GOVT_SCHEME',15.00,1,'a','YASHASHWINI'),(1,4,'Vajpayee Arogyashree','GOVT_SCHEME',0.00,1,'a','VAJPAYEE'),(1,5,'Star Health & Allied TPA','TPA_INSURANCE',0.00,1,'a','TPA_INSURANCE'),(1,6,'Vidal Health TPA','TPA_INSURANCE',0.00,1,'a','TPA_INSURANCE'),(1,7,'Senior Citizen (10% Care)','PRIVILEGE',10.00,0,'a','PRIVILEGE'),(1,8,'Hospital Staff / Family','PRIVILEGE',25.00,0,'a','PRIVILEGE'),(2,1,'General (Self Pay)','SELF',0.00,0,'a','SELF'),(2,2,'Ayushman Bharat (AB-PMJAY)','GOVT_SCHEME',0.00,1,'a','AB_PMJAY'),(2,3,'Star Health Insurance TPA','TPA_INSURANCE',0.00,1,'a','TPA_INSURANCE'),(2,4,'Senior Citizen Privilege (10%)','PRIVILEGE',10.00,0,'a','PRIVILEGE'),(3,1,'General (Self Pay)','SELF',0.00,0,'a','SELF'),(3,2,'Senior Citizen Care','PRIVILEGE',10.00,0,'a','PRIVILEGE');
/*!40000 ALTER TABLE `rt_patient_group` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_patient_occupation`
--

DROP TABLE IF EXISTS `rt_patient_occupation`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_patient_occupation` (
  `HospitalId` bigint NOT NULL,
  `OccupationId` int NOT NULL,
  `OccupationName` varchar(120) NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`OccupationId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_patient_occupation`
--

LOCK TABLES `rt_patient_occupation` WRITE;
/*!40000 ALTER TABLE `rt_patient_occupation` DISABLE KEYS */;
INSERT INTO `rt_patient_occupation` VALUES (1,1,'Agriculture / Farmer','Rural farming sector','a'),(1,2,'Government Employee','State / Central Govt staff','a'),(1,3,'Private Sector / IT','Salaried private employee','a'),(1,4,'Business / Self-Employed','Trade & commerce','a'),(1,5,'Student','School / College student','a'),(1,6,'Homemaker','Household management','a'),(1,7,'Retired / Senior Citizen','Pensioner / Senior','a'),(1,8,'Defence / Armed Forces','Ex-servicemen & Active','a'),(1,9,'Defence / Armed Forces','Ex-servicemen & Active','a'),(1,10,'Defence / Armed Forces','Ex-servicemen & Active','a'),(2,1,'Agriculture / Farmer','Farming sector','a'),(2,2,'Government Employee','Govt sector','a'),(2,3,'Private / Corporate','Private sector','a'),(2,4,'Student','Student','a'),(3,1,'Private / IT Employee','Urban salaried','a'),(3,2,'Business / Self-Employed','Self-employed','a'),(3,3,'Senior Citizen / Retired','Senior citizen','a');
/*!40000 ALTER TABLE `rt_patient_occupation` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_patient_registration_ext`
--

DROP TABLE IF EXISTS `rt_patient_registration_ext`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_patient_registration_ext` (
  `HospitalId` bigint NOT NULL,
  `HospitalPID` varchar(50) NOT NULL,
  `PatientGuid` varchar(36) NOT NULL,
  `TitlePrefix` varchar(15) NOT NULL DEFAULT 'Mr.',
  `IsNewbornBabyOf` tinyint(1) NOT NULL DEFAULT '0',
  `GuardianOrMotherName` varchar(100) DEFAULT NULL,
  `GuardianRelation` varchar(40) DEFAULT NULL,
  `AbhaNumber` varchar(25) DEFAULT NULL COMMENT '14-digit Ayushman Bharat Health Account',
  `AadhaarLast4` char(4) DEFAULT NULL,
  `BloodGroup` varchar(10) DEFAULT NULL,
  `Occupation` varchar(80) DEFAULT NULL,
  `PatientGroupId` int NOT NULL DEFAULT '1',
  `PatientSubGroupId` int NOT NULL DEFAULT '1',
  `SchemeCardNumber` varchar(60) DEFAULT NULL,
  `AgeYears` int NOT NULL DEFAULT '0',
  `AgeMonths` int NOT NULL DEFAULT '0',
  `AgeDays` int NOT NULL DEFAULT '0',
  `AgeHours` int NOT NULL DEFAULT '0',
  `HeightCm` decimal(5,1) DEFAULT NULL,
  `WeightKg` decimal(5,2) DEFAULT NULL,
  `HeadCircumferenceCm` decimal(5,1) DEFAULT NULL,
  `EmergencyContact` varchar(32) DEFAULT NULL,
  `CreatedBy` varchar(50) DEFAULT NULL,
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `AbhaAddress` varchar(100) DEFAULT NULL,
  `AbhaVerificationStatus` varchar(20) NOT NULL DEFAULT 'NONE',
  `AbhaLinkedAt` datetime DEFAULT NULL,
  `AbdmShareConsentOptIn` tinyint(1) NOT NULL DEFAULT '1',
  `AbdmConsentUpdatedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`HospitalPID`),
  KEY `idx_patient_guid` (`PatientGuid`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_patient_registration_ext`
--

LOCK TABLES `rt_patient_registration_ext` WRITE;
/*!40000 ALTER TABLE `rt_patient_registration_ext` DISABLE KEYS */;
INSERT INTO `rt_patient_registration_ext` VALUES (1,'SAN26-1001','405b0b3f-e835-4418-a894-017b34457237','Mrs.',0,'','Spouse','91-6729-1840-5521','8421','O+','Private Service',1,1,'',29,0,0,0,NULL,NULL,NULL,'9880456123','FrontDesk-01','2026-11-11 18:52:00','2026-12-12 08:28:40','san261001@abdm','VERIFIED','2026-12-12 08:28:40',1,NULL),(1,'SAN26-1002','0f1af234-3fa8-4313-899d-f6980d271c70','Mr.',0,NULL,NULL,NULL,NULL,NULL,NULL,1,1,NULL,36,0,0,0,NULL,NULL,NULL,'9845001122','qa.script','2026-12-12 00:46:30','2026-12-12 00:46:30',NULL,'NONE',NULL,1,NULL),(1,'SAN26-1003','a189edc9-ee57-4a43-8584-ab2f18d978b9','Mr.',0,NULL,NULL,'91-1594-5626-6418',NULL,NULL,NULL,1,1,'PMJAY-KA-2026-9927',36,0,0,0,NULL,NULL,NULL,'9845001122','qa.script','2026-12-12 00:46:59','2026-12-12 08:41:35','mrsplittestv9927@abdm','VERIFIED','2026-12-12 08:41:35',1,NULL),(1,'SAN26-1004','8ccd4b1e-4155-4825-a020-18d004764d0a','Mr.',0,NULL,NULL,'91-3253-9587-1377',NULL,NULL,NULL,1,1,'PMJAY-KA-2026-9927',35,0,0,0,NULL,NULL,NULL,'9845778899','ABDM_SCAN_SHARE','2026-12-12 08:41:36','2026-12-12 09:25:19','mrsiddharthk9927@abdm','VERIFIED','2026-12-12 09:25:19',1,NULL),(1,'SAN26-1005','68b4c2e4-eda1-4e46-904e-751fef785f79','Mr.',0,NULL,NULL,'91-3253-9587-1377',NULL,NULL,NULL,1,1,'PMJAY-KA-2026-9927',35,0,0,0,NULL,NULL,NULL,'9845778899','ABDM_SCAN_SHARE','2026-12-12 09:25:19','2026-12-12 09:26:33','mrsiddharthk9927@abdm','VERIFIED','2026-12-12 09:26:33',1,NULL),(1,'SAN26-1006','9b33b066-d0e1-472b-bd95-6f8989ad1176','Mr.',0,NULL,NULL,'91-3253-9587-1377',NULL,NULL,NULL,1,1,'PMJAY-KA-2026-9927',35,0,0,0,NULL,NULL,NULL,'9845778899','ABDM_SCAN_SHARE','2026-12-12 09:26:33','2026-12-12 12:21:35','mrsiddharthk9927@abdm','VERIFIED','2026-12-12 12:21:35',1,NULL),(1,'SAN26-1007','2ac7ba8e-ade3-41ea-a73e-f045db8ee3de','Mr.',0,NULL,NULL,'91-9548-7919-3460',NULL,NULL,NULL,1,1,NULL,35,0,0,0,NULL,NULL,NULL,'9845778899','ABDM_SCAN_SHARE','2026-12-12 12:21:35','2026-12-12 12:21:35','siddharthk4@abdm','VERIFIED','2026-12-12 12:21:35',1,NULL),(1,'SAN26-1008','1ddda056-db02-472f-a093-6f91ef06ddd7','Mrs.',0,'','Father','91-0369-3678-3298','','O+','Private Service',1,1,'PMJAY-KA-2026-88412',29,0,0,0,NULL,NULL,NULL,'9880456123','FrontDesk-01','2026-12-12 12:23:10','2026-12-12 12:40:54','rameshpatil7741@abdm','VERIFIED','2026-12-12 12:31:31',1,NULL),(1,'SAN26-1009','b3832333-779c-439d-9486-f5849e03581a','Mr.',0,NULL,NULL,'91-4463-1354-8231',NULL,NULL,NULL,1,1,'PMJAY-KA-2026-9927',42,0,0,0,NULL,NULL,NULL,'9845120412','ABDM_SCAN_SHARE','2026-12-12 12:31:17','2026-12-12 12:39:38','mrbasavaraja9927@abdm','VERIFIED','2026-12-12 12:39:38',1,NULL),(1,'SAN26-1010','d739e12b-019d-427d-9583-3ec42e01bd03','Mr.',0,NULL,NULL,'91-4776-7592-7496',NULL,NULL,NULL,1,1,NULL,35,0,0,0,NULL,NULL,NULL,'9845778899','ABDM_SCAN_SHARE','2026-12-12 12:39:38','2026-12-12 16:04:36','siddharthk6@abdm','VERIFIED','2026-12-12 12:39:39',1,'2026-12-12 16:04:36'),(1,'SAN26-1011','2ce8883e-33d1-474f-a77e-f1da67f68798','Mrs.',0,'','Spouse','91-6119-4800-8920','1234','O+','Private Service',1,1,'',32,0,0,0,NULL,NULL,NULL,'9845112233','admin','2026-12-12 16:06:21','2026-12-12 16:06:43','meenakshipat1234@abdm','VERIFIED','2026-12-12 22:06:22',1,'2026-12-12 16:06:43'),(1,'SAN26-1012','1f9454fd-f825-4558-a06d-d2b1c9f07109','Mr.',0,'','Spouse','91-3839-9468-4620','1001','O+','Private Service',1,1,'',42,0,0,0,NULL,NULL,NULL,'9845210001','admin','2026-12-12 22:02:38','2026-12-12 22:02:38','raghavendrad1001@abdm','VERIFIED','2026-12-13 04:02:38',1,'2026-12-12 22:02:38'),(3,'ARO-0001','21b5d89b-f5ee-11f1-a9fe-4c5f70866658','Mr.',0,NULL,NULL,NULL,NULL,NULL,NULL,1,1,NULL,47,0,0,0,NULL,NULL,NULL,NULL,'arogya.desk','2026-12-11 23:37:34','2026-12-11 23:37:34',NULL,'NONE',NULL,1,NULL),(3,'ARO-0002','21b5d8b7-f5ee-11f1-a9fe-4c5f70866658','Mrs.',0,NULL,NULL,NULL,NULL,NULL,NULL,1,1,NULL,35,0,0,0,NULL,NULL,NULL,NULL,'arogya.desk','2026-12-11 23:37:34','2026-12-11 23:37:34',NULL,'NONE',NULL,1,NULL);
/*!40000 ALTER TABLE `rt_patient_registration_ext` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_patient_subgroup`
--

DROP TABLE IF EXISTS `rt_patient_subgroup`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_patient_subgroup` (
  `HospitalId` bigint NOT NULL,
  `SubGroupID` int NOT NULL,
  `GroupID` int NOT NULL,
  `SubGroupName` varchar(120) NOT NULL,
  `Description` varchar(255) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`SubGroupID`),
  KEY `idx_pat_subgrp` (`HospitalId`,`GroupID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_patient_subgroup`
--

LOCK TABLES `rt_patient_subgroup` WRITE;
/*!40000 ALTER TABLE `rt_patient_subgroup` DISABLE KEYS */;
INSERT INTO `rt_patient_subgroup` VALUES (1,1,1,'Walk-In General','Standard retail tariff','a'),(1,2,2,'AB-PMJAY BPL Card','Ayushman Bharat cashless scheme','a'),(1,3,2,'AB-PMJAY APL Co-Pay','Ayushman Bharat APL 30% co-pay','a'),(1,4,3,'Yashashwini Rural Co-op','Karnataka Co-operative Farmer Scheme','a'),(1,5,5,'Star Health Gold Plan','Star Health TPA cashless','a'),(1,6,7,'Senior Citizen 60+','10% Senior Citizen Concession','a'),(1,7,8,'Hospital Staff & Dependents','25% Staff Privilege Tariff','a');
/*!40000 ALTER TABLE `rt_patient_subgroup` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_receipt_register`
--

DROP TABLE IF EXISTS `rt_receipt_register`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_receipt_register` (
  `HospitalId` bigint NOT NULL,
  `RR_ID` int NOT NULL,
  `Name` varchar(120) NOT NULL,
  `PrefixCode` varchar(20) NOT NULL DEFAULT 'GEN',
  `Description` varchar(255) DEFAULT NULL,
  `StartingNumber` int NOT NULL DEFAULT '1',
  `LastReceiptNumber` int NOT NULL DEFAULT '0',
  `Status` varchar(15) NOT NULL DEFAULT 'Active',
  PRIMARY KEY (`HospitalId`,`RR_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_receipt_register`
--

LOCK TABLES `rt_receipt_register` WRITE;
/*!40000 ALTER TABLE `rt_receipt_register` DISABLE KEYS */;
INSERT INTO `rt_receipt_register` VALUES (1,1,'Consultation Register','SAN-CONS','OPD Consultant Visit Receipts',1,10,'Active'),(1,2,'IPD Final & Admission Register','SAN-IPD','In-Patient Admission & Final Discharge Receipts',1,2,'Active'),(1,3,'Laboratory Register','SAN-LAB','Pathology, Biochemistry & Haematology Receipts',1,3,'Active'),(1,4,'OPD Procedure Register','SAN-OPD','Minor OT, Dressing, ECG & Day-Care Receipts',1,2,'Active'),(1,5,'IPD Advance Register','SAN-ADV','In-Patient Advance Deposit Receipts',1,2,'Active'),(1,6,'Scan & Ultrasound Register','SAN-SCAN','USG, X-Ray & Echo Center Receipts',1,4,'Active'),(1,7,'CT & MRI Scan Register','SAN-MRI','High-Field CT & MRI Imaging Receipts',1,0,'Active'),(2,1,'Dhanush OPD & Consultation Book','DHA-OPD','OPD Consultation & Procedure Receipts',1,2,'Active'),(2,2,'Dhanush NABL Lab Book','DHA-LAB','Pathology & Biochemistry Laboratory Receipts',1,0,'Active'),(2,3,'Dhanush CT & MRI Imaging Book','DHA-IMG','USG, X-Ray, CT & 1.5T MRI Scan Receipts',1,0,'Active'),(2,4,'Dhanush IPD & Advance Book','DHA-IPD','In-Patient Admission, Advance & Discharge Receipts',1,0,'Active'),(3,1,'Arogya Main Clinic Receipt Book','ARO','Unified Clinic OPD, Lab & Nursing Receipts',1,2,'Active');
/*!40000 ALTER TABLE `rt_receipt_register` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_receipt_title`
--

DROP TABLE IF EXISTS `rt_receipt_title`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_receipt_title` (
  `HospitalId` bigint NOT NULL,
  `RR_ID` int NOT NULL,
  `HeaderTitle` varchar(200) NOT NULL,
  `SubTitle` varchar(250) DEFAULT NULL,
  `AddressLine` varchar(300) DEFAULT NULL,
  `City` varchar(100) DEFAULT NULL,
  `PinCode` varchar(20) DEFAULT NULL,
  `Phone` varchar(80) DEFAULT NULL,
  `FooterText` varchar(255) DEFAULT 'Authorized Signatory',
  `Qualification` varchar(150) DEFAULT NULL,
  `Specialisation` varchar(150) DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`RR_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_receipt_title`
--

LOCK TABLES `rt_receipt_title` WRITE;
/*!40000 ALTER TABLE `rt_receipt_title` DISABLE KEYS */;
INSERT INTO `rt_receipt_title` VALUES (1,1,'SANJEEVINI SUPERSPECIALITY HOSPITAL','24x7 Neuro, Paediatric, Urology, Ortho & OPD Centre','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','For Sanjeevini Superspeciality Hospital',NULL,NULL),(1,2,'SANJEEVINI SUPERSPECIALITY HOSPITAL','In-Patient Surgical, ICU & Critical Care Wing','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','For Sanjeevini IPD Billing Desk',NULL,NULL),(1,3,'SANJEEVINI DIAGNOSTIC LABORATORY','NABL Standard Pathology, Biochemistry & Microbiology','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','For Sanjeevini Laboratory',NULL,NULL),(1,4,'SANJEEVINI SUPERSPECIALITY HOSPITAL','OPD Procedures, Casualty & Day-Care Unit','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','For Sanjeevini OPD Counter',NULL,NULL),(1,5,'SANJEEVINI SUPERSPECIALITY HOSPITAL','In-Patient Advance Deposit Receipt','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','Adjust against Final IPD Discharge Bill',NULL,NULL),(1,6,'SANJEEVINI SCAN & USG CENTER','Digital X-Ray, Colour Doppler & 4D Ultrasound','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','For Sanjeevini Scan Center',NULL,NULL),(1,7,'SANJEEVINI CT & MRI SCAN CENTER','Multi-Slice Spiral CT & 1.5T MRI Imaging','Station Road, Near Gol Gumbaz Circle','Vijayapur','586101','+91 8352-251234','For Sanjeevini MRI Center',NULL,NULL),(2,1,'DHANUSH MULTISPECIALITY HOSPITAL','Specialty OPD & Day-Care Consultation Wing','Sector 24, Navanagar Main Road','Bagalkot','587103','+91 8354-223344','For Dhanush Multispeciality Hospital',NULL,NULL),(2,2,'DHANUSH NABL CLINICAL LABORATORY','Automated 5-Part Pathology & CLIA Biochemistry','Sector 24, Navanagar Main Road','Bagalkot','587103','+91 8354-223344','For Dhanush NABL Lab',NULL,NULL),(2,3,'DHANUSH ADVANCED CT & 1.5T MRI CENTRE','High-Resolution CT, MRI, Colour Doppler & Digital X-Ray','Sector 24, Navanagar Main Road','Bagalkot','587103','+91 8354-223344','For Dhanush Imaging Centre',NULL,NULL),(2,4,'DHANUSH MULTISPECIALITY HOSPITAL','In-Patient Surgical, ICU & Ward Billing Desk','Sector 24, Navanagar Main Road','Bagalkot','587103','+91 8354-223344','For Dhanush IPD Billing',NULL,NULL);
/*!40000 ALTER TABLE `rt_receipt_title` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_refdoctor_list`
--

DROP TABLE IF EXISTS `rt_refdoctor_list`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_refdoctor_list` (
  `HospitalId` bigint NOT NULL,
  `DoctorId` int NOT NULL,
  `DoctorName` varchar(120) NOT NULL,
  `ClinicOrHospital` varchar(150) DEFAULT NULL,
  `City` varchar(80) DEFAULT NULL,
  `MobileNo` varchar(25) DEFAULT NULL,
  `Specialization` varchar(100) DEFAULT NULL,
  `Status` char(1) NOT NULL DEFAULT 'A',
  PRIMARY KEY (`HospitalId`,`DoctorId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_refdoctor_list`
--

LOCK TABLES `rt_refdoctor_list` WRITE;
/*!40000 ALTER TABLE `rt_refdoctor_list` DISABLE KEYS */;
INSERT INTO `rt_refdoctor_list` VALUES (1,1,'Self / Walk-In','Direct Walk-in','Vijayapur',NULL,'General','A'),(1,2,'Dr. Girish Sangam','Sangam Clinic','Bagalkot','9845011223','General Physician','A'),(1,3,'Dr. Ramesh Kulkarni','Kulkarni Nursing Home','Vijayapur','8867200235','MD Medicine','A'),(1,4,'Dr. Shobha Sikkerimath','Sikkerimath Maternity Care','Bagalkot','9448109876','OBG & Gynaecology','A'),(1,5,'Dr. Prakash Chinnanavar','Ashray Hospital','Mudhol','9900112233','Orthopaedics','A'),(1,6,'Dr. Gopal B. Bajaj','Spandana Hospital','Bagalkot','9448055443','Paediatrics','A'),(2,1,'Self / Walk-In','Direct Walk-in','Bagalkot',NULL,'General','A'),(2,2,'Dr. Vasanad Goura','Spandana Hospital','Bagalkot','9448122334','General Surgery','A'),(2,3,'Dr. Sangamesh Malaji','Malaji Clinic','Ilkal','9845233445','Family Physician','A'),(3,1,'Self / Walk-In','Direct Walk-in','Bengaluru',NULL,'General','A'),(3,2,'Dr. Mohan Kini','Kini Family Clinic','Bengaluru','9845123456','General Physician','A');
/*!40000 ALTER TABLE `rt_refdoctor_list` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_register_department`
--

DROP TABLE IF EXISTS `rt_register_department`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_register_department` (
  `HospitalId` bigint NOT NULL,
  `DC_ID` int NOT NULL,
  `Department_ID` int NOT NULL,
  `Staff_ID` varchar(20) NOT NULL DEFAULT '%',
  `RR_ID` int NOT NULL,
  PRIMARY KEY (`HospitalId`,`DC_ID`,`Department_ID`,`Staff_ID`),
  KEY `idx_reg_dept_rr` (`HospitalId`,`RR_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_register_department`
--

LOCK TABLES `rt_register_department` WRITE;
/*!40000 ALTER TABLE `rt_register_department` DISABLE KEYS */;
INSERT INTO `rt_register_department` VALUES (1,1,1,'%',1),(1,1,2,'%',1),(1,1,3,'%',1),(1,1,4,'%',1),(1,1,5,'%',1),(1,1,6,'%',1),(1,1,7,'%',1),(1,1,8,'%',1),(1,1,9,'%',1),(1,1,10,'%',1),(1,1,11,'%',1),(1,1,12,'%',1),(1,1,13,'%',1),(1,1,14,'%',1),(1,1,15,'%',1),(1,1,16,'%',1),(1,1,17,'%',1),(1,1,18,'%',1),(1,1,19,'%',1),(1,1,20,'%',1),(1,1,21,'%',1),(1,1,22,'%',1),(1,1,23,'%',1),(1,4,1,'%',2),(1,4,2,'%',2),(1,4,3,'%',2),(1,4,4,'%',2),(1,4,5,'%',2),(1,4,6,'%',2),(1,3,2,'%',3),(1,2,1,'%',4),(1,2,2,'%',4),(1,2,3,'%',4),(1,5,1,'%',5),(1,3,1,'%',6),(1,3,3,'%',7),(2,1,1,'%',1),(2,1,101,'%',1),(2,1,102,'%',1),(2,1,103,'%',1),(2,1,104,'%',1),(2,1,105,'%',1),(2,2,1,'%',1),(2,3,1,'%',2),(2,3,2,'%',3),(2,3,3,'%',3),(2,4,1,'%',4),(2,4,2,'%',4),(2,5,1,'%',4),(3,1,1,'%',1),(3,1,2,'%',1),(3,2,1,'%',1),(3,3,1,'%',1),(3,4,1,'%',1),(3,5,1,'%',1);
/*!40000 ALTER TABLE `rt_register_department` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_room`
--

DROP TABLE IF EXISTS `rt_room`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_room` (
  `HospitalId` bigint NOT NULL,
  `Room_ID` int NOT NULL,
  `Room_No` varchar(30) NOT NULL,
  `Room_Name` varchar(80) NOT NULL,
  `Room_Description` varchar(255) DEFAULT NULL,
  `Building_ID` int NOT NULL DEFAULT '1',
  `Floor_ID` int NOT NULL DEFAULT '1',
  `Ward_ID` int NOT NULL DEFAULT '1',
  `Room_Max_No_Beds` int NOT NULL DEFAULT '1',
  `Admitted_Patients` int NOT NULL DEFAULT '0',
  `Room_Rent` decimal(10,2) NOT NULL DEFAULT '500.00',
  `Room_Status` char(1) NOT NULL DEFAULT 'e' COMMENT 'e=Available, a=Occupied/Full',
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`Room_ID`),
  KEY `idx_room_hosp_ward` (`HospitalId`,`Building_ID`,`Floor_ID`,`Ward_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_room`
--

LOCK TABLES `rt_room` WRITE;
/*!40000 ALTER TABLE `rt_room` DISABLE KEYS */;
INSERT INTO `rt_room` VALUES (1,1,'GW-01','General Bed 1','General Ward Bed 1',1,1,1,1,0,1000.00,'e','a'),(1,2,'GW-02','General Bed 2','General Ward Bed 2',1,1,1,1,0,1000.00,'e','a'),(1,3,'GW-03','General Bed 3','General Ward Bed 3',1,1,1,1,0,1000.00,'e','a'),(1,4,'GW-04','General Bed 4','General Ward Bed 4',1,1,1,1,0,1000.00,'e','a'),(1,5,'SP-101','Special AC 101','Private AC Room with TV & Bath',1,2,2,1,0,2500.00,'e','a'),(1,6,'SP-102','Special AC 102','Private AC Room with TV & Bath',1,2,2,1,1,2500.00,'a','a'),(1,7,'SP-103','Deluxe Suite 103','Corner Deluxe Suite',1,2,2,1,0,3200.00,'e','a'),(1,8,'ICU-01','ICU Bed 1','Ventilator Equipped Bed',1,2,3,1,0,4500.00,'e','a'),(1,9,'ICU-02','ICU Bed 2','Ventilator Equipped Bed',1,2,3,1,0,4500.00,'e','a'),(1,10,'ICU-03','ICU Bed 3','Step-Down Monitor Bed',1,2,3,1,0,4000.00,'e','a'),(1,11,'NICU-01','NICU Warmer 1','Neonatal Radiant Warmer',2,3,4,1,0,3800.00,'e','a'),(1,12,'NICU-02','NICU Warmer 2','Neonatal Phototherapy Bed',2,3,4,1,0,3800.00,'e','a'),(2,1,'D-GW1','Gen Bed 1','General Ward Bed 1',1,1,1,1,0,1200.00,'e','a'),(2,2,'D-GW2','Gen Bed 2','General Ward Bed 2',1,1,1,1,0,1200.00,'e','a'),(2,3,'D-GW3','Gen Bed 3','General Ward Bed 3',1,1,1,1,0,1200.00,'e','a'),(2,4,'D-DLX1','Deluxe 201','Private AC Suite',1,1,2,1,0,2800.00,'e','a'),(2,5,'D-DLX2','Deluxe 202','Private AC Suite',1,1,2,1,0,2800.00,'e','a'),(2,6,'D-ICU1','ICU Bed 1','Cardiac ICU Bed',1,2,3,1,0,4500.00,'e','a'),(2,7,'D-ICU2','ICU Bed 2','Surgical ICU Bed',1,2,3,1,0,4500.00,'e','a'),(3,1,'B-01','Nursing Bed 1','General Nursing Bed 1',1,1,1,1,0,800.00,'e','a'),(3,2,'B-02','Nursing Bed 2','General Nursing Bed 2',1,1,1,1,0,800.00,'e','a'),(3,3,'B-03','Nursing Bed 3','General Nursing Bed 3',1,1,1,1,0,800.00,'e','a'),(3,4,'B-04','Nursing Bed 4','General Nursing Bed 4',1,1,1,1,0,800.00,'e','a');
/*!40000 ALTER TABLE `rt_room` ENABLE KEYS */;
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
-- Table structure for table `rt_service`
--

DROP TABLE IF EXISTS `rt_service`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_service` (
  `HospitalId` bigint NOT NULL,
  `Department_ID` int NOT NULL DEFAULT '0',
  `Service_ID` int NOT NULL DEFAULT '0',
  `DC_ID` int NOT NULL DEFAULT '0',
  `Service_Name` varchar(50) NOT NULL DEFAULT '',
  `Service_Description` text,
  `Service_Quantity` int NOT NULL DEFAULT '0',
  `Service_Unit` varchar(30) DEFAULT NULL,
  `Service_Amount` decimal(7,2) NOT NULL DEFAULT '0.00',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `Amount_Editable` char(1) DEFAULT 'N',
  `ServBuilding_Name` text,
  `ServBuilding_ID` int DEFAULT '0',
  `TakeAdvance` char(1) NOT NULL DEFAULT 'N',
  `Margin` double(3,2) NOT NULL DEFAULT '0.00',
  `marginStatus` char(1) NOT NULL DEFAULT 'r',
  `AllowConcession` char(1) NOT NULL DEFAULT 'Y',
  `Create_UserID` varchar(50) DEFAULT NULL,
  `Create_Date` date DEFAULT NULL,
  `Create_Time` time DEFAULT NULL,
  `Update_UserID` varchar(50) DEFAULT NULL,
  `Update_Date` date DEFAULT NULL,
  `Update_Time` time DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`Service_ID`,`Department_ID`,`DC_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_service`
--

LOCK TABLES `rt_service` WRITE;
/*!40000 ALTER TABLE `rt_service` DISABLE KEYS */;
INSERT INTO `rt_service` VALUES (1,1,1,1,'First Cons','Const',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2009-04-18','10:25:32','admin','2014-01-15','13:42:21'),(1,1,1,2,'Dressing Charge Major','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:03:14','admin','2019-01-22','18:10:50'),(1,1,1,3,'CT SCAN BRAIN P','',1,'1',1500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','17:42:35','admin','2015-10-30','20:25:00'),(1,1,1,4,'Ward Rent','',1,'1',1000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:05:48','admin','2014-01-16','10:04:48'),(1,1,1,5,'IPD ADVANCE','',1,'1',5000.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2011-09-26','18:58:33','admin','2015-10-30','18:05:34'),(1,1,1,6,'WATER BED','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-12-13','16:33:48','admin','2015-10-30','18:01:55'),(1,2,1,1,'First Cons','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','09:44:14','admin','2013-12-03','19:12:27'),(1,2,1,2,'ambulance service','',1,'1',250.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-20','11:09:30',NULL,NULL,NULL),(1,2,1,3,'Hb','',1,'1',120.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:35:14','admin','2014-02-10','15:18:50'),(1,2,1,4,'SURGEN CHARGE','',1,'1',15000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-11','16:32:21','admin','2014-01-02','18:07:09'),(1,3,1,1,'First Cons','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','09:44:42','admin','2013-01-06','12:16:39'),(1,3,1,3,'MRI BRAIN','',1,'1',3500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-09-16','18:02:58','admin','2015-10-30','18:04:27'),(1,3,1,4,'Warmer Care','',1,'1',300.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:07:47','admin','2014-02-27','16:32:59'),(1,4,1,1,'FIRST CON','',1,'1',200.00,'a','N','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:18:07','admin','2016-06-01','17:28:12'),(1,4,1,4,'OT Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:21:55',NULL,NULL,NULL),(1,5,1,1,'FIRST CONS','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-11','17:41:11','admin','2014-01-15','13:41:29'),(1,5,1,4,'Admission Fee','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:12:48',NULL,NULL,NULL),(1,6,1,1,'First Cons','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2013-03-08','13:48:50','admin','2014-01-15','13:40:48'),(1,6,1,4,'','',0,'0',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','14:39:51','admin','2014-01-06','15:03:13'),(1,7,1,1,'First Con','',1,'1',300.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','16:01:31','admin','2015-12-07','16:51:07'),(1,8,1,1,'First Con','',1,'1',200.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:59:02','admin','2014-01-15','13:41:08'),(1,9,1,1,'First Con','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','16:04:46','admin','2014-01-15','13:41:40'),(1,10,1,1,'First con','',1,'1',350.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-12-07','13:36:38','priya.desk01','2026-11-11','20:33:47'),(1,12,1,1,'First con','',1,'1',250.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-12-07','13:41:55','admin','2014-07-31','22:03:12'),(1,14,1,1,'First Cons','First Visit Consultation',1,'Visit',300.00,'a','Y','Main Block',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(1,16,1,1,'First con','',1,'1',300.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-12-07','13:23:20','admin','2014-01-15','13:41:59'),(1,17,1,1,'First con','',1,'1',250.00,'a','N','HOSPITAL',1,'N',0.00,'r','N','admin','2014-01-01','19:19:24','admin','2014-07-31','22:02:34'),(1,18,1,1,'First Cons','First Visit Consultation',1,'Visit',200.00,'a','Y','Main Block',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(1,20,1,1,'First Cons','First Visit Consultation',1,'Visit',300.00,'a','Y','Main Block',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(1,21,1,1,'First con','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2015-10-30','17:39:04','admin','2015-10-30','17:47:05'),(1,22,1,1,'first consultation','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2019-01-22','17:57:23','admin','2019-01-22','18:28:15'),(1,23,1,1,'First con','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','rakya','2023-05-08','13:22:58',NULL,NULL,NULL),(1,1,2,1,'Sec Cons','Cons',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2009-04-18','10:25:50','admin','2014-01-01','15:55:46'),(1,1,2,2,'Dressing Charge Minor','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:03:46','admin','2019-01-22','18:13:10'),(1,1,2,3,'CT SCAN BRAIN (P+C)','',1,'1',2000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:23:13','admin','2015-10-30','18:15:16'),(1,1,2,4,'ICU Charge','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:06:02','admin','2019-01-22','18:38:21'),(1,2,2,1,'Sec Cons','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','09:44:25','rakya','2011-10-11','14:09:33'),(1,2,2,3,'CBC','',1,'1',280.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:35:25','admin','2015-05-22','12:13:04'),(1,3,2,1,'Sec Cons','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','09:44:52','rakya','2011-10-11','14:08:54'),(1,3,2,3,'MRI SPINE','',1,'500',3500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-09-16','18:04:29','admin','2014-09-27','05:22:16'),(1,3,2,4,'PICU Care','',1,'1',300.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:08:31','admin','2014-02-27','16:48:49'),(1,4,2,1,'Second Cons','Follow-up Consultation',1,'Visit',150.00,'a','Y','Main Block',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(1,4,2,4,'Anaesthetist Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:22:40',NULL,NULL,NULL),(1,5,2,4,'Ward Charges','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:13:05',NULL,NULL,NULL),(1,6,2,1,'Secon Cons','',1,'1',75.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2013-03-08','13:49:18','admin','2014-01-15','13:40:57'),(1,6,2,4,'Medical','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','14:46:59','admin','2014-01-07','13:19:23'),(1,7,2,1,'Second Con','',1,'1',150.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','16:01:42','admin','2014-12-25','18:15:34'),(1,8,2,1,'Second Con','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:59:20','admin','2014-01-15','13:41:20'),(1,9,2,1,'Second con','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','16:05:02','admin','2014-01-15','13:41:48'),(1,10,2,1,'Second con','',1,'1',180.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-12-07','13:36:58','priya.desk01','2026-11-11','20:33:47'),(1,12,2,1,'Second con','',1,'1',150.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-12-07','13:42:18','admin','2014-07-31','22:05:17'),(1,14,2,1,'Second Cons','Follow-up Consultation',1,'Visit',150.00,'a','Y','Main Block',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(1,16,2,1,'Second con','',1,'1',150.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-12-07','13:23:42','admin','2014-01-15','13:42:07'),(1,17,2,1,'Second con','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-01-01','19:20:43','admin','2014-07-31','22:01:03'),(1,18,2,1,'Second Cons','Follow-up Consultation',1,'Visit',150.00,'a','Y','Main Block',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(1,20,2,1,'Second Cons','Follow-up Consultation',1,'Visit',150.00,'a','Y','Main Block',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(1,21,2,1,'Second Con','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2015-10-30','17:42:13',NULL,NULL,NULL),(1,22,2,1,'second consultation','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2019-01-22','17:58:27','admin','2019-01-22','18:28:31'),(1,23,2,1,'Second con','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','rakya','2023-05-08','13:24:18',NULL,NULL,NULL),(1,1,3,2,'Injection IM','',1,'1',10.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:04:04','admin','2019-01-22','18:14:29'),(1,1,3,3,'CT SCAN BRAIN P MLC','',1,'1',1700.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:28:34','admin','2015-10-30','20:47:36'),(1,1,3,4,'Monitoring Charge','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:06:27','admin','2019-01-22','18:42:31'),(1,2,3,1,'stunt remove','',1,'1',1800.00,'d','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-09-28','13:16:27','admin','2011-09-28','13:19:07'),(1,2,3,3,'TCDC','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:35:37',NULL,NULL,NULL),(1,3,3,3,'MRI HIP','',1,'500',3500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-09-16','18:06:19','admin','2014-09-27','05:18:29'),(1,3,3,4,'Single Surface Phtotherapy','',1,'1',200.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:11:28',NULL,NULL,NULL),(1,4,3,4,'Surgeon Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:23:04',NULL,NULL,NULL),(1,5,3,4,'NICU Charges','',1,'1',300.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:13:54',NULL,NULL,NULL),(1,6,3,4,'Buscharge','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','14:49:27',NULL,NULL,NULL),(1,7,3,1,'0','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-11-28','16:30:06','admin','2013-11-30','12:53:11'),(1,1,4,2,'Injection IV','',1,'1',25.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:04:24','admin','2019-01-22','18:15:01'),(1,1,4,3,'CT SCAN CHEST','',1,'1',3200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:36:22','admin','2015-10-30','20:49:13'),(1,1,4,4,'Nursing Charge/ICU','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:06:45','admin','2019-05-15','13:18:40'),(1,2,4,1,'','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2012-10-08','13:45:24','admin','2013-03-08','13:47:53'),(1,2,4,3,'ESR','',1,'1',120.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:35:59','rakya','2023-05-08','12:29:33'),(1,3,4,3,'MRI SCAN','',1,'500',3500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-09-16','18:08:17','admin','2014-09-27','05:19:42'),(1,3,4,4,'Double Surface Phototherpy','',1,'1',400.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:11:55',NULL,NULL,NULL),(1,4,4,4,'OT Assistant Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:23:25',NULL,NULL,NULL),(1,5,4,4,'Visiting Charges','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:14:22',NULL,NULL,NULL),(1,6,4,4,'Food','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','14:50:25',NULL,NULL,NULL),(1,7,4,1,'','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-11-28','16:30:32','admin','2016-06-01','17:27:56'),(1,1,5,2,'Cathetarisation','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:04:41','admin','2019-01-22','18:09:32'),(1,1,5,3,'CT SCAN CHEST MLC','',1,'1',3500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:37:24','admin','2015-10-30','20:50:43'),(1,1,5,4,'Oxygen','',1,'1',30.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:07:06','admin','2014-01-16','09:57:20'),(1,2,5,1,'Balsanjeevini','',100,'1',10.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2013-09-25','16:30:00',NULL,NULL,NULL),(1,2,5,3,'BTCT','',1,'1',120.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:36:10','admin','2014-02-10','15:14:00'),(1,3,5,3,'MRI Cervical spine','',1,'1',3500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-09-27','05:30:10',NULL,NULL,NULL),(1,3,5,4,'Multipara monitor','',1,'1',300.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:16:50','babugouda','2013-10-31','16:49:11'),(1,5,5,4,'Cross Consultion','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:14:49',NULL,NULL,NULL),(1,6,5,4,'CT','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','14:54:46',NULL,NULL,NULL),(1,1,6,2,'ECG','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:04:56','admin','2019-01-22','18:13:56'),(1,1,6,3,'CT SCAN ABDOMEN','',1,'1',3700.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:38:16','admin','2015-10-30','18:14:12'),(1,1,6,4,'Nebulisation','',1,'1',25.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:07:18','admin','2019-01-22','18:42:49'),(1,2,6,3,'AEC','',1,'1',60.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','11:36:19','raveendra','2023-05-23','15:26:04'),(1,3,6,3,'MRI Dorsal Spine','',1,'1',3500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-09-27','05:33:44',NULL,NULL,NULL),(1,3,6,4,'pulse oxymeter Monitor','',1,'1',200.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:17:51','admin','2013-10-31','14:40:36'),(1,5,6,4,'Cross Visit','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:15:03',NULL,NULL,NULL),(1,6,6,4,'X Ray','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','14:56:13','admin','2014-01-06','15:02:31'),(1,1,7,2,'Nebulisation','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:05:15','admin','2019-01-22','18:15:47'),(1,1,7,3,'CT SCAN ABDOMEN MLC','',1,'1',4000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:39:02','admin','2015-10-30','18:14:41'),(1,1,7,4,'Injection Gen','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:08:42','admin','2019-01-22','18:39:42'),(1,2,7,3,'MP','',1,'1',280.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:36:28','admin','2014-02-10','16:34:41'),(1,3,7,4,'Infusion Pump','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:20:21','admin','2013-10-31','14:38:54'),(1,5,7,4,'Nursing Charges','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:15:19',NULL,NULL,NULL),(1,6,7,4,'Visiting','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','15:05:01',NULL,NULL,NULL),(1,1,8,2,'CT Scan','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:05:27','admin','2014-01-01','10:28:28'),(1,1,8,3,'CT SCAN PNS(P)','',1,'1',1500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:40:19','admin','2015-10-30','20:58:56'),(1,1,8,4,'IV Fluids','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:08:54','admin','2019-01-22','18:40:36'),(1,2,8,3,'Widal','',1,'1',280.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:36:38','raveendra','2023-06-11','13:54:22'),(1,3,8,4,'Syringe Pump','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:20:48','admin','2013-10-31','14:41:06'),(1,5,8,4,'Services Charges','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:15:37',NULL,NULL,NULL),(1,6,8,4,'Anaesthesiast Charge','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','16:25:55',NULL,NULL,NULL),(1,1,9,2,'X RAY','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-27','10:27:17','raveendra','2023-05-09','14:50:50'),(1,1,9,3,'CT SCAN PNS(P+C)','',1,'1',2000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:40:58','admin','2015-10-30','20:59:17'),(1,1,9,4,'Visiting Charges/SBS/GEN','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:09:07','admin','2019-05-15','13:53:23'),(1,2,9,3,'PS Study','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:36:55','admin','2014-02-11','11:37:50'),(1,3,9,4,'Oxygen Suplementation(Per Hour)','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:21:57','admin','2013-10-31','14:35:02'),(1,6,9,4,'Betadin/Sprit/H2O2/Others','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','16:27:17','admin','2014-01-06','17:10:43'),(1,1,10,2,'stunt remove','',1,'1',1800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-28','13:18:51','admin','2019-01-22','18:19:00'),(1,1,10,3,'CT SCAN ORBIT(P)','',1,'1',1800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:44:46','admin','2015-10-30','20:57:29'),(1,1,10,4,'SBS Cross Consultation','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:09:26','admin','2014-01-02','13:47:07'),(1,2,10,3,'ASLO','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:37:18','admin','2014-02-10','14:55:12'),(1,3,10,4,'Nebulisation','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:24:36','admin','2013-10-31','14:40:06'),(1,6,10,4,'C Arm','',1,'1',0.00,'d','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2014-01-06','16:30:33','admin','2014-01-06','17:11:39'),(1,1,11,2,'ambulance charge','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-20','11:14:29','admin','2019-01-22','18:00:05'),(1,1,11,3,'CT SCAN ORBIT(P+C)','',1,'1',2000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:45:35','admin','2015-10-30','20:58:06'),(1,1,11,4,'Procedure Charge','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:09:46','admin','2014-01-16','09:57:37'),(1,2,11,3,'RA Factor','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:37:30','admin','2014-02-11','11:44:26'),(1,3,11,4,'Ventailator Charges','',1,'1',2000.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:25:38','babugouda','2013-11-01','13:50:30'),(1,6,11,4,'Cross Consultation','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','16:31:50','admin','2014-01-06','17:12:08'),(1,1,12,2,'OT CHARGE','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-11-30','11:22:13','admin','2019-01-22','18:16:17'),(1,1,12,3,'CT SCAN FACIAL BONES','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:49:00','admin','2015-10-30','20:52:26'),(1,1,12,4,'CT Charge','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','10:10:01','admin','2011-09-26','17:39:28'),(1,2,12,3,'Brucella test','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:37:52','admin','2014-02-10','15:08:00'),(1,3,12,4,'RT aspiration/ Feeding','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:26:34','admin','2013-10-31','14:28:11'),(1,6,12,4,'Dressing Charge','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','16:32:31','admin','2014-01-06','17:12:29'),(1,1,13,2,'Procedure Charges','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2013-01-04','11:07:08','admin','2019-01-22','18:18:31'),(1,1,13,3,'CT SCAN FACIAL BONES MLC','',1,'1',2200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:49:26','admin','2015-10-30','20:52:54'),(1,1,13,4,'OT Charge','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:10:13','admin','2014-01-16','09:56:07'),(1,2,13,3,'RVD','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:38:01','admin','2014-02-11','11:48:22'),(1,3,13,4,'Blood Transfusion','',1,'1',200.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:27:14','admin','2013-10-31','14:28:19'),(1,6,13,4,'Duty Doctor Charges','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','16:33:53','admin','2014-01-06','17:12:50'),(1,1,14,2,'Oxygen','',1,'1',700.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2013-01-26','11:14:18','admin','2019-01-22','18:16:50'),(1,1,14,3,'CT SCAN ORBIT(P+C) MLC','',1,'1',2400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:50:42','admin','2015-10-30','21:01:29'),(1,1,14,4,'Surgeon Charge','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:10:26','admin','2014-01-16','09:58:30'),(1,2,14,3,'CRP','',1,'1',280.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:38:11','admin','2014-02-10','15:15:43'),(1,3,14,4,'Central Line Care','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:28:15','admin','2018-12-15','12:32:36'),(1,6,14,4,'Ward Charges','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','16:35:03','admin','2014-01-06','17:13:39'),(1,1,15,2,'Suturing','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2013-01-26','11:14:43','admin','2019-01-22','18:19:29'),(1,1,15,3,'CT SCAN PNS(P+C)MLC','',1,'1',2400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:52:32','admin','2014-01-01','18:04:13'),(1,1,15,4,'Aenesthetic Charge','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:11:08','rakya','2023-05-08','11:51:34'),(1,2,15,3,'HbSAg','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:38:23','admin','2014-02-10','15:20:35'),(1,3,15,4,'wound Dressing','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:28:55','admin','2013-10-31','14:27:24'),(1,6,15,4,'Implants','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','16:35:56','admin','2014-01-06','17:13:08'),(1,1,16,2,'Photo Print','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','ADMIN','2013-11-18','13:18:31','admin','2019-01-22','18:17:19'),(1,1,16,3,'CT SCAN LUMBAR SPINE','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:56:00','admin','2015-10-30','20:55:20'),(1,1,16,4,'C-ARM','',1,'1',1000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:11:25','admin','2019-01-22','18:35:43'),(1,2,16,3,'Toxo Plasma','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:38:40','admin','2014-02-11','12:21:56'),(1,3,16,4,'Lumbar Puncture','',1,'1',300.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:29:57','admin','2013-10-31','14:26:02'),(1,6,16,4,'Lab','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-06','17:14:10',NULL,NULL,NULL),(1,1,17,2,'ambulance oxygen charges','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-07-31','22:11:58','admin','2019-01-22','18:06:35'),(1,1,17,3,'CT SCAN LUMBAR SPINE MLC','',1,'1',3400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:56:47','admin','2015-10-30','20:55:38'),(1,1,17,4,'Operating Microscope','',1,'1',5000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:11:47','admin','2014-01-16','09:55:30'),(1,2,17,3,'T3T4TSH','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:38:58','raveendra','2023-06-11','13:53:34'),(1,3,17,4,'X Ray','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:52:36','admin','2013-10-31','14:41:20'),(1,1,18,2,'R G U Procedure','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','raveendra','2023-08-21','15:56:19',NULL,NULL,NULL),(1,1,18,3,'CT SCAN CERVICAL SPINE','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:57:54','admin','2015-10-30','20:47:50'),(1,1,18,4,'OT Assistant Charge','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','10:12:05','admin','2014-01-16','09:55:48'),(1,2,18,3,'FBS','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:39:11','admin','2014-02-10','15:17:59'),(1,3,18,4,'Pleural Tapping','',1,'1',200.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:53:35','admin','2013-10-31','14:26:55'),(1,1,19,2,'I V P','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','raveendra','2023-08-21','15:58:08','raveendra','2023-08-22','16:47:22'),(1,1,19,3,'CT SCAN CERVICAL SPINE MLC','',1,'1',3400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:58:53','Rakya','2016-01-04','16:07:10'),(1,1,19,4,'OT Medicine charge','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','11:31:35','admin','2014-01-16','09:56:45'),(1,2,19,3,'RBS','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:39:18','admin','2014-02-11','11:45:35'),(1,3,19,4,'Exchange Transfusion','',1,'1',2000.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:54:20','admin','2013-10-31','14:25:52'),(1,1,20,2,'Physiotherapy','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','raveendra','2023-08-21','15:59:50',NULL,NULL,NULL),(1,1,20,3,'CT SCAN DORSAL SPINE','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','11:59:37','admin','2015-10-30','20:51:08'),(1,1,20,4,'ISO Florine','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','11:31:51','admin','2011-09-26','17:52:40'),(1,2,20,3,'Serum Creatinine','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:39:34','admin','2014-02-11','11:52:16'),(1,3,20,4,'Rectal Wash','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:54:38','admin','2013-10-31','14:27:09'),(1,1,21,3,'CT SCAN DORSAL SPINE MLC','',1,'1',3400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:00:00','admin','2015-10-30','20:51:44'),(1,1,21,4,'Dressing charge','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:32:06','admin','2019-04-30','13:42:31'),(1,2,21,3,'PPBS','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:43:42','admin','2014-02-10','16:36:18'),(1,3,21,4,'Peritoneal Dialisis','',1,'1',2000.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:55:46','admin','2013-10-31','14:26:29'),(1,1,22,3,'CT SCAN TEMPORAL BONE','',1,'1',1800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:01:53','admin','2015-10-30','21:02:08'),(1,1,22,4,'Miscelanius','',1,'1',0.00,'d','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-08-31','11:32:29','admin','2011-09-26','17:52:18'),(1,2,22,3,'Blood Urea','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:43:59','admin','2014-02-10','15:01:23'),(1,3,22,4,'Cathetrisation','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','13:56:05','admin','2013-10-31','14:25:22'),(1,1,23,3,'CT SCAN TEMPORAL BONE MLC','',1,'1',2000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:02:19','admin','2015-10-30','21:02:56'),(1,1,23,4,'Rgistration fees','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:32:51','admin','2014-03-11','14:39:37'),(1,2,23,3,'LFT','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:44:31','admin','2014-02-10','16:34:00'),(1,3,23,4,'C T Scan','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:00:22','admin','2013-10-31','14:38:19'),(1,1,24,3,'CT SCAN MANDIBLE','',1,'1',2000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:04:05','admin','2015-10-30','20:55:58'),(1,1,24,4,'OT CONSUMABLES','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:33:04','admin','2014-01-16','09:56:30'),(1,2,24,3,'Lipid Profile','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:44:48','admin','2014-02-10','15:22:37'),(1,3,24,4,'Drug Bill','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:01:01','admin','2013-10-31','14:38:43'),(1,1,25,3,'CT SCAN MANDIBLE MLC','',1,'1',2200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:04:56','admin','2015-10-30','20:56:43'),(1,1,25,4,'microscope','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','17:33:56','admin','2019-01-22','18:41:22'),(1,2,25,3,'Serum Amalyse','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:45:03','admin','2014-02-11','11:49:33'),(1,3,25,4,'Reg Bill','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:01:41','admin','2014-03-03','16:18:29'),(1,1,26,3,'CT SCAN HIP JOINT','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:08:08','admin','2015-10-30','20:53:20'),(1,1,26,4,'VASOFIX','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','17:49:13','admin','2014-01-16','10:01:58'),(1,2,26,3,'SGOT','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:45:17','admin','2014-02-11','12:08:09'),(1,3,26,4,'LAB Investigations','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:02:15','admin','2013-10-31','14:39:36'),(1,1,27,3,'CT SCAN HIP JOINT MLC','',1,'1',3200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:12:34','admin','2015-10-30','20:54:11'),(1,1,27,4,'NURSING CHARGES- GENERAL','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','17:57:57','admin','2019-05-15','13:19:55'),(1,2,27,3,'SGPT','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:45:25','admin','2014-02-11','12:08:22'),(1,3,27,4,'Maintainance','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:02:38','admin','2014-02-27','16:32:44'),(1,1,28,3,'CT SCAN MANDIBLE 3D','',1,'1',2200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:13:55','admin','2015-10-30','20:56:22'),(1,1,28,4,'NURSING CHARGES-SEMI. SPL','',1,'1',125.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','17:59:37','admin','2019-05-15','13:20:12'),(1,2,28,3,'Serum Billirubine','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:45:50','admin','2014-02-11','11:51:05'),(1,3,28,4,'Daily Allowance','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:03:02','admin','2013-10-31','14:24:56'),(1,1,29,3,'CT SCAN HIP JOINT 3D','',1,'1',3400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-11','12:14:49','admin','2015-10-30','20:53:45'),(1,1,29,4,'NURSING CHARGES-SPL','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:00:13','admin','2019-05-15','13:20:33'),(1,2,29,3,'Sodium','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:46:02','admin','2014-02-11','12:09:10'),(1,3,29,4,'Oxygen Suplementation(Per Day)','',1,'1',1200.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:04:03','admin','2013-10-31','14:36:25'),(1,1,30,3,'EXTRA FILM','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-13','15:51:46','admin','2015-10-30','21:03:07'),(1,1,30,4,'Visiting Charges/SBS/ICU','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:28:50','admin','2014-01-02','14:29:08'),(1,2,30,3,'Pottasium','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:46:15','admin','2014-02-10','16:34:53'),(1,3,30,4,'Admission Fee','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:31:48','admin','2014-03-11','14:27:58'),(1,1,31,3,'CONTRAST','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2011-10-13','15:52:59','admin','2019-01-22','18:52:22'),(1,1,31,4,'Visiting Charges/SBS/SPL','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:29:52','admin','2019-05-15','13:53:07'),(1,2,31,3,'Pregnency','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:46:27','admin','2014-02-11','11:43:44'),(1,3,31,4,'Ward Charges','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:32:02',NULL,NULL,NULL),(1,1,32,3,'CT SCAN SHOULDER JOINT 3D','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-11-11','14:15:34','admin','2015-10-30','21:01:39'),(1,1,32,4,'Visiting Charges/SBS/SEMI-SPL','',1,'1',700.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:31:21','admin','2014-01-02','14:20:28'),(1,2,32,3,'Blood Group and RH','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-08-31','11:47:24','admin','2014-02-10','14:56:57'),(1,3,32,4,'Nicu Charges','',1,'1',300.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:32:19',NULL,NULL,NULL),(1,1,33,3,'CT SCAN KUB P','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2012-04-21','11:02:06','admin','2015-10-30','20:54:38'),(1,1,33,4,'Visiting Charges/VSK/GEN','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:32:36','admin','2019-05-15','13:52:52'),(1,2,33,3,'Urine R','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','14:26:23',NULL,NULL,NULL),(1,3,33,4,'Visiting Charges','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:32:36','admin','2014-12-25','19:04:16'),(1,1,34,3,'MRI BRAIN','',1,'500',3500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-09-16','17:57:07','admin','2015-10-30','21:03:26'),(1,1,34,4,'Visiting Charges/VSK/ICU','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:33:39','admin','2019-05-15','13:35:40'),(1,2,34,3,'ALFA PROTIENE','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','15:56:10','admin','2015-10-30','21:09:22'),(1,3,34,4,'Cross Consultation','',1,'1',100.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:33:03',NULL,NULL,NULL),(1,1,35,4,'Visiting Charges/VSK/SPL','',1,'1',500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:34:30','admin','2019-05-15','13:48:45'),(1,2,35,3,'BLOOD CULTURE','',1,'1',500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','15:59:25',NULL,NULL,NULL),(1,3,35,4,'Cross Visit','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:33:13',NULL,NULL,NULL),(1,1,36,4,'Visiting Charges/VSK/SEMI-SPL','',1,'1',500.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:35:08','admin','2019-05-15','13:51:43'),(1,2,36,3,'BS+BP','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:02:42',NULL,NULL,NULL),(1,3,36,4,'Nursing Charges','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:33:35',NULL,NULL,NULL),(1,1,37,4,'Visiting Charges/BMN/GEN','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:36:26','admin','2019-05-15','13:24:56'),(1,2,37,3,'SERUM CALCIUM','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:04:41',NULL,NULL,NULL),(1,3,37,4,'Service Charges','',1,'1',50.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-31','14:34:02','admin','2014-03-03','12:26:46'),(1,1,38,4,'Visiting Charges/BMN/ICU','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:37:18','admin','2019-05-15','13:25:26'),(1,2,38,3,'SERUM COLESTROL','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:07:14',NULL,NULL,NULL),(1,3,38,4,'OT Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','14:58:50',NULL,NULL,NULL),(1,1,39,4,'Visiting Charges/BMN/SPL','',1,'1',500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:37:57','admin','2019-05-15','13:26:06'),(1,2,39,3,'CSF ANALYSIS','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:08:23',NULL,NULL,NULL),(1,3,39,4,'Anaesthetist Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','14:59:23','admin','2014-02-27','16:32:21'),(1,1,40,4,'Visiting Charges/BMN/SEMI-SPL','',1,'1',500.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:39:05','admin','2019-05-15','13:26:58'),(1,2,40,3,'CSF GHRAMSTAIN','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:09:26',NULL,NULL,NULL),(1,3,40,4,'Surgeon Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','14:59:37',NULL,NULL,NULL),(1,1,41,4,'Ward Rent/ICU','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:41:57','admin','2014-01-16','10:05:59'),(1,2,41,3,'CSF CYTOLOGY','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:10:24',NULL,NULL,NULL),(1,3,41,4,'OT Assistant Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:00:07',NULL,NULL,NULL),(1,1,42,4,'Ward Rent/GENERAL','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:42:44','admin','2014-01-16','10:05:48'),(1,2,42,3,'DENGUE','',1,'1',600.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:11:24',NULL,NULL,NULL),(1,3,42,4,'Procedure Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:00:45',NULL,NULL,NULL),(1,1,43,4,'Ward Rent/SPL-NON.AC','',1,'1',500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:44:46','admin','2019-05-15','13:27:45'),(1,2,43,3,'HBEAG','',1,'1',600.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:13:52',NULL,NULL,NULL),(1,3,43,4,'Instrument Charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2013-10-26','15:00:59',NULL,NULL,NULL),(1,1,44,4,'Ward Rent/SPL-AC','',1,'1',700.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:45:36','admin','2019-05-15','13:28:08'),(1,2,44,3,'H C V','',1,'1',350.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:15:52',NULL,NULL,NULL),(1,3,44,4,'Duty doctor charges','',1,'1',200.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','babugouda','2013-11-03','12:39:56',NULL,NULL,NULL),(1,1,45,4,'Ward Rent/SEMI.SPL- SHARING','',1,'1',300.00,'d','N','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:46:46','admin','2014-01-02','14:21:24'),(1,2,45,3,'P T','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:17:28',NULL,NULL,NULL),(1,3,45,4,'Transport charges','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','babugouda','2013-11-03','12:42:08',NULL,NULL,NULL),(1,1,46,4,'Ward Rent/SEMI-SPL.SINGLE','',1,'1',400.00,'d','N','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:47:51','admin','2014-01-02','14:20:57'),(1,2,46,3,'SERUM FERITINE','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:19:08',NULL,NULL,NULL),(1,3,46,4,'Rgistration fees','',1,'1',0.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2014-03-03','12:16:04','admin','2014-03-11','14:34:34'),(1,1,47,4,'MLC','',1,'1',2000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:49:21','admin','2019-01-22','18:41:50'),(1,2,47,3,'SERUM LYPASE','',1,'1',500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:20:56',NULL,NULL,NULL),(1,3,47,4,'Reg fees','',1,'1',0.00,'d','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2014-03-03','13:42:54','admin','2014-03-03','13:56:29'),(1,1,48,4,'WARMER','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:54:11','admin','2014-01-16','10:07:07'),(1,2,48,3,'SERUM PSA','',1,'1',600.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:22:06',NULL,NULL,NULL),(1,1,49,4,'VENTILATOR','',1,'1',2000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','18:55:40','admin','2014-01-16','10:02:13'),(1,2,49,3,'SERUM CHLORIDE','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:25:47',NULL,NULL,NULL),(1,1,50,4,'Visiting Charges/MMP/GEN','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:21:05','admin','2019-05-15','13:52:34'),(1,2,50,3,'SERUM PHOSPHRUS','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','16:58:53',NULL,NULL,NULL),(1,1,51,4,'Visiting Charges/MMP/ICU/NICU/POSTOP','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:22:00','admin','2019-05-15','13:54:21'),(1,2,51,3,'SPUTUM AFB','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:00:23',NULL,NULL,NULL),(1,1,52,4,'Visiting Charges/MMP/SPL/SEMI-SPL','',1,'1',500.00,'d','N','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:22:53','admin','2014-01-02','14:18:24'),(1,2,52,3,'SPUTUM CULTURE','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:01:38',NULL,NULL,NULL),(1,1,53,4,'BMN Cross Consultation','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:27:09','admin','2019-05-15','13:17:27'),(1,2,53,3,'STOOL CULTURE','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:02:41',NULL,NULL,NULL),(1,1,54,4,'VSK Cross Consultation','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:29:24','admin','2014-01-02','14:36:47'),(1,2,54,3,'STOOL OCCULANT BLOOD','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:03:48',NULL,NULL,NULL),(1,1,55,4,'MMP Cross Consultation','',1,'1',250.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:31:21','admin','2019-01-22','18:42:11'),(1,2,55,3,'stool routine','',1,'1',80.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:39:37',NULL,NULL,NULL),(1,1,56,4,'UPASE Cross Consultation /ICU','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:32:57','admin','2019-05-15','13:24:18'),(1,2,56,3,'Testostone','',1,'1',600.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:41:18',NULL,NULL,NULL),(1,1,57,4,'PAB Cross Consultation /ICU','',1,'1',400.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:33:54','admin','2019-05-15','13:22:25'),(1,2,57,3,'Uric acid','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:42:19',NULL,NULL,NULL),(1,1,58,4,'RBB Cross Consultation','',1,'1',250.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:35:27','admin','2014-01-16','09:58:01'),(1,2,58,3,'Urine complete','',1,'1',70.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:43:08',NULL,NULL,NULL),(1,1,59,4,'SSP Cross Consultation','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:38:22','admin','2014-01-02','13:48:01'),(1,2,59,3,'Urine culture','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:44:22',NULL,NULL,NULL),(1,1,60,4,'SANTOSH BYAKOD Cross Consultation','',1,'1',250.00,'a','N','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-09-26','19:39:29','admin','2014-01-02','13:46:31'),(1,2,60,3,'VDRL','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:45:04',NULL,NULL,NULL),(1,1,61,4,'Nursing Charge/NICU','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-04','18:39:17','admin','2019-05-15','13:19:07'),(1,2,61,3,'WEIL FELEX TEST','',1,'1',500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:46:02','raveendra','2023-06-11','13:55:23'),(1,1,62,4,'Nursing Charge/Post op','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-04','18:40:03','admin','2019-05-15','13:19:31'),(1,2,62,3,'HBA1C','',1,'1',500.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:51:40','rakya','2023-05-08','12:46:47'),(1,1,63,4,'Ward Rent/NICU','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-04','18:42:43','rakya','2023-05-08','11:50:33'),(1,2,63,3,'Urine Sugar','',1,'1',10.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:53:14',NULL,NULL,NULL),(1,1,64,4,'Ward Rent/POST OP','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-04','18:43:15','admin','2019-05-15','13:30:14'),(1,2,64,3,'Urine Ketone Body','',1,'1',50.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:55:11',NULL,NULL,NULL),(1,1,65,4,'WARD CONSUMABLES','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-04','18:57:19','admin','2014-01-16','10:04:38'),(1,2,65,3,'Urine C Level','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:57:35',NULL,NULL,NULL),(1,1,66,4,'duty doctor charges','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-16','12:36:55','admin','2019-01-22','18:38:01'),(1,2,66,3,'PUS C/s','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','17:58:40',NULL,NULL,NULL),(1,1,67,4,'betadine/scrub/h2o2/spirit/sterilium/dettol','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-16','12:43:33','admin','2019-01-22','18:34:58'),(1,2,67,3,'Pus gram stain','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','18:00:48',NULL,NULL,NULL),(1,1,68,4,'dressing pads','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-16','12:44:37','rakya','2023-05-08','11:52:04'),(1,2,68,3,'CSF C/S','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-02-11','18:01:51',NULL,NULL,NULL),(1,1,69,4,'infusion pump','',1,'1',300.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-16','12:45:41','admin','2019-01-22','18:39:06'),(1,2,69,3,'APTT','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','admin','2014-03-11','15:25:09','admin','2014-03-11','15:26:21'),(1,1,70,4,'syringe pump','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-16','12:47:21','admin','2014-01-16','09:59:56'),(1,2,70,3,'COVID 19','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2020-08-17','12:59:07','rakya','2020-10-06','21:09:36'),(1,1,71,4,'','',0,'0',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-16','12:48:32','admin','2015-10-30','17:58:45'),(1,2,71,3,'TEST','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2020-08-17','13:03:58',NULL,NULL,NULL),(1,1,72,4,'physiotheraphy charges','',1,'1',100.00,'d','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-16','12:50:55','admin','2014-01-02','13:41:55'),(1,2,72,3,'test 2','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2020-08-17','13:08:03',NULL,NULL,NULL),(1,1,73,4,'warad cross consultaion','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-23','12:14:29','admin','2014-01-02','14:37:41'),(1,2,73,3,'TSH','',1,'1',250.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','rakya','2023-05-08','13:06:21',NULL,NULL,NULL),(1,1,74,4,'Surgeon Charge SBS','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-24','11:44:27','admin','2014-01-02','13:54:40'),(1,2,74,3,'PSA','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:28:37',NULL,NULL,NULL),(1,1,75,4,'Surgeon Charge VSK','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-24','11:44:45','admin','2014-01-02','13:57:26'),(1,2,75,3,'D DIMER','',1,'1',1200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:30:36',NULL,NULL,NULL),(1,1,76,4,'Surgeon Charge BMN','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-24','11:45:00','admin','2014-01-16','09:58:45'),(1,2,76,3,'VIT D','',1,'1',1050.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:32:06',NULL,NULL,NULL),(1,1,77,4,'Surgeon Charge WARAD','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-24','11:45:32','admin','2014-01-16','09:59:11'),(1,2,77,3,'VIT B12','',1,'1',1050.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:33:50',NULL,NULL,NULL),(1,1,78,4,'Surgeon Charge R B BIRADAR','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-24','11:45:50','admin','2014-01-02','13:53:50'),(1,2,78,3,'TROPONIN I','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:37:18',NULL,NULL,NULL),(1,1,79,4,'Surgeon Charge WALIKAR','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-24','11:46:47','admin','2014-01-02','13:59:48'),(1,2,79,3,'B HCG','',1,'1',900.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:39:21',NULL,NULL,NULL),(1,1,80,4,'Surgeon Charge KOTENNAWAR','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-10-24','11:47:11','admin','2014-01-02','13:52:08'),(1,2,80,3,'pH','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:41:02',NULL,NULL,NULL),(1,1,81,4,'TRACHEOSTOMY','',1,'1',10000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-11-30','11:19:57','admin','2014-01-16','10:00:15'),(1,2,81,3,'ADA','',1,'1',700.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:43:06',NULL,NULL,NULL),(1,1,82,4,'suturing','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-12-07','12:58:29','admin','2014-01-16','09:59:43'),(1,2,82,3,'BRUCELLA','',1,'1',700.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:44:54',NULL,NULL,NULL),(1,1,83,4,'TRACTION CHARGES','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2011-12-13','16:32:28','admin','2014-01-16','10:00:49'),(1,2,83,3,'TESTOSTERONE','',1,'1',700.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:46:35',NULL,NULL,NULL),(1,1,84,4,'water bed','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2012-01-03','16:41:45','admin','2014-01-16','10:07:16'),(1,2,84,3,'LH','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:48:21',NULL,NULL,NULL),(1,1,85,4,'visiting dr bhagavati','',1,'1',600.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2012-01-04','12:10:11','admin','2014-01-16','10:04:25'),(1,2,85,3,'PROLACTION','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:49:39',NULL,NULL,NULL),(1,1,86,4,'DR SUNIL BIRADAR CROSS CONSULT','',1,'1',200.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2012-01-15','12:39:00','rakya','2023-05-08','11:53:39'),(1,2,86,3,'FSH','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','N','raveendra','2023-06-11','13:51:03',NULL,NULL,NULL),(1,1,87,4,'IMPLANTS','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2012-02-06','14:41:45','admin','2019-01-22','18:38:40'),(1,1,88,4,'anaesthetist charge upase','',1,'1',100.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','basu','2012-11-21','17:21:44','admin','2019-01-22','18:34:37'),(1,1,89,4,'Crsoss consultation','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','basu','2012-11-26','12:22:37','admin','2019-01-22','18:36:37'),(1,1,90,4,'Instrument','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','basu','2012-11-26','12:23:03','rakya','2023-05-08','13:11:40'),(1,1,91,4,'Injection ICU','',1,'1',150.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','basu','2012-11-26','12:26:12','admin','2019-01-22','18:40:02'),(1,1,92,4,'Surgeon Charge SBS-M','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2012-12-03','09:45:26','admin','2014-01-02','13:55:35'),(1,1,93,4,'Visiting Charges/SBS/GEN-M','',1,'1',400.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2012-12-03','09:47:43','admin','2019-05-15','13:53:39'),(1,1,94,4,'Visiting Charges/SBS/ICU-M','',1,'1',800.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2012-12-03','09:48:38','admin','2014-01-16','10:03:57'),(1,1,95,4,'Tracheostomy Care','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2013-01-04','10:56:47','admin','2014-01-16','10:00:37'),(1,1,96,4,'VENTILATOR SBS','',1,'1',3000.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-01-02','14:15:15','admin','2014-01-16','10:02:26'),(1,1,97,4,'visiting charges/Bage/ICU','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:07:28','admin','2014-12-25','19:21:59'),(1,1,98,4,'Visiting Charges/Bage/GEN','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:11:25',NULL,NULL,NULL),(1,1,99,4,'Visiting Charges/Bage/SPL','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:12:15',NULL,NULL,NULL),(1,1,100,4,'Visiting Charges/Bent/ICU','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:17:02',NULL,NULL,NULL),(1,1,101,4,'Visiting Charges/Bent/GEN','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:17:53',NULL,NULL,NULL),(1,1,102,4,'Visiting Charges/Bent/SPL','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:18:24',NULL,NULL,NULL),(1,1,103,4,'Visiting Charges/Maral/ICU','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:19:10',NULL,NULL,NULL),(1,1,104,4,'Visiting Charges/Maral/GEN','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:19:37',NULL,NULL,NULL),(1,1,105,4,'Visiting Charges/Maral/SPL','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2014-12-25','19:20:02',NULL,NULL,NULL),(1,1,106,4,'X RAY','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2017-03-16','11:09:11','rakya','2023-05-08','11:54:12'),(1,1,107,4,'OPD','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2017-03-16','11:44:43',NULL,NULL,NULL),(1,1,108,4,'Laboratory','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2017-03-16','11:46:51','admin','2019-01-22','18:41:04'),(1,1,109,4,'Drill','',1,'1',500.00,'a','Y','HOSPITAL',1,'Y',0.00,'r','Y','admin','2017-03-16','11:48:23','admin','2019-01-22','18:37:40'),(1,1,110,4,'RT Aspiration / Feeding','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2018-12-15','12:28:28',NULL,NULL,NULL),(1,1,111,4,'Central Line Care','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','admin','2018-12-15','12:33:24','admin','2019-01-22','18:36:11'),(1,1,112,4,'Catheteral Care','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','raveendra','2023-08-21','15:45:42',NULL,NULL,NULL),(1,1,113,4,'Phototherapy','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','raveendra','2023-08-21','15:49:37',NULL,NULL,NULL),(1,1,114,4,'Isoflurance','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','raveendra','2023-08-21','15:51:33',NULL,NULL,NULL),(1,1,115,4,'Physiotherapy','',1,'1',0.00,'a','Y','HOSPITAL',1,'N',0.00,'r','Y','raveendra','2023-08-21','15:53:38',NULL,NULL,NULL),(2,1,1,1,'First Consultation','Initial Specialist OPD Consultation',1,'Visit',350.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,1,2,'12-Lead Digital ECG','Resting Electrocardiogram with Report',1,'Test',250.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,1,3,'Complete Blood Count (CBC + ESR)','Automated 5-Part Differential CBC',1,'Test',350.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,1,4,'IPD Admission Charges','In-Patient File & Admission Fee',1,'Admit',500.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,1,5,'IPD Advance Deposit','Generic IPD Advance',1,'Receipt',5000.00,'a','Y',NULL,0,'Y',0.00,'n','N',NULL,NULL,NULL,NULL,NULL,NULL),(2,2,1,3,'USG Abdomen & Pelvis','Whole Abdomen Ultrasound Scan',1,'Scan',1100.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,2,1,4,'Operation Theatre Charges','Modular OT Facility',1,'Proc',8500.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,3,1,3,'CT Brain (Plain)','Multi-Slice Spiral CT Head',1,'Scan',1800.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,101,1,1,'First Consultation','First OPD Visit Consultation',1,'Visit',350.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,102,1,1,'First Consultation','First OPD Visit Consultation',1,'Visit',400.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,103,1,1,'First Consultation','First OPD Visit Consultation',1,'Visit',400.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,104,1,1,'First Consultation','First OPD Visit Consultation',1,'Visit',300.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,105,1,1,'First Consultation','First OPD Visit Consultation',1,'Visit',600.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,1,2,1,'Follow-up Consultation','Follow-up Review Consultation',1,'Visit',150.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,2,2,'Nebulisation Charge','Bronchodilator Nebulisation Session',1,'Session',100.00,'a','Y',NULL,0,'N',0.00,'n','N',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,2,3,'HbA1c (Glycosylated Haemoglobin)','HPLC Method Diabetic Control',1,'Test',550.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,2,4,'General Ward Room Rent','General Ward Bed per Day',1,'Day',1200.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,2,2,3,'Digital X-Ray Chest PA View','CR/DR High Definition Chest X-Ray',1,'View',400.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,2,2,4,'Surgeon Professional Fee','Primary Operating Surgeon',1,'Proc',12000.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,3,2,3,'HRCT Thorax (Chest)','High-Resolution Chest CT',1,'Scan',3200.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,101,2,1,'Follow-up Consultation','Follow-up OPD Visit Consultation',1,'Visit',150.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,102,2,1,'Follow-up Consultation','Follow-up OPD Visit Consultation',1,'Visit',200.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,103,2,1,'Follow-up Consultation','Follow-up OPD Visit Consultation',1,'Visit',200.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,104,2,1,'Follow-up Consultation','Follow-up OPD Visit Consultation',1,'Visit',150.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,105,2,1,'Follow-up Consultation','Follow-up OPD Visit Consultation',1,'Visit',300.00,'a','Y','OPD Wing',1,'N',0.00,'r','Y','1','2026-11-11','20:21:23',NULL,NULL,NULL),(2,1,3,2,'Wound Dressing (Major)','Sterile Surgical Dressing',1,'Proc',300.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,3,3,'Lipid Profile (Complete)','Cholesterol, Triglycerides, HDL, LDL, VLDL',1,'Panel',650.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,3,4,'Private / Deluxe Room Rent','AC Private Room per Day',1,'Day',2800.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,2,3,3,'2D Echo with Colour Doppler','Cardiac Echocardiography',1,'Scan',1600.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,2,3,4,'Anaesthetist Charges','Peri-Operative Anaesthesia',1,'Proc',3500.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,3,3,3,'1.5T MRI Brain Plain','High-Field MRI Brain Study',1,'Scan',4200.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,4,2,'IV Cannulation & Infusion','Day-care IV Fluid Administration',1,'Proc',200.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,4,3,'Liver Function Test (LFT)','Bilirubin, SGOT, SGPT, ALP, Proteins',1,'Panel',600.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,4,4,'ICU Bed & Ventilator Care','Intensive Care Unit per Day',1,'Day',4500.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,3,4,3,'1.5T MRI Lumbar Spine (L-S Spine)','MRI Lumbo-Sacral Spine',1,'Scan',4500.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,5,3,'Renal Function Test (KFT / RFT)','Urea, Creatinine, Uric Acid, Electrolytes',1,'Panel',550.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,5,4,'Consultant Daily Rounds','Specialist IPD Visit',1,'Visit',500.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,6,3,'Thyroid Profile (T3, T4, TSH)','CLIA Quantitative Assay',1,'Panel',500.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(2,1,6,4,'Nursing & Monitor Charges','Daily Ward Nursing & Vitals',1,'Day',600.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,1,1,'First Consultation','General Consultation',1,'Visit',250.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,1,2,'IM / IV Injection','Single Injection Administration',1,'Proc',80.00,'a','Y',NULL,0,'N',0.00,'n','N',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,1,3,'Complete Blood Count (CBC)','Routine Haemogram',1,'Test',280.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,1,4,'IPD Admission Fee','In-Patient Admission Registration',1,'Admit',250.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,1,5,'IPD Advance Deposit','Generic IPD Advance Payment',1,'Receipt',2000.00,'a','Y',NULL,0,'Y',0.00,'n','N',NULL,NULL,NULL,NULL,NULL,NULL),(3,2,1,1,'First Consultation','Paediatric Consultation',1,'Visit',300.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,2,1,'Follow-up Consultation','Follow-up Consultation',1,'Visit',250.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,2,2,'Dressing (Minor)','Sterile Wound Dressing',1,'Proc',150.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,2,3,'Fasting Blood Sugar (FBS)','Glucometer / Lab FBS',1,'Test',90.00,'a','N',NULL,0,'N',0.00,'n','N',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,2,4,'General Bed Rent','Daily Bed & Nursing Stay Charge',1,'Day',800.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,2,2,1,'Follow-up Consultation','Paediatric Follow-up',1,'Visit',300.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,3,2,'12-Lead ECG','Resting ECG',1,'Test',200.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,3,3,'Urine Routine Microscopy','Urine Routine Analysis',1,'Test',120.00,'a','N',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,3,4,'Doctor Daily Rounds','In-Patient Consultant Visit',1,'Visit',350.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL),(3,1,4,4,'IV Infusion & Monitoring','24-Hr Ward Nursing Care',1,'Day',400.00,'a','Y',NULL,0,'N',0.00,'n','Y',NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `rt_service` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_0900_ai_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 @`localhost`*/ /*!50003 TRIGGER `trg_service_update_log` AFTER UPDATE ON `rt_service` FOR EACH ROW BEGIN
    INSERT INTO rt_service_audit_log (HospitalId, Service_ID, Old_Amount, New_Amount, Update_Date, Update_User, Action)
    VALUES (NEW.HospitalId, NEW.Service_ID, OLD.Service_Amount, NEW.Service_Amount, NOW(), NEW.Update_UserID, 'UPDATE');
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `rt_service_account_split`
--

DROP TABLE IF EXISTS `rt_service_account_split`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_service_account_split` (
  `SplitId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `DC_ID` int NOT NULL,
  `Department_ID` int NOT NULL,
  `Service_ID` int NOT NULL,
  `Staff_ID` varchar(20) NOT NULL DEFAULT '',
  `Account_ID` int NOT NULL,
  `Percentage` decimal(6,2) NOT NULL DEFAULT '100.00',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `CreatedBy` varchar(50) NOT NULL DEFAULT 'Admin',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`SplitId`),
  KEY `idx_srv_acct_split` (`HospitalId`,`DC_ID`,`Department_ID`,`Service_ID`,`Staff_ID`)
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_service_account_split`
--

LOCK TABLES `rt_service_account_split` WRITE;
/*!40000 ALTER TABLE `rt_service_account_split` DISABLE KEYS */;
INSERT INTO `rt_service_account_split` VALUES (1,1,4,2,1,'',1,40.00,'a','admin','2026-12-11 23:37:13'),(2,1,4,2,1,'',2,60.00,'a','admin','2026-12-11 23:37:13'),(3,1,4,2,1,'',1,40.00,'a','admin','2026-12-11 23:37:34'),(4,1,4,2,1,'',2,60.00,'a','admin','2026-12-11 23:37:34'),(5,1,3,2,1,'',1,70.00,'a','Admin','2026-12-11 23:47:04'),(6,1,3,2,1,'',2,30.00,'a','Admin','2026-12-11 23:47:04'),(7,1,0,0,0,'16',1,35.00,'a','admin','2026-12-12 00:31:40'),(8,1,0,0,0,'2',1,35.00,'a','admin','2026-12-12 00:31:40'),(9,1,0,0,0,'3',1,35.00,'a','admin','2026-12-12 00:31:40'),(10,1,0,0,0,'4',1,35.00,'a','admin','2026-12-12 00:31:40'),(11,1,0,0,0,'5',1,35.00,'a','admin','2026-12-12 00:31:40'),(12,1,0,0,0,'6',1,35.00,'a','admin','2026-12-12 00:31:40'),(13,1,0,0,0,'8',1,35.00,'a','admin','2026-12-12 00:31:40'),(14,1,0,0,0,'9',1,35.00,'a','admin','2026-12-12 00:31:40'),(22,1,0,0,0,'16',16,65.00,'a','admin','2026-12-12 00:31:40'),(23,1,0,0,0,'2',2,65.00,'a','admin','2026-12-12 00:31:40'),(24,1,0,0,0,'3',3,65.00,'a','admin','2026-12-12 00:31:40'),(25,1,0,0,0,'4',4,65.00,'a','admin','2026-12-12 00:31:40'),(26,1,0,0,0,'5',5,65.00,'a','admin','2026-12-12 00:31:40'),(27,1,0,0,0,'6',6,65.00,'a','admin','2026-12-12 00:31:40'),(28,1,0,0,0,'8',8,65.00,'a','admin','2026-12-12 00:31:40'),(29,1,0,0,0,'9',9,65.00,'a','admin','2026-12-12 00:31:40'),(37,2,0,0,0,'D101',1,30.00,'a','dhanush.admin','2026-12-12 00:31:40'),(38,2,0,0,0,'D102',1,30.00,'a','dhanush.admin','2026-12-12 00:31:40'),(39,2,0,0,0,'D103',1,30.00,'a','dhanush.admin','2026-12-12 00:31:40'),(40,2,0,0,0,'D104',1,30.00,'a','dhanush.admin','2026-12-12 00:31:40'),(41,2,0,0,0,'D105',1,30.00,'a','dhanush.admin','2026-12-12 00:31:40'),(44,2,0,0,0,'D101',3,70.00,'a','dhanush.admin','2026-12-12 00:31:40'),(45,2,0,0,0,'D102',4,70.00,'a','dhanush.admin','2026-12-12 00:31:40'),(46,2,0,0,0,'D103',5,70.00,'a','dhanush.admin','2026-12-12 00:31:40'),(47,2,0,0,0,'D104',6,70.00,'a','dhanush.admin','2026-12-12 00:31:40'),(48,2,0,0,0,'D105',7,70.00,'a','dhanush.admin','2026-12-12 00:31:40');
/*!40000 ALTER TABLE `rt_service_account_split` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_service_audit_log`
--

DROP TABLE IF EXISTS `rt_service_audit_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_service_audit_log` (
  `LogID` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `Service_ID` int NOT NULL,
  `Old_Amount` decimal(7,2) DEFAULT NULL,
  `New_Amount` decimal(7,2) DEFAULT NULL,
  `Update_Date` datetime DEFAULT CURRENT_TIMESTAMP,
  `Update_User` varchar(50) DEFAULT NULL,
  `Action` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`LogID`)
) ENGINE=InnoDB AUTO_INCREMENT=54 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_service_audit_log`
--

LOCK TABLES `rt_service_audit_log` WRITE;
/*!40000 ALTER TABLE `rt_service_audit_log` DISABLE KEYS */;
INSERT INTO `rt_service_audit_log` VALUES (1,1,11,0.00,10.00,'2025-12-29 18:27:28','admin','UPDATE'),(2,1,11,10.00,0.00,'2025-12-29 18:27:29','admin','UPDATE'),(3,1,1,0.00,120.00,'2026-11-11 18:34:57','admin','UPDATE'),(4,1,4,0.00,120.00,'2026-11-11 18:34:57','rakya','UPDATE'),(5,1,5,0.00,120.00,'2026-11-11 18:34:57','admin','UPDATE'),(6,1,2,0.00,280.00,'2026-11-11 18:34:57','admin','UPDATE'),(7,1,7,0.00,280.00,'2026-11-11 18:34:57','admin','UPDATE'),(8,1,8,0.00,280.00,'2026-11-11 18:34:57','raveendra','UPDATE'),(9,1,14,0.00,280.00,'2026-11-11 18:34:57','admin','UPDATE'),(10,1,3,0.00,200.00,'2026-11-11 18:34:57',NULL,'UPDATE'),(11,1,9,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(12,1,10,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(13,1,11,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(14,1,12,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(15,1,13,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(16,1,15,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(17,1,16,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(18,1,17,0.00,200.00,'2026-11-11 18:34:57','raveendra','UPDATE'),(19,1,18,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(20,1,19,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(21,1,20,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(22,1,21,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(23,1,22,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(24,1,23,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(25,1,24,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(26,1,25,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(27,1,26,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(28,1,27,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(29,1,28,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(30,1,29,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(31,1,30,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(32,1,31,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(33,1,32,0.00,200.00,'2026-11-11 18:34:57','admin','UPDATE'),(34,1,70,0.00,200.00,'2026-11-11 18:34:57','rakya','UPDATE'),(35,1,71,0.00,200.00,'2026-11-11 18:34:57',NULL,'UPDATE'),(36,1,72,0.00,200.00,'2026-11-11 18:34:57',NULL,'UPDATE'),(37,1,12,0.00,150.00,'2026-11-11 18:34:57','admin','UPDATE'),(38,1,13,0.00,150.00,'2026-11-11 18:34:57','admin','UPDATE'),(39,1,18,0.00,150.00,'2026-11-11 18:34:57',NULL,'UPDATE'),(40,1,19,0.00,150.00,'2026-11-11 18:34:57','raveendra','UPDATE'),(41,1,20,0.00,150.00,'2026-11-11 18:34:57',NULL,'UPDATE'),(42,1,1,0.00,300.00,'2026-11-11 20:21:23','admin','UPDATE'),(43,1,1,0.00,300.00,'2026-11-11 20:21:23','admin','UPDATE'),(44,1,1,0.00,300.00,'2026-11-11 20:21:23',NULL,'UPDATE'),(45,1,2,0.00,150.00,'2026-11-11 20:21:23','admin','UPDATE'),(46,1,2,0.00,150.00,'2026-11-11 20:21:23','admin','UPDATE'),(47,1,2,0.00,150.00,'2026-11-11 20:21:23',NULL,'UPDATE'),(48,1,1,250.00,350.00,'2026-11-11 20:33:47','priya.desk01','UPDATE'),(49,1,1,250.00,350.00,'2026-11-11 20:33:47','priya.desk01','FIRST_CONS_FEE'),(50,1,2,150.00,180.00,'2026-11-11 20:33:47','priya.desk01','UPDATE'),(51,1,2,150.00,180.00,'2026-11-11 20:33:47','priya.desk01','FOLLOWUP_CONS_FEE'),(52,1,1,0.00,1000.00,'2026-12-11 23:37:13','admin','UPDATE'),(53,1,1,0.00,15000.00,'2026-12-11 23:37:13','admin','UPDATE');
/*!40000 ALTER TABLE `rt_service_audit_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_service_patient_group`
--

DROP TABLE IF EXISTS `rt_service_patient_group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_service_patient_group` (
  `HospitalId` bigint NOT NULL,
  `DC_ID` int NOT NULL,
  `Department_ID` int NOT NULL,
  `Service_ID` int NOT NULL,
  `PatientGrp_ID` int NOT NULL,
  `PatientSubGrp_ID` int NOT NULL DEFAULT '0',
  `Service_Amt` decimal(12,2) NOT NULL DEFAULT '0.00',
  `Status` char(1) NOT NULL DEFAULT 'a',
  `UpdatedBy` varchar(50) DEFAULT 'Admin',
  `UpdatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`HospitalId`,`DC_ID`,`Department_ID`,`Service_ID`,`PatientGrp_ID`,`PatientSubGrp_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_service_patient_group`
--

LOCK TABLES `rt_service_patient_group` WRITE;
/*!40000 ALTER TABLE `rt_service_patient_group` DISABLE KEYS */;
INSERT INTO `rt_service_patient_group` VALUES (1,3,2,1,8,7,90.00,'a','admin','2026-12-11 23:37:13'),(1,3,2,2,8,7,150.00,'a','admin','2026-12-11 23:37:13'),(1,4,1,1,7,6,850.00,'a','admin','2026-12-11 23:37:13'),(1,4,1,24,5,5,2200.00,'a','admin','2026-12-11 23:37:13');
/*!40000 ALTER TABLE `rt_service_patient_group` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_staff`
--

DROP TABLE IF EXISTS `rt_staff`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_staff` (
  `HospitalId` bigint NOT NULL,
  `staff_ID` varchar(10) NOT NULL DEFAULT '',
  `staff_name` varchar(200) NOT NULL DEFAULT '',
  `date_of_birth` date DEFAULT NULL,
  `sex` varchar(6) NOT NULL DEFAULT 'Female',
  `job_category_ID` int NOT NULL DEFAULT '0',
  `status` varchar(10) NOT NULL DEFAULT 'Active',
  `create_user_ID` varchar(50) NOT NULL DEFAULT '',
  `create_dt_tm` datetime DEFAULT NULL,
  `update_user_ID` varchar(50) NOT NULL DEFAULT '',
  `update_dt_tm` datetime DEFAULT NULL,
  `Specialization` text NOT NULL,
  `Qualification` varchar(255) NOT NULL DEFAULT '0',
  `Qual_ID` int NOT NULL DEFAULT '0',
  `DefaultAccountId` int DEFAULT NULL,
  `HprDoctorId` varchar(40) DEFAULT NULL,
  `MedicalCouncilRegNo` varchar(60) DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`staff_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_staff`
--

LOCK TABLES `rt_staff` WRITE;
/*!40000 ALTER TABLE `rt_staff` DISABLE KEYS */;
INSERT INTO `rt_staff` VALUES (1,'1','Hospital Acc','1975-02-01','Male',4,'Inactive','admin','2005-04-01 11:07:26','ADMIN','2014-01-01 16:39:37','Surgeon ','MS Mch Neuro',2,NULL,'19-4821-0001-0001','KMC-64101'),(1,'10','Dr SBS','1975-02-01','Male',1,'Inactive','admin','2013-11-27 15:11:57','admin','2016-02-25 11:11:09','','MS Mch Neuro',2,NULL,'19-4821-0001-0010','KMC-64110'),(1,'11','Dr BMN','1975-02-01','Male',1,'Inactive','admin','2013-11-27 15:13:28','admin','2016-02-25 11:11:18','','MS Mch Pead',3,NULL,'19-4821-0001-0011','KMC-64111'),(1,'12','Dr VSK','1975-02-01','Male',1,'Inactive','admin','2013-11-27 15:14:40','admin','2016-02-25 11:11:23','','MS Mch Uro',4,NULL,'19-4821-0001-0012','KMC-64112'),(1,'13','Dr MMP','1975-02-01','Male',1,'Inactive','admin','2013-11-27 15:15:46','admin','2016-02-25 11:11:33','','MBBS. MD PAED',5,NULL,'19-4821-0001-0013','KMC-64113'),(1,'14','Dr. Arati B','1975-02-01','Male',1,'Active','admin','2013-11-28 16:33:04','admin','2014-01-15 13:42:36','','MS Mch Neuro',2,NULL,'19-4821-0001-0014','KMC-64114'),(1,'15','Dr. Sanjeevini','1975-02-01','Male',1,'Active','admin','2013-12-07 13:18:58','admin','2019-01-22 18:50:28','','MS Mch Neuro',2,NULL,'19-4821-0001-0015','KMC-64115'),(1,'16','Dr Siddu Sonnad','1975-02-01','Male',1,'Active','admin','2014-01-01 10:14:00','rakya','2023-05-08 12:23:53','','MS Mch Neuro',2,16,'19-4821-0001-0016','KMC-64116'),(1,'17','Dr.Rajkumar Bagewadi','1975-02-01','Male',1,'Active','admin','2014-12-25 18:53:10','admin','2014-12-25 18:53:10','','MS ORTHO',7,NULL,'19-4821-0001-0017','KMC-64117'),(1,'18','Dr.Sunil Roodagi','1975-02-01','Male',1,'Inactive','admin','2014-12-25 19:14:56','admin','2019-01-22 18:11:56','','MBBS. MD PAED',5,NULL,'19-4821-0001-0018','KMC-64118'),(1,'19','Dr. Maralasiddappa','1975-02-01','Male',1,'Active','admin','2014-12-25 19:16:24','admin','2014-12-25 19:16:24','','MBBS',1,NULL,'19-4821-0001-0019','KMC-64119'),(1,'2','Dr Babugouda Nyamannavar','1975-04-01','Male',1,'Active','admin','2009-01-19 15:13:33','priya.desk01','2026-11-11 20:33:47','Consultant Specialist','MS Mch Pead',3,2,'19-4821-0001-0002','KMC-64102'),(1,'20','Dr. sunil Roodagi','1975-02-01','Male',17,'Inactive','admin','2015-10-30 16:45:41','admin','2019-01-22 18:12:03','','MBBS. MD PAED',5,NULL,'19-4821-0001-0020','KMC-64120'),(1,'21','Dr Sunil Roudagi','1975-02-01','Male',1,'Inactive','admin','2019-01-22 17:55:04','admin','2019-01-22 18:56:02','','MS Mch Neuro',2,NULL,'19-4821-0001-0021','KMC-64121'),(1,'3','Dr Vinay Kundaragi','1975-04-01','Male',1,'Active','admin','2011-08-31 09:50:20','admin','2013-12-07 13:43:00','','MS Mch Pead',3,3,'19-4821-0001-0003','KMC-64103'),(1,'4','DR M M PATIL','1975-02-01','Male',1,'Active','admin','2011-09-26 19:16:07','admin','2011-09-27 12:27:29','','MS Mch Uro',4,4,'19-4821-0001-0004','KMC-64104'),(1,'5','Dr. Mallikarjun. V. Patil','1975-02-01','Male',1,'Inactive','admin','2011-10-11 17:40:00','admin','2018-12-15 12:41:57','','MS ORTHO',7,5,'19-4821-0001-0005','KMC-64105'),(1,'6','Dr Meenakshi Sonnad','1983-08-19','Female',1,'Active','admin','2013-03-08 13:23:11','admin','2013-03-08 13:49:36','','MBBS, DOMS',8,6,'19-4821-0001-0006','KMC-64106'),(1,'7','Dr sanjeevini','1975-02-01','Male',1,'Active','admin','2013-09-25 16:44:16','rakya','2023-05-08 13:18:56','','MS Mch Neuro',2,NULL,'19-4821-0001-0007','KMC-64107'),(1,'8','Dr NITHIN TIKARE','1975-02-01','Male',1,'Active','admin','2013-10-26 10:49:43','admin','2018-12-15 12:43:15','','MBBS. MD PAED',5,8,'19-4821-0001-0008','KMC-64108'),(1,'9','Dr.Santosh Byakod','1975-02-01','Male',1,'Inactive','admin','2013-10-26 16:04:20','admin','2018-12-15 12:43:06','','MBBS. MD PAED',5,9,'19-4821-0001-0009','KMC-64109'),(2,'D101','Dr. Arvind Deshpande','1978-05-12','Male',1,'Active','admin','2026-11-11 18:34:57','admin','2026-11-11 18:34:57','General Medicine & Diabetology','MBBS, MD (Internal Medicine)',1,3,'19-4821-0002-D101','KMC-64301'),(2,'D102','Dr. Kavita Nadkarni','1983-09-20','Female',1,'Active','admin','2026-11-11 18:34:57','admin','2026-11-11 18:34:57','Obstetrics & Gynaecology','MBBS, MS (OBG), FMAS',1,4,'19-4821-0002-D102','KMC-64302'),(2,'D103','Dr. Mahesh Patil','1975-11-04','Male',1,'Active','admin','2026-11-11 18:34:57','admin','2026-11-11 18:34:57','Orthopaedics & Joint Replacement','MBBS, MS (Ortho), DNB',1,5,'19-4821-0002-D103','KMC-64303'),(2,'D104','Dr. Sneha Kulkarni','1988-02-15','Female',1,'Active','admin','2026-11-11 18:34:57','admin','2026-11-11 18:34:57','Paediatrics & Neonatology','MBBS, MD (Paed), IAP Fellow',1,6,'19-4821-0002-D104','KMC-64304'),(2,'D105','Dr. Rajeshwar Rao','1972-07-28','Male',1,'Active','admin','2026-11-11 18:34:57','admin','2026-11-11 18:34:57','Cardiology & Non-Invasive Echo','MBBS, MD, DM (Cardiology)',1,7,'19-4821-0002-D105','KMC-64305'),(3,'S1','Dr. Raghuveer Sharma','1980-04-14','Male',1,'Active','admin','2026-12-11 23:37:13','admin','2026-12-11 23:37:13','Family Medicine & Diabetology','MBBS, DFM',1,NULL,'19-4821-0003-00S1','KMC-64301'),(3,'S2','Dr. Ananya Rao','1986-08-22','Female',1,'Active','admin','2026-12-11 23:37:13','admin','2026-12-11 23:37:13','Paediatrics & General Care','MBBS, DCH',1,NULL,'19-4821-0003-00S2','KMC-64302');
/*!40000 ALTER TABLE `rt_staff` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_staff_visit`
--

DROP TABLE IF EXISTS `rt_staff_visit`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_staff_visit` (
  `VisitId` bigint NOT NULL AUTO_INCREMENT,
  `HospitalId` bigint NOT NULL,
  `IPD_Registration_No` int NOT NULL,
  `Staff_ID` varchar(20) NOT NULL,
  `VisitDate` date NOT NULL DEFAULT (curdate()),
  `VisitTime` time NOT NULL DEFAULT (curtime()),
  `VisitAmount` decimal(10,2) NOT NULL DEFAULT '500.00',
  `Notes` varchar(255) DEFAULT NULL,
  `CreatedBy` varchar(50) NOT NULL DEFAULT 'Reception',
  `CreatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`VisitId`),
  KEY `idx_staff_visit_ipd` (`HospitalId`,`IPD_Registration_No`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_staff_visit`
--

LOCK TABLES `rt_staff_visit` WRITE;
/*!40000 ALTER TABLE `rt_staff_visit` DISABLE KEYS */;
/*!40000 ALTER TABLE `rt_staff_visit` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rt_staffqualification`
--

DROP TABLE IF EXISTS `rt_staffqualification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_staffqualification` (
  `HospitalId` bigint NOT NULL,
  `StaffQual_ID` int NOT NULL DEFAULT '0',
  `StaffQual_Name` char(255) NOT NULL DEFAULT '',
  `StaffQual_Description` char(255) NOT NULL DEFAULT '',
  `CreateUser` char(100) NOT NULL DEFAULT '',
  `CreateDate` date DEFAULT NULL,
  `CreateTime` time DEFAULT NULL,
  `UpdateUser` char(100) NOT NULL DEFAULT '',
  `UpdateDate` date DEFAULT NULL,
  `UpdateTime` time DEFAULT NULL,
  PRIMARY KEY (`HospitalId`,`StaffQual_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_staffqualification`
--

LOCK TABLES `rt_staffqualification` WRITE;
/*!40000 ALTER TABLE `rt_staffqualification` DISABLE KEYS */;
INSERT INTO `rt_staffqualification` VALUES (1,1,'MBBS','','admin',NULL,'00:00:09','admin',NULL,'00:00:09'),(1,2,'MS Mch Neuro','','admin',NULL,'00:00:09','admin',NULL,'00:00:09'),(1,3,'MS Mch Pead','','admin',NULL,'00:00:09','admin',NULL,'00:00:09'),(1,4,'MS Mch Uro','','admin',NULL,'00:00:09','admin',NULL,'00:00:09'),(1,5,'MBBS. MD PAED','','admin',NULL,'00:00:19','admin',NULL,'00:00:19'),(1,6,'MD GENERAL MEDICINE','','admin',NULL,'00:00:16','admin',NULL,'00:00:16'),(1,7,'MS ORTHO','','admin',NULL,'00:00:17','admin',NULL,'00:00:17'),(1,8,'MBBS, DOMS','','admin',NULL,'00:00:13','admin',NULL,'00:00:13'),(1,9,'MBBS, MD, IDCCM','Critical Care Fellowship','Admin','2026-12-12','00:45:56','Admin','2026-12-12','00:45:56'),(1,10,'MBBS, MD, IDCCM','Critical Care Fellowship','Admin','2026-12-12','00:46:31','Admin','2026-12-12','00:46:31'),(1,11,'MBBS, MD, IDCCM','Critical Care Fellowship','Admin','2026-12-12','00:46:59','Admin','2026-12-12','00:46:59'),(2,1,'MBBS','Bachelor of Medicine & Surgery','admin','2026-12-12','00:31:40','admin','2026-12-12','00:31:40'),(2,2,'MBBS, MD (Internal Medicine)','General Medicine Specialist','admin','2026-12-12','00:31:40','admin','2026-12-12','00:31:40'),(2,3,'MBBS, MS (Ortho)','Orthopaedic Surgeon','admin','2026-12-12','00:31:40','admin','2026-12-12','00:31:40'),(2,4,'MBBS, MS (OBG)','Obstetrics & Gynaecology','admin','2026-12-12','00:31:40','admin','2026-12-12','00:31:40'),(2,5,'MBBS, MD, DM (Cardiology)','Super-Specialist Cardiologist','admin','2026-12-12','00:31:40','admin','2026-12-12','00:31:40'),(3,1,'MBBS, DFM','Family Medicine Physician','admin','2026-12-12','00:31:40','admin','2026-12-12','00:31:40'),(3,2,'MBBS, DCH','Paediatrics Specialist','admin','2026-12-12','00:31:40','admin','2026-12-12','00:31:40');
/*!40000 ALTER TABLE `rt_staffqualification` ENABLE KEYS */;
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
-- Table structure for table `rt_ward`
--

DROP TABLE IF EXISTS `rt_ward`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rt_ward` (
  `HospitalId` bigint NOT NULL,
  `Ward_ID` int NOT NULL,
  `Ward_Name` varchar(120) NOT NULL,
  `Ward_Description` varchar(255) DEFAULT NULL,
  `Ward_Type` varchar(40) NOT NULL DEFAULT 'GENERAL',
  `RegistrationDepartment_ID` int NOT NULL DEFAULT '1',
  `RegistrationService_ID` int NOT NULL DEFAULT '1',
  `RoomRentDeptID` int NOT NULL DEFAULT '1',
  `RoomRentServiceID` int NOT NULL DEFAULT '1',
  `Status` char(1) NOT NULL DEFAULT 'a',
  PRIMARY KEY (`HospitalId`,`Ward_ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rt_ward`
--

LOCK TABLES `rt_ward` WRITE;
/*!40000 ALTER TABLE `rt_ward` DISABLE KEYS */;
INSERT INTO `rt_ward` VALUES (1,1,'General Ward','Multi-bed Male & Female General Ward','GENERAL',1,23,1,1,'a'),(1,2,'Special AC Ward','Private Air-Conditioned Suites','PRIVATE',1,23,1,24,'a'),(1,3,'Adult ICU','24x7 Intensive Care with Ventilators','ICU',1,23,1,2,'a'),(1,4,'NICU / PICU','Neonatal & Paediatric Critical Care','NICU',1,23,1,25,'a'),(2,1,'General Ward','General In-Patient Ward','GENERAL',1,1,1,2,'a'),(2,2,'Deluxe Private Rooms','AC Private Suites with Attendant Couch','PRIVATE',1,1,1,3,'a'),(2,3,'Cardiac & Surgical ICU','Monitored Critical Care Beds','ICU',1,1,1,4,'a'),(3,1,'General Nursing Ward','6-Bed Short-Stay Nursing Ward','GENERAL',1,1,1,2,'a');
/*!40000 ALTER TABLE `rt_ward` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'fintal_billing'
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
