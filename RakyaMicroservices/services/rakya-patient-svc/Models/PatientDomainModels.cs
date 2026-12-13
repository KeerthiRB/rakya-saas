namespace RakyaPatient.Api.Models
{
    public class PackageRestrictionException : Exception
    {
        public string Code { get; } = "PACKAGE_UPGRADE_REQUIRED";
        public string FeatureOrQuota { get; }
        public string CurrentPackage { get; }
        public string RequiredPackage { get; }
        public PackageRestrictionException(string message, string feature, string currentPkg, string reqPkg) : base(message)
        {
            FeatureOrQuota = feature; CurrentPackage = currentPkg; RequiredPackage = reqPkg;
        }
    }

    public class RolePermissionException : Exception
    {
        public string Code { get; } = "ROLE_ACCESS_DENIED";
        public string OperatorUser { get; }
        public string RoleName { get; }
        public int[] RequiredFunctionalityIds { get; }
        public RolePermissionException(string message, string user, string role, int[] reqIds) : base(message)
        {
            OperatorUser = user; RoleName = role; RequiredFunctionalityIds = reqIds;
        }
    }

    public class StateDto { public int StateId { get; set; } public string State { get; set; } = string.Empty; }
    public class DistrictDto { public int DistrictId { get; set; } public int StateId { get; set; } public string District { get; set; } = string.Empty; }
    public class TalukDto { public int TalukId { get; set; } public int DistrictId { get; set; } public string TalukName { get; set; } = string.Empty; }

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
        public int SexAtBirth { get; set; } = 2;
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
        public bool AbdmShareConsentOptIn { get; set; } = true;
        public DateTime? AbdmConsentUpdatedAt { get; set; }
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
        public int SexAtBirth { get; set; } = 2;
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
        public bool AbdmShareConsentOptIn { get; set; } = true;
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

    public class UpdatePatientAbdmConsentRequest
    {
        public bool AbdmShareConsentOptIn { get; set; } = true;
        public string? UpdatedBy { get; set; }
    }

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
}
