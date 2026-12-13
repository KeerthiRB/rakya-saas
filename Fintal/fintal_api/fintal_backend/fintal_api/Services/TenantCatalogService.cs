using Dapper;
using fintal_api.Constants;
using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using MySqlConnector;
using System.Data;

namespace fintal_api.Services
{
    public class TenantCatalogService : ITenantCatalogService
    {
        private readonly IConfiguration _configuration;
        private readonly ISaasLicenseRbacService _saasService;

        public TenantCatalogService(IConfiguration configuration, ISaasLicenseRbacService saasService)
        {
            _configuration = configuration;
            _saasService = saasService;
        }

        private MySqlConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        private MySqlConnection CreatePatientsConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.PatientsDbName));

        public async Task<IEnumerable<TenantDto>> GetTenantsAsync()
        {
            using var conn = CreateBillingConn();
            var sql = @"SELECT t.HospitalId, t.HospitalCode, t.HospitalDisplayName, t.Tagline, t.AddressLine, t.City,
                               t.StateName, t.PinCode, t.Phone, t.Email, t.GstNumber, t.ClinicalRegNumber,
                               t.UpiMerchantVpa, t.UpiMerchantName, t.ReceiptPrefix,
                               COALESCE(t.ConsultationChargesPolicy, 'SpecificDoctor') AS ConsultationChargesPolicy,
                               t.DefaultStateId, t.DefaultDistrictId, t.DefaultTalukId, t.ThemePrimaryColor,
                               t.ReportTitle,
                               COALESCE(t.ConsultationReceiptTitle, 'OPD CONSULTATION RECEIPT') AS ConsultationReceiptTitle,
                               COALESCE(t.OpdReceiptTitle, 'OPD PROCEDURE RECEIPT') AS OpdReceiptTitle,
                               COALESCE(t.InvestigationReceiptTitle, 'DIAGNOSTIC & LAB RECEIPT') AS InvestigationReceiptTitle,
                               COALESCE(t.IpdReceiptTitle, 'IPD FINAL DISCHARGE BILL') AS IpdReceiptTitle,
                               COALESCE(t.AutoPrintReceipt, 1) AS AutoPrintReceipt,
                               COALESCE(t.AutoPrintCons, 1) AS AutoPrintCons,
                               COALESCE(t.AutoPrintOpd, 1) AS AutoPrintOpd,
                               COALESCE(t.AutoPrintInv, 1) AS AutoPrintInv,
                               COALESCE(t.AutoPrintIpd, 1) AS AutoPrintIpd,
                               COALESCE(t.FinStartDate, '2026-04-01') AS FinStartDate,
                               COALESCE(t.FinEndDate, '2027-03-31') AS FinEndDate,
                               COALESCE(t.CheckInHour, 12) AS CheckInHour,
                               COALESCE(t.CheckOutHour, 12) AS CheckOutHour,
                               COALESCE(t.EnableCheckInCheckOut, 1) AS EnableCheckInCheckOut,
                               COALESCE(l.PackageCode, 'STARTER') AS PackageCode,
                               COALESCE(p.DisplayName, 'Fintal Starter') AS PackageDisplayName,
                               t.HfrFacilityId,
                               COALESCE(t.AbdmEnabled, 1) AS AbdmEnabled,
                               COALESCE(t.AbdmBridgeId, 'FINTAL-CLOUD-BRIDGE-01') AS AbdmBridgeId,
                               COALESCE(t.AbdmDeskUrl, 'http://localhost:3001') AS AbdmDeskUrl
                        FROM rt_tenant_settings t
                        LEFT JOIN rt_tenant_license l ON l.HospitalId = t.HospitalId
                        LEFT JOIN rt_saas_package p ON p.PackageCode = l.PackageCode
                        ORDER BY t.HospitalId";
            return await conn.QueryAsync<TenantDto>(sql);
        }

        public async Task<TenantDto?> GetTenantSettingsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var sql = @"SELECT t.HospitalId, t.HospitalCode, t.HospitalDisplayName, t.Tagline, t.AddressLine, t.City,
                               t.StateName, t.PinCode, t.Phone, t.Email, t.GstNumber, t.ClinicalRegNumber,
                               t.UpiMerchantVpa, t.UpiMerchantName, t.ReceiptPrefix,
                               COALESCE(t.ConsultationChargesPolicy, 'SpecificDoctor') AS ConsultationChargesPolicy,
                               t.DefaultStateId, t.DefaultDistrictId, t.DefaultTalukId, t.ThemePrimaryColor,
                               t.ReportTitle,
                               COALESCE(t.ConsultationReceiptTitle, 'OPD CONSULTATION RECEIPT') AS ConsultationReceiptTitle,
                               COALESCE(t.OpdReceiptTitle, 'OPD PROCEDURE RECEIPT') AS OpdReceiptTitle,
                               COALESCE(t.InvestigationReceiptTitle, 'DIAGNOSTIC & LAB RECEIPT') AS InvestigationReceiptTitle,
                               COALESCE(t.IpdReceiptTitle, 'IPD FINAL DISCHARGE BILL') AS IpdReceiptTitle,
                               COALESCE(t.AutoPrintReceipt, 1) AS AutoPrintReceipt,
                               COALESCE(t.AutoPrintCons, 1) AS AutoPrintCons,
                               COALESCE(t.AutoPrintOpd, 1) AS AutoPrintOpd,
                               COALESCE(t.AutoPrintInv, 1) AS AutoPrintInv,
                               COALESCE(t.AutoPrintIpd, 1) AS AutoPrintIpd,
                               COALESCE(t.FinStartDate, '2026-04-01') AS FinStartDate,
                               COALESCE(t.FinEndDate, '2027-03-31') AS FinEndDate,
                               COALESCE(t.CheckInHour, 12) AS CheckInHour,
                               COALESCE(t.CheckOutHour, 12) AS CheckOutHour,
                               COALESCE(t.EnableCheckInCheckOut, 1) AS EnableCheckInCheckOut,
                               COALESCE(l.PackageCode, 'STARTER') AS PackageCode,
                               COALESCE(p.DisplayName, 'Fintal Starter') AS PackageDisplayName,
                               t.HfrFacilityId,
                               COALESCE(t.AbdmEnabled, 1) AS AbdmEnabled,
                               COALESCE(t.AbdmBridgeId, 'FINTAL-CLOUD-BRIDGE-01') AS AbdmBridgeId,
                               COALESCE(t.AbdmDeskUrl, 'http://localhost:3001') AS AbdmDeskUrl
                        FROM rt_tenant_settings t
                        LEFT JOIN rt_tenant_license l ON l.HospitalId = t.HospitalId
                        LEFT JOIN rt_saas_package p ON p.PackageCode = l.PackageCode
                        WHERE t.HospitalId = @HospitalId";
            return await conn.QueryFirstOrDefaultAsync<TenantDto>(sql, new { HospitalId = hospitalId });
        }

        public async Task<TenantDto> UpdateTenantSettingsAsync(long hospitalId, TenantDto request)
        {
            using var conn = CreateBillingConn();
            var sql = @"UPDATE rt_tenant_settings SET
                            HospitalDisplayName = @HospitalDisplayName,
                            Tagline = @Tagline,
                            AddressLine = @AddressLine,
                            City = @City,
                            StateName = @StateName,
                            PinCode = @PinCode,
                            Phone = @Phone,
                            Email = @Email,
                            GstNumber = @GstNumber,
                            ClinicalRegNumber = @ClinicalRegNumber,
                            UpiMerchantVpa = @UpiMerchantVpa,
                            UpiMerchantName = @UpiMerchantName,
                            ReceiptPrefix = @ReceiptPrefix,
                            ConsultationChargesPolicy = COALESCE(NULLIF(@ConsultationChargesPolicy, ''), 'SpecificDoctor'),
                            DefaultStateId = @DefaultStateId,
                            DefaultDistrictId = @DefaultDistrictId,
                            DefaultTalukId = @DefaultTalukId,
                            ThemePrimaryColor = @ThemePrimaryColor,
                            ReportTitle = COALESCE(@ReportTitle, ReportTitle),
                            ConsultationReceiptTitle = COALESCE(NULLIF(@ConsultationReceiptTitle, ''), ConsultationReceiptTitle),
                            OpdReceiptTitle = COALESCE(NULLIF(@OpdReceiptTitle, ''), OpdReceiptTitle),
                            InvestigationReceiptTitle = COALESCE(NULLIF(@InvestigationReceiptTitle, ''), InvestigationReceiptTitle),
                            IpdReceiptTitle = COALESCE(NULLIF(@IpdReceiptTitle, ''), IpdReceiptTitle),
                            AutoPrintReceipt = @AutoPrintReceipt,
                            AutoPrintCons = @AutoPrintCons,
                            AutoPrintOpd = @AutoPrintOpd,
                            AutoPrintInv = @AutoPrintInv,
                            AutoPrintIpd = @AutoPrintIpd,
                            FinStartDate = CASE WHEN YEAR(@FinStartDate) > 2000 THEN @FinStartDate ELSE FinStartDate END,
                            FinEndDate = CASE WHEN YEAR(@FinEndDate) > 2000 THEN @FinEndDate ELSE FinEndDate END,
                            CheckInHour = @CheckInHour,
                            CheckOutHour = @CheckOutHour,
                            EnableCheckInCheckOut = @EnableCheckInCheckOut,
                            HfrFacilityId = COALESCE(@HfrFacilityId, HfrFacilityId),
                            AbdmEnabled = @AbdmEnabled,
                            AbdmBridgeId = COALESCE(NULLIF(@AbdmBridgeId, ''), AbdmBridgeId),
                            AbdmDeskUrl = COALESCE(NULLIF(@AbdmDeskUrl, ''), AbdmDeskUrl)
                        WHERE HospitalId = @HospitalId";
            request.HospitalId = hospitalId;
            await conn.ExecuteAsync(sql, request);
            return (await GetTenantSettingsAsync(hospitalId)) ?? request;
        }

        public async Task<IEnumerable<StateDto>> GetStatesAsync()
        {
            using var conn = CreatePatientsConn();
            var sql = @"SELECT StateId, State FROM pi_state
                        WHERE Status = 'a' AND State <> '/none'
                        ORDER BY CASE WHEN StateId = 11 THEN 0 ELSE 1 END, State";
            return await conn.QueryAsync<StateDto>(sql);
        }

        public async Task<IEnumerable<DistrictDto>> GetDistrictsAsync(int stateId)
        {
            using var conn = CreatePatientsConn();
            var sql = @"SELECT DistrictId, StateId, District FROM pi_district
                        WHERE StateId = @StateId AND Status = 'a' AND District <> '/none'
                        ORDER BY District";
            return await conn.QueryAsync<DistrictDto>(sql, new { StateId = stateId });
        }

        public async Task<IEnumerable<TalukDto>> GetTaluksAsync(int districtId)
        {
            using var conn = CreatePatientsConn();
            var sql = @"SELECT TalukId, DistrictId, TalukName FROM pi_taluk
                        WHERE DistrictId = @DistrictId AND Status = 'a' AND TalukName <> '/none'
                        ORDER BY TalukName";
            var list = (await conn.QueryAsync<TalukDto>(sql, new { DistrictId = districtId })).ToList();
            if (list.Count == 0)
            {
                var fallbackSql = @"SELECT TalukId, DistrictId, TalukName FROM pi_taluk WHERE Status = 'a' ORDER BY TalukName LIMIT 20";
                return await conn.QueryAsync<TalukDto>(fallbackSql);
            }
            return list;
        }

        public async Task<IEnumerable<PatientGroupDto>> GetPatientGroupsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var sql = @"SELECT HospitalId, GroupID AS GroupId, GroupName, SchemeType,
                               COALESCE(SchemeCode, 'SELF') AS SchemeCode,
                               DefaultDiscountPercent, AllowsCreditBilling
                        FROM rt_patient_group
                        WHERE HospitalId = @HospitalId AND Status = 'a'
                        ORDER BY GroupID";
            return await conn.QueryAsync<PatientGroupDto>(sql, new { HospitalId = hospitalId });
        }

        public async Task<IEnumerable<RefDoctorDto>> GetReferringDoctorsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var sql = @"SELECT HospitalId, DoctorId, DoctorName, ClinicOrHospital, City, MobileNo, Specialization
                        FROM rt_refdoctor_list
                        WHERE HospitalId = @HospitalId AND Status = 'A'
                        ORDER BY CASE WHEN DoctorId = 1 THEN 0 ELSE 1 END, DoctorName";
            return await conn.QueryAsync<RefDoctorDto>(sql, new { HospitalId = hospitalId });
        }

        public async Task<RefDoctorDto> CreateReferringDoctorAsync(long hospitalId, RefDoctorDto request)
        {
            using var conn = CreateBillingConn();
            var nextId = await conn.ExecuteScalarAsync<int>(
                "SELECT IFNULL(MAX(DoctorId), 0) + 1 FROM rt_refdoctor_list WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            request.HospitalId = hospitalId;
            request.DoctorId = nextId;

            var sql = @"INSERT INTO rt_refdoctor_list (HospitalId, DoctorId, DoctorName, ClinicOrHospital, City, MobileNo, Specialization, Status)
                        VALUES (@HospitalId, @DoctorId, @DoctorName, @ClinicOrHospital, @City, @MobileNo, @Specialization, 'A')";
            await conn.ExecuteAsync(sql, request);
            return request;
        }

        public async Task<IEnumerable<DoctorCatalogDto>> GetDoctorsAsync(long hospitalId, bool includeInactive = false)
        {
            using var conn = CreateBillingConn();
            var sql = @"SELECT 
                            cf.staff_ID AS StaffId,
                            COALESCE(s.staff_name, CONCAT('Doctor #', cf.staff_ID)) AS StaffName,
                            COALESCE(NULLIF(TRIM(s.Specialization), ''), 'Consultant Specialist') AS Specialization,
                            COALESCE(NULLIF(TRIM(s.Qualification), ''), 'MBBS, MD') AS Qualification,
                            COALESCE(s.sex, 'Male') AS Sex,
                            COALESCE(s.status, 'Active') AS Status,
                            s.HprDoctorId,
                            s.MedicalCouncilRegNo,
                            CAST(COALESCE(NULLIF(s1.Service_Amount, 0), cf.consultation_fee_1) AS DECIMAL(10,2)) AS ConsultationFee1,
                            CAST(COALESCE(NULLIF(s2.Service_Amount, 0), cf.consultation_fee_2) AS DECIMAL(10,2)) AS ConsultationFee2,
                            cf.Max_Consultations AS MaxConsultations,
                            cf.Max_Validation_Days AS ValidDays,
                            CASE WHEN cf.FirstConstDeptID > 0 THEN cf.FirstConstDeptID ELSE 1 END AS DepartmentId,
                            COALESCE(cf.FirstConstDeptID, 1) AS FirstConstDeptId,
                            COALESCE(d1.Department_Name, 'General Consultation') AS FirstConstDeptName,
                            COALESCE(cf.FirstConstSerID, 1) AS FirstConstSerId,
                            COALESCE(s1.Service_Name, 'First Cons') AS FirstConstSerName,
                            COALESCE(cf.NextConstDeptID, COALESCE(cf.FirstConstDeptID, 1)) AS NextConstDeptId,
                            COALESCE(d2.Department_Name, COALESCE(d1.Department_Name, 'General Consultation')) AS NextConstDeptName,
                            COALESCE(cf.NextConstSerID, 2) AS NextConstSerId,
                            COALESCE(s2.Service_Name, 'Second Cons') AS NextConstSerName,
                            COALESCE(dt.LastTokenNo, 0) AS TodayTokenCount
                        FROM rt_consultation_fees cf
                        INNER JOIN rt_staff s ON cf.HospitalId = s.HospitalId AND cf.staff_ID = s.staff_ID
                        LEFT JOIN rt_department d1 ON d1.HospitalId = cf.HospitalId AND d1.DC_ID = 1 AND d1.Department_ID = cf.FirstConstDeptID
                        LEFT JOIN rt_service s1 ON s1.HospitalId = cf.HospitalId AND s1.DC_ID = 1 AND s1.Department_ID = cf.FirstConstDeptID AND s1.Service_ID = cf.FirstConstSerID
                        LEFT JOIN rt_department d2 ON d2.HospitalId = cf.HospitalId AND d2.DC_ID = 1 AND d2.Department_ID = cf.NextConstDeptID
                        LEFT JOIN rt_service s2 ON s2.HospitalId = cf.HospitalId AND s2.DC_ID = 1 AND s2.Department_ID = cf.NextConstDeptID AND s2.Service_ID = cf.NextConstSerID
                        LEFT JOIN rt_daily_token dt ON dt.HospitalId = cf.HospitalId 
                            AND dt.TokenDate = CURDATE() 
                            AND dt.ScopeKey = CONCAT('DOC_', cf.staff_ID)
                        WHERE cf.HospitalId = @HospitalId
                          AND (@IncludeInactive = 1 OR s.status = 'Active')
                          AND s.staff_name NOT IN ('Hospital Acc')
                        ORDER BY s.staff_name";
            return await conn.QueryAsync<DoctorCatalogDto>(sql, new { HospitalId = hospitalId, IncludeInactive = includeInactive ? 1 : 0 });
        }

        public async Task<IEnumerable<DepartmentCatalogDto>> GetDepartmentsAsync(long hospitalId, int? dcId, bool includeEmptyOrInactive = false)
        {
            using var conn = CreateBillingConn();
            var sql = @"SELECT 
                            d.DC_ID AS DcId,
                            dc.DC_Name AS DcName,
                            d.Department_ID AS DepartmentId,
                            d.Department_Name AS DepartmentName,
                            d.Department_Description AS DepartmentDescription,
                            d.Status AS Status,
                            COUNT(s.Service_ID) AS ServiceCount
                        FROM rt_department d
                        INNER JOIN rt_department_category dc ON d.DC_ID = dc.DC_ID
                        LEFT JOIN rt_service s ON d.HospitalId = s.HospitalId
                            AND d.DC_ID = s.DC_ID
                            AND d.Department_ID = s.Department_ID
                            AND (@IncludeAll = 1 OR s.Status = 'a')
                            AND TRIM(s.Service_Name) <> ''
                        WHERE d.HospitalId = @HospitalId
                          AND (@IncludeAll = 1 OR d.Status = 'a')
                          AND d.DC_ID IN (1, 2, 3, 4, 5)
                          AND (@DcId IS NULL OR d.DC_ID = @DcId)
                        GROUP BY d.DC_ID, dc.DC_Name, d.Department_ID, d.Department_Name, d.Department_Description, d.Status
                        HAVING (@IncludeAll = 1 OR COUNT(s.Service_ID) > 0)
                        ORDER BY d.DC_ID, d.Department_Name";
            return await conn.QueryAsync<DepartmentCatalogDto>(sql, new
            {
                HospitalId = hospitalId,
                DcId = dcId,
                IncludeAll = includeEmptyOrInactive ? 1 : 0
            });
        }

        public async Task<IEnumerable<ServiceCatalogDto>> GetServicesAsync(long hospitalId, int? dcId, int? departmentId, string? search, bool includeInactive = false)
        {
            using var conn = CreateBillingConn();
            var sql = @"SELECT 
                            s.DC_ID AS DcId,
                            dc.DC_Name AS DcName,
                            s.Department_ID AS DepartmentId,
                            d.Department_Name AS DepartmentName,
                            s.Service_ID AS ServiceId,
                            s.Service_Name AS ServiceName,
                            s.Service_Description AS ServiceDescription,
                            COALESCE(s.Service_Quantity, 1) AS ServiceQuantity,
                            COALESCE(NULLIF(TRIM(s.Service_Unit), ''), 'Unit') AS ServiceUnit,
                            s.Service_Amount AS ServiceAmount,
                            CASE WHEN s.Amount_Editable = 'Y' THEN 1 ELSE 0 END AS AmountEditable,
                            CASE WHEN s.AllowConcession = 'Y' THEN 1 ELSE 0 END AS AllowConcession,
                            CASE WHEN s.TakeAdvance = 'Y' THEN 1 ELSE 0 END AS TakeAdvance,
                            s.Status AS Status
                        FROM rt_service s
                        INNER JOIN rt_department d ON s.HospitalId = d.HospitalId AND s.DC_ID = d.DC_ID AND s.Department_ID = d.Department_ID
                        INNER JOIN rt_department_category dc ON s.DC_ID = dc.DC_ID
                        WHERE s.HospitalId = @HospitalId
                          AND (@IncludeInactive = 1 OR (s.Status = 'a' AND d.Status = 'a'))
                          AND s.DC_ID IN (1, 2, 3, 4, 5)
                          AND TRIM(s.Service_Name) <> ''
                          AND (@DcId IS NULL OR s.DC_ID = @DcId)
                          AND (@DepartmentId IS NULL OR s.Department_ID = @DepartmentId)
                          AND (@Search IS NULL OR @Search = '' OR s.Service_Name LIKE CONCAT('%', @Search, '%') OR d.Department_Name LIKE CONCAT('%', @Search, '%'))
                        ORDER BY s.DC_ID, d.Department_Name, s.Service_ID, s.Service_Name
                        LIMIT 400";
            return await conn.QueryAsync<ServiceCatalogDto>(sql, new
            {
                HospitalId = hospitalId,
                DcId = dcId,
                DepartmentId = departmentId,
                Search = search?.Trim(),
                IncludeInactive = includeInactive ? 1 : 0
            });
        }

        public async Task<DepartmentCatalogDto> SaveDepartmentAsync(long hospitalId, SaveDepartmentRequest request)
        {
            using var conn = CreateBillingConn();
            await conn.OpenAsync();

            var dcId = request.DcId > 0 ? request.DcId : 2;
            var status = request.Status == "d" ? "d" : "a";
            var deptId = request.DepartmentId ?? 0;

            if (deptId > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_department SET
                        Department_Name = @DepartmentName,
                        Department_Description = @DepartmentDescription,
                        Status = @Status
                    WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DepartmentId",
                    new
                    {
                        HospitalId = hospitalId,
                        DcId = dcId,
                        DepartmentId = deptId,
                        DepartmentName = request.DepartmentName.Trim(),
                        DepartmentDescription = request.DepartmentDescription ?? request.DepartmentName.Trim(),
                        Status = status
                    });
            }
            else
            {
                if (status == "a")
                {
                    await _saasService.EnsureQuotaAsync(hospitalId, "DEPARTMENT", dcId);
                }

                deptId = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(Department_ID), 0) + 1 FROM rt_department WHERE HospitalId = @HospitalId AND DC_ID = @DcId",
                    new { HospitalId = hospitalId, DcId = dcId });

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_department (HospitalId, Department_ID, DC_ID, Department_Name, Department_Description, Status)
                    VALUES (@HospitalId, @DepartmentId, @DcId, @DepartmentName, @DepartmentDescription, @Status)",
                    new
                    {
                        HospitalId = hospitalId,
                        DepartmentId = deptId,
                        DcId = dcId,
                        DepartmentName = request.DepartmentName.Trim(),
                        DepartmentDescription = request.DepartmentDescription ?? request.DepartmentName.Trim(),
                        Status = status
                    });
            }

            var dcName = await conn.ExecuteScalarAsync<string>(
                "SELECT COALESCE(DC_Name, 'Department') FROM rt_department_category WHERE DC_ID = @DcId",
                new { DcId = dcId }) ?? "Department";

            return new DepartmentCatalogDto
            {
                DcId = dcId,
                DcName = dcName,
                DepartmentId = deptId,
                DepartmentName = request.DepartmentName.Trim(),
                DepartmentDescription = request.DepartmentDescription,
                Status = status
            };
        }

        public async Task<ServiceCatalogDto> SaveServiceAsync(long hospitalId, SaveServiceRequest request)
        {
            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            var dcId = request.DcId > 0 ? request.DcId : 2;
            var deptId = request.DepartmentId > 0 ? request.DepartmentId : 1;
            var serviceId = request.ServiceId ?? 0;
            var status = request.Status == "d" ? "d" : "a";
            var amtEditable = request.AmountEditable ? "Y" : "N";
            var allowConcession = request.AllowConcession ? "Y" : "N";
            var takeAdvance = request.TakeAdvance ? "Y" : "N";

            if (serviceId > 0)
            {
                // Fetch old amount for audit log (matching legacy Service.vb RT_Service_update / rt_service_audit_log)
                var oldAmt = await conn.ExecuteScalarAsync<decimal?>(@"
                    SELECT Service_Amount FROM rt_service
                    WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId AND Service_ID = @ServiceId",
                    new { HospitalId = hospitalId, DcId = dcId, DeptId = deptId, ServiceId = serviceId }, tx);

                await conn.ExecuteAsync(@"
                    UPDATE rt_service SET
                        Service_Name = @ServiceName,
                        Service_Description = @ServiceDescription,
                        Service_Quantity = @ServiceQuantity,
                        Service_Unit = @ServiceUnit,
                        Service_Amount = @ServiceAmount,
                        Amount_Editable = @AmountEditable,
                        AllowConcession = @AllowConcession,
                        TakeAdvance = @TakeAdvance,
                        Status = @Status,
                        Update_UserID = @UpdatedBy,
                        Update_Date = CURDATE(),
                        Update_Time = CURTIME()
                    WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId AND Service_ID = @ServiceId",
                    new
                    {
                        HospitalId = hospitalId,
                        DcId = dcId,
                        DeptId = deptId,
                        ServiceId = serviceId,
                        ServiceName = request.ServiceName.Trim(),
                        ServiceDescription = request.ServiceDescription ?? request.ServiceName.Trim(),
                        ServiceQuantity = Math.Max(1, request.ServiceQuantity),
                        ServiceUnit = string.IsNullOrWhiteSpace(request.ServiceUnit) ? "Unit" : request.ServiceUnit.Trim(),
                        ServiceAmount = request.ServiceAmount,
                        AmountEditable = amtEditable,
                        AllowConcession = allowConcession,
                        TakeAdvance = takeAdvance,
                        Status = status,
                        UpdatedBy = request.UpdatedBy
                    }, tx);

                if (oldAmt.HasValue && oldAmt.Value != request.ServiceAmount)
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_service_audit_log (HospitalId, Service_ID, Old_Amount, New_Amount, Update_Date, Update_User, Action)
                        VALUES (@HospitalId, @ServiceId, @OldAmt, @NewAmt, NOW(), @UpdatedBy, 'UPDATE_PRICE')",
                        new
                        {
                            HospitalId = hospitalId,
                            ServiceId = serviceId,
                            OldAmt = oldAmt.Value,
                            NewAmt = request.ServiceAmount,
                            UpdatedBy = request.UpdatedBy
                        }, tx);
                }

                // If this is a DC_ID=1 Consultation service, sync rt_consultation_fees (legacy FirstConstSerID / NextConstSerID)
                if (dcId == 1)
                {
                    await conn.ExecuteAsync(@"
                        UPDATE rt_consultation_fees
                        SET consultation_fee_1 = @ServiceAmount, update_user_ID = @UpdatedBy, update_dt_tm = NOW()
                        WHERE HospitalId = @HospitalId AND FirstConstDeptID = @DeptId AND FirstConstSerID = @ServiceId",
                        new { HospitalId = hospitalId, DeptId = deptId, ServiceId = serviceId, ServiceAmount = request.ServiceAmount, UpdatedBy = request.UpdatedBy }, tx);

                    await conn.ExecuteAsync(@"
                        UPDATE rt_consultation_fees
                        SET consultation_fee_2 = @ServiceAmount, update_user_ID = @UpdatedBy, update_dt_tm = NOW()
                        WHERE HospitalId = @HospitalId AND NextConstDeptID = @DeptId AND NextConstSerID = @ServiceId",
                        new { HospitalId = hospitalId, DeptId = deptId, ServiceId = serviceId, ServiceAmount = request.ServiceAmount, UpdatedBy = request.UpdatedBy }, tx);
                }
            }
            else
            {
                serviceId = await conn.ExecuteScalarAsync<int>(@"
                    SELECT COALESCE(MAX(Service_ID), 0) + 1 FROM rt_service
                    WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId",
                    new { HospitalId = hospitalId, DcId = dcId, DeptId = deptId }, tx);

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_service
                    (HospitalId, Department_ID, Service_ID, DC_ID, Service_Name, Service_Description,
                     Service_Quantity, Service_Unit, Service_Amount, Status, Amount_Editable,
                     ServBuilding_Name, ServBuilding_ID, TakeAdvance, Margin, marginStatus,
                     AllowConcession, Create_UserID, Create_Date, Create_Time)
                    VALUES
                    (@HospitalId, @DeptId, @ServiceId, @DcId, @ServiceName, @ServiceDescription,
                     @ServiceQuantity, @ServiceUnit, @ServiceAmount, @Status, @AmountEditable,
                     'Main Block', 1, @TakeAdvance, 0.00, 'r',
                     @AllowConcession, @UpdatedBy, CURDATE(), CURTIME())",
                    new
                    {
                        HospitalId = hospitalId,
                        DeptId = deptId,
                        ServiceId = serviceId,
                        DcId = dcId,
                        ServiceName = request.ServiceName.Trim(),
                        ServiceDescription = request.ServiceDescription ?? request.ServiceName.Trim(),
                        ServiceQuantity = Math.Max(1, request.ServiceQuantity),
                        ServiceUnit = string.IsNullOrWhiteSpace(request.ServiceUnit) ? "Unit" : request.ServiceUnit.Trim(),
                        ServiceAmount = request.ServiceAmount,
                        Status = status,
                        AmountEditable = amtEditable,
                        TakeAdvance = takeAdvance,
                        AllowConcession = allowConcession,
                        UpdatedBy = request.UpdatedBy
                    }, tx);

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_service_audit_log (HospitalId, Service_ID, Old_Amount, New_Amount, Update_Date, Update_User, Action)
                    VALUES (@HospitalId, @ServiceId, 0.00, @NewAmt, NOW(), @UpdatedBy, 'CREATE_SERVICE')",
                    new
                    {
                        HospitalId = hospitalId,
                        ServiceId = serviceId,
                        NewAmt = request.ServiceAmount,
                        UpdatedBy = request.UpdatedBy
                    }, tx);
            }

            await tx.CommitAsync();

            var items = await GetServicesAsync(hospitalId, dcId, deptId, null, true);
            return items.FirstOrDefault(x => x.ServiceId == serviceId) ?? new ServiceCatalogDto
            {
                DcId = dcId,
                DepartmentId = deptId,
                ServiceId = serviceId,
                ServiceName = request.ServiceName,
                ServiceAmount = request.ServiceAmount,
                ServiceUnit = request.ServiceUnit,
                AmountEditable = request.AmountEditable,
                AllowConcession = request.AllowConcession,
                Status = status
            };
        }

        public async Task<DoctorCatalogDto> SaveDoctorConsultationAsync(long hospitalId, SaveDoctorConsultationRequest request)
        {
            // Legacy Staff_Details.vb: Starter/Basic package locks FollowUpFee = FirstVisitFee
            var license = await _saasService.GetTenantLicenseAsync(hospitalId);
            if (!license.AllowFollowUpFeeDiff)
            {
                request.FollowUpFee = request.FirstVisitFee;
            }

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            var staffId = request.StaffId?.Trim();
            bool isNewDoctor = string.IsNullOrWhiteSpace(staffId);

            if (isNewDoctor)
            {
                var nextNum = await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(*) + 201 FROM rt_staff WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId }, tx);
                staffId = $"D{nextNum}";
            }

            int firstDeptId = request.FirstConstDeptId ?? 0;
            int firstSerId = request.FirstConstSerId ?? 1;
            int nextDeptId = request.NextConstDeptId ?? 0;
            int nextSerId = request.NextConstSerId ?? 2;

            // Legacy Rakya Fintal 13 pattern: Each Doctor has a dedicated DC_ID=1 Consultation Department
            // with Service_ID=1 (First Cons) and Service_ID=2 (Second Cons) in rt_service
            if (request.AutoCreateDedicatedDept || firstDeptId <= 1)
            {
                var existingDocDeptId = await conn.ExecuteScalarAsync<int?>(@"
                    SELECT FirstConstDeptID FROM rt_consultation_fees
                    WHERE HospitalId = @HospitalId AND staff_ID = @StaffId AND FirstConstDeptID > 1",
                    new { HospitalId = hospitalId, StaffId = staffId }, tx);

                if (existingDocDeptId.HasValue && existingDocDeptId.Value > 1)
                {
                    firstDeptId = existingDocDeptId.Value;
                    nextDeptId = existingDocDeptId.Value;
                }
                else
                {
                    firstDeptId = await conn.ExecuteScalarAsync<int>(@"
                        SELECT COALESCE(MAX(Department_ID), 100) + 1 FROM rt_department
                        WHERE HospitalId = @HospitalId AND DC_ID = 1",
                        new { HospitalId = hospitalId }, tx);
                    nextDeptId = firstDeptId;

                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_department (HospitalId, Department_ID, DC_ID, Department_Name, Department_Description, Status)
                        VALUES (@HospitalId, @DeptId, 1, @DeptName, @DeptDesc, 'a')",
                        new
                        {
                            HospitalId = hospitalId,
                            DeptId = firstDeptId,
                            DeptName = request.StaffName.Trim(),
                            DeptDesc = $"{request.Specialization} Consultation"
                        }, tx);
                }

                firstSerId = 1;
                nextSerId = 2;
            }
            else if (nextDeptId <= 0)
            {
                nextDeptId = firstDeptId;
            }

            // Upsert First Consultation Service (DC_ID=1, firstDeptId, firstSerId) in rt_service
            var oldFirstAmt = await conn.ExecuteScalarAsync<decimal?>(@"
                SELECT Service_Amount FROM rt_service
                WHERE HospitalId = @HospitalId AND DC_ID = 1 AND Department_ID = @DeptId AND Service_ID = @SerId",
                new { HospitalId = hospitalId, DeptId = firstDeptId, SerId = firstSerId }, tx);

            await conn.ExecuteAsync(@"
                INSERT INTO rt_service
                (HospitalId, Department_ID, Service_ID, DC_ID, Service_Name, Service_Description,
                 Service_Quantity, Service_Unit, Service_Amount, Status, Amount_Editable,
                 ServBuilding_Name, ServBuilding_ID, TakeAdvance, Margin, marginStatus, AllowConcession,
                 Create_UserID, Create_Date, Create_Time)
                VALUES
                (@HospitalId, @DeptId, @SerId, 1, 'First Consultation', 'First OPD Visit Consultation',
                 1, 'Visit', @Fee, 'a', 'Y', 'OPD Block', 1, 'N', 0.00, 'r', 'Y', @UpdatedBy, CURDATE(), CURTIME())
                ON DUPLICATE KEY UPDATE
                    Service_Amount = @Fee,
                    Status = 'a',
                    Update_UserID = @UpdatedBy,
                    Update_Date = CURDATE(),
                    Update_Time = CURTIME()",
                new
                {
                    HospitalId = hospitalId,
                    DeptId = firstDeptId,
                    SerId = firstSerId,
                    Fee = request.FirstVisitFee,
                    UpdatedBy = request.UpdatedBy
                }, tx);

            if (oldFirstAmt.HasValue && oldFirstAmt.Value != request.FirstVisitFee)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO rt_service_audit_log (HospitalId, Service_ID, Old_Amount, New_Amount, Update_Date, Update_User, Action)
                    VALUES (@HospitalId, @SerId, @OldAmt, @NewAmt, NOW(), @UpdatedBy, 'FIRST_CONS_FEE')",
                    new { HospitalId = hospitalId, SerId = firstSerId, OldAmt = oldFirstAmt.Value, NewAmt = request.FirstVisitFee, UpdatedBy = request.UpdatedBy }, tx);
            }

            // Upsert Follow-Up (Second) Consultation Service (DC_ID=1, nextDeptId, nextSerId) in rt_service
            var oldNextAmt = await conn.ExecuteScalarAsync<decimal?>(@"
                SELECT Service_Amount FROM rt_service
                WHERE HospitalId = @HospitalId AND DC_ID = 1 AND Department_ID = @DeptId AND Service_ID = @SerId",
                new { HospitalId = hospitalId, DeptId = nextDeptId, SerId = nextSerId }, tx);

            await conn.ExecuteAsync(@"
                INSERT INTO rt_service
                (HospitalId, Department_ID, Service_ID, DC_ID, Service_Name, Service_Description,
                 Service_Quantity, Service_Unit, Service_Amount, Status, Amount_Editable,
                 ServBuilding_Name, ServBuilding_ID, TakeAdvance, Margin, marginStatus, AllowConcession,
                 Create_UserID, Create_Date, Create_Time)
                VALUES
                (@HospitalId, @DeptId, @SerId, 1, 'Follow-up Consultation', 'Follow-up OPD Visit Consultation',
                 1, 'Visit', @Fee, 'a', 'Y', 'OPD Block', 1, 'N', 0.00, 'r', 'Y', @UpdatedBy, CURDATE(), CURTIME())
                ON DUPLICATE KEY UPDATE
                    Service_Amount = @Fee,
                    Status = 'a',
                    Update_UserID = @UpdatedBy,
                    Update_Date = CURDATE(),
                    Update_Time = CURTIME()",
                new
                {
                    HospitalId = hospitalId,
                    DeptId = nextDeptId,
                    SerId = nextSerId,
                    Fee = request.FollowUpFee,
                    UpdatedBy = request.UpdatedBy
                }, tx);

            if (oldNextAmt.HasValue && oldNextAmt.Value != request.FollowUpFee)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO rt_service_audit_log (HospitalId, Service_ID, Old_Amount, New_Amount, Update_Date, Update_User, Action)
                    VALUES (@HospitalId, @SerId, @OldAmt, @NewAmt, NOW(), @UpdatedBy, 'FOLLOWUP_CONS_FEE')",
                    new { HospitalId = hospitalId, SerId = nextSerId, OldAmt = oldNextAmt.Value, NewAmt = request.FollowUpFee, UpdatedBy = request.UpdatedBy }, tx);
            }

            // Upsert rt_staff (matching legacy Staff_Details.vb)
            await conn.ExecuteAsync(@"
                INSERT INTO rt_staff
                (HospitalId, staff_ID, staff_name, date_of_birth, sex, job_category_ID, status,
                 create_user_ID, create_dt_tm, update_user_ID, update_dt_tm, Specialization, Qualification, Qual_ID)
                VALUES
                (@HospitalId, @StaffId, @StaffName, '1980-01-01', @Sex, 1, @Status,
                 @UpdatedBy, NOW(), @UpdatedBy, NOW(), @Specialization, @Qualification, 1)
                ON DUPLICATE KEY UPDATE
                    staff_name = @StaffName,
                    sex = @Sex,
                    status = @Status,
                    Specialization = @Specialization,
                    Qualification = @Qualification,
                    update_user_ID = @UpdatedBy,
                    update_dt_tm = NOW()",
                new
                {
                    HospitalId = hospitalId,
                    StaffId = staffId,
                    StaffName = request.StaffName.Trim(),
                    Sex = string.IsNullOrWhiteSpace(request.Sex) ? "Male" : request.Sex,
                    Status = request.Status == "Inactive" ? "Inactive" : "Active",
                    Specialization = request.Specialization.Trim(),
                    Qualification = request.Qualification.Trim(),
                    UpdatedBy = request.UpdatedBy
                }, tx);

            // Upsert rt_consultation_fees (linking FirstConstDeptID/FirstConstSerID & NextConstDeptID/NextConstSerID)
            await conn.ExecuteAsync(@"
                INSERT INTO rt_consultation_fees
                (HospitalId, staff_ID, consultation_fee_1, consultation_fee_2, Max_Consultations, Max_Validation_Days,
                 create_user_ID, FirstConstDeptID, FirstConstSerID, NextConstDeptID, NextConstSerID,
                 create_dt_tm, update_user_ID, update_dt_tm)
                VALUES
                (@HospitalId, @StaffId, @FirstFee, @FollowUpFee, @MaxCons, @ValidDays,
                 @UpdatedBy, @FirstDeptId, @FirstSerId, @NextDeptId, @NextSerId,
                 NOW(), @UpdatedBy, NOW())
                ON DUPLICATE KEY UPDATE
                    consultation_fee_1 = @FirstFee,
                    consultation_fee_2 = @FollowUpFee,
                    Max_Consultations = @MaxCons,
                    Max_Validation_Days = @ValidDays,
                    FirstConstDeptID = @FirstDeptId,
                    FirstConstSerID = @FirstSerId,
                    NextConstDeptID = @NextDeptId,
                    NextConstSerID = @NextSerId,
                    update_user_ID = @UpdatedBy,
                    update_dt_tm = NOW()",
                new
                {
                    HospitalId = hospitalId,
                    StaffId = staffId,
                    FirstFee = request.FirstVisitFee,
                    FollowUpFee = request.FollowUpFee,
                    MaxCons = Math.Max(1, request.MaxConsultations),
                    ValidDays = Math.Max(1, request.MaxValidationDays),
                    FirstDeptId = firstDeptId,
                    FirstSerId = firstSerId,
                    NextDeptId = nextDeptId,
                    NextSerId = nextSerId,
                    UpdatedBy = request.UpdatedBy
                }, tx);

            await tx.CommitAsync();

            var allDocs = await GetDoctorsAsync(hospitalId, true);
            return allDocs.First(d => d.StaffId == staffId);
        }

        public async Task<IEnumerable<ServiceAuditLogDto>> GetServiceAuditLogsAsync(long hospitalId, int limit = 50)
        {
            using var conn = CreateBillingConn();
            var sql = @"SELECT 
                            l.LogID AS LogId,
                            l.HospitalId AS HospitalId,
                            l.Service_ID AS ServiceId,
                            l.Old_Amount AS OldAmount,
                            l.New_Amount AS NewAmount,
                            l.Update_Date AS UpdateDate,
                            l.Update_User AS UpdateUser,
                            l.Action AS Action
                        FROM rt_service_audit_log l
                        WHERE l.HospitalId = @HospitalId
                        ORDER BY l.LogID DESC
                        LIMIT @Limit";
            return await conn.QueryAsync<ServiceAuditLogDto>(sql, new { HospitalId = hospitalId, Limit = limit });
        }
    }
}
