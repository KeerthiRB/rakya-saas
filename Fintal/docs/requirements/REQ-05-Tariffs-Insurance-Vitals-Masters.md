# REQ-05: Patient Group/SubGroup Tariffs, Insurance/TPA Plans, Vital Registers & Clinical Masters

**Legacy Sources:**  
- `frmPatientMainGroup.vb`, `frmPatientGroup.vb`, `ServiceGroupList.vb`
- `frmInsuranceGroupEntry.vb`, `frmInsuranceEntry.vb`, `InsuranceGroupServices.vb`
- `Birth_Register.vb`, `death.vb`
- `Systems.vb`, `IPDDiagnosis.vb`, `frmDischargeTypeEntry.vb`, `Job_Category.vb`, `Staff_Qualification.vb`, `PatientOccupation.vb`, `ReceiptTitle.vb`, `ReportTitle.vb`

---

## 1. Patient Groups, Sub-Groups & Per-Service Tiered Tariffs (`SUPER_PREMIUM`, `FuncID=65`)
- **2-Level Classification**:
  - `rt_patient_group`: Main Group (e.g., *General*, *Ayushman Bharat AB-PMJAY*, *Yashashwini*, *Corporate / PSU*, *Senior Citizen*, *Hospital Staff*).
  - `rt_patient_subgroup`: Sub-Groups under each Main Group (e.g., under Corporate: *TCS*, *Infosys*, *KPCL*; under Govt Scheme: *BPL Card*, *APL Card*).
- **Per-Service Tariff Overrides (`rt_service_patient_group`)**:
  - Key: `(HospitalId, DC_ID, Department_ID, Service_ID, PatientGrp_ID, PatientSubGrp_ID) -> Service_Amt`.
  - Bulk-apply support: Selecting Sub-Group `"All"` applies the tariff rate across all active sub-groups under that Patient Group (mirroring legacy `ServiceGroupList.vb`).
- **Live Billing Resolution Order**:
  1. Look up active `rt_service_patient_group` matching the patient's `(GroupId, SubGroupId)`.
  2. Fallback to `rt_service_patient_group` matching `(GroupId, 0)` (Group default).
  3. Fallback to catalog `rt_service.Service_Amount`.

---

## 2. Insurance / TPA Companies, Fixed Packages & Prorated Service Tariffs (`SUPER_PREMIUM`)
- **Insurance / TPA Companies (`rt_insurance_group`)**: e.g., *Star Health TPA*, *Medi Assist*, *Vidal Health*, *ICICI Lombard*, *Ayushman Bharat Package*.
- **Insurance Plans / Fixed Packages (`rt_insurance_subgroup`)**: Each plan/package has a `SubGroupName`, `Description`, and lump-sum `PackageAmount` (e.g., *Executive Health Checkup ₹2,500*, *Star Maternity Silver ₹28,000*, *AB-PMJAY Cataract Package ₹9,500*).
- **Bundled Services with Automatic Proportional Allocation (`rt_insurance_service_details`)**:
  - When services are added or removed from a plan/package, the backend automatically recalculates each active bundled service's prorated amount (fixing legacy `InsuranceGroupServices.vb` `sGroupID`/`sSubGroupID` bug):
    $$\text{ProratedAmt}_i = \text{Round}\!\left(\text{PackageAmount} \times \frac{\text{CatalogAmt}_i}{\sum_{\text{active}} \text{CatalogAmt}}, \; 2\right)$$
  - **One-Click Package Load in Billing**: In Investigation & IPD Billing, selecting an Insurance Company + Plan/Package automatically populates all bundled services into the cart at their exact prorated package rates!

---

## 3. Statutory Vital Registers (`PREMIUM+`, `FuncID=4, 5`)

### 3.1 Birth Register (`rt_birth_register`, modernizing `birthregister`)
- Tenant-scoped by `HospitalId`, sequential `SlNo` per hospital.
- Fields: Mother Name (optional link to `MotherHospitalPID`), Father Name, Baby Name (or `B/O <Mother>`), Birth Date (`<= Today`), Birth Time, Baby Sex (`Male`/`Female`/`Other`), Baby Weight (`kg`, validated `0.2 - 10.0 kg`), Delivery Mode (`Normal`, `LSCS`, `Assisted`), Attending Doctor (`StaffId` / `DoctorName`), Address, Contact Mobile, CreatedBy/At.
- Printable **Hospital Birth Registration Extract / Certificate** with Hospital Header & Registration No.

### 3.2 Death Register (`rt_death_register`, modernizing `deathregister`)
- Tenant-scoped by `HospitalId`, sequential `SlNo` per hospital.
- Links directly to existing registered patient (`HospitalPID` lookup pre-filling Name, Age Years/Months/Days/Hours, Sex, Address) OR allows direct entry.
- Fields: Patient Name, `HospitalPID`, `IPDRegistrationNo` (optional), Death Date (`<= Today`), Death Time, Sex, Age (Y/M/D/H), Stay Duration Hours, **Cause of Death** (mandatory), Certifying Doctor, Address, CreatedBy/At.
- Printable **Hospital Death Registration Extract**.

---

## 4. Clinical & Operational Masters (`STARTER+` / `PREMIUM+`)
- **Diagnosis / Organ Systems Master (`rt_diagnosis_master`, `PREMIUM+`, `FuncID=62`)**: ICD/Clinical diagnosis list usable in IPD Admission (`prim_diag`), IPD Discharge (`sec_diag`), and standalone Update Diagnosis (`FuncID=54`).
- **Discharge Types Master (`rt_discharge_type`, `STARTER+`, `FuncID=23`)**: Cured, Improved, Status Quo, Discharged Against Medical Advice (DAMA / AMA), Referred to Higher Centre, Expired.
- **Staff Job Categories (`rt_job_category`) & Qualifications (`rt_staffqualification`)**: Managed alongside Staff/Doctors in Admin Master.
- **Custom Receipt & Report Titles (`rt_tenant_settings` extensions, `PREMIUM+`, `FuncID=58, 70`)**: Per-category Receipt Header Titles (e.g., *OPD CONSULTATION RECEIPT*, *DIAGNOSTIC TAX INVOICE*, *IPD FINAL DISCHARGE BILL*) and Report Header Title + auto-print preferences.

---

## 5. API Endpoints
- `GET/POST /api/masters/patient-groups` & `/subgroups` & `/group-tariffs` (including bulk-apply and live tariff resolver `GET /api/masters/resolve-tariff`).
- `GET/POST /api/masters/insurance/groups`, `/subgroups`, `/services` (with auto-proration calculation).
- `GET/POST/PUT /api/vitals/births` — Birth Register list, search, create/update.
- `GET/POST/PUT /api/vitals/deaths` — Death Register list, search, create/update.
- `GET/POST /api/masters/diagnoses`, `/discharge-types`, `/job-categories`, `/qualifications`.
