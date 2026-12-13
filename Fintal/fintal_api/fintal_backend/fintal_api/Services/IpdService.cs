using Dapper;
using fintal_api.Constants;
using fintal_api.Models.DTOs;
using MySqlConnector;
using System.Data;

namespace fintal_api.Services.Interfaces
{
    public interface IIpdService
    {
        Task<FacilityHierarchyDto> GetFacilityHierarchyAsync(long hospitalId);
        Task<BuildingDto> SaveBuildingAsync(long hospitalId, SaveBuildingRequest request);
        Task<FloorDto> SaveFloorAsync(long hospitalId, SaveFloorRequest request);
        Task<WardDto> SaveWardAsync(long hospitalId, SaveWardRequest request);
        Task<RoomBedDto> SaveRoomAsync(long hospitalId, SaveRoomRequest request);

        Task<IEnumerable<IpdAdmissionDto>> GetAdmissionsAsync(long hospitalId, string status = "a", string? search = null, int limit = 100);
        Task<IpdAdmissionDto?> GetAdmissionDetailAsync(long hospitalId, int ipdRegNo);
        Task<AdmitIpdResponseDto> AdmitPatientAsync(long hospitalId, AdmitIpdRequest request);
        Task<IpdAdmissionDto> TransferWardAsync(long hospitalId, TransferWardRequest request);
        Task<BillReceiptResponseDto> CollectAdvanceAsync(long hospitalId, CollectIpdAdvanceRequest request);
        Task<IEnumerable<IpdAdvanceRowDto>> GetAdvancesAsync(long hospitalId, int ipdRegNo);
        Task<IpdCreditBillRowDto> CreateCreditInvestigationAsync(long hospitalId, CreateIpdCreditInvestigationRequest request);
        Task<IEnumerable<IpdCreditBillRowDto>> GetCreditInvestigationsAsync(long hospitalId, int ipdRegNo);
        Task<IpdDischargePreviewDto> GetDischargePreviewAsync(long hospitalId, int ipdRegNo, DateTime? proposedDod = null);
        Task<FinalizeIpdDischargeResponseDto> FinalizeDischargeAsync(long hospitalId, FinalizeIpdDischargeRequest request);
        Task<bool> UpdateDiagnosisAsync(long hospitalId, UpdateIpdDiagnosisRequest request);
    }
}

namespace fintal_api.Services
{
    using fintal_api.Services.Interfaces;

    public class IpdService : IIpdService
    {
        private readonly IConfiguration _configuration;
        private readonly ISaasLicenseRbacService _saasService;
        private readonly IFintalBillingService _billingService;

        public IpdService(
            IConfiguration configuration,
            ISaasLicenseRbacService saasService,
            IFintalBillingService billingService)
        {
            _configuration = configuration;
            _saasService = saasService;
            _billingService = billingService;
        }

        private MySqlConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        public async Task<FacilityHierarchyDto> GetFacilityHierarchyAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var buildings = (await conn.QueryAsync<BuildingDto>(@"
                SELECT HospitalId, Building_ID AS BuildingId, Building_Name AS BuildingName,
                       Building_Description AS BuildingDescription, Building_Address AS BuildingAddress, Status
                FROM rt_building WHERE HospitalId = @HospitalId ORDER BY Building_ID",
                new { HospitalId = hospitalId })).ToList();

            var floors = (await conn.QueryAsync<FloorDto>(@"
                SELECT f.HospitalId, f.Floor_ID AS FloorId, f.Building_ID AS BuildingId,
                       b.Building_Name AS BuildingName, f.Floor_Name AS FloorName,
                       f.Floor_Description AS FloorDescription, f.Status
                FROM rt_floor f
                LEFT JOIN rt_building b ON b.HospitalId = f.HospitalId AND b.Building_ID = f.Building_ID
                WHERE f.HospitalId = @HospitalId ORDER BY f.Building_ID, f.Floor_ID",
                new { HospitalId = hospitalId })).ToList();

            var wards = (await conn.QueryAsync<WardDto>(@"
                SELECT HospitalId, Ward_ID AS WardId, Ward_Name AS WardName,
                       Ward_Description AS WardDescription, Ward_Type AS WardType,
                       RegistrationDepartment_ID AS RegistrationDepartmentId,
                       RegistrationService_ID AS RegistrationServiceId,
                       RoomRentDeptID AS RoomRentDeptId, RoomRentServiceID AS RoomRentServiceId, Status
                FROM rt_ward WHERE HospitalId = @HospitalId ORDER BY Ward_ID",
                new { HospitalId = hospitalId })).ToList();

            var rooms = (await conn.QueryAsync<RoomBedDto>(@"
                SELECT r.HospitalId, r.Room_ID AS RoomId, r.Room_No AS RoomNo, r.Room_Name AS RoomName,
                       r.Room_Description AS RoomDescription, r.Building_ID AS BuildingId, b.Building_Name AS BuildingName,
                       r.Floor_ID AS FloorId, f.Floor_Name AS FloorName,
                       r.Ward_ID AS WardId, w.Ward_Name AS WardName, w.Ward_Type AS WardType,
                       r.Room_Max_No_Beds AS MaxBeds, r.Admitted_Patients AS AdmittedPatients,
                       r.Room_Rent AS RoomRent, r.Room_Status AS RoomStatus, r.Status,
                       im.IPD_Registration_No AS CurrentIpdRegNo,
                       im.PID AS CurrentPatientPid,
                       TRIM(CONCAT(COALESCE(ext.TitlePrefix, ''), ' ', COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))) AS CurrentPatientName,
                       st.staff_name AS CurrentDoctorName,
                       im.DOA AS CurrentDoa
                FROM rt_room r
                LEFT JOIN rt_building b ON b.HospitalId = r.HospitalId AND b.Building_ID = r.Building_ID
                LEFT JOIN rt_floor f ON f.HospitalId = r.HospitalId AND f.Floor_ID = r.Floor_ID
                LEFT JOIN rt_ward w ON w.HospitalId = r.HospitalId AND w.Ward_ID = r.Ward_ID
                LEFT JOIN rt_ipd_master im ON im.HospitalId = r.HospitalId AND im.Room_ID = r.Room_ID AND im.IPD_Status = 'a'
                LEFT JOIN rt_ipd_detail idet ON idet.HospitalId = im.HospitalId AND idet.IPD_Registration_No = im.IPD_Registration_No AND idet.Status = 'a'
                LEFT JOIN rt_staff st ON st.HospitalId = im.HospitalId AND st.staff_ID = idet.Staff_ID
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = im.HospitalId AND hm.HospitalPID = im.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = im.HospitalId AND ext.HospitalPID = im.PID
                WHERE r.HospitalId = @HospitalId
                ORDER BY r.Building_ID, r.Floor_ID, r.Ward_ID, r.Room_ID",
                new { HospitalId = hospitalId })).ToList();

