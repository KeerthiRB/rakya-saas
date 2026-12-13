# Fintal Cloud SaaS — Master Legacy-to-Cloud Migration Roadmap

**Document ID:** `REQ-00`  
**Source Legacy Codebase:** `e:\projects\Rakya_Base\all-master\all-master\Fintal` (Fintal 13 / VB.NET WinForms + `appmenus` + `LicMgr` + `PatRegMod`)  
**Target Cloud SaaS Platform:** `e:\projects\Rakya_30\Fintal` (.NET 10 Web API + Next.js 15 TypeScript/Tailwind UI + MySQL 8 Multi-Tenant Schemas `fintal_billing` & `patients_info`)

---

## 1. Program Governance & Objectives
Complete the full functional migration of the legacy Rakya **Fintal** Windows hospital billing and administration suite into a modern, responsive, multi-tenant **Indian Hospital Cloud SaaS** platform with:
1. **Strict Multi-Tenant Isolation** (`HospitalId` enforced across every table, API endpoint via `X-Hospital-Id`, and UI context).
2. **Commercial Package-Based Feature & Quota Gating** (mirroring `appmenus\Starter_Settings.xml`, `Premium_Settings.xml`, `SuperPremium_Settings.xml`, and `LicMgr` receipt pack quotas).
3. **Role-Based Access Control (RBAC)** mapped to the legacy 79 `rt_functionality` permissions and per-hospital user accounts.
4. **Full End-to-End Hospital Operations**: Patient Registration, OPD Consultation (First/Follow-Up), OPD Procedures, Diagnostic Investigations (Cash & IPD Credit), Complete IPD Lifecycle (Facility/Bed Map, Admission, Ward Transfer, Advances, Provisional & Final Discharge Billing with Room Rent Calculation), Dues/Credit Collection & Cheque Encashment, Hospital Expenditure & Multi-Account Revenue Splitting/Closure, Group/Sub-Group & Insurance/TPA Tiered Tariffs, Birth & Death Vital Registers, and a Complete Printable/Exportable MIS Reporting & Audit Suite.
5. **Modern Indian FinTech Payments**: Cash, Dynamic UPI QR (`upi://pay`), Card POS, Cheque/DD, Credit/Scheme Billing, and Split Payments across OPD, IPD, Advances, and Due Collections.

---

## 2. Requirements Specification Index (Modular by Functional Area / Screen)

