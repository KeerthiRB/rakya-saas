# Fintal SaaS Database Notes

## 1. Inputs Considered
- **Legacy schema**: `current_fintal_mysql` (209 tables, listed via MCP on 2025-12-01).
- **Target operational schema**: `mod_fintal_mysql` (currently empty, ready for migrations).
- **Patient master schema**: `patients_info_db` (28 tables such as `pi_master`, `pi_address`, `hospitals`).
- **Windows client evidence**: Queries embedded in `all-master/all-master/Fintal/InvestigationBilling.vb` (e.g., lines 1938-1970, 2845-2867, 3291-3652, 4091-4104) showing how tables are used today.

## 2. Key Findings
- Patient demographics are duplicated in `rt_patient_info`, `rt_patient_contact`, `rt_patient_group`, etc., even though SaaS has a centralized patient graph in `patients_info_db.pi_master` and `hospitalpatientmap`.
- Most operational tables (`rt_*`) are single-tenant by design (no tenant/facility keys, lots of `DC_ID` magic numbers), preventing SaaS isolation.
- Dozens of `temp_*` and `r_*` tables act as staging caches for Crystal Reports/WinForms (see receipt generation at `InvestigationBilling.vb` lines 2845-2867). These should disappear once the React/.NET stack emits reports directly from APIs.
- Sequence tracking (`rt_receipt_number*`, `rt_patientcodeintrecptno`, etc.) is global, so numbering will clash in SaaS unless replaced with tenant-aware sequences.

## 3. Tables Requiring SaaS Remediation
| Legacy table(s) | Observed Windows usage | SaaS migration action |
| --- | --- | --- |
| `rt_patient_info`, `rt_patient_contact`, `rt_patient_group`, `rt_patient_subgroup`, `rt_patient_occupation` | Queried together to hydrate registration grids (`InvestigationBilling.vb` 1938-1964) and age/sex lookups. | Replace with joins into `patients_info_db.pi_master`, `pi_address`, `pi_contactnumber`, `hospitalpatientmap`. Introduce `tenant_patient_link` table in `mod_fintal_mysql` with columns (`tenant_id`, `facility_id`, `patient_guid BINARY(16)`, `legacy_pid`, `status`). Drop `Year/Month/Day/Hour` columns in favor of computed age; enforce `patient_guid` FK instead of free-form PID strings. |
| `rt_global_patient_map` | Only stores `PID` ↔ `Global_ID`. | Upgrade to hold `patient_guid` plus source system metadata, or drop once `tenant_patient_link` is in place. |
| `rt_billing_master`, `rt_billing_detail`, `rt_billing_credit_*`, `rt_advance`, `rt_patient_balance` | Billing workflow inserts/updates via ADO.NET (`InvestigationBilling.vb` 3291-3652, 2005, 3727). | Add columns: `tenant_id`, `facility_id`, `visit_id` (FK to IPD/OPD visit), `patient_guid`, `currency_code`, `tax_amount`, `payment_channel`, `status` ENUM. Replace implicit `DC_ID` usage with FK to `department_category`. Move audit fields to UTC `created_at/updated_at`. Replace string `Account_Transaction_ID` with FK to new `ledger_entries`. |
| `rt_department`, `rt_department_category`, `rt_service`, `rt_service_patient_group`, `rt_category`, `rt_margin` | Used to populate service pickers and per-group pricing (`InvestigationBilling.vb` 2303, 4091-4104, 4326-4698). | Introduce catalog tables in `mod_fintal_mysql`: `tenant_departments`, `tenant_services`, `tenant_pricing_tiers`. Each row gets `tenant_id`, `is_template`, `effective_from/to`, `tax_profile_id`. Deprecate composite PKs (`Department_ID`, `Service_ID`, `DC_ID`) in favor of surrogate `BIGINT` keys scoped per tenant. |
| `rt_ipd_master`, `rt_ipd_detail`, `rt_opd_register`, `rt_register_department` | Queried when linking in-patient stays to billing (`InvestigationBilling.vb` 2112-2612). | Normalize visits: create `encounter` table with `encounter_id`, `tenant_id`, `facility_id`, `encounter_type` (IP/OP/ER), `patient_guid`. Migrate IPD-specific columns to an `encounter_ipd` extension. Legacy tables become migration sources only. |
| `rt_account`, `rt_account_department`, `rt_account_transaction_id`, `rt_account_billing_details`, `service_account_details` | Determine GL routing for receipts (implicit in billing insert loops). | Replace with `ledger_accounts`, `ledger_entries`, `ledger_entry_lines` keyed by `tenant_id` and IFRS categories. Remove string concatenated account IDs stored in detail rows. |
| `rt_receipt_number`, `rt_receipt_number_starting`, `patientcodeintrecptno`, `newintrecptno`, `newoperationno` | Provide single counters per hospital instance. | Create `tenant_sequences` table: (`tenant_id`, `sequence_name`, `last_value`, `padding`, `prefix`, `suffix`). Seed from legacy counters during migration and drop old tables afterward. |
| `rt_app_settings`, `config`, `system` | Static config per Windows install. | Convert to `tenant_settings` (key/value JSON) plus environment-level feature flags stored in Azure App Config or Secrets Manager. |
| `passencrypt`, `rt_user_accounts`, `rt_loggeduser` | Rolling your own auth; `rt_loggeduser` not referenced anymore. | Remove from DB. Use centralized identity (Azure AD B2C/Keycloak). Store only `user_id` references in audit tables. |
| `rt_insurance_*` tables | Joined with services for insurance billing (`InvestigationBilling.vb` 4091-4104). | Move to `payer_contracts` tables keyed by `tenant_id` and `payer_id`, keep plan-specific pricing as versioned documents. |

