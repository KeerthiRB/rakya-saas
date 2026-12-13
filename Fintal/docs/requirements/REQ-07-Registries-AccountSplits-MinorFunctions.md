# REQ-07: Receipt Registers, OPD Registers, Hospital vs. Doctor Account Revenue Splitting & All Minor Operational Functions

**Legacy Sources:**  
- Registries: `frmReceiptMaster.vb` (16), `ReceiptDepartment.vb` (17), `ReceiptTitle.vb` (58), `frmOPDRegisterEntry.vb` (74), `OPDRegisterDepartmentRelationEntry.vb` (75), `PatientCodeRegister.vb`
- Hospital vs. Doctor Revenue Splits: `Account.vb` (14), `AccountDepartment.vb` (18), `Frmaccountdetailsforservice.vb`, `frmstaffUpdateAccount.vb`, `AccountwiseReportTitle.vb` (73), `frmAccountReport_Credit.vb` (39), `frmAccountReportTransactionClosure_Credit.vb` (40)
- Minor Operations: `Job_Category.vb` (11), `Staff_Qualification.vb` (12), `PatientOccupation.vb` (63), `AddStatesAndDistricts.vb` (61), `frmRecieptSettings.vb` (60), `rt_cancellable_receipt` (79), `PatientBalanceForm.vb`, `DoctorVisit.vb`, `IPDPatientNoResetDLL`, `SetFinYearDatesDLL`

---

## 1. Package Tier Alignment for Accounts, Splitting & Registries
Corrects commercial parity with `appmenus\Starter_Settings.xml`, `Premium_Settings.xml`, and `SuperPremium_Settings.xml`:

| Capability | `STARTER` | `PREMIUM` | `SUPER_PREMIUM` |
|---|---|---|---|
| **Receipt Registers & Dept Mapping** (`RR_ID`, separate receipt books) | Yes *(Core)* | Yes | Yes |
| **OPD Registers & Dept Mapping** (`PR_ID`, sequential OPD Case # + follow-up reuse) | Yes *(Core)* | Yes | Yes |
| **Per-Register Receipt Letterheads** (`rt_receipt_title`) | No *(Single Hospital Header)* | Yes | Yes |
| **Hospital vs. Doctor Account Revenue Splitting** (`rt_account`, `rt_account_department`, `rt_service_account_split`) | No *(Single Hospital Account)* | **Yes** *(Dept Account + Hospital/Doctor % Splits + Account Share Report & Closure)* | **Yes** *(Full Multi-Entity / 3-Way Cross-Doctor Splits + Credit Accounting + Accountwise Report Titles + General Ledger)* |
| **Account-Wise Report Header Titles** (`rt_accountwise_reportheader`) | No | No | Yes |
| **Cancellable Receipt Category Policy & Auto-Print Per Module** | No | Yes | Yes |
| **Financial Year Config & Annual IPD Patient No Reset** | No | Yes | Yes |

---

## 2. Receipt Register (`RR_ID`) & Per-Register Letterhead Rules
1. **Receipt Registers (`rt_receipt_register`)**: Hospital defines multiple independent receipt books (e.g., `CONS` Consultation Reg, `LAB` Laboratory Reg, `SCAN` Scan/USG Center, `MRI` MRI Center, `OPD` OPD Procedures, `IPD` IPD Billing, `ADV` IPD Advance).
2. **Department (+ Staff for `DC_ID=2`) Mapping (`rt_register_department`)**:
   - For `DC_ID IN (1, 3, 4, 5)`: Maps `(DC_ID, Department_ID, Staff_ID='%') -> RR_ID` (each department belongs to at most 1 Receipt Register).
   - For `DC_ID = 2` (OPD Procedures): Supports wildcard `'%'` OR doctor-specific `(DC_ID=2, Department_ID, Staff_ID) -> RR_ID` (enabling individual doctor OPD receipt books).
3. **Single-Register-Per-Bill Invariant**: When billing multiple items on one receipt, all line items must resolve to the same `RR_ID` (or raise a clear validation error explaining which services belong to different Receipt Registers).
4. **Independent Receipt Sequence (`rt_receipt_number`)**: Each `RR_ID` maintains its own `LastReceiptNumber` and `PrefixCode` (e.g., `SAN-LAB/2026/00001` vs `SAN-CONS/2026/00001`).
5. **Per-Register Letterhead (`rt_receipt_title`)**: `ReceiptPrintModal` automatically uses the resolved Receipt Register's letterhead (`HospitalName`, `Address`, `Phone`, `Footer`, `Qualification`, `Specialisation`) — e.g., printing **SANJEEVINI LABORATORY** for Lab bills and **SANJEEVINI SCAN CENTER** for Radiology bills!

---

## 3. OPD Register (`PR_ID`) & Case Number Auto-Reuse Rules
1. **OPD Registers (`rt_opd_register`)**: Supports configurable reset policy (`NEVER`, `MONTHLY`, `YEARLY`) + prefix (e.g., `OPD-`, `PAED-`, `OT-`) + sequential `LastCaseNumber`.
2. **OPD Register ↔ Consultation Department Mapping (`rt_opd_register_department`)**: Maps `(DC_ID=1, Department_ID) -> PR_ID`.
3. **Consultation Case Number Generation & Follow-Up Reuse**:
   - On First Consultation: Increments `rt_opd_register` counter and records `OpdCaseNo` on the receipt (`rt_opd_case_register`).
   - On Follow-Up Consultation (within `Max_Validation_Days` & `Max_Consultations`): **Reuses the patient's existing `OpdCaseNo`** without incrementing the register counter (exact legacy `ConsultationBilling.CheckRegistration` rule!).

---

## 4. Hospital Account vs. Doctor Account Revenue Splitting (Exact Math)
1. **3-Tier Resolution Order at Billing Time** (for every line item on Consultation, OPD, Investigation, IPD Admission, IPD Advance, IPD Discharge):
   - **Priority 1 — Exact `(DC_ID, Department_ID, Service_ID, Staff_ID)` split** in `rt_service_account_split` (e.g., *Dr. Babugouda Nyamannavar — First Cons*: `35% Hospital Acc + 65% Dr. Babugouda Acc`).
   - **Priority 2 — Service-level wildcard `(DC_ID, Department_ID, Service_ID, Staff_ID='')` OR Staff Default Split `(DC_ID=0, Department_ID=0, Service_ID=0, Staff_ID=@Staff)`** (allows hospitals to set a clean doctor default such as *35% Hospital / 65% Doctor* once for a doctor without configuring 300 services one-by-one, AND override any individual test like `PS Study: 80% Hospital / 20% Doctor`!).
   - **Priority 3 — Department Default Account (`rt_account_department`)** → 100% to mapped Account, else fallback 100% to `Account_ID = 1` (Hospital Main Account).
2. **Hard Invariant**: Every active split set MUST sum to **exactly `100.00%`**.
3. **Concession-First Exact Formula**:
   $$\text{AccountShare}_k = \text{Round}\!\left((\text{GrossLineAmt} - \text{LineDiscount}) \times \frac{\text{Percentage}_k}{100}, \; 2\right)$$
4. **IPD Advance Negative Offset Preservation**: On IPD Final Discharge, each advance's original Hospital/Doctor split percentages are reversed (`-1 * AdvanceShare`) in `rt_account_billing_details` so neither Hospital Account nor Doctor Account double-counts advances!
5. **Hospital vs. Doctor Account Share Reports** (`frmAccountReport_Credit.vb`):
   - **Consolidated Hospital vs. Doctor Share Summary**: Shows Hospital Main Account total vs every Consultant Doctor Account total (Consultation, OPD, Investigation, IPD, Less Expenditures = Net Payable to Doctor / Retained by Hospital).
   - **Itemized Receipt-Level Split Drilldown**: Shows every receipt's Gross, Discount, Net, Hospital % & ₹ Share, Doctor % & ₹ Share, and custom Account-Wise Report Letterhead (`rt_accountwise_reportheader`)!

---

## 5. Minor Operational Functions & Legacy RBAC Bug Fixes
- Fix `rt_functionality` ID `23` (`Discharge Type Entry`) & seed ID `78` (`Allow Credit / Non-Cash Billing`).
- Configurable **Cancellable Receipt Category Allowlist (`rt_cancellable_receipt`)**: Default `DC_ID` 1, 2, 3 enabled; IPD (`4`) & Advance (`5`) protected until explicitly allowed by Hospital Admin. Enforce `FuncID=79` + Account Closure Lock.
- **Per-Module Auto-Print Receipt Preferences** (`AutoPrintCons`, `AutoPrintOpd`, `AutoPrintInv`, `AutoPrintIpd`).
- **Financial Year (`FinStartDate`, `FinEndDate`) & Safe IPD Patient No Reset** (resets only `ScopeId > 0` building display numbers; never resets `ScopeId = 0` internal PK).
- **Complete Minor Masters**: Staff Job Categories (`rt_job_category`), Staff Qualifications (`rt_staffqualification`), Patient Occupations (`rt_patient_occupation`), Manual Patient Balance (`rt_patient_balance`), and IPD Doctor Visit Log (`rt_staff_visit`).
