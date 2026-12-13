namespace fintal_api.Models.DTOs
{
    public class BuildingDto
    {
        public long HospitalId { get; set; }
        public int BuildingId { get; set; }
        public string BuildingName { get; set; } = string.Empty;
        public string? BuildingDescription { get; set; }
        public string? BuildingAddress { get; set; }
        public string Status { get; set; } = "a";
    }

    public class FloorDto
    {
        public long HospitalId { get; set; }
        public int FloorId { get; set; }
        public int BuildingId { get; set; } = 1;
        public string? BuildingName { get; set; }
        public string FloorName { get; set; } = string.Empty;
        public string? FloorDescription { get; set; }
        public string Status { get; set; } = "a";
    }

    public class WardDto
    {
        public long HospitalId { get; set; }
        public int WardId { get; set; }
        public string WardName { get; set; } = string.Empty;
        public string? WardDescription { get; set; }
        public string WardType { get; set; } = "GENERAL";
        public int RegistrationDepartmentId { get; set; } = 1;
        public int RegistrationServiceId { get; set; } = 1;
        public int RoomRentDeptId { get; set; } = 1;
        public int RoomRentServiceId { get; set; } = 1;
        public string Status { get; set; } = "a";
    }

    public class RoomBedDto
    {
        public long HospitalId { get; set; }
        public int RoomId { get; set; }
        public string RoomNo { get; set; } = string.Empty;
        public string RoomName { get; set; } = string.Empty;
        public string? RoomDescription { get; set; }
        public int BuildingId { get; set; }
        public string? BuildingName { get; set; }
        public int FloorId { get; set; }
        public string? FloorName { get; set; }
        public int WardId { get; set; }
        public string? WardName { get; set; }
        public string? WardType { get; set; }
        public int MaxBeds { get; set; } = 1;
        public int AdmittedPatients { get; set; }
        public decimal RoomRent { get; set; }
        public string RoomStatus { get; set; } = "e"; // e=Available, a=Full
        public string Status { get; set; } = "a";
        // Active occupant preview (if occupied)
        public int? CurrentIpdRegNo { get; set; }
        public string? CurrentPatientPid { get; set; }
        public string? CurrentPatientName { get; set; }
        public string? CurrentDoctorName { get; set; }
        public DateTime? CurrentDoa { get; set; }
    }

    public class SaveBuildingRequest
    {
        public int? BuildingId { get; set; }
        public string BuildingName { get; set; } = string.Empty;
        public string? BuildingDescription { get; set; }
        public string? BuildingAddress { get; set; }
        public string Status { get; set; } = "a";
    }

    public class SaveFloorRequest
    {
        public int? FloorId { get; set; }
        public int BuildingId { get; set; } = 1;
        public string FloorName { get; set; } = string.Empty;
        public string? FloorDescription { get; set; }
        public string Status { get; set; } = "a";
    }

    public class SaveWardRequest
    {
        public int? WardId { get; set; }
        public string WardName { get; set; } = string.Empty;
        public string? WardDescription { get; set; }
        public string WardType { get; set; } = "GENERAL";
        public int RegistrationDepartmentId { get; set; } = 1;
        public int RegistrationServiceId { get; set; } = 1;
        public int RoomRentDeptId { get; set; } = 1;
        public int RoomRentServiceId { get; set; } = 1;
        public string Status { get; set; } = "a";
    }

    public class SaveRoomRequest
    {
        public int? RoomId { get; set; }
        public string RoomNo { get; set; } = string.Empty;
        public string RoomName { get; set; } = string.Empty;
        public string? RoomDescription { get; set; }
        public int BuildingId { get; set; } = 1;
        public int FloorId { get; set; } = 1;
        public int WardId { get; set; } = 1;
        public int MaxBeds { get; set; } = 1;
        public decimal RoomRent { get; set; } = 1000;
        public string Status { get; set; } = "a";
    }

    public class FacilityHierarchyDto
    {
        public List<BuildingDto> Buildings { get; set; } = new();
        public List<FloorDto> Floors { get; set; } = new();
        public List<WardDto> Wards { get; set; } = new();
        public List<RoomBedDto> Rooms { get; set; } = new();
    }

    public class IpdAdmissionDto
    {
        public long HospitalId { get; set; }
        public int IpdRegistrationNo { get; set; }
        public int IpdPatientNo { get; set; }
        public string HospitalPID { get; set; } = string.Empty;
        public string PatientName { get; set; } = string.Empty;
        public string AgeGenderLabel { get; set; } = string.Empty;
        public string? MobileNo { get; set; }
        public DateTime Doa { get; set; }
        public string Toa { get; set; } = string.Empty;
        public DateTime? Dod { get; set; }
        public string? Tod { get; set; }
        public int RoomId { get; set; }
        public string RoomNo { get; set; } = string.Empty;
        public string RoomName { get; set; } = string.Empty;
        public decimal RoomRent { get; set; }
        public int WardId { get; set; }
        public string WardName { get; set; } = string.Empty;
        public int BuildingId { get; set; }
        public string BuildingName { get; set; } = string.Empty;
        public string? StaffId { get; set; }
        public string? DoctorName { get; set; }
        public int ReferringDocId { get; set; } = 1;
        public string? RefDoctorName { get; set; }
        public int? PrimDiagId { get; set; }
        public string? PrimDiagText { get; set; }
        public int? SecDiagId { get; set; }
        public string? SecDiagText { get; set; }
        public string IpdStatus { get; set; } = "a"; // a=Admitted, d=Discharged
        public int? AdmissionIntRecptNo { get; set; }
        public int? FinalIntRecptNo { get; set; }
        public int? DischargeId { get; set; }
        public string? DischargeTypeName { get; set; }
        public string? DischargeNotes { get; set; }
        public decimal TotalAdvancesPaid { get; set; }
        public decimal PendingCreditInvestigations { get; set; }
        public int StayDays { get; set; }
        public decimal EstimatedRoomRent { get; set; }
        public string? CreatedBy { get; set; }
    }

    public class AdmitIpdRequest
    {
        public string HospitalPID { get; set; } = string.Empty;
        public int RoomId { get; set; }
        public string StaffId { get; set; } = string.Empty;
        public int ReferringDocId { get; set; } = 1;
        public int? PrimDiagId { get; set; }
        public string? PrimDiagText { get; set; }
        public DateTime? Doa { get; set; }
        public string? Toa { get; set; }
        public bool CollectAdmissionCharge { get; set; } = true;
        public decimal? CustomAdmissionFee { get; set; }
        public decimal InitialAdvanceAmount { get; set; } = 0;
        public string PaymentMode { get; set; } = "CASH";
        public string? PaymentRef { get; set; }
        public string CashierUserId { get; set; } = "Reception";
    }

    public class AdmitIpdResponseDto
    {
        public IpdAdmissionDto Admission { get; set; } = new();
        public BillReceiptResponseDto? AdmissionReceipt { get; set; }
        public BillReceiptResponseDto? AdvanceReceipt { get; set; }
    }

    public class TransferWardRequest
    {
        public int IpdRegistrationNo { get; set; }
        public int NewRoomId { get; set; }
        public string? NewStaffId { get; set; }
        public DateTime? TransferDate { get; set; }
        public string? TransferTime { get; set; }
        public string? Reason { get; set; }
        public string UpdatedBy { get; set; } = "Reception";
    }

    public class CollectIpdAdvanceRequest
    {
        public int IpdRegistrationNo { get; set; }
        public decimal Amount { get; set; }
        public string? Notes { get; set; }
        public string CashierUserId { get; set; } = "Reception";
        public List<PaymentSplitDto> Payments { get; set; } = new();
    }

    public class IpdAdvanceRowDto
    {
        public int IntRecptNo { get; set; }
        public string FormattedReceiptNo { get; set; } = string.Empty;
        public DateTime BillingDate { get; set; }
        public string BillingTime { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string TransactionMode { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public string CashierUserId { get; set; } = string.Empty;
        public string Status { get; set; } = "a";
    }

    public class CreateIpdCreditInvestigationRequest
    {
        public int IpdRegistrationNo { get; set; }
        public string? DoctorStaffId { get; set; }
        public int RefDoctorId { get; set; } = 1;
        public string? Description { get; set; }
        public string CashierUserId { get; set; } = "Lab";
        public List<BillLineItemDto> Items { get; set; } = new();
    }

    public class IpdCreditBillRowDto
    {
        public int IntRecptNo { get; set; }
        public DateTime BillingDate { get; set; }
        public string BillingTime { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal TotalAmount { get; set; }
        public string Status { get; set; } = "a";
        public string RecptAddStatus { get; set; } = "A"; // A=Pending, c=Converted
        public int ConvertedIntRecptNo { get; set; }
        public List<BillLineItemDto> Items { get; set; } = new();
    }

    public class RoomRentSegmentDto
    {
        public long DetailId { get; set; }
        public int RoomId { get; set; }
        public string RoomNo { get; set; } = string.Empty;
        public string RoomName { get; set; } = string.Empty;
        public string WardName { get; set; } = string.Empty;
        public int RoomRentDeptId { get; set; }
        public int RoomRentServiceId { get; set; }
        public DateTime FromDate { get; set; }
        public string FromTime { get; set; } = string.Empty;
        public DateTime ToDate { get; set; }
        public string ToTime { get; set; } = string.Empty;
        public int BillableDays { get; set; }
        public decimal DailyRate { get; set; }
        public decimal SegmentRent { get; set; }
        public string SegmentStatus { get; set; } = "a";
    }

    public class IpdDischargePreviewDto
    {
        public IpdAdmissionDto Admission { get; set; } = new();
        public int CheckInHour { get; set; } = 12;
        public int CheckOutHour { get; set; } = 12;
        public bool CheckInCheckOutEnabled { get; set; } = true;
        public List<RoomRentSegmentDto> RoomRentSegments { get; set; } = new();
        public decimal TotalRoomRent { get; set; }
        public List<IpdAdvanceRowDto> Advances { get; set; } = new();
        public decimal TotalAdvances { get; set; }
        public List<IpdCreditBillRowDto> PendingCreditBills { get; set; } = new();
        public decimal TotalPendingCredit { get; set; }
        public decimal PendingPatientBalance { get; set; }
        public List<BillLineItemDto> AutoSuggestedItems { get; set; } = new();
    }

    public class FinalizeIpdDischargeRequest
    {
        public int IpdRegistrationNo { get; set; }
        public int DischargeId { get; set; } = 1;
        public int? SecDiagId { get; set; }
        public string? SecDiagText { get; set; }
        public string? DischargeNotes { get; set; }
        public DateTime? Dod { get; set; }
        public string? Tod { get; set; }
        public decimal BillLevelDiscount { get; set; } = 0;
        public bool IsCreditBill { get; set; } = false;
        public string CashierUserId { get; set; } = "Reception";
        public List<BillLineItemDto> Items { get; set; } = new();
        public List<PaymentSplitDto> Payments { get; set; } = new();
    }

    public class FinalizeIpdDischargeResponseDto
    {
        public IpdAdmissionDto Admission { get; set; } = new();
        public BillReceiptResponseDto FinalReceipt { get; set; } = new();
        public decimal TotalAdvancesOffset { get; set; }
        public decimal RefundDueToPatient { get; set; }
        public int ConvertedCreditBillsCount { get; set; }
    }

    public class UpdateIpdDiagnosisRequest
    {
        public int IpdRegistrationNo { get; set; }
        public int? PrimDiagId { get; set; }
        public string? PrimDiagText { get; set; }
        public int? SecDiagId { get; set; }
        public string? SecDiagText { get; set; }
    }
}
