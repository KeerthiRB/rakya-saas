# REQ-03: Credit / Due Collection, Cheque & Bank Encashment, and Receipt Cancellation Locks

**Legacy Sources:**  
- `clsBalance.vb`, `PatientBalanceForm.vb`, `frmReceiptPayment_Credit.vb`, `frmReceiptPayment.vb`, `frmEncashPayment_Credit.vb`, `frmBankNameEntry.vb`, `frmReceipt.vb`, `Cancelsumary.vb`

---

## 1. Patient Outstanding Dues Alert (`clsBalance.vb`)
- Whenever a patient (`HospitalPID`) is selected in Front Desk Billing or IPD, the system checks for any active unpaid/partial/credit bills (`rt_billing_master.Status = 'a' AND PayStatus IN ('u', 'p', 'c')`) OR unpaid `rt_patient_balance` rows (`Status = 'n'`).
- **Due Calculation Rule**:
  - For normal bills (`DC_ID <> 5`): `NetBill = Total_Amount - Advance`; `PaidSoFar = SUM(rt_billing_payment.Amount WHERE PaymentMode <> 'CREDIT' AND PaymentStatus <> 'CANCELLED')`; `Due = MAX(0, NetBill - PaidSoFar)`.
  - For advance bills (`DC_ID = 5`): `NetBill = Total_Amount`; `Due = MAX(0, NetBill - PaidSoFar)`.
- Displays an unmissable red **Outstanding Balance Alert Badge** (`₹ X,XXX Due across N bill(s)`) with a one-click **"Collect Due"** shortcut!

---

## 2. Due / Credit Collection Entry (`frmReceiptPayment_Credit.vb` — `PREMIUM+`, `FuncID=55`)
- **Multi-Bill Waterfall Settlement**:
  - Operator searches by Patient PID / Name / Mobile / Receipt# or views all pending/partial bills for the hospital.
  - Selects one or more pending bills (supports custom priority order) and enters payment amount + optional round-off via **Cash, Dynamic UPI QR, Card POS, Cheque, or Demand Draft (DD)**.
  - **Waterfall Allocation** (fixing the legacy `frmReceiptPayment_Credit.vb` full-settlement allocation bug!):
    - Allocates `allocated = MIN(remainingPayment, billDue)` per receipt.
    - If `allocated >= billDue`: sets `rt_billing_master.PayStatus = 'f'` (Fully Paid).
    - If `0 < allocated < billDue`: sets `rt_billing_master.PayStatus = 'p'` (Partially Paid).
  - Writes settlement row into `rt_billing_payment` (with `CollectedBy`, `CollectedAt`, mode details) AND for Cheque/DD/Bank instruments writes into `rt_cheque_details` (`EncashStatus = 'p'` Pending, `NonCashReceiptNo`, `BankId`, `ChequeNumber`, `ChequeDate`, `PayableName`, `AccountId`).
  - Returns a printable **Due Settlement / Non-Cash Payment Receipt**.

---

## 3. Cheque / DD / Bank Encashment Clearance (`frmEncashPayment_Credit.vb` — `SUPER_PREMIUM`, `FuncID=56`)
- Lists all pending Cheque / DD / Bank instrument entries (`rt_cheque_details.EncashStatus = 'p'`) filterable by Date Range, Bank Name, Cheque #, or Patient Name.
- Allows selecting one or more instruments, picking the Encashment Date (`<= Today`), and marking them **Encashed / Cleared** (`EncashStatus = 'e'`, `EncashDate`, `EncashEntryUser`, `EncashEntryDate`, monotonic `EncashIntRecptNo`).
- **Irreversibility**: Once encashed, instruments are locked from modification and automatically included in the next **Account Closure** watermark and **General Ledger Cash Account**.
- Includes **Bank Master** (`rt_bank_name` — `FuncID=21`) to manage hospital/clearing banks (SBI, HDFC, ICICI, Canara, Axis, Union Bank, etc.).

---

## 4. Receipt Cancellation & Account Closure Lock (`frmReceipt.vb` — `PREMIUM+`, `FuncID=79`)
Enforces the exact 3-gate legacy safety rules before allowing soft-cancellation (`Status = 'c'`):
1. **Package Gate**: Blocked on `STARTER` package with upgrade notice.
2. **Account Closure Lock**: Checks `MAX(IntRecptNoFinal)` from `rt_account_close` for this `HospitalId`. If `IntRecptNo <= LastClosedIntRecptNo`, **rejects cancellation** (`"Receipt belongs to a closed accounting period and cannot be cancelled."`).
3. **Mandatory Audit Reason**: Requires non-empty `CancelNote` and logs `cancelDate = CURDATE()`, `CanceledUserID = operator`, and marks associated `rt_billing_payment` rows `PaymentStatus = 'CANCELLED'`.
4. **No Receipt Editing**: Receipts are immutable financial records; corrections require cancellation (before closure) + re-issue.

---

## 5. API Endpoints
- `GET /api/finance/dues?hospitalPid=&search=` — List pending/partial/credit bills with exact calculated `NetBill`, `PaidSoFar`, `BalanceDue`.
- `GET /api/finance/patient-due-summary/{hospitalPid}` — Quick due count & total for Front Desk alert badge.
- `POST /api/finance/dues/collect` — Waterfall payment settlement across 1..N pending bills (Cash/UPI/Card/Cheque/DD).
- `GET /api/finance/cheques?status=p|e|all&bankId=&search=` — List cheque/DD instruments.
- `POST /api/finance/cheques/encash` — Mark selected cheque/DD instruments encashed (SuperPremium).
- `GET /api/finance/banks` / `POST /api/finance/banks` — Bank Master CRUD (SuperPremium).
