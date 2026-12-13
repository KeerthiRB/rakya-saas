# REQ-01: SaaS Packages, Licensing Quotas, Multi-Tenant Auth & RBAC

**Legacy Sources:**  
- `appmenus\Starter_Settings.xml`, `Premium_Settings.xml`, `SuperPremium_Settings.xml`, `Featurelist.vb`
- `LicMgr\Validate.vb`, `Productkey.vb`, `clsCom.vb`, `Products.vb`
- `VersionMessages\MessageList.xml`
- `Fintal\Login.vb`, `Welcome_Display.vb`, `User_Accounts.vb`, `UserType.vb`, `mdiBilling.vb`, `ModuleFunctionality.vb`

---

## 1. Commercial Package Tiers & Quotas

Every tenant (`HospitalId`) is subscribed to one of three commercial Fintal SaaS packages stored in `rt_saas_package` and assigned in `rt_tenant_license`.

### 1.1 Package Definitions & Quotas (`<VariableSettings>`)
| Capability / Quota | `STARTER` | `PREMIUM` | `SUPER_PREMIUM` |
|---|---|---|---|
| **Display Name** | Fintal Starter | Fintal Premium | Fintal Super Premium |
| **Monthly SaaS Indicative Price** | ₹1,999 / mo | ₹4,999 / mo | ₹9,999 / mo |
| **Max Active Users (`MaxUsers`)** | `1` | `150` | `500` (Unlimited) |
| **Max Non-Consultation Depts / Category (`MaxDeptsPerCategory`)** | `1` | `100` | `500` |
| **Max Buildings (`MaxBuildings`)** | `1` | `100` | `500` |
| **Max Floors (`MaxFloors`)** | `1` | `100` | `500` |
| **Max Wards (`MaxWards`)** | `1` | `100` | `500` |
| **Included Prepaid Receipt Pack (`DefaultReceiptQuota`)** | `2,500` | `25,000` | `100,000` |
| **Custom PID Format (`AllowCustomPidFormat`)** | `false` | `true` | `true` |
| **Follow-Up Fee Differentiation (`AllowFollowUpFeeDiff`)** | `false` *(legacy Basic sets Fee2 = Fee1)* | `true` | `true` |

### 1.2 Feature Flag Matrix (`<MenuSettings>`)
| Feature Key | Module / Action | `STARTER` | `PREMIUM` | `SUPER_PREMIUM` |
|---|---|---|---|---|
| `core_billing` | Consultation, OPD, Cash Investigation, Patient Reg | Yes | Yes | Yes |
| `ipd_core` | IPD Admission, IPD Advance, IPD Final Discharge, Room Setup (1x1x1) | Yes | Yes | Yes |
| `patient_search_edit` | Advanced Patient Search & Demographic Update Audit | No | Yes | Yes |
| `ipd_ward_transfer` | Change Ward / Bed Transfer | No | Yes | Yes |
| `birth_death_register` | Birth Register & Death Register | No | Yes | Yes |
| `receipt_cancellation` | Cancel Receipt (with mandatory reason & pre-closure check) | No | Yes | Yes |
| `multi_user_rbac` | Multiple User Accounts & User Levels (Roles) | No | Yes | Yes |
| `due_collection` | Pending/Partial Due Collection Entry (`PayStatus u/p/c -> f`) | No | Yes | Yes |
| `diagnosis_master` | Diagnosis Master & IPD/OPD Diagnosis Update | No | Yes | Yes |
| `receipt_report_titles` | Custom Receipt Titles, Report Titles & Print Preferences | No | Yes | Yes |
| `reports_premium` | Daily/Monthly Summary, Collection Summary, Operator Collection, Concession, Room/Occupancy/Advance Reports, Doctor/Ref-Doctor Collection | No | Yes | Yes |
| `ipd_credit_investigation` | IPD Credit Investigation Billing (`DC_ID=7`) | No | No | Yes |
| `expenditure_module` | Expenditure Agencies, Groups, Services, Vouchers & Reports | No | No | Yes |
| `multi_account_ledger` | Multi-Account Master, Service Split %, Account Closure & General Ledger Cash Account | No | No | Yes |
| `patient_group_tariffs` | Patient Groups/Sub-Groups & Per-Service Group Tariff Overrides | No | No | Yes |
| `insurance_tpa` | Insurance/TPA Companies, Plans, Caps & Insurance Service Tariffs | No | No | Yes |
| `cheque_encashment` | Bank Master & Cheque/DD Encashment Clearance Workflow | No | No | Yes |
| `checkin_checkout_policy` | Configurable Check-In / Check-Out Cutoff Hours for Room Rent | No | No | Yes |
| `reports_census_audit` | Census & Staff-Wise Census Reports + Spy/Audit Trail (Modified Patients & Services) | No | No | Yes |

