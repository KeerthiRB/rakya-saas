using fintal_api.Models.DTOs;

namespace fintal_api.Services.Interfaces
{
    public interface ITenantCatalogService
    {
        Task<IEnumerable<TenantDto>> GetTenantsAsync();
        Task<TenantDto?> GetTenantSettingsAsync(long hospitalId);
        Task<TenantDto> UpdateTenantSettingsAsync(long hospitalId, TenantDto request);
        Task<IEnumerable<StateDto>> GetStatesAsync();
        Task<IEnumerable<DistrictDto>> GetDistrictsAsync(int stateId);
        Task<IEnumerable<TalukDto>> GetTaluksAsync(int districtId);
        Task<IEnumerable<PatientGroupDto>> GetPatientGroupsAsync(long hospitalId);
        Task<IEnumerable<RefDoctorDto>> GetReferringDoctorsAsync(long hospitalId);
        Task<RefDoctorDto> CreateReferringDoctorAsync(long hospitalId, RefDoctorDto request);
        Task<IEnumerable<DoctorCatalogDto>> GetDoctorsAsync(long hospitalId, bool includeInactive = false);
        Task<IEnumerable<DepartmentCatalogDto>> GetDepartmentsAsync(long hospitalId, int? dcId, bool includeEmptyOrInactive = false);
        Task<IEnumerable<ServiceCatalogDto>> GetServicesAsync(long hospitalId, int? dcId, int? departmentId, string? search, bool includeInactive = false);
        Task<DepartmentCatalogDto> SaveDepartmentAsync(long hospitalId, SaveDepartmentRequest request);
        Task<ServiceCatalogDto> SaveServiceAsync(long hospitalId, SaveServiceRequest request);
        Task<DoctorCatalogDto> SaveDoctorConsultationAsync(long hospitalId, SaveDoctorConsultationRequest request);
        Task<IEnumerable<ServiceAuditLogDto>> GetServiceAuditLogsAsync(long hospitalId, int limit = 50);
    }

    public interface IPatientRegistrationService
    {
        Task<IEnumerable<PatientDetailDto>> SearchPatientsAsync(long hospitalId, string? query, int limit = 20);
        Task<PatientDetailDto?> GetPatientByHospitalPidAsync(long hospitalId, string hospitalPid);
        Task<PatientDetailDto> RegisterOrUpdatePatientAsync(long hospitalId, RegisterPatientRequest request);
        Task<PatientDetailDto?> LinkVerifiedAbhaAsync(long hospitalId, string hospitalPid, string abhaNumber, string abhaAddress, string? schemeCardNumber = null);
    }

    public interface IFintalBillingService
    {
        Task<ConsultationEligibilityDto> CheckConsultationEligibilityAsync(long hospitalId, string hospitalPid, string staffId);
        Task<BillReceiptResponseDto> CreateBillAsync(long hospitalId, CreateBillRequest request);
        Task<BillReceiptResponseDto?> GetBillReceiptAsync(long hospitalId, int intRecptNo);
        Task<IEnumerable<BillReceiptResponseDto>> GetBillsListAsync(long hospitalId, DateTime? fromDate, DateTime? toDate, int? dcId, string? paymentMode, string? search, int limit = 100);
        Task<bool> CancelBillAsync(long hospitalId, int intRecptNo, CancelBillRequest request);
        Task<DashboardSummaryDto> GetDashboardSummaryAsync(long hospitalId, DateTime? date);
    }
}
