namespace fintal_api.Models.DTOs
{
    public class TenantDto
    {
        public long HospitalId { get; set; }
        public string HospitalCode { get; set; } = string.Empty;
        public string HospitalDisplayName { get; set; } = string.Empty;
        public string? Tagline { get; set; }
        public string? AddressLine { get; set; }
        public string? City { get; set; }
        public string? StateName { get; set; }
        public string? PinCode { get; set; }
        public string? Phone { get; set; }
        public string? Email { get; set; }
        public string? GstNumber { get; set; }
        public string? ClinicalRegNumber { get; set; }
        public string UpiMerchantVpa { get; set; } = string.Empty;
        public string UpiMerchantName { get; set; } = string.Empty;
        public string ReceiptPrefix { get; set; } = "FIN";
        public string ConsultationChargesPolicy { get; set; } = "SpecificDoctor"; // SpecificDoctor or HospitalWide
        public int DefaultStateId { get; set; } = 11;
        public int DefaultDistrictId { get; set; } = 1;
        public int? DefaultTalukId { get; set; }
        public string ThemePrimaryColor { get; set; } = "#0F766E";
        public string? ReportTitle { get; set; }
        public string ConsultationReceiptTitle { get; set; } = "OPD CONSULTATION RECEIPT";
        public string OpdReceiptTitle { get; set; } = "OPD PROCEDURE RECEIPT";
        public string InvestigationReceiptTitle { get; set; } = "DIAGNOSTIC & LAB RECEIPT";
        public string IpdReceiptTitle { get; set; } = "IPD FINAL DISCHARGE BILL";
        public bool AutoPrintReceipt { get; set; } = true;
        public bool AutoPrintCons { get; set; } = true;
        public bool AutoPrintOpd { get; set; } = true;
        public bool AutoPrintInv { get; set; } = true;
        public bool AutoPrintIpd { get; set; } = true;
        public DateTime FinStartDate { get; set; } = new DateTime(2026, 4, 1);
        public DateTime FinEndDate { get; set; } = new DateTime(2027, 3, 31);
        public int CheckInHour { get; set; } = 12;
        public int CheckOutHour { get; set; } = 12;
        public bool EnableCheckInCheckOut { get; set; } = true;
        public string PackageCode { get; set; } = "STARTER";
        public string PackageDisplayName { get; set; } = "Fintal Starter";
        public string? HfrFacilityId { get; set; }
        public bool AbdmEnabled { get; set; } = true;
        public string? AbdmBridgeId { get; set; }
        public string? AbdmDeskUrl { get; set; }
    }

    public class StateDto
    {
        public int StateId { get; set; }
        public string State { get; set; } = string.Empty;
    }

    public class DistrictDto
    {
        public int DistrictId { get; set; }
        public int StateId { get; set; }
        public string District { get; set; } = string.Empty;
    }

    public class TalukDto
    {
        public int TalukId { get; set; }
        public int DistrictId { get; set; }
        public string TalukName { get; set; } = string.Empty;
    }

    public class PatientGroupDto
    {
        public long HospitalId { get; set; }
        public int GroupId { get; set; }
        public string GroupName { get; set; } = string.Empty;
        public string SchemeType { get; set; } = "SELF";
        public string SchemeCode { get; set; } = "SELF";
        public decimal DefaultDiscountPercent { get; set; }
        public bool AllowsCreditBilling { get; set; }
    }

    public class RefDoctorDto
    {
        public long HospitalId { get; set; }
        public int DoctorId { get; set; }
        public string DoctorName { get; set; } = string.Empty;
        public string? ClinicOrHospital { get; set; }
        public string? City { get; set; }
        public string? MobileNo { get; set; }
        public string? Specialization { get; set; }
    }

