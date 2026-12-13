# REQ-06: Comprehensive MIS, Financial, IPD, Census & Audit Reports Suite

**Legacy Sources:**  
- `frmDailySummary.vb`, `DailyCollectionReport.vb`, `frmOperatorReportSummary_Credit.vb`, `frmOperatorIPDDetails.vb`
- `RegisterListing_Credit.vb`, `Canceled Register.vb`, `ServiceWiseInvestigation.vb`, `Concession.vb`
- `RoomReport.vb`, `IPDoccupancyReport.vb`, `IPDDAvanceDetailsReport.vb`
- `PatientWiseCollection.vb`, `PatientWiseCollection_RefDoctor.vb`, `ReferedToReport.vb`, `frmReferredDoctorsInfo.vb`
- `frmRecptPaymentStatus_Credit.vb`, `frmRecptPaymentDetail_Credit.vb`
- `frmExpDetailsReport.vb`, `frmAccountReport_Credit.vb`, `GeneralLedger_CashAccount.vb`
- `CensusListing.vb`, `CensusListing2.vb`, `frmSpySummary.vb`, `Departmentwisereports.vb`

---

## 1. Reporting Architecture (Replacing Legacy Crystal Reports + `temp_*` Tables)
In legacy Windows Fintal, ~220 Crystal Report `.rpt` templates relied on truncating and repopulating ~55 global `temp_*` tables (which breaks concurrency in multi-user/multi-tenant Cloud SaaS!).
In **Fintal Cloud SaaS**:
- Every report runs **stateless, tenant-isolated (`WHERE HospitalId = @HospitalId`) parameterized SQL aggregations** over live transactional tables.
- Every report supports:
  1. **Date Range Filter (`fromDate`, `toDate`)** + relevant sub-filters (Category `DC_ID`, Department, Doctor, Operator/Cashier, Payment Mode, Ward, Account).
  2. **Executive KPI Summary Strip** (Gross, Discount, Net Payable, Cash, UPI, Card, Cheque, Credit, Refunds/Expenditures).
  3. **Responsive Interactive Data Table** with instant search/filter.
  4. **One-Click Print (Clean A4 Landscape/Portrait `@media print`)** using the hospital's configured `Report Title` / Header (`report_title` / `rt_tenant_settings`).
  5. **One-Click CSV / Excel Export** (replaces legacy `Departmentwisereports.vb` XML-`.xls` export across all datasets!).

---

## 2. Complete Report Catalog & Package Tier Gating

