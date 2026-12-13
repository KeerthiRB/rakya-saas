namespace fintal_api.Models.DTOs
{
    // =========================================================================
    // 1. RECEIPT REGISTERS, DEPT/STAFF MAPPING & PER-REGISTER RECEIPT TITLES
    // =========================================================================

    public class ReceiptRegisterDto
    {
        public long HospitalId { get; set; }
        public int RrId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string PrefixCode { get; set; } = "GEN";
        public string? Description { get; set; }
        public int StartingNumber { get; set; } = 1;
        public int LastReceiptNumber { get; set; }
        public string Status { get; set; } = "Active";
        public int MappedDeptCount { get; set; }
        public ReceiptTitleDto? Title { get; set; }
    }

    public class SaveReceiptRegisterRequest
    {
        public int? RrId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string PrefixCode { get; set; } = "GEN";
        public string? Description { get; set; }
        public int StartingNumber { get; set; } = 1;
        public string Status { get; set; } = "Active";
    }

    public class RegisterDepartmentMapDto
    {
        public long HospitalId { get; set; }
        public int DcId { get; set; }
        public string DcName { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public string StaffId { get; set; } = "%";
        public string StaffName { get; set; } = "All Doctors / Staff (%)";
        public int RrId { get; set; }
        public string RegisterName { get; set; } = string.Empty;
        public string PrefixCode { get; set; } = string.Empty;
    }

    public class SaveRegisterDepartmentRequest
    {
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public string StaffId { get; set; } = "%";
        public int RrId { get; set; }
    }

    public class ReceiptTitleDto
    {
        public long HospitalId { get; set; }
        public int RrId { get; set; }
        public string? RegisterName { get; set; }
        public string HeaderTitle { get; set; } = string.Empty;
        public string? SubTitle { get; set; }
        public string? AddressLine { get; set; }
        public string? City { get; set; }
        public string? PinCode { get; set; }
        public string? Phone { get; set; }
        public string? FooterText { get; set; }
        public string? Qualification { get; set; }
        public string? Specialisation { get; set; }
    }

    // =========================================================================
    // 2. OPD REGISTERS & FOLLOW-UP CASE NUMBER REUSE
    // =========================================================================

    public class OpdRegisterDto
    {
        public long HospitalId { get; set; }
        public int PrId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string PrefixCode { get; set; } = "OPD";
        public string? Description { get; set; }
        public string ResetPolicy { get; set; } = "YEARLY"; // NEVER, MONTHLY, YEARLY
        public int LastCaseNumber { get; set; }
        public DateTime? LastResetDate { get; set; }
        public string Status { get; set; } = "Active";
        public int MappedDeptCount { get; set; }
    }

    public class SaveOpdRegisterRequest
    {
        public int? PrId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string PrefixCode { get; set; } = "OPD";
        public string? Description { get; set; }
        public string ResetPolicy { get; set; } = "YEARLY";
        public string Status { get; set; } = "Active";
    }

    public class OpdRegisterDeptMapDto
    {
        public long HospitalId { get; set; }
        public int DcId { get; set; } = 1;
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public int PrId { get; set; }
        public string OpdRegisterName { get; set; } = string.Empty;
        public string PrefixCode { get; set; } = string.Empty;
    }

    public class SaveOpdRegisterDeptRequest
    {
        public int DcId { get; set; } = 1;
        public int DepartmentId { get; set; }
        public int PrId { get; set; }
    }

    // =========================================================================
    // 3. HOSPITAL vs. DOCTOR ACCOUNT SPLITTING & ACCOUNT SHARE REPORTS
    // =========================================================================

    public class ReceiptAccountSplitDto
    {
        public int AccountId { get; set; }
        public string AccountName { get; set; } = string.Empty;
        public string AccountType { get; set; } = "HOSPITAL"; // HOSPITAL, DOCTOR, LAB, TRUST
        public decimal Percentage { get; set; }
        public decimal Amount { get; set; }
    }

    public class AccountDepartmentMapDto
    {
        public long HospitalId { get; set; }
        public int DcId { get; set; }
        public string DcName { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public int AccountId { get; set; }
        public string AccountName { get; set; } = string.Empty;
        public string AccountType { get; set; } = "HOSPITAL";
    }

    public class SaveAccountDepartmentRequest
    {
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public int AccountId { get; set; }
    }

    public class StaffDefaultSplitDto
    {
        public string StaffId { get; set; } = string.Empty;
        public string StaffName { get; set; } = string.Empty;
        public string Specialization { get; set; } = string.Empty;
        public int? DoctorAccountId { get; set; }
        public string? DoctorAccountName { get; set; }
        public int HospitalAccountId { get; set; } = 1;
        public string HospitalAccountName { get; set; } = "Hospital Main Account";
        public decimal HospitalPercentage { get; set; } = 100m;
        public decimal DoctorPercentage { get; set; } = 0m;
        public bool HasCustomSplit { get; set; }
    }

    public class SaveStaffDefaultSplitRequest
    {
        public string StaffId { get; set; } = string.Empty;
        public int HospitalAccountId { get; set; } = 1;
        public int DoctorAccountId { get; set; }
        public decimal HospitalPercentage { get; set; } = 35m;
        public decimal DoctorPercentage { get; set; } = 65m;
        public bool AutoCreateDoctorAccountIfMissing { get; set; } = true;
        public string UpdatedBy { get; set; } = "Admin";
    }

    public class AccountWiseReportHeaderDto
    {
        public long HospitalId { get; set; }
        public int AccountId { get; set; }
        public string AccountName { get; set; } = "All Accounts (Consolidated)";
        public string ReportHeader { get; set; } = string.Empty;
        public string? AddressLine { get; set; }
        public string? City { get; set; }
        public string? PinCode { get; set; }
        public string? Phone { get; set; }
        public string? ReportFooter { get; set; }
    }

    public class AccountShareSummaryRowDto
    {
        public int AccountId { get; set; }
        public string AccountNumber { get; set; } = string.Empty;
        public string AccountName { get; set; } = string.Empty;
        public string AccountType { get; set; } = "HOSPITAL";
        public int ReceiptCount { get; set; }
        public decimal ConsultationShare { get; set; }
        public decimal OpdProcedureShare { get; set; }
        public decimal InvestigationShare { get; set; }
        public decimal IpdShare { get; set; }
        public decimal AdvanceNetShare { get; set; }
        public decimal GrossEarnedShare { get; set; }
        public decimal ExpenditureDeducted { get; set; }
        public decimal NetPayableShare => GrossEarnedShare - ExpenditureDeducted;
    }

    public class AccountShareReceiptLineDto
    {
        public int IntRecptNo { get; set; }
        public string FormattedReceiptNo { get; set; } = string.Empty;
        public DateTime BillingDate { get; set; }
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public int DcId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public string ServiceName { get; set; } = string.Empty;
        public string StaffId { get; set; } = string.Empty;
        public string StaffName { get; set; } = string.Empty;
        public int AccountId { get; set; }
        public string AccountName { get; set; } = string.Empty;
        public string AccountType { get; set; } = string.Empty;
        public decimal GrossAmount { get; set; }
        public decimal Percentage { get; set; }
        public decimal NetSplitAmount { get; set; }
    }

    public class AccountShareReportDto
    {
        public DateTime FromDate { get; set; }
        public DateTime ToDate { get; set; }
        public AccountWiseReportHeaderDto? CustomReportHeader { get; set; }
        public decimal TotalRevenueBilled { get; set; }
        public decimal TotalHospitalAccountShare { get; set; }
        public decimal TotalDoctorAccountsShare { get; set; }
        public decimal TotalOtherAccountsShare { get; set; }
        public decimal TotalExpenditures { get; set; }
        public List<AccountShareSummaryRowDto> AccountSummaries { get; set; } = new();
        public List<AccountShareReceiptLineDto> SplitDetails { get; set; } = new();
    }

    // =========================================================================
    // 4. MINOR FUNCTIONS, CANCELLABLE POLICY, FIN YEAR & CLINICAL MASTERS
    // =========================================================================

    public class CancellableReceiptPolicyDto
    {
        public long HospitalId { get; set; }
        public int DcId { get; set; }
        public string DcName { get; set; } = string.Empty;
        public bool IsCancellable { get; set; }
        public string UpdatedBy { get; set; } = "Admin";
        public DateTime UpdatedAt { get; set; }
    }

    public class SaveCancellableReceiptRequest
    {
        public int DcId { get; set; }
        public bool IsCancellable { get; set; }
        public string UpdatedBy { get; set; } = "Admin";
    }

    public class FinancialYearSettingsRequest
    {
        public DateTime FinStartDate { get; set; }
        public DateTime FinEndDate { get; set; }
        public bool AutoPrintCons { get; set; } = true;
        public bool AutoPrintOpd { get; set; } = true;
        public bool AutoPrintInv { get; set; } = true;
        public bool AutoPrintIpd { get; set; } = true;
    }

    public class ResetIpdPatientNoRequest
    {
        public int? BuildingId { get; set; } // null = reset all building sequences (never ScopeId=0!)
        public string ConfirmationText { get; set; } = string.Empty; // must be "RESET IPD"
        public string ResetBy { get; set; } = "Admin";
    }

    public class ResetIpdPatientNoResponse
    {
        public int BuildingsResetCount { get; set; }
        public int PreservedGlobalIpdRegNo { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    public class JobCategoryDto
    {
        public long HospitalId { get; set; }
        public int CategoryId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public string? CategoryDescription { get; set; }
    }

    public class StaffQualificationDto
    {
        public long HospitalId { get; set; }
        public int StaffQualId { get; set; }
        public string StaffQualName { get; set; } = string.Empty;
        public string? StaffQualDescription { get; set; }
    }

    public class PatientOccupationDto
    {
        public long HospitalId { get; set; }
        public int OccupationId { get; set; }
        public string OccupationName { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Status { get; set; } = "a";
    }

    public class PatientBalanceDto
    {
        public long BalanceId { get; set; }
        public long HospitalId { get; set; }
        public string HospitalPID { get; set; } = string.Empty;
        public string? PatientName { get; set; }
        public DateTime BalanceDate { get; set; }
        public decimal Amount { get; set; }
        public string? Notes { get; set; }
        public string Status { get; set; } = "n"; // n = unpaid/open, p = paid/settled
        public int? SettledIntRecptNo { get; set; }
        public string? CreatedBy { get; set; }
    }

    public class SavePatientBalanceRequest
    {
        public string HospitalPID { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string? Notes { get; set; }
        public string CreatedBy { get; set; } = "Admin";
    }

    public class StaffVisitDto
    {
        public long VisitId { get; set; }
        public long HospitalId { get; set; }
        public int IpdRegistrationNo { get; set; }
        public string? HospitalPID { get; set; }
        public string? PatientName { get; set; }
        public string StaffId { get; set; } = string.Empty;
        public string? StaffName { get; set; }
        public DateTime VisitDate { get; set; }
        public string VisitTime { get; set; } = string.Empty;
        public decimal VisitAmount { get; set; }
        public string? Notes { get; set; }
        public string CreatedBy { get; set; } = "Reception";
    }

    public class SaveStaffVisitRequest
    {
        public int IpdRegistrationNo { get; set; }
        public string StaffId { get; set; } = string.Empty;
        public DateTime? VisitDate { get; set; }
        public decimal VisitAmount { get; set; } = 500m;
        public string? Notes { get; set; }
        public string CreatedBy { get; set; } = "Reception";
    }

    public class AddGeoLocationRequest
    {
        public string Level { get; set; } = "TALUK"; // STATE, DISTRICT, TALUK
        public int? ParentId { get; set; } // StateId for DISTRICT, DistrictId for TALUK
        public string Name { get; set; } = string.Empty;
    }
}
