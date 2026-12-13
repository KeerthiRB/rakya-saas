namespace RakyaPlatform.Api.Models
{
    public class PackageRestrictionException : Exception
    {
        public string Code { get; }
        public string FeatureOrQuota { get; }
        public string CurrentPackage { get; }
        public string RequiredPackage { get; }

        public PackageRestrictionException(string message, string featureOrQuota, string currentPackage, string requiredPackage, string code = "PACKAGE_UPGRADE_REQUIRED")
            : base(message)
        {
            Code = code;
            FeatureOrQuota = featureOrQuota;
            CurrentPackage = currentPackage;
            RequiredPackage = requiredPackage;
        }
    }

    public class RolePermissionException : Exception
    {
        public string Code { get; } = "ROLE_ACCESS_DENIED";
        public string OperatorUser { get; }
        public string RoleName { get; }
        public int[] RequiredFunctionalityIds { get; }

        public RolePermissionException(string message, string operatorUser, string roleName, int[] requiredFunctionalityIds)
            : base(message)
        {
            OperatorUser = operatorUser;
            RoleName = roleName;
            RequiredFunctionalityIds = requiredFunctionalityIds;
        }
    }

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
        public string ConsultationChargesPolicy { get; set; } = "SpecificDoctor";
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

    public class SaasPackageDto
    {
        public string PackageCode { get; set; } = string.Empty;
        public string DisplayName { get; set; } = string.Empty;
        public string Tagline { get; set; } = string.Empty;
        public decimal MonthlyPriceInr { get; set; }
        public int MaxUsers { get; set; }
        public int MaxDeptsPerCategory { get; set; }
        public int MaxBuildings { get; set; }
        public int MaxFloors { get; set; }
        public int MaxWards { get; set; }
        public int DefaultReceiptQuota { get; set; }
        public bool AllowCustomPidFormat { get; set; }
        public bool AllowFollowUpFeeDiff { get; set; }
        public Dictionary<string, bool> Features { get; set; } = new();
        public int SortOrder { get; set; }
    }

    public class QuotaUsageDto
    {
        public int ActiveUsers { get; set; }
        public int MaxUsers { get; set; }
        public int ActiveBuildings { get; set; }
        public int MaxBuildings { get; set; }
        public int ActiveFloors { get; set; }
        public int MaxFloors { get; set; }
        public int ActiveWards { get; set; }
        public int MaxWards { get; set; }
        public int MaxDeptsPerCategory { get; set; }
        public Dictionary<int, int> ActiveDeptsByCategory { get; set; } = new();
        public int ReceiptsUsed { get; set; }
        public int MaxReceiptsAllowed { get; set; }
        public int ReceiptsRemaining => Math.Max(0, MaxReceiptsAllowed - ReceiptsUsed);
        public string ReceiptHealthStatus =>
            ReceiptsRemaining <= 0 ? "EXHAUSTED"
            : ReceiptsRemaining <= Math.Max(50, MaxReceiptsAllowed / 10) ? "LOW"
            : "HEALTHY";
    }

    public class TenantLicenseDto
    {
        public long HospitalId { get; set; }
        public string PackageCode { get; set; } = "STARTER";
        public string PackageDisplayName { get; set; } = "Fintal Starter";
        public string PackageTagline { get; set; } = string.Empty;
        public decimal MonthlyPriceInr { get; set; }
        public string LicenseStatus { get; set; } = "ACTIVE";
        public string? LicenseKey { get; set; }
        public DateTime ActivatedAt { get; set; }
        public DateTime ExpiresAt { get; set; }
        public bool AllowCustomPidFormat { get; set; }
        public bool AllowFollowUpFeeDiff { get; set; }
        public Dictionary<string, bool> Features { get; set; } = new();
        public QuotaUsageDto Quotas { get; set; } = new();
    }

    public class UpdateTenantPackageRequest
    {
        public string PackageCode { get; set; } = "PREMIUM";
        public int? AdditionalReceiptPack { get; set; }
        public string? LicenseKey { get; set; }
        public string? Notes { get; set; }
        public string? ChangedBy { get; set; } = "SaaS-Admin";
    }

    public class LicenseAuditDto
    {
        public long AuditId { get; set; }
        public long HospitalId { get; set; }
        public string? OldPackageCode { get; set; }
        public string NewPackageCode { get; set; } = string.Empty;
        public int? OldQuota { get; set; }
        public int? NewQuota { get; set; }
        public string? LicenseKeyUsed { get; set; }
        public string? Notes { get; set; }
        public string? ChangedBy { get; set; }
        public DateTime ChangedAt { get; set; }
    }

    public class FunctionalityDto
    {
        public int FunctionalityId { get; set; }
        public string FunctionalityName { get; set; } = string.Empty;
        public string ModuleGroup { get; set; } = string.Empty;
    }

    public class RoleAccessDto
    {
        public long HospitalId { get; set; }
        public int AccessCode { get; set; }
        public string Description { get; set; } = string.Empty;
        public List<int> FunctionalityIds { get; set; } = new();
        public bool IsSystemRole { get; set; }
    }

    public class SaveRoleRequest
    {
        public int? AccessCode { get; set; }
        public string Description { get; set; } = string.Empty;
        public List<int> FunctionalityIds { get; set; } = new();
    }

    public class UserAccountDto
    {
        public long HospitalId { get; set; }
        public int UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public int AccessCode { get; set; }
        public string RoleName { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string Status { get; set; } = "Active";
        public DateTime? LastLoginAt { get; set; }
        public List<int> FunctionalityIds { get; set; } = new();
    }

    public class SaveUserAccountRequest
    {
        public int? UserId { get; set; }
        public string Username { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? Password { get; set; }
        public int AccessCode { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string Status { get; set; } = "Active";
    }

    public class ChangePasswordRequest
    {
        public string Username { get; set; } = string.Empty;
        public string CurrentPassword { get; set; } = string.Empty;
        public string NewPassword { get; set; } = string.Empty;
    }

    public class LoginRequest
    {
        public string Username { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class LoginResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public UserAccountDto? User { get; set; }
        public TenantLicenseDto? License { get; set; }
    }
}
