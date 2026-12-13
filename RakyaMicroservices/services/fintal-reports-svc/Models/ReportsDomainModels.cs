namespace FintalReports.Api.Models
{
    public class PackageRestrictionException : Exception
    {
        public string Code { get; } = "PACKAGE_UPGRADE_REQUIRED";
        public string FeatureOrQuota { get; }
        public string CurrentPackage { get; }
        public string RequiredPackage { get; }
        public PackageRestrictionException(string message, string feature, string currentPkg, string reqPkg) : base(message)
        { FeatureOrQuota = feature; CurrentPackage = currentPkg; RequiredPackage = reqPkg; }
    }

    public class RolePermissionException : Exception
    {
        public string Code { get; } = "ROLE_ACCESS_DENIED";
        public string OperatorUser { get; }
        public string RoleName { get; }
        public int[] RequiredFunctionalityIds { get; }
        public RolePermissionException(string message, string user, string role, int[] reqIds) : base(message)
        { OperatorUser = user; RoleName = role; RequiredFunctionalityIds = reqIds; }
    }

    public class OperatorAuthContext
    {
        public string Username { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string RoleName { get; set; } = string.Empty;
        public HashSet<int> FunctionalityIds { get; set; } = new();
    }

    public class CategorySummaryItem
    {
        public int DcId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public int BillCount { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class DailySummaryRowDto
    {
        public DateTime BillingDate { get; set; }
        public int BillCount { get; set; }
        public decimal GrossAmount { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal NetAmount { get; set; }
        public decimal CashAmount { get; set; }
        public decimal UpiAmount { get; set; }
        public decimal CardAmount { get; set; }
        public decimal CreditOrOtherAmount { get; set; }
    }

    public class DailySummaryReportDto
    {
        public DateTime FromDate { get; set; }
        public DateTime ToDate { get; set; }
        public int TotalBills { get; set; }
        public decimal TotalGross { get; set; }
        public decimal TotalDiscount { get; set; }
        public decimal TotalNet { get; set; }
        public decimal TotalCash { get; set; }
        public decimal TotalUpi { get; set; }
        public decimal TotalCard { get; set; }
        public decimal TotalCreditOther { get; set; }
        public List<DailySummaryRowDto> DailyRows { get; set; } = new();
        public List<CategorySummaryItem> CategoryTotals { get; set; } = new();
    }

    public class OperatorSummaryRowDto
    {
        public string CashierUserId { get; set; } = string.Empty;
        public int ActiveBillCount { get; set; }
        public int CancelledBillCount { get; set; }
        public decimal CashCollected { get; set; }
        public decimal UpiCollected { get; set; }
        public decimal CardCollected { get; set; }
        public decimal OtherCollected { get; set; }
        public decimal CancelledAmount { get; set; }
        public decimal NetCollection => CashCollected + UpiCollected + CardCollected + OtherCollected;
    }

    public class ReceiptBriefDto
    {
        public int IntRecptNo { get; set; }
        public int ReceiptNumber { get; set; }
        public string FormattedReceiptNo { get; set; } = string.Empty;
        public DateTime BillingDate { get; set; }
        public string BillingTime { get; set; } = string.Empty;
        public int BillingCategoryId { get; set; }
        public string BillingCategoryName { get; set; } = string.Empty;
        public string HospitalPID { get; set; } = string.Empty;
        public string? PatientName { get; set; }
        public decimal NetPayable { get; set; }
        public string TransactionModeSummary { get; set; } = "CASH";
        public string Status { get; set; } = "a";
        public string CashierUserId { get; set; } = "Cashier";
    }

    public class OperatorCollectionReportDto
    {
        public DateTime FromDate { get; set; }
        public DateTime ToDate { get; set; }
        public List<OperatorSummaryRowDto> OperatorSummaries { get; set; } = new();
        public List<ReceiptBriefDto> DetailedReceipts { get; set; } = new();
    }

    public class ServiceWiseReportRowDto
    {
        public int DcId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public int ServiceId { get; set; }
        public string ServiceName { get; set; } = string.Empty;
        public int BillCount { get; set; }
        public int TotalQuantity { get; set; }
        public decimal GrossAmount { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal NetAmount { get; set; }
    }

    public class ConcessionReportRowDto
    {
        public int IntRecptNo { get; set; }
        public string FormattedReceiptNo { get; set; } = string.Empty;
        public DateTime BillingDate { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public decimal GrossAmount { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal NetAmount { get; set; }
        public int ReducedPercentage { get; set; }
        public string CashierUserId { get; set; } = string.Empty;
        public string? Notes { get; set; }
    }

    public class WardOccupancyRowDto
    {
        public int WardId { get; set; }
        public string WardName { get; set; } = string.Empty;
        public string WardType { get; set; } = string.Empty;
        public int TotalBeds { get; set; }
        public int OccupiedBeds { get; set; }
        public int VacantBeds => Math.Max(0, TotalBeds - OccupiedBeds);
        public decimal OccupancyPercent => TotalBeds > 0 ? Math.Round((decimal)OccupiedBeds / TotalBeds * 100m, 1) : 0m;
        public decimal DailyRevenuePotential { get; set; }
    }

    public class IpdAdmittedRowDto
    {
        public int IpdRegistrationNo { get; set; }
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string WardName { get; set; } = string.Empty;
        public string RoomNo { get; set; } = string.Empty;
        public DateTime Doa { get; set; }
        public string? DoctorName { get; set; }
        public int StayDays { get; set; }
        public decimal TotalAdvancesPaid { get; set; }
    }

    public class IpdAdvanceRowDto
    {
        public int IntRecptNo { get; set; }
        public string FormattedReceiptNo { get; set; } = string.Empty;
        public DateTime BillingDate { get; set; }
        public string BillingTime { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string TransactionMode { get; set; } = "CASH";
        public string? Notes { get; set; }
        public string CashierUserId { get; set; } = "Cashier";
        public string Status { get; set; } = "a";
    }

    public class IpdAnalyticsReportDto
    {
        public int TotalBeds { get; set; }
        public int OccupiedBeds { get; set; }
        public int VacantBeds { get; set; }
        public decimal OverallOccupancyPercent { get; set; }
        public decimal TotalActiveAdvances { get; set; }
        public List<WardOccupancyRowDto> WardOccupancy { get; set; } = new();
        public List<IpdAdmittedRowDto> CurrentlyAdmitted { get; set; } = new();
        public List<IpdAdvanceRowDto> RecentAdvances { get; set; } = new();
    }

    public class DoctorReferenceReportRowDto
    {
        public string DoctorKey { get; set; } = string.Empty;
        public string DoctorName { get; set; } = string.Empty;
        public string ClinicOrSpecialization { get; set; } = string.Empty;
        public string? MobileNo { get; set; }
        public int PatientCount { get; set; }
        public int ConsultationCount { get; set; }
        public int InvestigationCount { get; set; }
        public int OpdIpdCount { get; set; }
        public decimal TotalCollection { get; set; }
    }

    public class DoctorReferenceReportDto
    {
        public List<DoctorReferenceReportRowDto> HospitalDoctors { get; set; } = new();
        public List<DoctorReferenceReportRowDto> ReferringDoctors { get; set; } = new();
    }

    public class CensusRowDto
    {
        public string GroupLabel { get; set; } = string.Empty;
        public string SubLabel { get; set; } = string.Empty;
        public int TotalVisits { get; set; }
        public int MaleCount { get; set; }
        public int FemaleCount { get; set; }
        public int PaediatricCount { get; set; }
        public decimal TotalRevenue { get; set; }
    }

    public class CensusReportDto
    {
        public DateTime FromDate { get; set; }
        public DateTime ToDate { get; set; }
        public List<CensusRowDto> ByCategoryDepartment { get; set; } = new();
        public List<CensusRowDto> ByDoctor { get; set; } = new();
    }

    public class PatientAuditLogDto
    {
        public long AuditId { get; set; }
        public string HospitalPID { get; set; } = string.Empty;
        public string FieldChanged { get; set; } = string.Empty;
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public string UpdatedBy { get; set; } = string.Empty;
        public DateTime UpdatedAt { get; set; }
    }

    public class ServiceAuditLogDto
    {
        public long LogId { get; set; }
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public int ServiceId { get; set; }
        public decimal OldAmount { get; set; }
        public decimal NewAmount { get; set; }
        public string Action { get; set; } = string.Empty;
        public string UpdateUser { get; set; } = string.Empty;
        public DateTime UpdateDate { get; set; }
    }

    public class LicenseAuditDto
    {
        public long AuditId { get; set; }
        public long HospitalId { get; set; }
        public string? OldPackageCode { get; set; }
        public string NewPackageCode { get; set; } = string.Empty;
        public int? OldQuota { get; set; }
        public int? NewQuota { get; set; }
        public string? Notes { get; set; }
        public string? ChangedBy { get; set; }
        public DateTime ChangedAt { get; set; }
    }

    public class AuditSpyReportDto
    {
        public List<PatientAuditLogDto> PatientEdits { get; set; } = new();
        public List<ServiceAuditLogDto> ServiceEdits { get; set; } = new();
        public List<LicenseAuditDto> LicenseChanges { get; set; } = new();
    }

    public class SchemeBillingSummaryDto
    {
        public int GroupId { get; set; }
        public string GroupName { get; set; } = string.Empty;
        public string SchemeType { get; set; } = string.Empty;
        public string SchemeCode { get; set; } = string.Empty;
        public int RegisteredPatients { get; set; }
        public int AbhaVerifiedPatients { get; set; }
        public int ActiveBillCount { get; set; }
        public decimal TotalBilledAmount { get; set; }
        public decimal CreditOrSchemeAmount { get; set; }
    }
}
