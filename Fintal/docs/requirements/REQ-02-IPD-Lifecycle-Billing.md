# REQ-02: Complete IPD Lifecycle, Facility/Bed Map, Ward Transfer, Advances & Final Discharge Billing

**Legacy Sources:**  
- `RoomService.vb`, `RT_Room_Display_Component\RT_RoomDisplay.vb`, `RT_UserControl\RT_RoomService.vb`, `frmCheckInCheckOut.vb`, `frmDischargeTypeEntry.vb`
- `IpdRegistration.vb`, `ChangeWard.vb`, `IpdGenericAdvance.vb`, `AdvanceTransaction.vb`, `frmCreditInvestigation.vb`, `IpdBilling.vb`, `frmRentView.vb`, `IPDAdmissionSheetReGen.vb`

---

## 1. Facility Infrastructure & Room/Bed Master (with Package Quota Enforcement)
Hierarchy: **Building (`rt_building`) → Floor (`rt_floor`) → Ward (`rt_ward`) → Room/Bed (`rt_room`)** — all tenant-scoped by `HospitalId`.

### 1.1 Quotas (from `appmenus` `<VariableSettings>`)
- **`STARTER`**: Max `1` active Building, `1` active Floor, `1` active Ward (unlimited Rooms/Beds within that Ward). Creating a 2nd Building/Floor/Ward is blocked with HTTP `403` + Package Upgrade prompt!
- **`PREMIUM` / `SUPER_PREMIUM`**: Up to `100`–`500` Buildings, Floors, Wards.

### 1.2 Ward Service Linking (`rt_ward`)
Each Ward links to IPD billing services (`DC_ID = 4`):
- `RegistrationDepartmentId`, `RegistrationServiceId` — Auto-applied Admission Charge service on admission.
- `RoomRentDeptId`, `RoomRentServiceId` — Auto-applied Room Rent service during automatic stay calculation.

### 1.3 Room/Bed Occupancy Rules (`rt_room`)
- `Room_Max_No_Beds` (capacity >= 1), `Admitted_Patients` (current count), `Room_Rent` (₹/day), `Room_Status` (`'e'` Available/Green when `Admitted_Patients < Room_Max_No_Beds`, `'a'` Full/Rose when `Admitted_Patients >= Room_Max_No_Beds`).
- Decreasing `Room_Max_No_Beds` below `Admitted_Patients` is rejected.
- Visual **Bed Occupancy Board** replaces `RT_Room_Display_Component`: Filterable by Building / Floor / Ward, showing live bed cards with Patient Name, IPD#, Admitting Doctor, Stay Days, and quick actions (Admit / Transfer / Advance / Discharge).

---

## 2. IPD Admission (`IpdRegistration.vb` — `STARTER+`, `FuncID=1`)
- **Validation**: Rejects re-admission if patient already has an active admission (`rt_ipd_master.IPD_Status = 'a'`) for the same `HospitalId`.
- **Dual Sequence Generation (`rt_ipd_registration_no`)**:
  - `IPD_Registration_No`: Hospital-wide monotonic sequence (`ID = 0`).
  - `IPD_Patient_No`: Building-scoped display IPD number (`ID = Building_ID`, resettable for financial year).
- **Transaction**:
  1. Inserts `rt_ipd_master` (`IPD_Status = 'a'`, `DOA`, `TOA`, `Room_ID`, `Building_ID`).
  2. Inserts first active room-stay segment into `rt_ipd_detail` (`Status = 'a'`, `Staff_ID`, `Room_ID`, `prim_diag`, `reffering_Doc`).
  3. Increments `rt_room.Admitted_Patients += 1` and updates `Room_Status`.
  4. Optional Admission Charge bill (`DC_ID = 4`) or initial Advance (`DC_ID = 5`) via Cash / UPI / Card / Split.
  5. Printable **IPD Admission Sheet** (re-printable anytime via `IPDAdmissionSheetReGen` workflow).

---

## 3. Change Ward / Bed Transfer (`ChangeWard.vb` — `PREMIUM+`, `FuncID=2`)
- **Validation**: Transfer date/time must be `>= current segment DOA/TOA`; target room must have available bed capacity (`Admitted_Patients < Room_Max_No_Beds`).
- **Transaction**:
  1. Closes active `rt_ipd_detail` row: `SET DOD = transferDate, TOD = transferTime, Status = 'c'`.
  2. Decrements old `rt_room.Admitted_Patients` (sets `Room_Status = 'e'`).
  3. Increments new `rt_room.Admitted_Patients` (sets `Room_Status = 'a'` if full).
  4. Inserts new active `rt_ipd_detail` row (`DOA = transferDate, TOA = transferTime, Status = 'a'`, updated `Staff_ID`, `Room_ID`, carried `prim_diag`, `reffering_Doc`).
  5. Updates `rt_ipd_master.Room_ID = newRoomId` & `Building_ID = newBuildingId`.

---