    public class PatientDetailDto
    {
        public long HospitalId { get; set; }
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientId { get; set; } = string.Empty;
        public string TitlePrefix { get; set; } = "Mr.";
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public string FullName => $"{TitlePrefix} {FirstName} {LastName}".Replace("  ", " ").Trim();
        public DateTime? DOB { get; set; }
        public int AgeYears { get; set; }
        public int AgeMonths { get; set; }
        public int AgeDays { get; set; }
        public int AgeHours { get; set; }
        public int SexAtBirth { get; set; } = 2; // 1 = Female, 2 = Male, 3 = Other
        public string SexLabel => SexAtBirth == 1 ? "Female" : SexAtBirth == 2 ? "Male" : "Other";
        public string? MobileNo { get; set; }
        public string? AlternatePhone { get; set; }
        public string? Email { get; set; }
        public string? AddressLine1 { get; set; }
        public string? City { get; set; }
        public int? StateId { get; set; }
        public string? StateName { get; set; }
        public int? DistrictId { get; set; }
        public string? DistrictName { get; set; }
        public int? TalukId { get; set; }
        public string? TalukName { get; set; }
        public string? PostalCode { get; set; }
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string AbhaVerificationStatus { get; set; } = "NONE";
        public DateTime? AbhaLinkedAt { get; set; }
        public string? AadhaarLast4 { get; set; }
        public string? BloodGroup { get; set; }
        public string? Occupation { get; set; }
        public int PatientGroupId { get; set; } = 1;
        public string PatientGroupName { get; set; } = "General (Self Pay)";
        public string? SchemeCardNumber { get; set; }
        public bool IsNewbornBabyOf { get; set; }
        public string? GuardianOrMotherName { get; set; }
        public string? GuardianRelation { get; set; }
        public decimal? HeightCm { get; set; }
        public decimal? WeightKg { get; set; }
        public decimal? HeadCircumferenceCm { get; set; }
        public DateTime RegisteredAt { get; set; }
    }

    public class RegisterPatientRequest
    {
        public string? ExistingHospitalPID { get; set; }
        public string TitlePrefix { get; set; } = "Mr.";
        public string FirstName { get; set; } = string.Empty;
        public string LastName { get; set; } = string.Empty;
        public DateTime? DOB { get; set; }
        public int AgeYears { get; set; }
        public int AgeMonths { get; set; }
        public int AgeDays { get; set; }
        public int AgeHours { get; set; }
        public int SexAtBirth { get; set; } = 2; // 1=Female, 2=Male, 3=Other
        public string MobileNo { get; set; } = string.Empty;
        public string? AlternatePhone { get; set; }
        public string? Email { get; set; }
        public string? AddressLine1 { get; set; }
        public string? City { get; set; }
        public int? StateId { get; set; }
        public int? DistrictId { get; set; }
        public int? TalukId { get; set; }
        public string? PostalCode { get; set; }
        public string? AbhaNumber { get; set; }
        public string? AbhaAddress { get; set; }
        public string? AbhaVerificationStatus { get; set; }
        public string? AadhaarLast4 { get; set; }
        public string? BloodGroup { get; set; }
        public string? Occupation { get; set; }
        public int PatientGroupId { get; set; } = 1;
        public string? SchemeCardNumber { get; set; }
        public bool IsNewbornBabyOf { get; set; }
        public string? GuardianOrMotherName { get; set; }
        public string? GuardianRelation { get; set; }
        public decimal? HeightCm { get; set; }
        public decimal? WeightKg { get; set; }
        public decimal? HeadCircumferenceCm { get; set; }
        public string? CreatedBy { get; set; } = "Receptionist";
    }

    public class DoctorCatalogDto
    {
        public string StaffId { get; set; } = string.Empty;
        public string StaffName { get; set; } = string.Empty;
        public string Specialization { get; set; } = string.Empty;
        public string Qualification { get; set; } = string.Empty;
        public string Sex { get; set; } = "Male";
        public string Status { get; set; } = "Active";
        public string? HprDoctorId { get; set; }
        public string? MedicalCouncilRegNo { get; set; }
        public decimal ConsultationFee1 { get; set; }
        public decimal ConsultationFee2 { get; set; }
        public int MaxConsultations { get; set; }
        public int ValidDays { get; set; }
        public int DepartmentId { get; set; }
        public int FirstConstDeptId { get; set; }
        public string FirstConstDeptName { get; set; } = string.Empty;
        public int FirstConstSerId { get; set; }
        public string FirstConstSerName { get; set; } = string.Empty;
        public int NextConstDeptId { get; set; }
        public string NextConstDeptName { get; set; } = string.Empty;
        public int NextConstSerId { get; set; }
        public string NextConstSerName { get; set; } = string.Empty;
        public int TodayTokenCount { get; set; }
    }

    public class ConsultationEligibilityDto
    {
        public string HospitalPID { get; set; } = string.Empty;
        public string StaffId { get; set; } = string.Empty;
        public string StaffName { get; set; } = string.Empty;
        public bool IsFollowUpEligible { get; set; }
        public int PreviousVisitsInWindow { get; set; }
        public DateTime? LastVisitDate { get; set; }
        public int? DaysSinceLastVisit { get; set; }
        public int MaxValidationDays { get; set; }
        public int MaxConsultations { get; set; }
        public decimal FirstVisitFee { get; set; }
        public decimal FollowUpFee { get; set; }
        public decimal RecommendedFee { get; set; }
        public int RecommendedDeptId { get; set; } = 1;
        public int RecommendedServiceId { get; set; } = 1;
        public string VisitTypeLabel { get; set; } = "First Consultation";
        public string ConsultationChargesPolicy { get; set; } = "SpecificDoctor";
        public int NextTokenNumber { get; set; }
    }

