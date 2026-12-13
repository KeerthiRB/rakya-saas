namespace fintal_api.Models.DTOs
{
    // --- Dues, Credit Settlement & Cheque Encashment ---
    public class PendingDueBillDto
    {
        public int IntRecptNo { get; set; }
        public string FormattedReceiptNo { get; set; } = string.Empty;
        public DateTime BillingDate { get; set; }
        public int DcId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string? MobileNo { get; set; }
        public decimal NetBillAmount { get; set; }
        public decimal PaidSoFar { get; set; }
        public decimal BalanceDue { get; set; }
        public string PayStatus { get; set; } = "u"; // u=Unpaid, p=Partial, c=Credit, f=Full
        public string TransactionMode { get; set; } = string.Empty;
    }

    public class PatientDueSummaryDto
    {
        public string HospitalPID { get; set; } = string.Empty;
        public int PendingBillsCount { get; set; }
        public decimal TotalDueAmount { get; set; }
    }

    public class CollectDueRequest
    {
        public List<int> IntRecptNos { get; set; } = new();
        public decimal AmountPaid { get; set; }
        public decimal RoundOff { get; set; } = 0;
        public string PaymentMode { get; set; } = "CASH"; // CASH, UPI, CARD, CHEQUE, DD
        public string? ReferenceNumber { get; set; } // Cheque #, DD #, UTR, Auth Code
        public DateTime? InstrumentDate { get; set; }
        public int? BankId { get; set; }
        public string? PayableName { get; set; }
        public string? Narration { get; set; }
        public int AccountId { get; set; } = 1;
        public string CollectedBy { get; set; } = "Cashier";
    }

    public class CollectDueResponseDto
    {
        public int NonCashReceiptNo { get; set; }
        public decimal TotalCollected { get; set; }
        public List<DueAllocationItem> Allocations { get; set; } = new();
    }

    public class DueAllocationItem
    {
        public int IntRecptNo { get; set; }
        public decimal AllocatedAmount { get; set; }
        public decimal RemainingDue { get; set; }
        public string NewPayStatus { get; set; } = "f";
    }

    public class BankDto
    {
        public long HospitalId { get; set; }
        public int BankId { get; set; }
        public string BankName { get; set; } = string.Empty;
        public string? BranchName { get; set; }
        public string? IfscPrefix { get; set; }
        public string Status { get; set; } = "Active";
    }

    public class ChequeDetailDto
    {
        public long SerialNo { get; set; }
        public int NonCashReceiptNo { get; set; }
        public int IntRecptNo { get; set; }
        public DateTime RecptBillDate { get; set; }
        public string PaymentMode { get; set; } = string.Empty;
        public string? ChequeNumber { get; set; }
        public decimal ChequeAmount { get; set; }
        public decimal RoundOff { get; set; }
        public DateTime? ChequeDate { get; set; }
        public string? PayableName { get; set; }
        public string? Narration { get; set; }
        public int? BankId { get; set; }
        public string? BankName { get; set; }
        public int AccountId { get; set; }
        public string? AccountName { get; set; }
        public string? HospitalPID { get; set; }
        public string? PatientName { get; set; }
        public string EncashStatus { get; set; } = "p"; // p=Pending, e=Encashed
        public DateTime? EncashDate { get; set; }
        public string? EncashEntryUser { get; set; }
        public int EncashIntRecptNo { get; set; }
    }

    public class EncashChequesRequest
    {
        public List<long> SerialNos { get; set; } = new();
        public DateTime? EncashDate { get; set; }
        public string EncashedBy { get; set; } = "Finance";
    }

    // --- Expenditure ---
    public class ExpenditureGroupDto
    {
        public int GroupId { get; set; }
        public string GroupName { get; set; } = string.Empty;
        public string? GroupDescription { get; set; }
        public string Status { get; set; } = "a";
    }

    public class ExpenditureAgencyDto
    {
        public int AgencyId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Phone { get; set; }
        public string? GstNo { get; set; }
        public string? Description { get; set; }
        public string Status { get; set; } = "a";
    }

    public class ExpenditureHeadDto
    {
        public int ServiceId { get; set; }
        public int GroupId { get; set; }
        public string? GroupName { get; set; }
        public string ServiceName { get; set; } = string.Empty;
        public string? ServiceDescription { get; set; }
        public decimal DefaultAmount { get; set; }
        public string ServiceUnit { get; set; } = "Nos";
        public string Status { get; set; } = "a";
    }

    public class ExpenditureMastersDto
    {
        public List<ExpenditureGroupDto> Groups { get; set; } = new();
        public List<ExpenditureAgencyDto> Agencies { get; set; } = new();
        public List<ExpenditureHeadDto> Heads { get; set; } = new();
    }

    public class ExpenditureLineDto
    {
        public int GroupId { get; set; } = 1;
        public int ExpServiceId { get; set; } = 1;
        public string ServiceName { get; set; } = string.Empty;
        public decimal Quantity { get; set; } = 1;
        public decimal UnitAmount { get; set; }
        public decimal LineAmount => Math.Round(Quantity * UnitAmount, 2);
        public string? Notes { get; set; }
    }

    public class CreateExpenditureVoucherRequest
    {
        public DateTime? BillingDate { get; set; }
        public int AccountId { get; set; } = 1;
        public int AgencyId { get; set; } = 1;
        public string PaymentMode { get; set; } = "CASH";
        public string? ChequeOrRefNo { get; set; }
        public int? BankId { get; set; }
        public string? ExpDetails { get; set; }
        public string InsertUserId { get; set; } = "Finance";
        public List<ExpenditureLineDto> Items { get; set; } = new();
    }

    public class ExpenditureVoucherDto
    {
        public int IntRecptNo { get; set; }
        public string VoucherNo { get; set; } = string.Empty;
        public DateTime BillingDate { get; set; }
        public int AccountId { get; set; }
        public string AccountName { get; set; } = string.Empty;
        public int AgencyId { get; set; }
        public string AgencyName { get; set; } = string.Empty;
        public string PaymentMode { get; set; } = string.Empty;
        public string? ChequeOrRefNo { get; set; }
        public decimal TotalAmount { get; set; }
        public string? ExpDetails { get; set; }
        public string InsertUserId { get; set; } = string.Empty;
        public List<ExpenditureLineDto> Items { get; set; } = new();
    }

    // --- Multi-Account, Revenue Split, Closure & General Ledger ---
    public class FinancialAccountDto
    {
        public int AccountId { get; set; }
        public string? AccountNumber { get; set; }
        public string AccountName { get; set; } = string.Empty;
        public string? AccountType { get; set; } = "HOSPITAL";
        public string? AccountDescription { get; set; }
        public string Status { get; set; } = "a";
    }

    public class ServiceAccountSplitDto
    {
        public long SplitId { get; set; }
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int ServiceId { get; set; }
        public string? ServiceName { get; set; }
        public string StaffId { get; set; } = string.Empty;
        public string? StaffName { get; set; }
        public int AccountId { get; set; }
        public string? AccountName { get; set; }
        public string? AccountType { get; set; }
        public decimal Percentage { get; set; }
    }

    public class SaveServiceAccountSplitsRequest
    {
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public int ServiceId { get; set; }
        public string StaffId { get; set; } = string.Empty;
        public string UpdatedBy { get; set; } = "Admin";
        public List<AccountSplitEntry> Splits { get; set; } = new();
    }

    public class AccountSplitEntry
    {
        public int AccountId { get; set; }
        public decimal Percentage { get; set; }
    }

    public class AccountLedgerEntryDto
    {
        public DateTime EntryDate { get; set; }
        public string EntryType { get; set; } = string.Empty; // RECEIPT, ENCASHMENT, EXPENDITURE
        public string ReferenceNo { get; set; } = string.Empty;
        public int AccountId { get; set; }
        public string AccountName { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public decimal CreditAmount { get; set; }
        public decimal DebitAmount { get; set; }
        public decimal RunningBalance { get; set; }
    }

    public class AccountSummaryRowDto
    {
        public int AccountId { get; set; }
        public string AccountName { get; set; } = string.Empty;
        public decimal TotalCredits { get; set; }
        public decimal TotalEncashed { get; set; }
        public decimal TotalExpenditures { get; set; }
        public decimal NetBalance => TotalCredits + TotalEncashed - TotalExpenditures;
    }

    public class GeneralLedgerResponseDto
    {
        public decimal TotalInflows { get; set; }
        public decimal TotalOutflows { get; set; }
        public decimal NetCashBalance => TotalInflows - TotalOutflows;
        public List<AccountSummaryRowDto> AccountSummaries { get; set; } = new();
        public List<AccountLedgerEntryDto> Entries { get; set; } = new();
    }

    public class AccountClosureDto
    {
        public long ClosureId { get; set; }
        public string ClosedBy { get; set; } = string.Empty;
        public DateTime ClosureDate { get; set; }
        public string ClosureTime { get; set; } = string.Empty;
        public int IntRecptNoPrevious { get; set; }
        public int IntRecptNoFinal { get; set; }
        public int CreditIntRecptNoPrevious { get; set; }
        public int CreditIntRecptNoFinal { get; set; }
        public int EncashIntRecptNoPrevious { get; set; }
        public int EncashIntRecptNoFinal { get; set; }
        public int ExpIntRecptNoPrevious { get; set; }
        public int ExpIntRecptNoFinal { get; set; }
        public decimal TotalCashInflow { get; set; }
        public decimal TotalDigitalInflow { get; set; }
        public decimal TotalEncashedInflow { get; set; }
        public decimal TotalExpenditure { get; set; }
        public decimal NetClosingBalance { get; set; }
        public string? Notes { get; set; }
    }

    public class AccountClosureOverviewDto
    {
        public int LastClosedReceiptNo { get; set; }
        public int CurrentMaxReceiptNo { get; set; }
        public int UnclosedReceiptCount { get; set; }
        public decimal UnclosedCashInflow { get; set; }
        public decimal UnclosedDigitalInflow { get; set; }
        public decimal UnclosedEncashedInflow { get; set; }
        public decimal UnclosedExpenditure { get; set; }
        public decimal UnclosedNetBalance => UnclosedCashInflow + UnclosedDigitalInflow + UnclosedEncashedInflow - UnclosedExpenditure;
        public List<AccountClosureDto> History { get; set; } = new();
    }

    public class ExecuteAccountClosureRequest
    {
        public string ClosedBy { get; set; } = "Finance";
        public string? Notes { get; set; }
    }

    // --- Patient SubGroups, Group Tariffs, Insurance/TPA ---
    public class PatientSubGroupDto
    {
        public int SubGroupId { get; set; }
        public int GroupId { get; set; }
        public string? GroupName { get; set; }
        public string SubGroupName { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Status { get; set; } = "a";
    }

    public class SavePatientGroupRequest
    {
        public int? GroupId { get; set; }
        public string GroupName { get; set; } = string.Empty;
        public string SchemeType { get; set; } = "SELF";
        public decimal DefaultDiscountPercent { get; set; }
        public bool AllowsCreditBilling { get; set; }
        public string Status { get; set; } = "a";
    }

    public class SavePatientSubGroupRequest
    {
        public int? SubGroupId { get; set; }
        public int GroupId { get; set; }
        public string SubGroupName { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string Status { get; set; } = "a";
    }

    public class GroupTariffDto
    {
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int ServiceId { get; set; }
        public string? ServiceName { get; set; }
        public decimal BaseServiceAmount { get; set; }
        public int PatientGroupId { get; set; }
        public string? PatientGroupName { get; set; }
        public int PatientSubGroupId { get; set; }
        public string? PatientSubGroupName { get; set; }
        public decimal ServiceAmount { get; set; }
    }

    public class SaveGroupTariffRequest
    {
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public int ServiceId { get; set; }
        public int PatientGroupId { get; set; }
        public int PatientSubGroupId { get; set; } // -1 = Apply to ALL subgroups of PatientGroupId
        public decimal ServiceAmount { get; set; }
        public string UpdatedBy { get; set; } = "Admin";
    }

    public class InsuranceGroupDto
    {
        public int InsuranceGrpId { get; set; }
        public string InsuranceGrpName { get; set; } = string.Empty;
        public string? TpaCode { get; set; }
        public string? Description { get; set; }
        public string Status { get; set; } = "a";
    }

    public class InsuranceSubGroupDto
    {
        public int InsuranceSubGrpId { get; set; }
        public int InsuranceGrpId { get; set; }
        public string? InsuranceGrpName { get; set; }
        public string InsuranceSubGrpName { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal PackageAmount { get; set; }
        public string Status { get; set; } = "a";
        public int ServiceCount { get; set; }
    }

    public class InsuranceBundledServiceDto
    {
        public int InsuranceGrpId { get; set; }
        public int InsuranceSubGrpId { get; set; }
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int ServiceId { get; set; }
        public string ServiceName { get; set; } = string.Empty;
        public decimal CatalogAmount { get; set; }
        public decimal InsuranceServiceAmount { get; set; }
        public string Status { get; set; } = "a";
    }

    public class SaveInsuranceServiceRequest
    {
        public int InsuranceGrpId { get; set; }
        public int InsuranceSubGrpId { get; set; }
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public int ServiceId { get; set; }
        public string Status { get; set; } = "a"; // a=Active/Include, r=Removed
    }

    // --- Vital Registers & Clinical Masters ---
    public class BirthRegisterDto
    {
        public int SlNo { get; set; }
        public string? MotherHospitalPID { get; set; }
        public string MotherName { get; set; } = string.Empty;
        public string? FatherName { get; set; }
        public string? BabyName { get; set; }
        public DateTime BirthDate { get; set; }
        public string BirthTime { get; set; } = "09:00 AM";
        public string BabySex { get; set; } = "Female";
        public decimal BabyWeightKg { get; set; } = 3.0m;
        public string DeliveryType { get; set; } = "Normal Vaginal Delivery";
        public string? DoctorName { get; set; }
        public string? Address { get; set; }
        public string? MobileNo { get; set; }
        public string? CreatedBy { get; set; }
    }

    public class DeathRegisterDto
    {
        public int SlNo { get; set; }
        public string? HospitalPID { get; set; }
        public int? IpdRegistrationNo { get; set; }
        public string PatientName { get; set; } = string.Empty;
        public DateTime DeathDate { get; set; }
        public string DeathTime { get; set; } = "09:00 AM";
        public string Sex { get; set; } = "Male";
        public int AgeYears { get; set; }
        public int AgeMonths { get; set; }
        public int AgeDays { get; set; }
        public int AgeHours { get; set; }
        public decimal StayHours { get; set; }
        public string CauseOfDeath { get; set; } = string.Empty;
        public string? CertifyingDoctor { get; set; }
        public string? Address { get; set; }
        public string? CreatedBy { get; set; }
    }

    public class DiagnosisDto
    {
        public int DiagnosisId { get; set; }
        public string? DiagnosisCode { get; set; }
        public string DiagnosisName { get; set; } = string.Empty;
        public string? Category { get; set; }
        public string Status { get; set; } = "a";
    }

    public class DischargeTypeDto
    {
        public int DischargeId { get; set; }
        public string DischargeType { get; set; } = string.Empty;
        public string Status { get; set; } = "a";
    }
}