| Req ID | File | Legacy Windows Forms / Modules Covered | Package Tier |
|---|---|---|---|
| **REQ-01** | [REQ-01-Packages-Licensing-RBAC.md](./REQ-01-Packages-Licensing-RBAC.md) | `appmenus` (`Starter`, `Premium`, `SuperPremium`), `LicMgr` (`Validate.vb`, `Productkey.vb`), `Login.vb`, `Welcome_Display.vb`, `User_Accounts.vb`, `UserType.vb`, `rt_functionality`, `rt_access_table` | All Tiers (Core SaaS Engine) |
| **REQ-02** | [REQ-02-IPD-Lifecycle-Billing.md](./REQ-02-IPD-Lifecycle-Billing.md) | `RoomService.vb`, `RT_Room_Display_Component`, `frmCheckInCheckOut.vb`, `IpdRegistration.vb`, `ChangeWard.vb`, `IpdGenericAdvance.vb`, `IpdAdvanceBilling.vb`, `frmCreditInvestigation.vb`, `IpdBilling.vb`, `frmRentView.vb`, `frmAdvanceView.vb`, `frmCreditView.vb`, `IPDAdmissionSheetReGen.vb`, `frmDischargeTypeEntry.vb` | Starter (Core IPD), Premium (Ward Transfer), SuperPremium (Credit Inv & Check-In/Out Cutoff) |
| **REQ-03** | [REQ-03-Dues-Credit-Encashment.md](./REQ-03-Dues-Credit-Encashment.md) | `clsBalance.vb`, `PatientBalanceForm.vb`, `frmReceiptPayment_Credit.vb`, `frmEncashPayment_Credit.vb`, `frmBankNameEntry.vb`, `frmReceipt.vb` (Cancel/Reprint & Closure Lock) | Premium (Due Collection & Cancel), SuperPremium (Cheque Encashment & Banks) |
| **REQ-04** | [REQ-04-Expenditure-Accounts-Ledger.md](./REQ-04-Expenditure-Accounts-Ledger.md) | `ExpenditureBilling.vb`, `ExpenditureService.vb`, `ExpenditureGroups.vb`, `frmExpenditureAgency.vb`, `Account.vb`, `AccountDepartment.vb`, `Frmaccountdetailsforservice.vb`, `frmAccountReport_Credit.vb`, `frmAccountReportTransactionClosure_Credit.vb`, `GeneralLedger_CashAccount.vb` | SuperPremium |
| **REQ-05** | [REQ-05-Tariffs-Insurance-Vitals-Masters.md](./REQ-05-Tariffs-Insurance-Vitals-Masters.md) | `frmPatientGroup.vb`, `frmPatientMainGroup.vb`, `ServiceGroupList.vb`, `frmInsuranceGroupEntry.vb`, `frmInsuranceEntry.vb`, `InsuranceGroupServices.vb`, `Birth_Register.vb`, `death.vb`, `Systems.vb`, `IPDDiagnosis.vb`, `Job_Category.vb`, `Staff_Qualification.vb`, `PatientOccupation.vb`, `ReceiptTitle.vb`, `ReportTitle.vb` | Starter (Core Masters), Premium (Birth/Death/Diagnosis/Titles), SuperPremium (Group & Insurance Tariffs) |
| **REQ-06** | [REQ-06-Reports-Analytics-Export.md](./REQ-06-Reports-Analytics-Export.md) | `frmDailySummary.vb`, `DailyCollectionReport.vb`, `frmOperatorReportSummary_Credit.vb`, `RegisterListing_Credit.vb`, `Canceled Register.vb`, `ServiceWiseInvestigation.vb`, `Concession.vb`, `RoomReport.vb`, `IPDoccupancyReport.vb`, `IPDDAvanceDetailsReport.vb`, `PatientWiseCollection.vb`, `PatientWiseCollection_RefDoctor.vb`, `frmReferredDoctorsInfo.vb`, `frmRecptPaymentDetail_Credit.vb`, `frmExpDetailsReport.vb`, `CensusListing.vb`, `CensusListing2.vb`, `frmSpySummary.vb`, `Departmentwisereports.vb` | Tier-gated per legacy matrix |

---

## 3. Already Migrated Baseline (Phase 1 Completed)
- Multi-tenant database foundation (`fintal_billing` + `patients_info`, Migrations `001` & `002`).
- Express Patient Registration & Search (`patients_info` + `rt_patient_registration_ext`, ABHA, Aadhaar last-4, Newborn `B/O`, State/District/Taluk).
- Front Desk Billing for **Consultation (`DC_ID=1`)** with First/Follow-Up auto-detection (`SpecificDoctor` vs `HospitalWide`), **OPD Procedures (`DC_ID=2`)**, and **Cash Investigations (`DC_ID=3`)**.
- Cash, Dynamic UPI QR (`upi://pay`), Card POS, and Split Payment checkout modal + A4/Thermal Receipt Print + WhatsApp Click-to-Chat e-Receipt.
- Hospital Admin & Tariff Master (Doctors & First/Follow-Up Fees, Departments, Services with Audit Log, Hospital Branding/UPI/Policy).

---

## 4. Multi-Tenant SaaS Reference Tenants (For End-to-End Verification)
| HospitalId | Code | Hospital Name | Active Package | Purpose |
|---|---|---|---|---|
| **1** | `SAN-BJP` | Sanjeevini Superspeciality Hospital (Vijayapur) | **SUPER_PREMIUM** | Full Enterprise hospital with IPD, Credit Inv, Expenditure, Multi-Account Closure, Insurance/TPA, Group Tariffs, Census, Audit |
| **2** | `DHA-BGK` | Dhanush Diagnostics & Multispeciality (Bagalkot) | **PREMIUM** | Mid-size multispeciality with Multi-user RBAC, IPD + Ward Transfer, Birth/Death, Dues, Operator & Summary Reports; SuperPremium features cleanly gated |
| **3** | `ARO-BLR` | Arogya Primary Care & Nursing Home (Bengaluru) | **STARTER** | Single-operator clinic/nursing home validating exact Starter quotas (1 user, 1 building/floor/ward, 1 non-consultation dept/category, no cancel, upgrade prompts) |