    public class DepartmentCatalogDto
    {
        public int DcId { get; set; }
        public string DcName { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public string? DepartmentDescription { get; set; }
        public string Status { get; set; } = "a";
        public int ServiceCount { get; set; }
    }

    public class ServiceCatalogDto
    {
        public int DcId { get; set; }
        public string DcName { get; set; } = string.Empty;
        public int DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public int ServiceId { get; set; }
        public string ServiceName { get; set; } = string.Empty;
        public string? ServiceDescription { get; set; }
        public int ServiceQuantity { get; set; } = 1;
        public string? ServiceUnit { get; set; }
        public decimal ServiceAmount { get; set; }
        public bool AmountEditable { get; set; }
        public bool AllowConcession { get; set; }
        public bool TakeAdvance { get; set; }
        public string Status { get; set; } = "a";
    }

    public class SaveDepartmentRequest
    {
        public int DcId { get; set; } = 2; // 1=Consultation, 2=Investigation, 3=OPD
        public int? DepartmentId { get; set; }
        public string DepartmentName { get; set; } = string.Empty;
        public string? DepartmentDescription { get; set; }
        public string Status { get; set; } = "a";
    }

    public class SaveServiceRequest
    {
        public int DcId { get; set; } = 2;
        public int DepartmentId { get; set; }
        public int? ServiceId { get; set; }
        public string ServiceName { get; set; } = string.Empty;
        public string? ServiceDescription { get; set; }
        public int ServiceQuantity { get; set; } = 1;
        public string? ServiceUnit { get; set; } = "Test";
        public decimal ServiceAmount { get; set; }
        public bool AmountEditable { get; set; } = true;
        public bool AllowConcession { get; set; } = true;
        public bool TakeAdvance { get; set; } = false;
        public string Status { get; set; } = "a";
        public string UpdatedBy { get; set; } = "Admin";
    }

    public class SaveDoctorConsultationRequest
    {
        public string? StaffId { get; set; }
        public string StaffName { get; set; } = string.Empty;
        public string Qualification { get; set; } = "MBBS, MD";
        public string Specialization { get; set; } = "General Medicine";
        public string Sex { get; set; } = "Male";
        public string Status { get; set; } = "Active";
        public decimal FirstVisitFee { get; set; } = 300;
        public decimal FollowUpFee { get; set; } = 150;
        public int MaxConsultations { get; set; } = 2;
        public int MaxValidationDays { get; set; } = 7;
        public int? FirstConstDeptId { get; set; }
        public int? FirstConstSerId { get; set; }
        public int? NextConstDeptId { get; set; }
        public int? NextConstSerId { get; set; }
        public bool AutoCreateDedicatedDept { get; set; } = true;
        public string UpdatedBy { get; set; } = "Admin";
    }

    public class ServiceAuditLogDto
    {
        public long LogId { get; set; }
        public long HospitalId { get; set; }
        public int ServiceId { get; set; }
        public string? ServiceName { get; set; }
        public decimal OldAmount { get; set; }
        public decimal NewAmount { get; set; }
        public DateTime UpdateDate { get; set; }
        public string? UpdateUser { get; set; }
        public string? Action { get; set; }
    }

    public class BillLineItemDto
    {
        public int SlNo { get; set; }
        public int DcId { get; set; }
        public int DepartmentId { get; set; }
        public string? DepartmentName { get; set; }
        public int ServiceId { get; set; }
        public string ServiceName { get; set; } = string.Empty;
        public int Quantity { get; set; } = 1;
        public decimal UnitAmount { get; set; }
        public decimal GrossAmount => Quantity * UnitAmount;
        public decimal DiscountAmount { get; set; }
        public decimal NetAmount => Math.Max(0, (Quantity * UnitAmount) - DiscountAmount);
        public string? DoctorStaffId { get; set; }
        public string? Notes { get; set; }
    }

    public class PaymentSplitDto
    {
        public long PaymentId { get; set; }
        public string PaymentMode { get; set; } = "CASH"; // CASH, UPI, CARD, CHEQUE, CREDIT
        public decimal Amount { get; set; }
        public decimal? CashTendered { get; set; }
        public decimal? ChangeReturned { get; set; }
        public string? UpiVpa { get; set; }
        public string? UpiApp { get; set; }
        public string? UpiTransactionRef { get; set; }
        public string? CardType { get; set; }
        public string? CardNetwork { get; set; }
        public string? CardLast4 { get; set; }
        public string? CardAuthCode { get; set; }
        public string? CardTerminalId { get; set; }
        public string? ChequeOrBankRef { get; set; }
        public string PaymentStatus { get; set; } = "SUCCESS";
        public string? Notes { get; set; }
        public DateTime? CollectedAt { get; set; }
    }

