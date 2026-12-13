# Fintal Cloud SaaS — Exported MySQL 8.0 Databases

This directory contains clean, cloud-portable SQL exports (`DEFINER` clauses stripped) for all **5 isolated MySQL 8.0 databases** used by the Fintal Cloud SaaS microservices mesh.

## Database Catalog

| File | Database | Service Owner | Tables | Contents |
|---|---|---|---|---|
| `01_rakya_platform.sql` | `rakya_platform` | `rakya-platform-svc (:5171)` | 7 | Multi-tenant hospital settings (3 demo tenants), 3 SaaS packages (`STARTER`, `PREMIUM`, `SUPER_PREMIUM`), `LicMgr` prepaid receipt quotas, 79 legacy RBAC functionalities, roles & demo user accounts |
| `02_fintal_billing.sql` | `fintal_billing` | `fintal-finance-svc (:5165)` & `fintal-reports-svc (:5174)` | 65 | Full OPD/Lab/IPD billing schema, service hierarchy (`DC → Category → SubCategory → Service`), tariffs, Hospital vs. Doctor split rules, IPD wards/beds, TPA packages, dues/ledger & walkthrough sample bills |
| `03_rakya_abdm.sql` | `rakya_abdm` | `rakya-abdm-svc (:5180)` | 10 | Hospital ABDM Bridge config (`FINTAL-CLOUD-BRIDGE-01`), HFR/HPR links, SHA-256 tamper-evident patient consent ledger, M2 FHIR R4 bundles, M3 HIU consent artifacts & 180-day CERT-In audit trail |
| `04_nha_abdm_proxy.sql` | `nha_abdm_proxy` | `nha-abdm-proxy-svc (:5190)` | 6 | Standalone simulated NHA ABDM V3 registry: 5 synthetic UIDAI test citizens (`421984751001`–`421984751005`), issued 14-digit ABHA accounts, OTP transactions, HIE-CM consents & gateway logs |
| `05_patients_info_schema_and_demo.sql` | `patients_info` | `rakya-patient-svc (:5172)` | 28 (+3 views) | Full MPI schema, views, all clean Geo/Reference lookup tables (`pi_state`, `pi_district`, `pi_taluk`, gender/sex masters), and **only the 16 synthetic/anonymized demo patients** referenced by the walkthrough |

> **Privacy & Size Hygiene:** The local `patients_info` database contains 236,000+ historical patient rows (~228 MB). Those historical PII rows are **intentionally excluded** from `05_patients_info_schema_and_demo.sql`; only the full schema, lookup masters, and 16 synthetic/anonymized demo records are exported so the repository stays lightweight (<1 MB total SQL) and free of real patient PII.

---

## One-Command Local Restore (MySQL 8.0)

```powershell
cd databases
.\restore_all_databases.ps1 -MySqlUser root -MySqlPassword <your_mysql_password>
```

Or import manually in sequence with `mysql`:

```bash
mysql -u root -p < 01_rakya_platform.sql
mysql -u root -p < 02_fintal_billing.sql
mysql -u root -p < 03_rakya_abdm.sql
mysql -u root -p < 04_nha_abdm_proxy.sql
mysql -u root -p < 05_patients_info_schema_and_demo.sql
```
