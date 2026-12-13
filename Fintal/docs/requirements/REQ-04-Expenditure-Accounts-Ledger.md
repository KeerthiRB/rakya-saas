# REQ-04: Hospital Expenditure, Multi-Account Revenue Splitting, Account Closure & General Ledger

**Legacy Sources:**  
- `ExpenditureBilling.vb`, `ExpenditureService.vb`, `ExpenditureGroups.vb`, `frmExpenditureAgency.vb`, `frmExpDetailsReport.vb`
- `Account.vb`, `AccountDepartment.vb`, `Frmaccountdetailsforservice.vb`, `frmAccountReport_Credit.vb`, `frmAccountReportTransactionClosure_Credit.vb`, `GeneralLedger_CashAccount.vb`

**Package Tier:** `SUPER_PREMIUM` (locked with clear Enterprise upgrade notice on `STARTER` and `PREMIUM`).

---

## 1. Hospital Expenditure Management (`DC_ID = 6`, `FuncID=20, 52`)

### 1.1 Expenditure Masters (Tenant-Scoped by `HospitalId`)
- **Expense Groups (`rt_expenditure_groups`)**: e.g., Surgicals, Electricity/KEB, X-Ray Films, Oxygen/Medical Gas, Stationery, Maintenance, Staff Welfare, Lab Reagents, Bio-Medical Waste, Ambulance/Fuel.
- **Vendors / Agencies (`rt_expenditure_agency_name`)**: Suppliers & contractors (Name, Contact/Description, GST/Notes, Status).
- **Expense Services / Heads (`rt_expenditure_service`)**: Specific expense items mapped to a Group, Department (`DC_ID=6`), and default unit/rate.

### 1.2 Expenditure Voucher Entry (`rt_expenditure_masters` + `rt_expenditure_details`)
- Multi-line expense voucher capturing:
  - Voucher Date (`Billing_Date`), Financial Account (`Account_ID` debited — e.g., Hospital Main Acc or Specific Doctor Acc), Vendor/Agency (`Agency_ID`), Narration (`ExpDetails`), Payment Mode (`CASH`, `UPI`, `BANK_TRANSFER`, `CHEQUE`, `DD`), Cheque/UTR Reference & Bank (`bank_id`).
  - Line items: Expense Group, Expense Head/Service, Quantity, Unit Amount, Line Total, Notes.
- Generates monotonic `VoucherNo` (`IntRecptNo`) per hospital, printable as an **Expense Payment Voucher**, and automatically debited in the **General Ledger Cash Account**!

---

## 2. Multi-Account Master & Service-Level Revenue Splitting (`FuncID=14, 18`)

### 2.1 Financial Accounts Master (`rt_account`)
- Hospitals in India frequently track revenue across **Hospital Main Account** (`Account_ID = 1`) and individual **Consultant / Partner Doctor Accounts** (e.g., *Dr. Babugouda Nyamannavar*, *Dr. Vinay Kundaragi*, *Diagnostic Trust Acc*).
- CRUD for `Account_Name`, `Account_Number`, `Account_Type` (`HOSPITAL`, `DOCTOR`, `TRUST`, `DIAGNOSTIC`), `Account_Description`, `Status`.

### 2.2 Revenue Allocation Rules (`rt_account_department` & `rt_service_account_split`)
- **Department Default Account (`rt_account_department`)**: Default account for a `(DC_ID, Department_ID)` when no granular service split is defined.
- **Service-Level Percentage Split (`rt_service_account_split`, modernizing `service_account_details`)**:
  - Maps `(DC_ID, Department_ID, Service_ID, StaffId optional)` across 1..N `Account_ID`s with `Percentage`.
  - **Hard Invariant**: Active percentages for a configured service split MUST sum to **`100.00%`**.
  - Example: *Orthopaedic Surgery (₹15,000)* → `60% Dr. Mahesh Patil Acc (₹9,000)` + `40% Hospital Main Acc (₹6,000)`.
- **Automatic Billing Snapshot (`rt_account_billing_details`)**:
  - Whenever ANY bill (Consultation, OPD, Investigation, IPD Admission/Advance/Discharge) is saved, the billing engine computes each line's net amount `(Service_Amount - Discount)` and writes exact account-split rows into `rt_account_billing_details` (falling back cleanly to Department Default Account or Account #1 Hospital Main Account if no custom split exists).

---

## 3. Account Closure & General Ledger Cash Account (`FuncID=39, 40, 76`)

### 3.1 Account Closure Engine (`rt_account_close`)
- Captures immutable period-closing high-water marks per hospital:
  - `IntRecptNoPrevious` .. `IntRecptNoFinal` (`MAX(rt_billing_master.IntRecptNo)`)
  - `CreditIntRecptNoPrevious` .. `CreditIntRecptNoFinal` (`MAX(rt_billing_credit_master.IntRecptNo)`)
  - `EncashIntRecptNoPrevious` .. `EncashIntRecptNoFinal` (`MAX(rt_cheque_details.EncashIntRecptNo)`)
  - `ExpIntRecptNoPrevious` .. `ExpIntRecptNoFinal` (`MAX(rt_expenditure_masters.IntRecptNo)`)
  - Totals snapshot: `TotalCashInflow`, `TotalDigitalInflow`, `TotalEncashedInflow`, `TotalExpenditure`, `NetClosingBalance`, `ClosedBy`, `ClosureDate`, `ClosureTime`.
- Rejects closure if there are zero new receipts/encashments/expenditures since the previous closure.
- **Enforces Immutability**: All bills with `IntRecptNo <= MAX(IntRecptNoFinal)` are permanently locked against cancellation!

### 3.2 Account-Wise Revenue & General Ledger Cash Account Report
- Filters by `Account_ID` (specific account or All Accounts), `fromDate`..`toDate`, and `PaymentMode`.
- Displays:
  - **Credit (Inflows)**: Direct Cash/UPI/Card collections attributed to the Account (via `rt_account_billing_details`, net of negative IPD Advance offset lines) + Encashed Cheques/DDs.
  - **Debit (Outflows)**: Expenditure vouchers debited against the Account (`rt_expenditure_details`) + Refunds.
  - **Net Account Balance** (`Inflows - Outflows`) with chronological ledger lines and Closure history table!

---

## 4. API Endpoints
- `GET /api/finance/expenditure/masters` — Expense groups, agencies, heads.
- `POST /api/finance/expenditure/groups` / `agencies` / `heads` — Master CRUD.
- `GET /api/finance/expenditure/vouchers?fromDate=&toDate=&accountId=&agencyId=` — List expense vouchers.
- `POST /api/finance/expenditure/vouchers` — Record multi-line expenditure voucher.
- `GET /api/finance/accounts` / `POST /api/finance/accounts` — Financial Accounts CRUD.
- `GET /api/finance/accounts/splits` / `POST /api/finance/accounts/splits` — Service percentage split rules (enforcing 100% sum invariant).
- `GET /api/finance/accounts/ledger?accountId=&fromDate=&toDate=` — Account-wise revenue + General Ledger Cash Account report.
- `GET /api/finance/accounts/closures` — Closure history + unclosed preview summary.
- `POST /api/finance/accounts/close` — Execute Account Closure watermark lock.