    public class CreateBillRequest
    {
        public string HospitalPID { get; set; } = string.Empty;
        public int BillingCategoryId { get; set; } = 1; // 1=Consultation, 2=OPD, 3=Investigation
        public string? DoctorStaffId { get; set; }
        public int RefDoctorId { get; set; } = 1;
        public int PatientGroupId { get; set; } = 1;
        public bool IsCreditBill { get; set; }
        public string? Description { get; set; }
        public decimal BillLevelDiscount { get; set; }
        public string CashierUserId { get; set; } = "Cashier-01";
        public List<BillLineItemDto> Items { get; set; } = new();
        public List<PaymentSplitDto> Payments { get; set; } = new();
    }

    public class BillReceiptResponseDto
    {
        public long HospitalId { get; set; }
        public int IntRecptNo { get; set; }
        public int ReceiptNumber { get; set; }
        public int ReceiptRegisterId { get; set; } = 1;
        public string? ReceiptRegisterName { get; set; }
        public string? ReceiptRegisterPrefix { get; set; }
        public string? OpdCaseNo { get; set; }
        public bool IsFollowUpCaseReused { get; set; }
        public string FormattedReceiptNo { get; set; } = string.Empty;
        public int? TokenNumber { get; set; }
        public DateTime BillingDate { get; set; }
        public string BillingTime { get; set; } = string.Empty;
        public int BillingCategoryId { get; set; }
        public string BillingCategoryName { get; set; } = string.Empty;
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string AgeGenderLabel { get; set; } = string.Empty;
        public string? MobileNo { get; set; }
        public string? AbhaNumber { get; set; }
        public string PatientGroupName { get; set; } = "General (Self Pay)";
        public string? DoctorStaffId { get; set; }
        public string? DoctorName { get; set; }
        public string? DoctorQualification { get; set; }
        public string? RefDoctorName { get; set; }
        public decimal GrossAmount { get; set; }
        public decimal TotalDiscount { get; set; }
        public decimal AdvanceAdjusted { get; set; }
        public decimal NetPayable { get; set; }
        public decimal TotalPaid { get; set; }
        public decimal BalanceDue { get; set; }
        public string TransactionModeSummary { get; set; } = "CASH";
        public string Status { get; set; } = "a";
        public string? CancelNote { get; set; }
        public string CashierUserId { get; set; } = string.Empty;
        public TenantDto? Tenant { get; set; }
        public ReceiptTitleDto? ReceiptTitle { get; set; }
        public List<ReceiptAccountSplitDto> AccountSplits { get; set; } = new();
        public List<BillLineItemDto> Items { get; set; } = new();
        public List<PaymentSplitDto> Payments { get; set; } = new();
    }

    public class CancelBillRequest
    {
        public string CancelNote { get; set; } = string.Empty;
        public string CanceledBy { get; set; } = "Supervisor";
    }

    public class DashboardSummaryDto
    {
        public long HospitalId { get; set; }
        public decimal TodayTotalCollection { get; set; }
        public decimal TodayCashCollection { get; set; }
        public decimal TodayUpiCollection { get; set; }
        public decimal TodayCardCollection { get; set; }
        public decimal TodayCreditAmount { get; set; }
        public decimal TodayDiscountAmount { get; set; }
        public int TodayBillsCount { get; set; }
        public int TodayConsultationsCount { get; set; }
        public int TodayInvestigationsCount { get; set; }
        public int TodayOpdProceduresCount { get; set; }
        public int TodayRegistrationsCount { get; set; }
        public int TotalRegisteredPatients { get; set; }
        public List<ModeSummaryItem> PaymentModeBreakdown { get; set; } = new();
        public List<CategorySummaryItem> CategoryBreakdown { get; set; } = new();
        public List<DoctorSummaryItem> DoctorBreakdown { get; set; } = new();
        public List<BillReceiptResponseDto> RecentReceipts { get; set; } = new();
    }

    public class ModeSummaryItem
    {
        public string PaymentMode { get; set; } = string.Empty;
        public int TransactionCount { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class CategorySummaryItem
    {
        public int DcId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public int BillCount { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class DoctorSummaryItem
    {
        public string StaffId { get; set; } = string.Empty;
        public string DoctorName { get; set; } = string.Empty;
        public string Specialization { get; set; } = string.Empty;
        public int PatientCount { get; set; }
        public decimal CollectionAmount { get; set; }
    }
}