---

## 2. Prepaid Receipt Pack / License Meter (Modernizing `LicMgr` + `Welcome_Display`)
- Tracks `ReceiptsUsed` (from `rt_billing_master` count / running sequence) against `MaxReceiptsAllowed` in `rt_tenant_license`.
- **Top Bar / License Banner Status**:
  - **Healthy (`Remaining >= 500`)**: Emerald badge
  - **Low (`100 <= Remaining < 500`)**: Amber warning badge
  - **Critical (`Remaining < 100`)**: Rose alert badge with "Extend Pack / Upgrade" button
  - **Exhausted (`Remaining <= 0`)**: Blocks new bill generation until License Pack is topped up or Package is upgraded!
- **SaaS License Activation / Upgrade**:
  - Super-Admin / Hospital Owner can activate a **License Extension Key** (e.g., `FINTAL-PREM-25000` or one-click SaaS plan switch in dev/demo mode) that immediately updates `PackageCode`, `MaxReceiptsAllowed`, and `LicenseExpiresAt`, logging the event in `rt_license_audit`.

---

## 3. Multi-Tenant Users, Roles & Functionality Permissions (RBAC)
- Preserves the legacy 79 `rt_functionality` IDs and per-hospital `rt_access_table` (`Access_Code`, `RoleName`, `FunctionalityIds`).
- Default roles seeded per hospital:
  - `0` — **Owner / SaaS Super Admin** (All functionalities + Spy/Audit + Package Management)
  - `1` — **Hospital Administrator** (All operational & master functionalities)
  - `2` — **Reception & Billing Operator** (Registration, OPD/Consultation/Investigation/IPD Billing, Advances, Due Collection, Own Operator Report, Vital Registers)
  - `3` — **Lab & Diagnostic Operator** (Patient Reg, Investigation Billing Cash/Credit, Own Operator Report)
  - `4` — **Accounts & Finance Manager** (Dues, Cheque Encashment, Expenditure, Multi-Account Closure, All Financial Reports)
- **User Accounts (`rt_user_accounts`)**:
  - Per-hospital login accounts with `UserId`, `FullName`, `Username`, `PasswordHash` (PBKDF2/SHA256), `AccessCode`, `Status` (`Active`/`Inactive`), `LastLoginAt`.
  - Enforces `MaxUsers` package quota when creating active users.
  - Supports **Password Change** (`FuncID=66`) and **Role Permission Matrix Editor** (`FuncID=67`).
  - **Dev Quick Switcher + Real Login Option**: Top bar keeps the instant Hospital Tenant & Operator/Role Switcher so testing all 3 packages and roles is frictionless, plus an optional Sign-In / Lock Screen modal verifying real credentials against `rt_user_accounts`.

---

## 4. API Endpoints
- `GET /api/saas/packages` — List all commercial packages (`STARTER`, `PREMIUM`, `SUPER_PREMIUM`) with quotas and feature flags.
- `GET /api/saas/license` — Current tenant's active package, feature map, quota usage (`usersUsed/maxUsers`, `deptsByCategory`, `buildings/floors/wards`, `receiptsUsed/maxReceipts`).
- `PUT /api/saas/license/package` — Switch/upgrade tenant package or top up receipt pack (with optional license key).
- `GET /api/rbac/functionalities` — List all `rt_functionality` items grouped by module.
- `GET /api/rbac/roles` / `POST /api/rbac/roles` — List/create/update roles (`rt_access_table`).
- `GET /api/rbac/users` / `POST /api/rbac/users` — List/create/update hospital users (enforcing `MaxUsers` quota).
- `POST /api/rbac/change-password` — Change user password.
- `POST /api/rbac/login` — Authenticate username + password for the active tenant and return resolved role + effective feature/functionality permissions.

---

## 5. Acceptance Criteria
1. Switching to Hospital 3 (`Arogya Primary Care` — `STARTER`) visibly locks Premium/SuperPremium navigation tabs with tier badges, blocks creating a 2nd building/ward or 2nd user with a clear upgrade dialog, and disables Receipt Cancellation.
2. Switching to Hospital 2 (`Dhanush` — `PREMIUM`) unlocks Ward Transfer, Birth/Death, Multi-user RBAC, Dues, Receipt Cancellation, and Premium Reports while locking SuperPremium modules (Expenditure, Accounts/Ledger, Insurance/TPA, IPD Credit Inv).
3. Switching to Hospital 1 (`Sanjeevini` — `SUPER_PREMIUM`) unlocks 100% of modules.
4. Upgrading Hospital 3 from `STARTER` to `PREMIUM` or `SUPER_PREMIUM` immediately unlocks modules and quotas in both API and UI without restarting servers.
