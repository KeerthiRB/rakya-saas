-- =============================================================================
-- Rakya Cloud Microservices: Isolated Platform Database (rakya_platform)
-- Owned exclusively by: rakya-platform-svc (:5171)
-- Holds: Multi-Tenant Hospital Settings, SaaS Packages, Tenant Licenses/Quotas,
--        79 Legacy Functionalities, Role Levels (L0-L5), and User Accounts
-- =============================================================================

CREATE DATABASE IF NOT EXISTS rakya_platform
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE rakya_platform;

CREATE TABLE IF NOT EXISTS rakya_platform.rt_tenant_settings   LIKE fintal_billing.rt_tenant_settings;
CREATE TABLE IF NOT EXISTS rakya_platform.rt_saas_package      LIKE fintal_billing.rt_saas_package;
CREATE TABLE IF NOT EXISTS rakya_platform.rt_tenant_license    LIKE fintal_billing.rt_tenant_license;
CREATE TABLE IF NOT EXISTS rakya_platform.rt_license_audit     LIKE fintal_billing.rt_license_audit;
CREATE TABLE IF NOT EXISTS rakya_platform.rt_functionality     LIKE fintal_billing.rt_functionality;
CREATE TABLE IF NOT EXISTS rakya_platform.rt_access_table      LIKE fintal_billing.rt_access_table;
CREATE TABLE IF NOT EXISTS rakya_platform.rt_user_accounts     LIKE fintal_billing.rt_user_accounts;

REPLACE INTO rakya_platform.rt_tenant_settings   SELECT * FROM fintal_billing.rt_tenant_settings;
REPLACE INTO rakya_platform.rt_saas_package      SELECT * FROM fintal_billing.rt_saas_package;
REPLACE INTO rakya_platform.rt_tenant_license    SELECT * FROM fintal_billing.rt_tenant_license;
REPLACE INTO rakya_platform.rt_license_audit     SELECT * FROM fintal_billing.rt_license_audit;
REPLACE INTO rakya_platform.rt_functionality     SELECT * FROM fintal_billing.rt_functionality;
REPLACE INTO rakya_platform.rt_access_table      SELECT * FROM fintal_billing.rt_access_table;
REPLACE INTO rakya_platform.rt_user_accounts     SELECT * FROM fintal_billing.rt_user_accounts;

SELECT 'rakya_platform DB Initialized Successfully' AS Status,
       (SELECT COUNT(*) FROM rakya_platform.rt_tenant_settings) AS Tenants,
       (SELECT COUNT(*) FROM rakya_platform.rt_access_table) AS Roles,
       (SELECT COUNT(*) FROM rakya_platform.rt_user_accounts) AS Users,
       (SELECT COUNT(*) FROM rakya_platform.rt_functionality) AS Functionalities;