| # | Report Name | Legacy Equivalent | Package Tier | RBAC `FuncID` | Key Metrics & Columns |
|---|---|---|---|---|---|
| 1 | **Service-Wise Revenue Report** (OPD / Inv / IPD) | `ServiceWiseInvestigation.vb` | `STARTER` | 45, 46, 47 | Category, Department, Service Name, Qty/Count, Gross, Concession, Net Amount |
| 2 | **Currently Admitted Patients** | `IpdAdmittedAll.rpt` | `STARTER` | 53 | IPD Reg#, Patient PID & Name, Age/Sex, Mobile, Ward/Bed, DOA/TOA, Admitting Doctor, Advances Paid, Stay Days |
| 3 | **Cancelled Receipts Register** | `Canceled Register.vb` | `STARTER` *(View)* / `PREMIUM` | 25 | Receipt#, Category, Bill Date, Cancel Date, Patient, Amount, Cancel Note, Cancelled By |
| 4 | **Daily & Monthly Collection Summary** | `frmDailySummary.vb`, `DailyCollectionReport.vb` | `PREMIUM` | 26, 28 | Date-wise & Category-wise summary: Bills Count, Gross, Discount, Net, Cash, UPI, Card, Cheque, Credit |
| 5 | **Operator / Cashier Collection Report** (Summary & Details) | `frmOperatorReportSummary_Credit.vb`, `frmOperatorReport.vb` | `PREMIUM` | 29, 30, 68 | Per-cashier totals by Cash/UPI/Card/Cheque/Credit + itemized receipts. Respects `FuncID=68` (if absent, restricts to logged-in cashier only!) |
| 6 | **Master Register Suite** (Consultation / OPD / Inv / IPD Adm / IPD Disch / Credit / Birth / Death) | `RegisterListing_Credit.vb` | `PREMIUM` | 24, 69 | Full chronological register with `FuncID=69` toggle to show/hide financial columns for medical-records staff |
| 7 | **Concession / Discount Audit Report** | `Concession.vb` | `PREMIUM` | 33 | Receipt#, Date, Patient, Category, Gross, Discount ₹, Discount %, Net, Operator, Reason/Notes |
| 8 | **IPD Room, Vacancy & Occupancy Report** | `RoomReport.vb`, `IPDoccupancyReport.vb` | `PREMIUM` | 35, 36 | Ward-wise & Doctor-wise bed utilization %, Occupied beds vs Vacant beds, daily rent potential |
| 9 | **IPD Advance Ledger Report** | `IPDDAvanceDetailsReport.vb` | `PREMIUM` | 34 | IPD Reg#, Patient, Ward/Bed, Advance Receipt#, Date, Mode, Amount, Admitted/Discharged Status |
| 10 | **Doctor & Referring Doctor Collection Report** | `PatientWiseCollection.vb`, `PatientWiseCollection_RefDoctor.vb`, `frmReferredDoctorsInfo.vb` | `PREMIUM` | 41, 48, 77 | Hospital Doctor & Referring Doctor patient counts, category breakdown, gross/net collection + Referring Doctor contact directory |
| 11 | **Payment Mode & Pending Dues Report** | `frmRecptPaymentDetail_Credit.vb`, `frmRecptPaymentStatus_Credit.vb` | `PREMIUM` / `SUPER_PREMIUM` | 42, 43, 44 | Payment Mode Summary & Transaction Details (Cash/UPI UTR/Card Auth/Cheque Encashment status) + Outstanding Dues |
| 12 | **Expenditure Report** | `frmExpDetailsReport.vb` | `SUPER_PREMIUM` | 32 | Date, Voucher#, Account, Expense Group, Expense Head, Agency/Vendor, Mode, Amount, Entered By |
| 13 | **Account-Wise Revenue & General Ledger (Cash Account)** | `frmAccountReport_Credit.vb`, `GeneralLedger_CashAccount.vb` | `SUPER_PREMIUM` | 39, 40, 76 | Per-Account split credits (from `rt_account_billing_details`) minus Account expenditures = Net Cash Balance + Closure History |
| 14 | **Census & Staff-Wise Census Report** | `CensusListing.vb`, `CensusListing2.vb` | `SUPER_PREMIUM` | 37, 38 | Department & Doctor volume analytics (New vs Follow-Up, Male/Female/Paediatric breakdown, District/Taluk demographics) |
| 15 | **Spy / Security Audit Log** | `frmSpySummary.vb` | `SUPER_PREMIUM` *(Owner/Admin)* | 0 / 1 | Modified Patient Records (`rt_patient_audit_log`) & Modified Service Tariff History (`rt_service_audit_log`) + License/Package Change Audit |

---

## 3. API Endpoints
- `GET /api/reports/daily-summary?fromDate=&toDate=`
- `GET /api/reports/operator-collection?fromDate=&toDate=&cashier=&mode=summary|details`
- `GET /api/reports/service-wise?fromDate=&toDate=&dcId=`
- `GET /api/reports/concessions?fromDate=&toDate=`
- `GET /api/reports/registers?type=consultation|opd|investigation|ipd_admit|ipd_discharge|credit|cancelled&fromDate=&toDate=`
- `GET /api/reports/ipd-analytics?fromDate=&toDate=` (Occupancy by Ward & Doctor, Room Vacancy, IPD Advances)
- `GET /api/reports/doctor-reference?fromDate=&toDate=` (Hospital Doctors + Referring Doctors collections)
- `GET /api/reports/payment-modes?fromDate=&toDate=` (Cash/UPI/Card/Cheque/Credit breakdown + pending dues + cheque status)
- `GET /api/reports/census?fromDate=&toDate=` (Category/Department/Doctor/Gender/Geo census — SuperPremium)
- `GET /api/reports/audit-spy?limit=100` (Modified Patient & Service audit logs — SuperPremium Owner/Admin)