## 4. IPD Generic Advances (`IpdGenericAdvance.vb` — `STARTER+`, `FuncID=3`)
- Stored as active receipts in `rt_billing_master` + `rt_billing_detail` + `rt_billing_payment` with **`DC_ID = 5`** (`IPD Advance`) linked to `IPD_Registration_No`, `Total_Amount = amt`, `Advance = amt`.
- Supports **Cash, Dynamic UPI QR, Card POS, Cheque, and Split Payments**!
- Total Active Advances for an admission = `SUM(rt_billing_master.Total_Amount)` where `HospitalId = @H AND IPD_Registration_No = @IpdNo AND DC_ID = 5 AND Status = 'a'`.

---

## 5. IPD Credit Investigations (`frmCreditInvestigation.vb` — `SUPER_PREMIUM`, `FuncID=10`)
- Allows ordering Diagnostics/Lab/Radiology tests (`DC_ID = 3` services) on IPD Credit against an admitted `IPD_Registration_No`.
- Stored in `rt_billing_credit_master` (`DC_ID = 7`, `recptaddstatus = 'A'`, `Status = 'a'`) & `rt_billing_credit_detail`.
- Automatically pulled into **IPD Final Discharge Billing** (converted with `recptaddstatus = 'c'`, `Status = 'd'`, `ConvertedIntRecptno = <finalBillIntRecptNo>`).

---

## 6. Automatic Multi-Segment Room Rent & Check-In/Check-Out Cutoff (`frmRentView.vb` + `frmCheckInCheckOut.vb`)
- Reads `rt_checkincheckout` (`Check_In` hour, `Check_Out` hour, `Enabled` flag — configurable in `SUPER_PREMIUM`; defaults to 12:00 / 12:00).
- Iterates every `rt_ipd_detail` segment for `IPD_Registration_No`:
  - Active segment (`DOD IS NULL`) uses `Today` and `Now` (or proposed Discharge Date/Time).
  - `baseDays = (segmentEndDate - segmentStartDate).Days`
  - If `CheckInCheckOutEnabled`:
    - If `TOA.Hour < Check_In` → `baseDays += 1`
    - If `TOD.Hour > Check_Out` → `baseDays += 1`
  - Minimum `1` billable day for single-day/same-day stays (`Math.Max(1, baseDays)` for primary stay when total across all segments <= 0).
  - `segmentRent = billableDays * rt_room.Room_Rent`.
- Returns both **detailed segment-by-segment breakdown** (Ward, Room, From, To, Days, Daily Rate, Subtotal) AND **grouped service lines** mapped to each Ward's `RoomRentDeptId` / `RoomRentServiceId`.

---

## 7. IPD Provisional & Final Discharge Billing (`IpdBilling.vb` — `STARTER+`, `FuncID=8`)
- **Preview Endpoint** (`GET /api/ipd/{ipdRegNo}/discharge-preview`):
  - Auto-assembles: (1) Multi-segment Room Rent lines, (2) Unbilled IPD Credit Investigations (`rt_billing_credit_master` where `recptaddstatus='A'`), (3) Total Advances Paid (`DC_ID=5`), (4) Pending Patient Balances (`rt_patient_balance` where `Status='n'`).
- **Provisional Bill Print**: Prints itemized estimate with Room Rent, Services, Credit Inv, Advances, and Estimated Net Payable **without** discharging the patient.
- **Final Discharge Formula**:
  $$\text{NetPayable} = (\text{RoomRent} + \text{IPDServices} + \text{CreditInvestigations} + \text{PatientBalance}) - \text{Concession} - \text{TotalAdvances}$$
  - If `NetPayable > 0`: Collect balance via **Cash, Dynamic UPI QR, Card POS, Cheque, Split, or Credit/Due (`PayStatus='u'`)**.
  - If `NetPayable < 0`: Displays **Excess Advance Refund Due to Patient** (`|NetPayable|`), records refund payout, sets `BalanceDue = 0`.
- **Discharge Atomic Transaction**:
  1. Writes `rt_billing_master` (`DC_ID = 4`, `IPD_Registration_No`, `DischargeID`, `Advance = totalAdvances`, `Total_Amount = Gross - Concession`).
  2. Writes `rt_billing_detail` (all IPD + Room Rent + Credit Inv lines) AND **negative offsetting advance lines (`DC_ID = 5`, `-advanceAmt`)** per legacy `AdvanceTransaction` so Multi-Account Ledger never double-counts advances!
  3. Writes `rt_account_billing_details` splits (if Multi-Account enabled) and `rt_billing_payment` splits.
  4. Marks `rt_ipd_master`: `IPD_Status = 'd'`, `IntRecptNo = finalIntRecptNo`, `DOD`, `TOD`.
  5. Closes active `rt_ipd_detail`: `DOD`, `TOD`, `Status = 'd'`, `sec_diag`.
  6. Frees room: decrements `rt_room.Admitted_Patients` & sets `Room_Status = 'e'`.
  7. Converts `rt_billing_credit_master`: `recptaddstatus = 'c'`, `Status = 'd'`, `ConvertedIntRecptno = finalIntRecptNo`, `ConvertedDate = CURDATE()`.
  8. Settles `rt_patient_balance`: `Status = 'p'`, `IntRecptNo = finalIntRecptNo`.
  9. Prints complete **Final IPD Discharge Bill & Summary** (with WhatsApp e-Receipt option).
