# Rakya SaaS — Fintal Cloud Hospital Billing & ABDM Prototype

> **Status:** Early working cloud-SaaS & ABDM/ABHA proxy prototype (local end-to-end walkthrough verified; **not yet production-hardened or NHA/CERT-In externally audited**).

A cloud-native, multi-tenant re-architecture of **Fintal** (Indian Hospital Patient Registration, OPD/Lab/IPD Billing, Revenue Splitting, MIS Reporting & NHA ABDM M1/M2/M3 Integration) split into independent **.NET 10** domain microservices, isolated **MySQL 8.0** schemas, and **Next.js** micro-frontend zones behind a unified **YARP** edge gateway.

---

## Documentation & Database Exports
- **Complete Walkthrough & SaaS Packages Guide (21 pages, 31 screenshots):** [`Fintal/docs/Fintal_Complete_Flow_And_Packages_Guide.pdf`](Fintal/docs/Fintal_Complete_Flow_And_Packages_Guide.pdf)
- **Exported MySQL 8.0 Databases (All 5 Isolated SaaS Schemas + Demo Seed & Restore Script):** [`databases/`](databases/) (`01_rakya_platform.sql`, `02_fintal_billing.sql`, `03_rakya_abdm.sql`, `04_nha_abdm_proxy.sql`, `05_patients_info_schema_and_demo.sql`)
- **Technical Architecture & Requirements:** [`Fintal/docs/requirements/`](Fintal/docs/requirements/)
- **Front-Desk User Manual & Architecture PDFs:** [`Fintal/docs/Fintal_SaaS_User_Manual.pdf`](Fintal/docs/Fintal_SaaS_User_Manual.pdf) • [`Fintal/docs/Fintal_SaaS_Technical_Architecture.pdf`](Fintal/docs/Fintal_SaaS_Technical_Architecture.pdf)

---

## Architecture Overview

### Unified Edge Gateway
- **`Rakya.Gateway`** (`RakyaMicroservices/gateway`, Port `:5000`) — YARP reverse proxy routing all 3 UI zones and 6 backend APIs with OWASP/CERT-In security headers and `X-Served-By` routing headers.

### 3 Next.js Micro-Frontend Zones
| Zone | Route | Folder | Port | Purpose |
|---|---|---|---|---|
| Front Desk UI | `/` | `Fintal/fintal-billing_UI` | `:3000` | 4-in-1 ABHA Registration, OPD Consultation/Procedures, Lab, IPD Admit→Discharge, Splits, Dues, Vitals/TPA, 9 MIS Reports, Settings & 79-Func RBAC |
| Finance Portal | `/finance` | `RakyaMicroservices/apps/fintal-finance-ui` | `:3002` | Executive Finance Portal, Hospital/Doctor Splits, MIS & Live 6-Service Health Mesh |
| ABDM Inspector | `/abdm` | `RakyaAbdm/abdm_desk_ui` | `:3001` | Dedicated ABDM Compliance Inspector & HFR/HPR Console |

### 6 .NET 10 Microservices & 5 Isolated MySQL Databases
| Service | Port | Folder | Isolated MySQL DB | Responsibility |
|---|---|---|---|---|
| `rakya-platform-svc` | `:5171` | `RakyaMicroservices/services/rakya-platform-svc` | `rakya_platform` | Multi-tenant hospitals, 3 SaaS packs (Starter / Premium / Super Premium), LicMgr receipt quotas, 79-func RBAC |
| `rakya-patient-svc` | `:5172` | `RakyaMicroservices/services/rakya-patient-svc` | `patients_info` | Central UHID MPI, ABHA deduplication, Geo masters, Birth/Death vital registers (zero Aadhaar stored) |
| `fintal-finance-svc` | `:5165` | `Fintal/fintal_api/fintal_backend/fintal_api` | `fintal_billing` | ACID OPD/Lab/IPD billing, Dynamic NPCI UPI QR, 100%-validated Hospital/Doctor splits, Dues, Closure Lock, TPA packages, M2 outbox |
| `fintal-reports-svc` | `:5174` | `RakyaMicroservices/services/fintal-reports-svc` | `fintal_billing` (RO) | All 9 role-scoped MIS reports, PM-JAY analytics, Census & Audit Spy |
| `rakya-abdm-svc` | `:5180` | `RakyaAbdm/abdm_api` | `rakya_abdm` | Hospital ABDM Bridge (`FINTAL-CLOUD-BRIDGE-01`), M1/M2/M3 orchestrator, FHIR R4, SHA-256 consent ledger, 180-day CERT-In audit |
| `nha-abdm-proxy-svc` | `:5190` | `RakyaAbdm/nha_proxy_api` | `nha_abdm_proxy` | Standalone simulated NHA ABDM V3 gateway: RSA-2048 OAEP decryption, UIDAI KYC test citizens, 14-digit ABHA issuance & HIE-CM consent simulation |

---

## Remaining Work Before Production Readiness
1. **NHA Sandbox & Production Cutover:** Replace `nha-abdm-proxy-svc` configuration with official NHA ABDM V3 Sandbox/Production endpoints, client credentials, and live HFR/HPR onboarding.
2. **External Certification & Security Audit:** Third-party NHA M1/M2/M3 functional testing, CERT-In/STQC WASA Safe-to-Host audit, and NHA Review Committee demo.
3. **Production Auth & Infrastructure:** Production JWT/OIDC authentication (removing dev tenant/user quick-switcher), managed cloud MySQL + backups, CI/CD, and observability.
4. **Legacy Data Migration:** Cleaning and migrating historical on-premise Fintal databases (patients, visits, accounts, receipts) with ongoing sync during hospital transition.
5. **Commercial Pricing Alignment:** Replacing indicative placeholder values in `rakya_platform.rt_saas_package` with Rakya's approved commercial pricing model.