## 4. Leverage `patients_info_db`
`patients_info_db` already models master patients with GUID primary keys, address hierarchy, and hospital-to-patient mappings. For SaaS:
- Create `mod_fintal_mysql.patient_session` referencing `patients_info_db.pi_master.PatientGuid` (binary(16)).
- Use `patients_info_db.hospitals` as source of truth for tenant/facility metadata to seed `tenants`, `tenant_facilities` tables.
- Replace `rt_patient_*` CRUD endpoints with API calls that first read/write `patients_info_db`, then only cache derived values inside `mod_fintal_mysql`.

## 5. Tables to Retire (Drop or Archive)
The following tables are either Windows-only staging caches or unused in the source tree. Searches were executed against `all-master/all-master/Fintal/**` on 2025-12-01 using VS Code grep:
- **Crystal/WinForms staging:** `temp_investigation_receipt`, `temp_opd_receipt`, `temp_daily_summary`, `temp_ipd_provision_bill`, `temp_room_vacancy`, `temp_patient_balance`, `temp_service_advance`, `temp_transaction_register`. Receipt generation still touches `Temp_Investigation_Receipt` (`InvestigationBilling.vb` 2845-2867) purely to feed Crystal reports. In SaaS, JSON payloads sent to the React UI replace these physical tables.
- **Legacy reporting copies:** `r_inv`, `r_ipd`, `r_opd`, `r_operation_report`, `r_operation_report1`, `temp_groupwisereport`, `tempdepartmentwisereport`. No code references remain, so keep only as historical exports.
- **Obsolete auth/logging:** `rt_loggeduser`, `sandesh`, `passencrypt`. No references in the WinForms project; functionality moved into `Rakya.Service.Sandesh` services.
- **Duplication tables:** `rt_patient_info_update`, `rt_patient_contact_update`, `rt_patient_balance` temp variants. Zero hits in `Fintal` codebase; safe to migrate their surviving data into the canonical tables or drop entirely.

Document any exceptions where other modules still depend on these names before physically dropping them.

## 6. New Tables to Add in `mod_fintal_mysql`
1. `tenants (tenant_id PK, hospital_guid, name, status, billing_plan_id, created_at)`.
2. `tenant_facilities (facility_id PK, tenant_id FK, address_guid, timezone, is_primary)`.
3. `tenant_users (tenant_user_id PK, tenant_id FK, external_user_id GUID, role_slug)` referencing the SaaS identity provider.
4. `tenant_sequences (tenant_id, sequence_name, last_value, padding, prefix, suffix)` to consolidate numbering.
5. `tenant_patient_link (tenant_id, facility_id, patient_guid, legacy_pid, first_seen_at, last_seen_at, status)` bridging to `patients_info_db`.
6. `encounters` & `encounter_ipd` / `encounter_opd` child tables to unify visit tracking.
7. `ledger_accounts`, `ledger_entries`, `ledger_entry_lines` for double-entry posting.
8. `service_catalog` plus `service_catalog_version`, `service_price_tier` for multi-tenant catalogs inherited from templates.

Seed data for these tables should come from:
- `patients_info_db.hospitals` → `tenants`/`tenant_facilities`.
- `rt_department_category`/`rt_department`/`rt_service` → `service_catalog` (one row per unique combination, tagged with `tenant_id`).
- `rt_receipt_number_starting` → `tenant_sequences` initial values.

## 7. Migration Checklist
1. **Extract:** Dump each legacy table group (`rt_patient_*`, `rt_billing_*`, `rt_service*`, `rt_ipd_*`, `rt_account*`).
2. **Transform:** Add `tenant_id` and `facility_id` columns by mapping legacy deployment IDs to SaaS tenant records (use `patients_info_db.hospitals`). Replace `PID` with `patient_guid` via `hospitalpatientmap`.
3. **Load into staging:** Land transformed CSV/SQL into temporary tables under `mod_fintal_mysql_staging` schema for validation.
4. **Populate new tables:** Insert into the normalized SaaS tables listed above, enforcing FK integrity and UTC timestamps.
5. **Archive retirements:** Export data from tables flagged in section 5, then drop them from the SaaS schema.
6. **Cut over APIs:** Update .NET data layer to point to `mod_fintal_mysql`, ensuring every repository filters by `tenant_id` before returning rows to Next.js.

## 8. Outstanding Questions
- Confirm whether any modules outside `Fintal` (e.g., `Rakya.Library.Scheduler`) still read from `temp_*` tables before removing them.
- Decide if historical report snapshots (`r_operation_report*`) should move to cheap object storage instead of remaining in MySQL.
- Validate that no other ODBC-based services write to `current_fintal_mysql` once the SaaS stack is live; otherwise plan bidirectional sync until full cutover.

Keep this document updated as additional tables are analyzed or when `mod_fintal_mysql` migrations are authored.