            return new FacilityHierarchyDto
            {
                Buildings = buildings,
                Floors = floors,
                Wards = wards,
                Rooms = rooms
            };
        }

        public async Task<BuildingDto> SaveBuildingAsync(long hospitalId, SaveBuildingRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.BuildingName))
                throw new ArgumentException("Building name is required.");

            using var conn = CreateBillingConn();
            var status = request.Status == "d" ? "d" : "a";

            if (request.BuildingId.HasValue && request.BuildingId.Value > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_building SET Building_Name = @Name, Building_Description = @Desc,
                           Building_Address = @Addr, Status = @Status
                    WHERE HospitalId = @HospitalId AND Building_ID = @Id",
                    new { HospitalId = hospitalId, Id = request.BuildingId.Value, Name = request.BuildingName.Trim(), Desc = request.BuildingDescription, Addr = request.BuildingAddress, Status = status });
                return (await GetFacilityHierarchyAsync(hospitalId)).Buildings.First(b => b.BuildingId == request.BuildingId.Value);
            }

            if (status == "a") await _saasService.EnsureQuotaAsync(hospitalId, "BUILDING");

            var nextId = await conn.ExecuteScalarAsync<int>(
                "SELECT COALESCE(MAX(Building_ID), 0) + 1 FROM rt_building WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            await conn.ExecuteAsync(@"
                INSERT INTO rt_building (HospitalId, Building_ID, Building_Name, Building_Description, Building_Address, Status)
                VALUES (@HospitalId, @Id, @Name, @Desc, @Addr, @Status)",
                new { HospitalId = hospitalId, Id = nextId, Name = request.BuildingName.Trim(), Desc = request.BuildingDescription, Addr = request.BuildingAddress, Status = status });

            return (await GetFacilityHierarchyAsync(hospitalId)).Buildings.First(b => b.BuildingId == nextId);
        }

        public async Task<FloorDto> SaveFloorAsync(long hospitalId, SaveFloorRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.FloorName))
                throw new ArgumentException("Floor name is required.");

            using var conn = CreateBillingConn();
            var status = request.Status == "d" ? "d" : "a";

            if (request.FloorId.HasValue && request.FloorId.Value > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_floor SET Building_ID = @BId, Floor_Name = @Name, Floor_Description = @Desc, Status = @Status
                    WHERE HospitalId = @HospitalId AND Floor_ID = @Id",
                    new { HospitalId = hospitalId, Id = request.FloorId.Value, BId = request.BuildingId, Name = request.FloorName.Trim(), Desc = request.FloorDescription, Status = status });
                return (await GetFacilityHierarchyAsync(hospitalId)).Floors.First(f => f.FloorId == request.FloorId.Value);
            }

            if (status == "a") await _saasService.EnsureQuotaAsync(hospitalId, "FLOOR");

            var nextId = await conn.ExecuteScalarAsync<int>(
                "SELECT COALESCE(MAX(Floor_ID), 0) + 1 FROM rt_floor WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            await conn.ExecuteAsync(@"
                INSERT INTO rt_floor (HospitalId, Floor_ID, Building_ID, Floor_Name, Floor_Description, Status)
                VALUES (@HospitalId, @Id, @BId, @Name, @Desc, @Status)",
                new { HospitalId = hospitalId, Id = nextId, BId = request.BuildingId, Name = request.FloorName.Trim(), Desc = request.FloorDescription, Status = status });

            return (await GetFacilityHierarchyAsync(hospitalId)).Floors.First(f => f.FloorId == nextId);
        }

        public async Task<WardDto> SaveWardAsync(long hospitalId, SaveWardRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.WardName))
                throw new ArgumentException("Ward name is required.");

            using var conn = CreateBillingConn();
            var status = request.Status == "d" ? "d" : "a";

            if (request.WardId.HasValue && request.WardId.Value > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_ward SET Ward_Name = @Name, Ward_Description = @Desc, Ward_Type = @WType,
                           RegistrationDepartment_ID = @RegDept, RegistrationService_ID = @RegSrv,
                           RoomRentDeptID = @RentDept, RoomRentServiceID = @RentSrv, Status = @Status
                    WHERE HospitalId = @HospitalId AND Ward_ID = @Id",
                    new
                    {
                        HospitalId = hospitalId,
                        Id = request.WardId.Value,
                        Name = request.WardName.Trim(),
                        Desc = request.WardDescription,
                        WType = request.WardType,
                        RegDept = request.RegistrationDepartmentId,
                        RegSrv = request.RegistrationServiceId,
                        RentDept = request.RoomRentDeptId,
                        RentSrv = request.RoomRentServiceId,
                        Status = status
                    });
                return (await GetFacilityHierarchyAsync(hospitalId)).Wards.First(w => w.WardId == request.WardId.Value);
            }

            if (status == "a") await _saasService.EnsureQuotaAsync(hospitalId, "WARD");

            var nextId = await conn.ExecuteScalarAsync<int>(
                "SELECT COALESCE(MAX(Ward_ID), 0) + 1 FROM rt_ward WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            await conn.ExecuteAsync(@"
                INSERT INTO rt_ward (HospitalId, Ward_ID, Ward_Name, Ward_Description, Ward_Type,
                                     RegistrationDepartment_ID, RegistrationService_ID, RoomRentDeptID, RoomRentServiceID, Status)
                VALUES (@HospitalId, @Id, @Name, @Desc, @WType, @RegDept, @RegSrv, @RentDept, @RentSrv, @Status)",
                new
                {
                    HospitalId = hospitalId,
                    Id = nextId,
                    Name = request.WardName.Trim(),
                    Desc = request.WardDescription,
                    WType = request.WardType,
                    RegDept = request.RegistrationDepartmentId,
                    RegSrv = request.RegistrationServiceId,
                    RentDept = request.RoomRentDeptId,
                    RentSrv = request.RoomRentServiceId,
                    Status = status
                });

            return (await GetFacilityHierarchyAsync(hospitalId)).Wards.First(w => w.WardId == nextId);
        }

        public async Task<RoomBedDto> SaveRoomAsync(long hospitalId, SaveRoomRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.RoomNo) || string.IsNullOrWhiteSpace(request.RoomName))
                throw new ArgumentException("Room Number and Bed/Room Name are required.");

            using var conn = CreateBillingConn();
            var maxBeds = Math.Max(1, request.MaxBeds);
            var status = request.Status == "d" ? "d" : "a";

            if (request.RoomId.HasValue && request.RoomId.Value > 0)
            {
                var currentAdmitted = await conn.ExecuteScalarAsync<int>(
                    "SELECT Admitted_Patients FROM rt_room WHERE HospitalId = @HospitalId AND Room_ID = @Id",
                    new { HospitalId = hospitalId, Id = request.RoomId.Value });

                if (maxBeds < currentAdmitted)
                    throw new InvalidOperationException($"Cannot reduce beds to {maxBeds}; {currentAdmitted} patient(s) are currently admitted in this room.");

                var roomStatus = currentAdmitted >= maxBeds ? "a" : "e";
                await conn.ExecuteAsync(@"
                    UPDATE rt_room SET Room_No = @No, Room_Name = @Name, Room_Description = @Desc,
                           Building_ID = @BId, Floor_ID = @FId, Ward_ID = @WId,
                           Room_Max_No_Beds = @MaxBeds, Room_Rent = @Rent, Room_Status = @RStatus, Status = @Status
                    WHERE HospitalId = @HospitalId AND Room_ID = @Id",
                    new
                    {
                        HospitalId = hospitalId,
                        Id = request.RoomId.Value,
                        No = request.RoomNo.Trim(),
                        Name = request.RoomName.Trim(),
                        Desc = request.RoomDescription,
                        BId = request.BuildingId,
                        FId = request.FloorId,
                        WId = request.WardId,
                        MaxBeds = maxBeds,
                        Rent = request.RoomRent,
                        RStatus = roomStatus,
                        Status = status
                    });
                return (await GetFacilityHierarchyAsync(hospitalId)).Rooms.First(r => r.RoomId == request.RoomId.Value);
            }

            var nextId = await conn.ExecuteScalarAsync<int>(
                "SELECT COALESCE(MAX(Room_ID), 0) + 1 FROM rt_room WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            await conn.ExecuteAsync(@"
                INSERT INTO rt_room (HospitalId, Room_ID, Room_No, Room_Name, Room_Description,
                                     Building_ID, Floor_ID, Ward_ID, Room_Max_No_Beds, Admitted_Patients, Room_Rent, Room_Status, Status)
                VALUES (@HospitalId, @Id, @No, @Name, @Desc, @BId, @FId, @WId, @MaxBeds, 0, @Rent, 'e', @Status)",
                new
                {
                    HospitalId = hospitalId,
                    Id = nextId,
                    No = request.RoomNo.Trim(),
                    Name = request.RoomName.Trim(),
                    Desc = request.RoomDescription,
                    BId = request.BuildingId,
                    FId = request.FloorId,
                    WId = request.WardId,
                    MaxBeds = maxBeds,
                    Rent = request.RoomRent,
                    Status = status
                });

            return (await GetFacilityHierarchyAsync(hospitalId)).Rooms.First(r => r.RoomId == nextId);
        }

        public async Task<IEnumerable<IpdAdmissionDto>> GetAdmissionsAsync(long hospitalId, string status = "a", string? search = null, int limit = 100)
        {
            using var conn = CreateBillingConn();
            var sql = @"
                SELECT im.HospitalId, im.IPD_Registration_No AS IpdRegistrationNo, im.IPD_Patient_No AS IpdPatientNo,
                       im.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(ext.TitlePrefix, ''), ' ', COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))), ''), CONCAT('Patient ', im.PID)) AS PatientName,
                       CONCAT(COALESCE(ext.AgeYears, m.AgeYears, 0), 'Y / ', CASE WHEN m.SexAtBirth = 1 THEN 'F' WHEN m.SexAtBirth = 2 THEN 'M' ELSE 'O' END) AS AgeGenderLabel,
                       COALESCE((SELECT NumberRaw FROM patients_info.pi_contactnumber pc WHERE pc.PatientGuid = hm.PatientGuid LIMIT 1), ext.EmergencyContact) AS MobileNo,
                       im.DOA AS Doa, DATE_FORMAT(im.TOA, '%h:%i %p') AS Toa,
                       im.DOD AS Dod, CASE WHEN im.TOD IS NOT NULL THEN DATE_FORMAT(im.TOD, '%h:%i %p') ELSE NULL END AS Tod,
                       im.Room_ID AS RoomId, COALESCE(r.Room_No, '') AS RoomNo, COALESCE(r.Room_Name, '') AS RoomName,
                       COALESCE(r.Room_Rent, 0) AS RoomRent,
                       COALESCE(r.Ward_ID, 1) AS WardId, COALESCE(w.Ward_Name, '') AS WardName,
                       im.Building_ID AS BuildingId, COALESCE(b.Building_Name, '') AS BuildingName,
                       idet.Staff_ID AS StaffId, st.staff_name AS DoctorName,
                       COALESCE(idet.ReferringDocId, 1) AS ReferringDocId, rd.DoctorName AS RefDoctorName,
                       idet.PrimDiagId, COALESCE(idet.PrimDiagText, dm1.DiagnosisName) AS PrimDiagText,
                       idet.SecDiagId, COALESCE(idet.SecDiagText, dm2.DiagnosisName) AS SecDiagText,
                       im.IPD_Status AS IpdStatus, im.AdmissionIntRecptNo, im.IntRecptNo AS FinalIntRecptNo,
                       im.DischargeID AS DischargeId, dt.DischargeType AS DischargeTypeName, im.DischargeNotes,
                       im.CreateUserID AS CreatedBy,
                       GREATEST(1, DATEDIFF(COALESCE(im.DOD, CURDATE()), im.DOA) + 1) AS StayDays,
                       COALESCE((SELECT SUM(bm.Total_Amount) FROM rt_billing_master bm WHERE bm.HospitalId = im.HospitalId AND bm.IPD_Registration_No = im.IPD_Registration_No AND bm.DC_ID = 5 AND bm.Status = 'a'), 0) AS TotalAdvancesPaid,
                       COALESCE((SELECT SUM(cm.Total_Amount) FROM rt_billing_credit_master cm WHERE cm.HospitalId = im.HospitalId AND cm.IPD_Registration_No = im.IPD_Registration_No AND cm.Status = 'a' AND cm.recptaddstatus = 'A'), 0) AS PendingCreditInvestigations
                FROM rt_ipd_master im
                LEFT JOIN rt_room r ON r.HospitalId = im.HospitalId AND r.Room_ID = im.Room_ID
                LEFT JOIN rt_ward w ON w.HospitalId = r.HospitalId AND w.Ward_ID = r.Ward_ID
                LEFT JOIN rt_building b ON b.HospitalId = im.HospitalId AND b.Building_ID = im.Building_ID
                LEFT JOIN rt_ipd_detail idet ON idet.DetailId = (
                    SELECT MAX(d2.DetailId) FROM rt_ipd_detail d2
                    WHERE d2.HospitalId = im.HospitalId AND d2.IPD_Registration_No = im.IPD_Registration_No
                )
                LEFT JOIN rt_staff st ON st.HospitalId = im.HospitalId AND st.staff_ID = idet.Staff_ID
                LEFT JOIN rt_refdoctor_list rd ON rd.HospitalId = im.HospitalId AND rd.DoctorId = idet.ReferringDocId
                LEFT JOIN rt_diagnosis_master dm1 ON dm1.HospitalId = im.HospitalId AND dm1.DiagnosisId = idet.PrimDiagId
                LEFT JOIN rt_diagnosis_master dm2 ON dm2.HospitalId = im.HospitalId AND dm2.DiagnosisId = idet.SecDiagId
                LEFT JOIN rt_discharge_type dt ON dt.HospitalId = im.HospitalId AND dt.DischargeID = im.DischargeID
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = im.HospitalId AND hm.HospitalPID = im.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = im.HospitalId AND ext.HospitalPID = im.PID
                WHERE im.HospitalId = @HospitalId
                  AND (@Status = 'all' OR im.IPD_Status = @Status)
                  AND (@Search IS NULL OR @Search = ''
                       OR im.PID LIKE CONCAT('%', @Search, '%')
                       OR CAST(im.IPD_Registration_No AS CHAR) LIKE CONCAT('%', @Search, '%')
                       OR m.FirstName LIKE CONCAT('%', @Search, '%')
                       OR m.LastName LIKE CONCAT('%', @Search, '%')
                       OR r.Room_No LIKE CONCAT('%', @Search, '%'))
                ORDER BY im.IPD_Registration_No DESC
                LIMIT @Limit";

            var list = (await conn.QueryAsync<IpdAdmissionDto>(sql, new
            {
                HospitalId = hospitalId,
                Status = string.IsNullOrWhiteSpace(status) ? "a" : status.Trim().ToLowerInvariant(),
                Search = search?.Trim(),
                Limit = limit
            })).ToList();

            foreach (var item in list)
            {
                item.EstimatedRoomRent = item.StayDays * item.RoomRent;
            }
            return list;
        }

        public async Task<IpdAdmissionDto?> GetAdmissionDetailAsync(long hospitalId, int ipdRegNo)
        {
            var all = await GetAdmissionsAsync(hospitalId, "all", ipdRegNo.ToString(), 50);
            return all.FirstOrDefault(a => a.IpdRegistrationNo == ipdRegNo);
        }

        public async Task<AdmitIpdResponseDto> AdmitPatientAsync(long hospitalId, AdmitIpdRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.HospitalPID))
                throw new ArgumentException("Patient HospitalPID is required for IPD admission.");
            if (request.RoomId <= 0)
                throw new ArgumentException("A valid Room/Bed must be selected.");

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                // Legacy IpdRegistration.vb guard: prevent duplicate active admission
                var alreadyAdmitted = await conn.ExecuteScalarAsync<int?>(
                    "SELECT IPD_Registration_No FROM rt_ipd_master WHERE HospitalId = @HospitalId AND PID = @PID AND IPD_Status = 'a' LIMIT 1",
                    new { HospitalId = hospitalId, PID = request.HospitalPID.Trim() }, tx);
                if (alreadyAdmitted.HasValue)
                    throw new InvalidOperationException($"Patient {request.HospitalPID} is already admitted under IPD #{alreadyAdmitted.Value}.");

                var room = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                    SELECT r.Room_ID, r.Building_ID, r.Ward_ID, r.Room_Max_No_Beds, r.Admitted_Patients, r.Room_Rent,
                           w.RegistrationDepartment_ID, w.RegistrationService_ID
                    FROM rt_room r
                    LEFT JOIN rt_ward w ON w.HospitalId = r.HospitalId AND w.Ward_ID = r.Ward_ID
                    WHERE r.HospitalId = @HospitalId AND r.Room_ID = @RoomId AND r.Status = 'a'",
                    new { HospitalId = hospitalId, RoomId = request.RoomId }, tx);

                if (room == null)
                    throw new ArgumentException("Selected room/bed does not exist or is inactive.");

                int maxBeds = Convert.ToInt32(room.Room_Max_No_Beds);
                int admitted = Convert.ToInt32(room.Admitted_Patients);
                if (admitted >= maxBeds)
                    throw new InvalidOperationException("Selected room/bed is already fully occupied. Choose an available bed.");

                int buildingId = Convert.ToInt32(room.Building_ID);

                // Dual IPD sequence generation (ScopeId=0 global IPD_Registration_No, ScopeId=BuildingId IPD_Patient_No)
                await conn.ExecuteAsync(@"
                    INSERT INTO rt_ipd_registration_no (HospitalId, ScopeId, LastNumber)
                    VALUES (@HospitalId, 0, 1)
                    ON DUPLICATE KEY UPDATE LastNumber = LastNumber + 1",
                    new { HospitalId = hospitalId }, tx);
                var ipdRegNo = await conn.ExecuteScalarAsync<int>(
                    "SELECT LastNumber FROM rt_ipd_registration_no WHERE HospitalId = @HospitalId AND ScopeId = 0",
                    new { HospitalId = hospitalId }, tx);

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_ipd_registration_no (HospitalId, ScopeId, LastNumber)
                    VALUES (@HospitalId, @BuildingId, 1)
                    ON DUPLICATE KEY UPDATE LastNumber = LastNumber + 1",
                    new { HospitalId = hospitalId, BuildingId = buildingId }, tx);
                var ipdPatientNo = await conn.ExecuteScalarAsync<int>(
                    "SELECT LastNumber FROM rt_ipd_registration_no WHERE HospitalId = @HospitalId AND ScopeId = @BuildingId",
                    new { HospitalId = hospitalId, BuildingId = buildingId }, tx);

                var doa = (request.Doa ?? DateTime.Today).Date;
                var toa = TimeSpan.TryParse(request.Toa, out var parsedToa) ? parsedToa : DateTime.Now.TimeOfDay;
                var staffId = string.IsNullOrWhiteSpace(request.StaffId) ? "1" : request.StaffId.Trim();

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_ipd_master (
                        HospitalId, IPD_Registration_No, IPD_Patient_No, PID, DOA, TOA,
                        Room_ID, Building_ID, IPD_Status, CreateUserID, CreateDate, CreateTime
                    ) VALUES (
                        @HospitalId, @IpdRegNo, @IpdPatNo, @PID, @Doa, @Toa,
                        @RoomId, @BuildingId, 'a', @UserId, CURDATE(), CURTIME()
                    )",
                    new
                    {
                        HospitalId = hospitalId,
                        IpdRegNo = ipdRegNo,
                        IpdPatNo = ipdPatientNo,
                        PID = request.HospitalPID.Trim(),
                        Doa = doa,
                        Toa = toa,
                        RoomId = request.RoomId,
                        BuildingId = buildingId,
                        UserId = request.CashierUserId
                    }, tx);

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_ipd_detail (
                        HospitalId, IPD_Registration_No, Room_ID, Staff_ID, DOA, TOA, Status,
                        PrimDiagId, PrimDiagText, ReferringDocId
                    ) VALUES (
                        @HospitalId, @IpdRegNo, @RoomId, @StaffId, @Doa, @Toa, 'a',
                        @PrimDiagId, @PrimDiagText, @RefDocId
                    )",
                    new
                    {
                        HospitalId = hospitalId,
                        IpdRegNo = ipdRegNo,
                        RoomId = request.RoomId,
                        StaffId = staffId,
                        Doa = doa,
                        Toa = toa,
                        request.PrimDiagId,
                        request.PrimDiagText,
                        RefDocId = request.ReferringDocId <= 0 ? 1 : request.ReferringDocId
                    }, tx);

                // Update room occupancy
                int newAdmitted = admitted + 1;
                string newRoomStatus = newAdmitted >= maxBeds ? "a" : "e";
                await conn.ExecuteAsync(@"
                    UPDATE rt_room SET Admitted_Patients = @Adm, Room_Status = @RStatus
                    WHERE HospitalId = @HospitalId AND Room_ID = @RoomId",
                    new { HospitalId = hospitalId, RoomId = request.RoomId, Adm = newAdmitted, RStatus = newRoomStatus }, tx);

                await tx.CommitAsync();

                BillReceiptResponseDto? admReceipt = null;
                BillReceiptResponseDto? advReceipt = null;

                // Optional Admission Fee receipt (DC_ID = 4)
                if (request.CollectAdmissionCharge)
                {
                    int regDept = room.RegistrationDepartment_ID != null ? Convert.ToInt32(room.RegistrationDepartment_ID) : 1;
                    int regSrv = room.RegistrationService_ID != null ? Convert.ToInt32(room.RegistrationService_ID) : 1;
                    var srvRow = await conn.QueryFirstOrDefaultAsync<dynamic>(
                        "SELECT Service_Name, Service_Amount FROM rt_service WHERE HospitalId = @HospitalId AND DC_ID = 4 AND Department_ID = @DeptId AND Service_ID = @SrvId",
                        new { HospitalId = hospitalId, DeptId = regDept, SrvId = regSrv });

                    decimal fee = request.CustomAdmissionFee ?? (srvRow != null && Convert.ToDecimal(srvRow.Service_Amount) > 0 ? Convert.ToDecimal(srvRow.Service_Amount) : 500m);
                    string srvName = srvRow != null ? (string)srvRow.Service_Name : "IPD Admission & File Charges";

                    if (fee > 0)
                    {
                        admReceipt = await _billingService.CreateBillAsync(hospitalId, new CreateBillRequest
                        {
                            HospitalPID = request.HospitalPID.Trim(),
                            BillingCategoryId = 4,
                            DoctorStaffId = staffId,
                            RefDoctorId = request.ReferringDocId <= 0 ? 1 : request.ReferringDocId,
                            PatientGroupId = 1,
                            Description = $"IPD Admission Charge (IPD #{ipdRegNo})",
                            CashierUserId = request.CashierUserId,
                            Items = new List<BillLineItemDto>
                            {
                                new BillLineItemDto
                                {
                                    SlNo = 1, DcId = 4, DepartmentId = regDept, ServiceId = regSrv,
                                    ServiceName = srvName, Quantity = 1, UnitAmount = fee, DiscountAmount = 0,
                                    DoctorStaffId = staffId, Notes = $"IPD #{ipdRegNo}"
                                }
                            },
                            Payments = new List<PaymentSplitDto>
                            {
                                new PaymentSplitDto
                                {
                                    PaymentMode = request.PaymentMode,
                                    Amount = fee,
                                    CashTendered = request.PaymentMode == "CASH" ? fee : null,
                                    ChangeReturned = request.PaymentMode == "CASH" ? 0 : null,
                                    UpiTransactionRef = request.PaymentMode == "UPI" ? request.PaymentRef : null,
                                    CardAuthCode = request.PaymentMode == "CARD" ? request.PaymentRef : null
                                }
                            }
                        });

                        await conn.ExecuteAsync(
                            "UPDATE rt_billing_master SET IPD_Registration_No = @IpdRegNo, SerReceiptNo = 0 WHERE HospitalId = @HospitalId AND IntRecptNo = @RecptNo; " +
                            "UPDATE rt_ipd_master SET AdmissionIntRecptNo = @RecptNo WHERE HospitalId = @HospitalId AND IPD_Registration_No = @IpdRegNo;",
                            new { HospitalId = hospitalId, IpdRegNo = ipdRegNo, RecptNo = admReceipt.IntRecptNo });
                    }
                }

                // Optional Initial Advance deposit (DC_ID = 5)
                if (request.InitialAdvanceAmount > 0)
                {
                    advReceipt = await CollectAdvanceAsync(hospitalId, new CollectIpdAdvanceRequest
                    {
                        IpdRegistrationNo = ipdRegNo,
                        Amount = request.InitialAdvanceAmount,
                        Notes = "Initial IPD Admission Advance",
                        CashierUserId = request.CashierUserId,
                        Payments = new List<PaymentSplitDto>
                        {
                            new PaymentSplitDto
                            {
                                PaymentMode = request.PaymentMode,
                                Amount = request.InitialAdvanceAmount,
                                CashTendered = request.PaymentMode == "CASH" ? request.InitialAdvanceAmount : null,
                                ChangeReturned = request.PaymentMode == "CASH" ? 0 : null,
                                UpiTransactionRef = request.PaymentMode == "UPI" ? request.PaymentRef : null,
                                CardAuthCode = request.PaymentMode == "CARD" ? request.PaymentRef : null
                            }
                        }
                    });
                }

                return new AdmitIpdResponseDto
                {
                    Admission = (await GetAdmissionDetailAsync(hospitalId, ipdRegNo))!,
                    AdmissionReceipt = admReceipt,
                    AdvanceReceipt = advReceipt
                };
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<IpdAdmissionDto> TransferWardAsync(long hospitalId, TransferWardRequest request)
        {
            // Legacy ChangeWard.vb: Blocked in Starter, unlocked in Premium+
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "ipd_ward_transfer",
                "Ward / Bed Transfer is not available in Fintal Starter. Upgrade to Fintal Premium to transfer admitted patients between wards.");

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                var current = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                    SELECT im.IPD_Registration_No, im.Room_ID, im.DOA, im.IPD_Status,
                           idet.DetailId, idet.Staff_ID, idet.PrimDiagId, idet.PrimDiagText, idet.ReferringDocId, idet.DOA AS SegDoa
                    FROM rt_ipd_master im
                    INNER JOIN rt_ipd_detail idet ON idet.HospitalId = im.HospitalId AND idet.IPD_Registration_No = im.IPD_Registration_No AND idet.Status = 'a'
                    WHERE im.HospitalId = @HospitalId AND im.IPD_Registration_No = @IpdRegNo",
                    new { HospitalId = hospitalId, IpdRegNo = request.IpdRegistrationNo }, tx);

                if (current == null || (string)current.IPD_Status != "a")
                    throw new InvalidOperationException("Active IPD admission not found.");

                int oldRoomId = Convert.ToInt32(current.Room_ID);
                if (oldRoomId == request.NewRoomId)
                    throw new ArgumentException("Target bed must be different from the current bed.");

                var newRoom = await conn.QueryFirstOrDefaultAsync<dynamic>(
                    "SELECT Room_ID, Building_ID, Room_Max_No_Beds, Admitted_Patients FROM rt_room WHERE HospitalId = @HospitalId AND Room_ID = @RoomId AND Status = 'a'",
                    new { HospitalId = hospitalId, RoomId = request.NewRoomId }, tx);
                if (newRoom == null)
                    throw new ArgumentException("Target bed not found.");

                int newMax = Convert.ToInt32(newRoom.Room_Max_No_Beds);
                int newAdm = Convert.ToInt32(newRoom.Admitted_Patients);
                if (newAdm >= newMax)
                    throw new InvalidOperationException("Target bed is already occupied.");

                var transferDate = (request.TransferDate ?? DateTime.Today).Date;
                if (transferDate < Convert.ToDateTime(current.SegDoa).Date)
                    throw new ArgumentException("Transfer date cannot be earlier than current bed check-in date.");
                var transferTime = TimeSpan.TryParse(request.TransferTime, out var parsed) ? parsed : DateTime.Now.TimeOfDay;

                // 1. Close old rt_ipd_detail segment
                await conn.ExecuteAsync(@"
                    UPDATE rt_ipd_detail SET DOD = @Date, TOD = @Time, Status = 'c', TransferReason = @Reason
                    WHERE DetailId = @DetailId",
                    new { Date = transferDate, Time = transferTime, Reason = request.Reason ?? "Ward Transfer", DetailId = (long)current.DetailId }, tx);

                // 2. Free old room
                await conn.ExecuteAsync(@"
                    UPDATE rt_room SET Admitted_Patients = GREATEST(0, Admitted_Patients - 1), Room_Status = 'e'
                    WHERE HospitalId = @HospitalId AND Room_ID = @OldRoomId",
                    new { HospitalId = hospitalId, OldRoomId = oldRoomId }, tx);

                // 3. Occupy new room
                int updatedAdm = newAdm + 1;
                await conn.ExecuteAsync(@"
                    UPDATE rt_room SET Admitted_Patients = @Adm, Room_Status = @RStatus
                    WHERE HospitalId = @HospitalId AND Room_ID = @NewRoomId",
                    new { HospitalId = hospitalId, NewRoomId = request.NewRoomId, Adm = updatedAdm, RStatus = updatedAdm >= newMax ? "a" : "e" }, tx);

                // 4. Open new rt_ipd_detail segment
                await conn.ExecuteAsync(@"
                    INSERT INTO rt_ipd_detail (
                        HospitalId, IPD_Registration_No, Room_ID, Staff_ID, DOA, TOA, Status,
                        PrimDiagId, PrimDiagText, ReferringDocId
                    ) VALUES (
                        @HospitalId, @IpdRegNo, @NewRoomId, @StaffId, @Date, @Time, 'a',
                        @PrimDiagId, @PrimDiagText, @RefDocId
                    )",
                    new
                    {
                        HospitalId = hospitalId,
                        IpdRegNo = request.IpdRegistrationNo,
                        NewRoomId = request.NewRoomId,
                        StaffId = string.IsNullOrWhiteSpace(request.NewStaffId) ? (string)current.Staff_ID : request.NewStaffId.Trim(),
                        Date = transferDate,
                        Time = transferTime,
                        PrimDiagId = (int?)current.PrimDiagId,
                        PrimDiagText = (string?)current.PrimDiagText,
                        RefDocId = Convert.ToInt32(current.ReferringDocId)
                    }, tx);

                // 5. Update rt_ipd_master
                await conn.ExecuteAsync(@"
                    UPDATE rt_ipd_master SET Room_ID = @NewRoomId, Building_ID = @NewBId,
                           UpdateUserID = @By, UpdateDate = CURDATE(), UpdateTime = CURTIME()
                    WHERE HospitalId = @HospitalId AND IPD_Registration_No = @IpdRegNo",
                    new { HospitalId = hospitalId, IpdRegNo = request.IpdRegistrationNo, NewRoomId = request.NewRoomId, NewBId = Convert.ToInt32(newRoom.Building_ID), By = request.UpdatedBy }, tx);

                await tx.CommitAsync();
                return (await GetAdmissionDetailAsync(hospitalId, request.IpdRegistrationNo))!;
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<BillReceiptResponseDto> CollectAdvanceAsync(long hospitalId, CollectIpdAdvanceRequest request)
        {
            if (request.Amount <= 0)
                throw new ArgumentException("Advance amount must be greater than zero.");

            var adm = await GetAdmissionDetailAsync(hospitalId, request.IpdRegistrationNo);
            if (adm == null || adm.IpdStatus != "a")
                throw new InvalidOperationException("Active IPD admission not found.");

            var receipt = await _billingService.CreateBillAsync(hospitalId, new CreateBillRequest
            {
                HospitalPID = adm.HospitalPID,
                BillingCategoryId = 5, // DC_ID = 5 IPD Advance
                DoctorStaffId = adm.StaffId,
                RefDoctorId = adm.ReferringDocId,
                PatientGroupId = 1,
                Description = string.IsNullOrWhiteSpace(request.Notes) ? $"IPD Advance Deposit (IPD #{adm.IpdRegistrationNo})" : request.Notes,
                CashierUserId = request.CashierUserId,
                Items = new List<BillLineItemDto>
                {
                    new BillLineItemDto
                    {
                        SlNo = 1, DcId = 5, DepartmentId = 1, ServiceId = 1,
                        ServiceName = $"IPD Advance Deposit (IPD #{adm.IpdRegistrationNo})",
                        Quantity = 1, UnitAmount = request.Amount, DiscountAmount = 0,
                        DoctorStaffId = adm.StaffId, Notes = request.Notes ?? $"Bed {adm.RoomNo}"
                    }
                },
                Payments = request.Payments.Count > 0
                    ? request.Payments
                    : new List<PaymentSplitDto> { new PaymentSplitDto { PaymentMode = "CASH", Amount = request.Amount, CashTendered = request.Amount, ChangeReturned = 0 } }
            });

            using var conn = CreateBillingConn();
            await conn.ExecuteAsync(@"
                UPDATE rt_billing_master SET IPD_Registration_No = @IpdRegNo, Advance = @Amt
                WHERE HospitalId = @HospitalId AND IntRecptNo = @RecptNo;
                UPDATE rt_billing_detail SET ADVANCE = @Amt
                WHERE HospitalId = @HospitalId AND IntRecptNo = @RecptNo;",
                new { HospitalId = hospitalId, IpdRegNo = request.IpdRegistrationNo, Amt = request.Amount, RecptNo = receipt.IntRecptNo });

            return (await _billingService.GetBillReceiptAsync(hospitalId, receipt.IntRecptNo))!;
        }

        public async Task<IEnumerable<IpdAdvanceRowDto>> GetAdvancesAsync(long hospitalId, int ipdRegNo)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<IpdAdvanceRowDto>(@"
                SELECT bm.IntRecptNo,
                       CONCAT(COALESCE(ts.ReceiptPrefix, 'FIN'), '/', YEAR(COALESCE(bm.Billing_Date, CURDATE())), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo,
                       COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate,
                       DATE_FORMAT(COALESCE(bm.Billing_Time, CURTIME()), '%h:%i %p') AS BillingTime,
                       bm.Total_Amount AS Amount,
                       bm.Transaction_Mode AS TransactionMode,
                       bm.Billing_Description AS Notes,
                       COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId,
                       bm.Status
                FROM rt_billing_master bm
                LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                WHERE bm.HospitalId = @HospitalId AND bm.IPD_Registration_No = @IpdRegNo AND bm.DC_ID = 5
                ORDER BY bm.IntRecptNo DESC",
                new { HospitalId = hospitalId, IpdRegNo = ipdRegNo });
        }

        public async Task<IpdCreditBillRowDto> CreateCreditInvestigationAsync(long hospitalId, CreateIpdCreditInvestigationRequest request)
        {
            // Legacy frmCreditInvestigation.vb: SuperPremium ONLY
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "ipd_credit_investigation",
                "IPD Credit Investigation billing is a Fintal Super Premium feature. Upgrade to Super Premium to bill IPD lab/radiology orders on credit.");

            if (request.Items == null || request.Items.Count == 0)
                throw new ArgumentException("At least one diagnostic test/service is required.");

            var adm = await GetAdmissionDetailAsync(hospitalId, request.IpdRegistrationNo);
            if (adm == null || adm.IpdStatus != "a")
                throw new InvalidOperationException("Active IPD admission not found.");

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                var nextRecpt = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(IntRecptNo), 0) + 1 FROM rt_billing_credit_master WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId }, tx);

                decimal totalAmt = request.Items.Sum(i => Math.Max(0, (i.Quantity <= 0 ? 1 : i.Quantity) * i.UnitAmount - i.DiscountAmount));

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_billing_credit_master (
                        HospitalId, IntRecptNo, PID, Billing_Date, Billing_Time, Receipt_Number,
                        Staff_ID, Total_Amount, Billing_Description, DC_ID, Insert_UserID, Update_UserID,
                        Advance, Status, IPD_Registration_No, RR_ID, Percentage, SerReceiptNo, Ref_Doctor,
                        PI_GroupID, PI_SubGroupID, recptaddstatus, ConvertedIntRecptno
                    ) VALUES (
                        @HospitalId, @RecptNo, @PID, CURDATE(), CURTIME(), @RecptNo,
                        @StaffId, @TotalAmt, @Desc, 7, @UserId, @UserId,
                        0.00, 'a', @IpdRegNo, 1, 100, @RecptNo, @RefDoc,
                        1, 1, 'A', 0
                    )",
                    new
                    {
                        HospitalId = hospitalId,
                        RecptNo = nextRecpt,
                        PID = adm.HospitalPID,
                        StaffId = request.DoctorStaffId ?? adm.StaffId ?? "1",
                        TotalAmt = totalAmt,
                        Desc = request.Description ?? $"IPD Credit Lab Order (IPD #{adm.IpdRegistrationNo})",
                        UserId = request.CashierUserId,
                        IpdRegNo = adm.IpdRegistrationNo,
                        RefDoc = request.RefDoctorId <= 0 ? adm.ReferringDocId : request.RefDoctorId
                    }, tx);

                int sl = 1;
                foreach (var it in request.Items)
                {
                    int qty = Math.Max(1, it.Quantity);
                    decimal net = Math.Max(0, qty * it.UnitAmount - it.DiscountAmount);
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_billing_credit_detail (
                            HospitalId, IntRecptNo, Service_Slno, DC_ID, Department_ID, Service_ID,
                            Notes, Service_Amount, Discount, Account_ID, Status, Percentage,
                            ADVANCE, Margin, doc_id, serviceConcStatus, serviceAdvance, serviceAdvanceStatus,
                            ServiceUnitAmt, ServiceQty
                        ) VALUES (
                            @HospitalId, @RecptNo, @SlNo, 3, @DeptId, @SrvId,
                            @Notes, @NetAmt, @Discount, 1, 'a', 100,
                            0.00, 0.00, 0, 'i', 0.00, 'i',
                            @UnitAmt, @Qty
                        )",
                        new
                        {
                            HospitalId = hospitalId,
                            RecptNo = nextRecpt,
                            SlNo = sl++,
                            DeptId = it.DepartmentId > 0 ? it.DepartmentId : 1,
                            SrvId = it.ServiceId > 0 ? it.ServiceId : 1,
                            Notes = it.ServiceName,
                            NetAmt = net,
                            Discount = it.DiscountAmount,
                            UnitAmt = (double)it.UnitAmount,
                            Qty = qty
                        }, tx);
                }

                await tx.CommitAsync();
                return (await GetCreditInvestigationsAsync(hospitalId, request.IpdRegistrationNo))
                    .First(c => c.IntRecptNo == nextRecpt);
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<IEnumerable<IpdCreditBillRowDto>> GetCreditInvestigationsAsync(long hospitalId, int ipdRegNo)
        {
            using var conn = CreateBillingConn();
            var masters = (await conn.QueryAsync<IpdCreditBillRowDto>(@"
                SELECT IntRecptNo, COALESCE(Billing_Date, CURDATE()) AS BillingDate,
                       DATE_FORMAT(COALESCE(Billing_Time, CURTIME()), '%h:%i %p') AS BillingTime,
                       Billing_Description AS Description, Total_Amount AS TotalAmount,
                       Status, recptaddstatus AS RecptAddStatus, ConvertedIntRecptno AS ConvertedIntRecptNo
                FROM rt_billing_credit_master
                WHERE HospitalId = @HospitalId AND IPD_Registration_No = @IpdRegNo
                ORDER BY IntRecptNo DESC",
                new { HospitalId = hospitalId, IpdRegNo = ipdRegNo })).ToList();

            foreach (var m in masters)
            {
                m.Items = (await conn.QueryAsync<BillLineItemDto>(@"
                    SELECT cd.Service_Slno AS SlNo, cd.DC_ID AS DcId, cd.Department_ID AS DepartmentId,
                           d.Department_Name AS DepartmentName, cd.Service_ID AS ServiceId,
                           COALESCE(NULLIF(TRIM(cd.Notes), ''), s.Service_Name, 'Investigation') AS ServiceName,
                           COALESCE(cd.ServiceQty, 1) AS Quantity,
                           CAST(CASE WHEN cd.ServiceUnitAmt > 0 THEN cd.ServiceUnitAmt ELSE cd.Service_Amount END AS DECIMAL(10,2)) AS UnitAmount,
                           cd.Discount AS DiscountAmount
                    FROM rt_billing_credit_detail cd
                    LEFT JOIN rt_department d ON d.HospitalId = cd.HospitalId AND d.DC_ID = cd.DC_ID AND d.Department_ID = cd.Department_ID
                    LEFT JOIN rt_service s ON s.HospitalId = cd.HospitalId AND s.DC_ID = cd.DC_ID AND s.Department_ID = cd.Department_ID AND s.Service_ID = cd.Service_ID
                    WHERE cd.HospitalId = @HospitalId AND cd.IntRecptNo = @RecptNo
                    ORDER BY cd.Service_Slno",
                    new { HospitalId = hospitalId, RecptNo = m.IntRecptNo })).ToList();
            }

            return masters;
        }

        public async Task<IpdDischargePreviewDto> GetDischargePreviewAsync(long hospitalId, int ipdRegNo, DateTime? proposedDod = null)
        {
            var adm = await GetAdmissionDetailAsync(hospitalId, ipdRegNo);
            if (adm == null) throw new ArgumentException($"IPD Admission #{ipdRegNo} not found.");

            using var conn = CreateBillingConn();
            var cfg = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT COALESCE(CheckInHour, 12) AS CheckInHour, COALESCE(CheckOutHour, 12) AS CheckOutHour, COALESCE(EnableCheckInCheckOut, 1) AS Enabled FROM rt_tenant_settings WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            int checkInHr = cfg != null ? Convert.ToInt32(cfg.CheckInHour) : 12;
            int checkOutHr = cfg != null ? Convert.ToInt32(cfg.CheckOutHour) : 12;
            bool cutoffEnabled = cfg != null && Convert.ToInt32(cfg.Enabled) == 1;

            // Load all room-stay segments from rt_ipd_detail
            var detailRows = (await conn.QueryAsync<dynamic>(@"
                SELECT idet.DetailId, idet.Room_ID, r.Room_No, r.Room_Name, r.Room_Rent,
                       w.Ward_Name, COALESCE(w.RoomRentDeptID, 1) AS RoomRentDeptId,
                       COALESCE(w.RoomRentServiceID, 1) AS RoomRentServiceId,
                       idet.DOA, idet.TOA, idet.DOD, idet.TOD, idet.Status
                FROM rt_ipd_detail idet
                LEFT JOIN rt_room r ON r.HospitalId = idet.HospitalId AND r.Room_ID = idet.Room_ID
                LEFT JOIN rt_ward w ON w.HospitalId = r.HospitalId AND w.Ward_ID = r.Ward_ID
                WHERE idet.HospitalId = @HospitalId AND idet.IPD_Registration_No = @IpdRegNo
                ORDER BY idet.DetailId",
                new { HospitalId = hospitalId, IpdRegNo = ipdRegNo })).ToList();

            var endRefDate = (proposedDod ?? DateTime.Today).Date;
            var endRefTime = DateTime.Now.TimeOfDay;

            var segments = new List<RoomRentSegmentDto>();
            foreach (var seg in detailRows)
            {
                DateTime segStart = Convert.ToDateTime(seg.DOA).Date;
                TimeSpan segToa = (TimeSpan)seg.TOA;
                DateTime segEnd = seg.DOD != null ? Convert.ToDateTime(seg.DOD).Date : endRefDate;
                TimeSpan segTod = seg.TOD != null ? (TimeSpan)seg.TOD : endRefTime;

                int days = Math.Max(0, (segEnd - segStart).Days);
                if (cutoffEnabled)
                {
                    // Legacy RT_RoomService.getAllRoomRents cutoff logic
                    if (segToa.Hours < checkInHr) days += 1;
                    if (segTod.Hours > checkOutHr) days += 1;
                }
                if (days <= 0) days = 1; // Minimum 1 day per stay segment

                decimal dailyRate = seg.Room_Rent != null ? Convert.ToDecimal(seg.Room_Rent) : 0m;
                segments.Add(new RoomRentSegmentDto
                {
                    DetailId = Convert.ToInt64(seg.DetailId),
                    RoomId = Convert.ToInt32(seg.Room_ID),
                    RoomNo = (string?)seg.Room_No ?? "",
                    RoomName = (string?)seg.Room_Name ?? "",
                    WardName = (string?)seg.Ward_Name ?? "Ward",
                    RoomRentDeptId = Convert.ToInt32(seg.RoomRentDeptId),
                    RoomRentServiceId = Convert.ToInt32(seg.RoomRentServiceId),
                    FromDate = segStart,
                    FromTime = DateTime.Today.Add(segToa).ToString("hh:mm tt"),
                    ToDate = segEnd,
                    ToTime = DateTime.Today.Add(segTod).ToString("hh:mm tt"),
                    BillableDays = days,
                    DailyRate = dailyRate,
                    SegmentRent = days * dailyRate,
                    SegmentStatus = (string)seg.Status
                });
            }

            var advances = (await GetAdvancesAsync(hospitalId, ipdRegNo)).Where(a => a.Status == "a").ToList();
            var pendingCredits = (await GetCreditInvestigationsAsync(hospitalId, ipdRegNo))
                .Where(c => c.Status == "a" && c.RecptAddStatus == "A").ToList();

            var pendingBalance = await conn.ExecuteScalarAsync<decimal>(
                "SELECT COALESCE(SUM(Amount), 0) FROM rt_patient_balance WHERE HospitalId = @HospitalId AND PID = @PID AND Status = 'n'",
                new { HospitalId = hospitalId, PID = adm.HospitalPID });

            // Build auto-suggested bill items (Room Rent grouped per segment + Pending Credit Investigations)
            var autoItems = new List<BillLineItemDto>();
            int sl = 1;
            foreach (var s in segments)
            {
                autoItems.Add(new BillLineItemDto
                {
                    SlNo = sl++,
                    DcId = 4,
                    DepartmentId = s.RoomRentDeptId,
                    DepartmentName = s.WardName,
                    ServiceId = s.RoomRentServiceId,
                    ServiceName = $"Room Rent — {s.WardName} ({s.RoomNo}: {s.FromDate:dd-MMM} to {s.ToDate:dd-MMM})",
                    Quantity = s.BillableDays,
                    UnitAmount = s.DailyRate,
                    DiscountAmount = 0,
                    DoctorStaffId = adm.StaffId,
                    Notes = $"{s.BillableDays} day(s) @ ₹{s.DailyRate:N0}/day"
                });
            }

            foreach (var cr in pendingCredits)
            {
                foreach (var it in cr.Items)
                {
                    autoItems.Add(new BillLineItemDto
                    {
                        SlNo = sl++,
                        DcId = 3,
                        DepartmentId = it.DepartmentId,
                        DepartmentName = it.DepartmentName ?? "IPD Investigation (Credit)",
                        ServiceId = it.ServiceId,
                        ServiceName = $"{it.ServiceName} [Credit #{cr.IntRecptNo}]",
                        Quantity = it.Quantity,
                        UnitAmount = it.UnitAmount,
                        DiscountAmount = it.DiscountAmount,
                        DoctorStaffId = adm.StaffId,
                        Notes = $"Converted from Credit Inv #{cr.IntRecptNo}"
                    });
                }
            }

            return new IpdDischargePreviewDto
            {
                Admission = adm,
                CheckInHour = checkInHr,
                CheckOutHour = checkOutHr,
                CheckInCheckOutEnabled = cutoffEnabled,
                RoomRentSegments = segments,
                TotalRoomRent = segments.Sum(s => s.SegmentRent),
                Advances = advances,
                TotalAdvances = advances.Sum(a => a.Amount),
                PendingCreditBills = pendingCredits,
                TotalPendingCredit = pendingCredits.Sum(c => c.TotalAmount),
                PendingPatientBalance = pendingBalance,
                AutoSuggestedItems = autoItems
            };
        }

        public async Task<FinalizeIpdDischargeResponseDto> FinalizeDischargeAsync(long hospitalId, FinalizeIpdDischargeRequest request)
        {
            var preview = await GetDischargePreviewAsync(hospitalId, request.IpdRegistrationNo, request.Dod);
            var adm = preview.Admission;
            if (adm.IpdStatus != "a")
                throw new InvalidOperationException($"IPD #{request.IpdRegistrationNo} is already discharged.");

            var items = request.Items != null && request.Items.Count > 0 ? request.Items : preview.AutoSuggestedItems;
            if (items.Count == 0)
                throw new ArgumentException("At least one billing item is required for IPD discharge.");

            decimal grossTotal = items.Sum(i => Math.Max(1, i.Quantity) * i.UnitAmount);
            decimal itemDiscounts = items.Sum(i => i.DiscountAmount);
            decimal totalDiscount = itemDiscounts + request.BillLevelDiscount;
            decimal netBeforeAdvance = Math.Max(0, grossTotal - totalDiscount + preview.PendingPatientBalance);
            decimal totalAdvances = preview.TotalAdvances;
            decimal netAfterAdvance = netBeforeAdvance - totalAdvances;
            decimal refundDue = netAfterAdvance < 0 ? Math.Abs(netAfterAdvance) : 0m;
            decimal payableNow = Math.Max(0m, netAfterAdvance);

            // Prepare payment splits matching payableNow (or Refund record if excess advance)
            var payments = request.Payments ?? new List<PaymentSplitDto>();
            if (payments.Count == 0)
            {
                payments = new List<PaymentSplitDto>
                {
                    new PaymentSplitDto
                    {
                        PaymentMode = request.IsCreditBill && payableNow > 0 ? "CREDIT" : "CASH",
                        Amount = payableNow,
                        CashTendered = payableNow,
                        ChangeReturned = 0,
                        Notes = refundDue > 0 ? $"Excess Advance Refunded: ₹{refundDue:N2}" : "IPD Final Settlement"
                    }
                };
            }

            // Create Final IPD Receipt (DC_ID = 4)
            var receipt = await _billingService.CreateBillAsync(hospitalId, new CreateBillRequest
            {
                HospitalPID = adm.HospitalPID,
                BillingCategoryId = 4,
                DoctorStaffId = adm.StaffId,
                RefDoctorId = adm.ReferringDocId,
                PatientGroupId = 1,
                IsCreditBill = request.IsCreditBill && payableNow > 0,
                Description = $"IPD Final Discharge Bill (IPD #{adm.IpdRegistrationNo} | Bed {adm.RoomNo})",
                BillLevelDiscount = request.BillLevelDiscount,
                CashierUserId = request.CashierUserId,
                Items = items,
                Payments = payments
            });

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                var dod = (request.Dod ?? DateTime.Today).Date;
                var tod = TimeSpan.TryParse(request.Tod, out var parsedTod) ? parsedTod : DateTime.Now.TimeOfDay;

                // Stamp IPD_Registration_No, Advance, DischargeID, and SerReceiptNo = 1 (Final Discharge vs 0 Admission)
                await conn.ExecuteAsync(@"
                    UPDATE rt_billing_master
                    SET IPD_Registration_No = @IpdRegNo, Advance = @Adv, DischargeID = @DischId, SerReceiptNo = 1
                    WHERE HospitalId = @HospitalId AND IntRecptNo = @RecptNo",
                    new
                    {
                        HospitalId = hospitalId,
                        IpdRegNo = request.IpdRegistrationNo,
                        Adv = totalAdvances,
                        DischId = request.DischargeId,
                        RecptNo = receipt.IntRecptNo
                    }, tx);

                // Legacy AdvanceTransaction.Save_advance_Account_transaction:
                // Reverse each active DC_ID = 5 advance's EXACT original rt_account_billing_details splits per Account
                // so neither Hospital Account nor Doctor Account ever double-counts IPD advances!
                if (totalAdvances > 0)
                {
                    int nextSl = items.Count + 1;
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_billing_detail (
                            HospitalId, IntRecptNo, Service_Slno, DC_ID, Department_ID, Service_ID,
                            Notes, Service_Amount, Discount, Account_ID, Status, Percentage,
                            ADVANCE, Margin, Doc_ID, InsuranceGroupID, InsuranceSubGrpID,
                            serviceConcStatus, serviceAdvance, serviceAdvanceStatus, ServiceUnitAmt, ServiceQty
                        ) VALUES (
                            @HospitalId, @RecptNo, @SlNo, 5, 1, 1,
                            'Less: IPD Advances Adjusted (Accounting Offset)', @NegAmt, 0, 1, 'a', 100,
                            @Adv, 0, 0, 1, 1, 'i', 0, 'i', @NegAmtD, 1
                        )",
                        new
                        {
                            HospitalId = hospitalId,
                            RecptNo = receipt.IntRecptNo,
                            SlNo = nextSl,
                            NegAmt = -totalAdvances,
                            Adv = totalAdvances,
                            NegAmtD = (double)(-totalAdvances)
                        }, tx);

                    var advAccountTotals = (await conn.QueryAsync<(int AccountId, decimal TotalAmt)>(@"
                        SELECT abd.Account_Id AS AccountId, SUM(abd.NetSplitAmount) AS TotalAmt
                        FROM rt_account_billing_details abd
                        INNER JOIN rt_billing_master bm ON bm.HospitalId = abd.HospitalId AND bm.IntRecptNo = abd.IntReceiptNo
                        WHERE abd.HospitalId = @HospitalId AND bm.IPD_Registration_No = @IpdRegNo
                          AND bm.DC_ID = 5 AND bm.Status = 'a' AND abd.Status = 'a'
                        GROUP BY abd.Account_Id",
                        new { HospitalId = hospitalId, IpdRegNo = request.IpdRegistrationNo }, tx)).ToList();

                    if (advAccountTotals.Count == 0)
                    {
                        advAccountTotals.Add((1, totalAdvances));
                    }

                    foreach (var advAcct in advAccountTotals)
                    {
                        decimal pct = totalAdvances > 0 ? Math.Round(advAcct.TotalAmt * 100m / totalAdvances, 2) : 100m;
                        await conn.ExecuteAsync(@"
                            INSERT INTO rt_account_billing_details
                                (HospitalId, IntReceiptNo, Billing_Detail_Slno, Category_Id, Department_Id, Service_Id,
                                 Account_Id, Staff_Id, Percentage, GrossAmount, NetSplitAmount, Billing_Date, Billing_Time, Status)
                            VALUES
                                (@HospitalId, @RecptNo, @SlNo, 5, 1, 1,
                                 @AcctId, @StaffId, @Pct, @NegAmt, @NegAmt, CURDATE(), CURTIME(), 'a')",
                            new
                            {
                                HospitalId = hospitalId,
                                RecptNo = receipt.IntRecptNo,
                                SlNo = nextSl,
                                AcctId = advAcct.AccountId,
                                StaffId = adm.StaffId ?? "1",
                                Pct = pct,
                                NegAmt = -advAcct.TotalAmt
                            }, tx);
                    }
                }

                // Mark rt_ipd_master as discharged
                await conn.ExecuteAsync(@"
                    UPDATE rt_ipd_master
                    SET IPD_Status = 'd', IntRecptNo = @RecptNo, DOD = @Dod, TOD = @Tod,
                        DischargeID = @DischId, DischargeNotes = @Notes,
                        UpdateUserID = @By, UpdateDate = CURDATE(), UpdateTime = CURTIME()
                    WHERE HospitalId = @HospitalId AND IPD_Registration_No = @IpdRegNo",
                    new
                    {
                        HospitalId = hospitalId,
                        IpdRegNo = request.IpdRegistrationNo,
                        RecptNo = receipt.IntRecptNo,
                        Dod = dod,
                        Tod = tod,
                        DischId = request.DischargeId,
                        Notes = request.DischargeNotes,
                        By = request.CashierUserId
                    }, tx);

                // Close active rt_ipd_detail segment
                await conn.ExecuteAsync(@"
                    UPDATE rt_ipd_detail
                    SET DOD = @Dod, TOD = @Tod, Status = 'd', SecDiagId = @SecId, SecDiagText = @SecText
                    WHERE HospitalId = @HospitalId AND IPD_Registration_No = @IpdRegNo AND Status = 'a'",
                    new
                    {
                        HospitalId = hospitalId,
                        IpdRegNo = request.IpdRegistrationNo,
                        Dod = dod,
                        Tod = tod,
                        SecId = request.SecDiagId,
                        SecText = request.SecDiagText
                    }, tx);

                // Free the bed
                await conn.ExecuteAsync(@"
                    UPDATE rt_room
                    SET Admitted_Patients = GREATEST(0, Admitted_Patients - 1), Room_Status = 'e'
                    WHERE HospitalId = @HospitalId AND Room_ID = @RoomId",
                    new { HospitalId = hospitalId, RoomId = adm.RoomId }, tx);

                // Convert pending IPD credit investigations
                int convertedCredits = await conn.ExecuteAsync(@"
                    UPDATE rt_billing_credit_master
                    SET recptaddstatus = 'c', Status = 'd', ConvertedIntRecptno = @RecptNo, ConvertedDate = CURDATE()
                    WHERE HospitalId = @HospitalId AND IPD_Registration_No = @IpdRegNo AND Status = 'a' AND recptaddstatus = 'A'",
                    new { HospitalId = hospitalId, IpdRegNo = request.IpdRegistrationNo, RecptNo = receipt.IntRecptNo }, tx);

                // Settle pending rt_patient_balance
                await conn.ExecuteAsync(@"
                    UPDATE rt_patient_balance
                    SET Status = 'p', SettledIntRecptNo = @RecptNo
                    WHERE HospitalId = @HospitalId AND PID = @PID AND Status = 'n'",
                    new { HospitalId = hospitalId, PID = adm.HospitalPID, RecptNo = receipt.IntRecptNo }, tx);

                await tx.CommitAsync();

                return new FinalizeIpdDischargeResponseDto
                {
                    Admission = (await GetAdmissionDetailAsync(hospitalId, request.IpdRegistrationNo))!,
                    FinalReceipt = (await _billingService.GetBillReceiptAsync(hospitalId, receipt.IntRecptNo))!,
                    TotalAdvancesOffset = totalAdvances,
                    RefundDueToPatient = refundDue,
                    ConvertedCreditBillsCount = convertedCredits
                };
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<bool> UpdateDiagnosisAsync(long hospitalId, UpdateIpdDiagnosisRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "diagnosis_master");
            using var conn = CreateBillingConn();
            var rows = await conn.ExecuteAsync(@"
                UPDATE rt_ipd_detail
                SET PrimDiagId = COALESCE(@PrimId, PrimDiagId),
                    PrimDiagText = COALESCE(@PrimText, PrimDiagText),
                    SecDiagId = COALESCE(@SecId, SecDiagId),
                    SecDiagText = COALESCE(@SecText, SecDiagText)
                WHERE HospitalId = @HospitalId AND IPD_Registration_No = @IpdRegNo",
                new
                {
                    HospitalId = hospitalId,
                    IpdRegNo = request.IpdRegistrationNo,
                    PrimId = request.PrimDiagId,
                    PrimText = request.PrimDiagText,
                    SecId = request.SecDiagId,
                    SecText = request.SecDiagText
                });
            return rows > 0;
        }
    }
}
