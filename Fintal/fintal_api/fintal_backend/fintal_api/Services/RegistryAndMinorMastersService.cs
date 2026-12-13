using Dapper;
using fintal_api.Constants;
using fintal_api.Models.DTOs;
using MySqlConnector;

namespace fintal_api.Services.Interfaces
{
    public interface IRegistryAndMinorMastersService
    {
        // Receipt Registers & Per-Register Titles
        Task<IEnumerable<ReceiptRegisterDto>> GetReceiptRegistersAsync(long hospitalId);
        Task<ReceiptRegisterDto> SaveReceiptRegisterAsync(long hospitalId, SaveReceiptRegisterRequest request);
        Task<IEnumerable<RegisterDepartmentMapDto>> GetRegisterDepartmentsAsync(long hospitalId, int? rrId = null);
        Task<RegisterDepartmentMapDto> SaveRegisterDepartmentAsync(long hospitalId, SaveRegisterDepartmentRequest request);
        Task<bool> DeleteRegisterDepartmentAsync(long hospitalId, int dcId, int departmentId, string staffId);
        Task<IEnumerable<ReceiptTitleDto>> GetReceiptTitlesAsync(long hospitalId);
        Task<ReceiptTitleDto> SaveReceiptTitleAsync(long hospitalId, ReceiptTitleDto request);

        // OPD Registers
        Task<IEnumerable<OpdRegisterDto>> GetOpdRegistersAsync(long hospitalId);
        Task<OpdRegisterDto> SaveOpdRegisterAsync(long hospitalId, SaveOpdRegisterRequest request);
        Task<IEnumerable<OpdRegisterDeptMapDto>> GetOpdRegisterDepartmentsAsync(long hospitalId);
        Task<OpdRegisterDeptMapDto> SaveOpdRegisterDepartmentAsync(long hospitalId, SaveOpdRegisterDeptRequest request);

        // Hospital vs. Doctor Account Splits, Dept Accounts, Accountwise Report Headers & Account Share Statement
        Task<IEnumerable<AccountDepartmentMapDto>> GetAccountDepartmentsAsync(long hospitalId);
        Task<AccountDepartmentMapDto> SaveAccountDepartmentAsync(long hospitalId, SaveAccountDepartmentRequest request);
        Task<IEnumerable<StaffDefaultSplitDto>> GetStaffDefaultSplitsAsync(long hospitalId);
        Task<StaffDefaultSplitDto> SaveStaffDefaultSplitAsync(long hospitalId, SaveStaffDefaultSplitRequest request);
        Task<IEnumerable<AccountWiseReportHeaderDto>> GetAccountWiseReportHeadersAsync(long hospitalId);
        Task<AccountWiseReportHeaderDto> SaveAccountWiseReportHeaderAsync(long hospitalId, AccountWiseReportHeaderDto request);
        Task<AccountShareReportDto> GetAccountShareReportAsync(long hospitalId, DateTime? fromDate = null, DateTime? toDate = null, int? accountId = null, string? staffId = null, int? dcId = null);

        // Cancellable Policy, Fin Year & Annual IPD Patient No Reset, Minor Masters
        Task<IEnumerable<CancellableReceiptPolicyDto>> GetCancellableReceiptPoliciesAsync(long hospitalId);
        Task<CancellableReceiptPolicyDto> SaveCancellableReceiptPolicyAsync(long hospitalId, SaveCancellableReceiptRequest request);
        Task<TenantDto> SaveFinancialYearAndAutoPrintAsync(long hospitalId, FinancialYearSettingsRequest request);
        Task<ResetIpdPatientNoResponse> ResetIpdPatientNoAsync(long hospitalId, ResetIpdPatientNoRequest request);

        Task<IEnumerable<JobCategoryDto>> GetJobCategoriesAsync(long hospitalId);
        Task<JobCategoryDto> SaveJobCategoryAsync(long hospitalId, JobCategoryDto request);
        Task<IEnumerable<StaffQualificationDto>> GetStaffQualificationsAsync(long hospitalId);
        Task<StaffQualificationDto> SaveStaffQualificationAsync(long hospitalId, StaffQualificationDto request);
        Task<IEnumerable<PatientOccupationDto>> GetPatientOccupationsAsync(long hospitalId);
        Task<PatientOccupationDto> SavePatientOccupationAsync(long hospitalId, PatientOccupationDto request);
        Task<IEnumerable<PatientBalanceDto>> GetPatientBalancesAsync(long hospitalId, string? status = null, string? search = null);
        Task<PatientBalanceDto> SavePatientBalanceAsync(long hospitalId, SavePatientBalanceRequest request);
        Task<IEnumerable<StaffVisitDto>> GetStaffVisitsAsync(long hospitalId, int? ipdRegistrationNo = null);
        Task<StaffVisitDto> SaveStaffVisitAsync(long hospitalId, SaveStaffVisitRequest request);
        Task<object> AddGeoLocationAsync(AddGeoLocationRequest request);
    }
}

namespace fintal_api.Services
{
    using fintal_api.Services.Interfaces;

    public class RegistryAndMinorMastersService : IRegistryAndMinorMastersService
    {
        private readonly IConfiguration _configuration;
        private readonly ISaasLicenseRbacService _saasService;
        private readonly ITenantCatalogService _catalogService;

        public RegistryAndMinorMastersService(
            IConfiguration configuration,
            ISaasLicenseRbacService saasService,
            ITenantCatalogService catalogService)
        {
            _configuration = configuration;
            _saasService = saasService;
            _catalogService = catalogService;
        }

        private MySqlConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        private MySqlConnection CreatePatientsConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.PatientsDbName));

        // =====================================================================
        // 1. RECEIPT REGISTERS, DEPT/STAFF MAPPING & PER-REGISTER TITLES
        // =====================================================================

        public async Task<IEnumerable<ReceiptRegisterDto>> GetReceiptRegistersAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var regs = (await conn.QueryAsync<ReceiptRegisterDto>(@"
                SELECT rr.HospitalId, rr.RR_ID AS RrId, rr.Name, rr.PrefixCode, rr.Description,
                       rr.StartingNumber, rr.LastReceiptNumber, rr.Status,
                       (SELECT COUNT(*) FROM rt_register_department rd WHERE rd.HospitalId = rr.HospitalId AND rd.RR_ID = rr.RR_ID) AS MappedDeptCount
                FROM rt_receipt_register rr
                WHERE rr.HospitalId = @HospitalId
                ORDER BY rr.RR_ID", new { HospitalId = hospitalId })).ToList();

            var titles = (await GetReceiptTitlesAsync(hospitalId)).ToDictionary(t => t.RrId);
            foreach (var r in regs)
            {
                if (titles.TryGetValue(r.RrId, out var t))
                    r.Title = t;
            }
            return regs;
        }

        public async Task<ReceiptRegisterDto> SaveReceiptRegisterAsync(long hospitalId, SaveReceiptRegisterRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name))
                throw new ArgumentException("Receipt Register name is required.");

            var prefix = string.IsNullOrWhiteSpace(request.PrefixCode)
                ? "REG"
                : new string(request.PrefixCode.Trim().ToUpperInvariant().Where(c => char.IsLetterOrDigit(c) || c == '-').ToArray());
            if (string.IsNullOrWhiteSpace(prefix)) prefix = "REG";
            var status = request.Status.Equals("Inactive", StringComparison.OrdinalIgnoreCase) ? "Inactive" : "Active";

            using var conn = CreateBillingConn();
            int rrId;
            if (request.RrId.HasValue && request.RrId.Value > 0)
            {
                rrId = request.RrId.Value;
                await conn.ExecuteAsync(@"
                    UPDATE rt_receipt_register
                    SET Name = @Name, PrefixCode = @Prefix, Description = @Desc,
                        StartingNumber = @StartNum, Status = @Status
                    WHERE HospitalId = @HospitalId AND RR_ID = @RrId",
                    new
                    {
                        HospitalId = hospitalId,
                        RrId = rrId,
                        Name = request.Name.Trim(),
                        Prefix = prefix,
                        Desc = request.Description,
                        StartNum = Math.Max(1, request.StartingNumber),
                        Status = status
                    });
            }
            else
            {
                rrId = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(RR_ID), 0) + 1 FROM rt_receipt_register WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId });

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_receipt_register
                        (HospitalId, RR_ID, Name, PrefixCode, Description, StartingNumber, LastReceiptNumber, Status)
                    VALUES
                        (@HospitalId, @RrId, @Name, @Prefix, @Desc, @StartNum, @LastNum, @Status)",
                    new
                    {
                        HospitalId = hospitalId,
                        RrId = rrId,
                        Name = request.Name.Trim(),
                        Prefix = prefix,
                        Desc = request.Description,
                        StartNum = Math.Max(1, request.StartingNumber),
                        LastNum = Math.Max(0, request.StartingNumber - 1),
                        Status = status
                    });
            }

            return (await GetReceiptRegistersAsync(hospitalId)).First(r => r.RrId == rrId);
        }

        public async Task<IEnumerable<RegisterDepartmentMapDto>> GetRegisterDepartmentsAsync(long hospitalId, int? rrId = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<RegisterDepartmentMapDto>(@"
                SELECT rd.HospitalId, rd.DC_ID AS DcId, COALESCE(dc.DC_Name, CONCAT('DC ', rd.DC_ID)) AS DcName,
                       rd.Department_ID AS DepartmentId, COALESCE(d.Department_Name, CONCAT('Dept ', rd.Department_ID)) AS DepartmentName,
                       rd.Staff_ID AS StaffId,
                       CASE WHEN rd.Staff_ID = '%' THEN 'All Doctors / Staff (%)' ELSE COALESCE(s.staff_name, rd.Staff_ID) END AS StaffName,
                       rd.RR_ID AS RrId, COALESCE(rr.Name, CONCAT('Register #', rd.RR_ID)) AS RegisterName,
                       COALESCE(rr.PrefixCode, 'GEN') AS PrefixCode
                FROM rt_register_department rd
                LEFT JOIN rt_department_category dc ON dc.DC_ID = rd.DC_ID
                LEFT JOIN rt_department d ON d.HospitalId = rd.HospitalId AND d.DC_ID = rd.DC_ID AND d.Department_ID = rd.Department_ID
                LEFT JOIN rt_staff s ON s.HospitalId = rd.HospitalId AND s.staff_ID = rd.Staff_ID
                LEFT JOIN rt_receipt_register rr ON rr.HospitalId = rd.HospitalId AND rr.RR_ID = rd.RR_ID
                WHERE rd.HospitalId = @HospitalId
                  AND (@RrId IS NULL OR rd.RR_ID = @RrId)
                ORDER BY rd.DC_ID, rd.Department_ID, rd.Staff_ID",
                new { HospitalId = hospitalId, RrId = rrId });
        }

        public async Task<RegisterDepartmentMapDto> SaveRegisterDepartmentAsync(long hospitalId, SaveRegisterDepartmentRequest request)
        {
            if (request.DcId <= 0 || request.DepartmentId <= 0 || request.RrId <= 0)
                throw new ArgumentException("Category (DC), Department, and Receipt Register are required.");

            // Legacy rule: only OPD Procedures (DC_ID=2) support per-staff overrides; others map at department wildcard '%'
            string staffKey = request.DcId == 2 && !string.IsNullOrWhiteSpace(request.StaffId)
                ? request.StaffId.Trim()
                : "%";

            using var conn = CreateBillingConn();
            await conn.ExecuteAsync(@"
                INSERT INTO rt_register_department (HospitalId, DC_ID, Department_ID, Staff_ID, RR_ID)
                VALUES (@HospitalId, @DcId, @DeptId, @StaffId, @RrId)
                ON DUPLICATE KEY UPDATE RR_ID = VALUES(RR_ID)",
                new { HospitalId = hospitalId, request.DcId, DeptId = request.DepartmentId, StaffId = staffKey, request.RrId });

            return (await GetRegisterDepartmentsAsync(hospitalId))
                .First(x => x.DcId == request.DcId && x.DepartmentId == request.DepartmentId && x.StaffId == staffKey);
        }

        public async Task<bool> DeleteRegisterDepartmentAsync(long hospitalId, int dcId, int departmentId, string staffId)
        {
            using var conn = CreateBillingConn();
            var rows = await conn.ExecuteAsync(@"
                DELETE FROM rt_register_department
                WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId AND Staff_ID = @StaffId",
                new { HospitalId = hospitalId, DcId = dcId, DeptId = departmentId, StaffId = string.IsNullOrWhiteSpace(staffId) ? "%" : staffId.Trim() });
            return rows > 0;
        }

        public async Task<IEnumerable<ReceiptTitleDto>> GetReceiptTitlesAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<ReceiptTitleDto>(@"
                SELECT rt.HospitalId, rt.RR_ID AS RrId, rr.Name AS RegisterName,
                       rt.HeaderTitle, rt.SubTitle, rt.AddressLine, rt.City, rt.PinCode,
                       rt.Phone, rt.FooterText, rt.Qualification, rt.Specialisation
                FROM rt_receipt_title rt
                LEFT JOIN rt_receipt_register rr ON rr.HospitalId = rt.HospitalId AND rr.RR_ID = rt.RR_ID
                WHERE rt.HospitalId = @HospitalId
                ORDER BY rt.RR_ID", new { HospitalId = hospitalId });
        }

        public async Task<ReceiptTitleDto> SaveReceiptTitleAsync(long hospitalId, ReceiptTitleDto request)
        {
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "per_register_titles",
                "Per-Register Custom Receipt Letterheads (e.g., Separate Lab / Scan / Hospital Titles) require Fintal Premium or Super Premium.");

            if (request.RrId <= 0 || string.IsNullOrWhiteSpace(request.HeaderTitle))
                throw new ArgumentException("Receipt Register and Header Title are required.");

            using var conn = CreateBillingConn();
            await conn.ExecuteAsync(@"
                INSERT INTO rt_receipt_title
                    (HospitalId, RR_ID, HeaderTitle, SubTitle, AddressLine, City, PinCode, Phone, FooterText, Qualification, Specialisation)
                VALUES
                    (@HospitalId, @RrId, @HeaderTitle, @SubTitle, @AddressLine, @City, @PinCode, @Phone, @FooterText, @Qualification, @Specialisation)
                ON DUPLICATE KEY UPDATE
                    HeaderTitle = VALUES(HeaderTitle),
                    SubTitle = VALUES(SubTitle),
                    AddressLine = VALUES(AddressLine),
                    City = VALUES(City),
                    PinCode = VALUES(PinCode),
                    Phone = VALUES(Phone),
                    FooterText = VALUES(FooterText),
                    Qualification = VALUES(Qualification),
                    Specialisation = VALUES(Specialisation)",
                new
                {
                    HospitalId = hospitalId,
                    request.RrId,
                    HeaderTitle = request.HeaderTitle.Trim(),
                    request.SubTitle,
                    request.AddressLine,
                    request.City,
                    request.PinCode,
                    request.Phone,
                    request.FooterText,
                    request.Qualification,
                    request.Specialisation
                });

            return (await GetReceiptTitlesAsync(hospitalId)).First(t => t.RrId == request.RrId);
        }

        // =====================================================================
        // 2. OPD REGISTERS (PR_ID) & CONSULTATION DEPT MAPPING
        // =====================================================================

        public async Task<IEnumerable<OpdRegisterDto>> GetOpdRegistersAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<OpdRegisterDto>(@"
                SELECT r.HospitalId, r.PR_ID AS PrId, r.Name, r.PrefixCode, r.Description,
                       r.ResetPolicy, r.LastCaseNumber, r.LastResetDate, r.Status,
                       (SELECT COUNT(*) FROM rt_opd_register_department d WHERE d.HospitalId = r.HospitalId AND d.PR_ID = r.PR_ID) AS MappedDeptCount
                FROM rt_opd_register r
                WHERE r.HospitalId = @HospitalId
                ORDER BY r.PR_ID", new { HospitalId = hospitalId });
        }

        public async Task<OpdRegisterDto> SaveOpdRegisterAsync(long hospitalId, SaveOpdRegisterRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name))
                throw new ArgumentException("OPD Register name is required.");

            var policy = (request.ResetPolicy ?? "YEARLY").Trim().ToUpperInvariant();
            if (policy is not ("NEVER" or "MONTHLY" or "YEARLY")) policy = "YEARLY";
            var prefix = string.IsNullOrWhiteSpace(request.PrefixCode) ? "OPD" : request.PrefixCode.Trim().ToUpperInvariant();
            var status = request.Status.Equals("Inactive", StringComparison.OrdinalIgnoreCase) ? "Inactive" : "Active";

            using var conn = CreateBillingConn();
            int prId;
            if (request.PrId.HasValue && request.PrId.Value > 0)
            {
                prId = request.PrId.Value;
                await conn.ExecuteAsync(@"
                    UPDATE rt_opd_register
                    SET Name = @Name, PrefixCode = @Prefix, Description = @Desc, ResetPolicy = @Policy, Status = @Status
                    WHERE HospitalId = @HospitalId AND PR_ID = @PrId",
                    new { HospitalId = hospitalId, PrId = prId, Name = request.Name.Trim(), Prefix = prefix, Desc = request.Description, Policy = policy, Status = status });
            }
            else
            {
                prId = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(PR_ID), 0) + 1 FROM rt_opd_register WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId });
                await conn.ExecuteAsync(@"
                    INSERT INTO rt_opd_register (HospitalId, PR_ID, Name, PrefixCode, Description, ResetPolicy, LastCaseNumber, LastResetDate, Status)
                    VALUES (@HospitalId, @PrId, @Name, @Prefix, @Desc, @Policy, 0, CURDATE(), @Status)",
                    new { HospitalId = hospitalId, PrId = prId, Name = request.Name.Trim(), Prefix = prefix, Desc = request.Description, Policy = policy, Status = status });
            }

            return (await GetOpdRegistersAsync(hospitalId)).First(r => r.PrId == prId);
        }

        public async Task<IEnumerable<OpdRegisterDeptMapDto>> GetOpdRegisterDepartmentsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<OpdRegisterDeptMapDto>(@"
                SELECT ord.HospitalId, ord.DC_ID AS DcId, ord.Department_ID AS DepartmentId,
                       COALESCE(d.Department_Name, CONCAT('Dept #', ord.Department_ID)) AS DepartmentName,
                       ord.PR_ID AS PrId, COALESCE(r.Name, 'OPD Register') AS OpdRegisterName,
                       COALESCE(r.PrefixCode, 'OPD') AS PrefixCode
                FROM rt_opd_register_department ord
                LEFT JOIN rt_department d ON d.HospitalId = ord.HospitalId AND d.DC_ID = ord.DC_ID AND d.Department_ID = ord.Department_ID
                LEFT JOIN rt_opd_register r ON r.HospitalId = ord.HospitalId AND r.PR_ID = ord.PR_ID
                WHERE ord.HospitalId = @HospitalId
                ORDER BY ord.Department_ID", new { HospitalId = hospitalId });
        }

        public async Task<OpdRegisterDeptMapDto> SaveOpdRegisterDepartmentAsync(long hospitalId, SaveOpdRegisterDeptRequest request)
        {
            if (request.DepartmentId <= 0 || request.PrId <= 0)
                throw new ArgumentException("Consultation Department and OPD Register are required.");

            using var conn = CreateBillingConn();
            await conn.ExecuteAsync(@"
                INSERT INTO rt_opd_register_department (HospitalId, DC_ID, Department_ID, PR_ID)
                VALUES (@HospitalId, @DcId, @DeptId, @PrId)
                ON DUPLICATE KEY UPDATE PR_ID = VALUES(PR_ID)",
                new { HospitalId = hospitalId, DcId = request.DcId <= 0 ? 1 : request.DcId, DeptId = request.DepartmentId, request.PrId });

            return (await GetOpdRegisterDepartmentsAsync(hospitalId)).First(x => x.DepartmentId == request.DepartmentId);
        }

        // =====================================================================
        // 3. HOSPITAL vs. DOCTOR ACCOUNT SPLITTING & ACCOUNT SHARE STATEMENT
        // =====================================================================

        public async Task<IEnumerable<AccountDepartmentMapDto>> GetAccountDepartmentsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<AccountDepartmentMapDto>(@"
                SELECT ad.HospitalId, ad.DC_ID AS DcId, COALESCE(dc.DC_Name, CONCAT('DC ', ad.DC_ID)) AS DcName,
                       ad.Department_ID AS DepartmentId, COALESCE(d.Department_Name, CONCAT('Dept ', ad.Department_ID)) AS DepartmentName,
                       ad.Account_ID AS AccountId, COALESCE(a.Account_Name, 'Hospital Acc') AS AccountName,
                       COALESCE(a.Account_type, 'HOSPITAL') AS AccountType
                FROM rt_account_department ad
                LEFT JOIN rt_department_category dc ON dc.DC_ID = ad.DC_ID
                LEFT JOIN rt_department d ON d.HospitalId = ad.HospitalId AND d.DC_ID = ad.DC_ID AND d.Department_ID = ad.Department_ID
                LEFT JOIN rt_account a ON a.HospitalId = ad.HospitalId AND a.Account_ID = ad.Account_ID
                WHERE ad.HospitalId = @HospitalId
                ORDER BY ad.DC_ID, ad.Department_ID", new { HospitalId = hospitalId });
        }

        public async Task<AccountDepartmentMapDto> SaveAccountDepartmentAsync(long hospitalId, SaveAccountDepartmentRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "account_splitting", "Department-to-Account mapping requires Fintal Premium or Super Premium.");
            if (request.DcId <= 0 || request.DepartmentId <= 0 || request.AccountId <= 0)
                throw new ArgumentException("Category, Department, and Financial Account are required.");

            using var conn = CreateBillingConn();
            await conn.ExecuteAsync(@"
                INSERT INTO rt_account_department (HospitalId, DC_ID, Department_ID, Account_ID)
                VALUES (@HospitalId, @DcId, @DeptId, @AcctId)
                ON DUPLICATE KEY UPDATE Account_ID = VALUES(Account_ID)",
                new { HospitalId = hospitalId, request.DcId, DeptId = request.DepartmentId, AcctId = request.AccountId });

            return (await GetAccountDepartmentsAsync(hospitalId))
                .First(x => x.DcId == request.DcId && x.DepartmentId == request.DepartmentId);
        }

        public async Task<IEnumerable<StaffDefaultSplitDto>> GetStaffDefaultSplitsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var doctors = (await conn.QueryAsync<dynamic>(@"
                SELECT s.staff_ID AS StaffId, s.staff_name AS StaffName,
                       COALESCE(NULLIF(TRIM(s.Specialization), ''), 'Consultant') AS Specialization,
                       s.DefaultAccountId,
                       da.Account_Name AS DoctorAccountName
                FROM rt_staff s
                INNER JOIN rt_consultation_fees cf ON cf.HospitalId = s.HospitalId AND cf.staff_ID = s.staff_ID
                LEFT JOIN rt_account da ON da.HospitalId = s.HospitalId AND da.Account_ID = s.DefaultAccountId
                WHERE s.HospitalId = @HospitalId AND s.status = 'Active' AND s.staff_name NOT IN ('Hospital Acc')
                ORDER BY s.staff_name", new { HospitalId = hospitalId })).ToList();

            var defaultSplits = (await conn.QueryAsync<dynamic>(@"
                SELECT sp.Staff_ID AS StaffId, sp.Account_ID AS AccountId, sp.Percentage,
                       a.Account_Name AS AccountName, COALESCE(a.Account_type, 'HOSPITAL') AS AccountType
                FROM rt_service_account_split sp
                LEFT JOIN rt_account a ON a.HospitalId = sp.HospitalId AND a.Account_ID = sp.Account_ID
                WHERE sp.HospitalId = @HospitalId AND sp.DC_ID = 0 AND sp.Department_ID = 0 AND sp.Service_ID = 0 AND sp.Status = 'a'",
                new { HospitalId = hospitalId })).ToList();

            var hospAcctName = await conn.ExecuteScalarAsync<string?>(
                "SELECT Account_Name FROM rt_account WHERE HospitalId = @HospitalId AND Account_ID = 1",
                new { HospitalId = hospitalId }) ?? "Hospital Main Account";

            var result = new List<StaffDefaultSplitDto>();
            foreach (var d in doctors)
            {
                string sid = (string)d.StaffId;
                var docRows = defaultSplits.Where(x => (string)x.StaffId == sid).ToList();
                var hospRow = docRows.FirstOrDefault(x => Convert.ToInt32(x.AccountId) == 1 || string.Equals((string)x.AccountType, "HOSPITAL", StringComparison.OrdinalIgnoreCase));
                var docAcctRow = docRows.FirstOrDefault(x => Convert.ToInt32(x.AccountId) != 1 && (hospRow == null || Convert.ToInt32(x.AccountId) != Convert.ToInt32(hospRow.AccountId)));

                result.Add(new StaffDefaultSplitDto
                {
                    StaffId = sid,
                    StaffName = (string)d.StaffName,
                    Specialization = (string)d.Specialization,
                    HospitalAccountId = hospRow != null ? Convert.ToInt32(hospRow.AccountId) : 1,
                    HospitalAccountName = hospRow != null ? (string)hospRow.AccountName : hospAcctName,
                    DoctorAccountId = docAcctRow != null ? Convert.ToInt32(docAcctRow.AccountId) : (d.DefaultAccountId != null ? Convert.ToInt32(d.DefaultAccountId) : (int?)null),
                    DoctorAccountName = docAcctRow != null ? (string)docAcctRow.AccountName : (string?)d.DoctorAccountName,
                    HospitalPercentage = hospRow != null ? Convert.ToDecimal(hospRow.Percentage) : (docRows.Count == 0 ? 100m : 0m),
                    DoctorPercentage = docAcctRow != null ? Convert.ToDecimal(docAcctRow.Percentage) : 0m,
                    HasCustomSplit = docRows.Count > 0
                });
            }
            return result;
        }

        public async Task<StaffDefaultSplitDto> SaveStaffDefaultSplitAsync(long hospitalId, SaveStaffDefaultSplitRequest request)
        {
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "account_splitting",
                "Hospital vs. Doctor Account Revenue Splitting is available in Fintal Premium and Super Premium.");

            if (string.IsNullOrWhiteSpace(request.StaffId))
                throw new ArgumentException("Consultant Doctor (StaffId) is required.");

            var totalPct = Math.Round(request.HospitalPercentage + request.DoctorPercentage, 2);
            if (Math.Abs(totalPct - 100.00m) > 0.01m)
                throw new ArgumentException($"Hospital Share ({request.HospitalPercentage}%) + Doctor Share ({request.DoctorPercentage}%) must sum to exactly 100.00% (currently {totalPct:N2}%).");

            if (request.HospitalPercentage < 0 || request.DoctorPercentage < 0)
                throw new ArgumentException("Split percentages cannot be negative.");

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                var staffName = await conn.ExecuteScalarAsync<string?>(
                    "SELECT staff_name FROM rt_staff WHERE HospitalId = @HospitalId AND staff_ID = @StaffId",
                    new { HospitalId = hospitalId, StaffId = request.StaffId.Trim() }, tx)
                    ?? throw new ArgumentException($"Doctor '{request.StaffId}' not found in this hospital.");

                int hospAcctId = request.HospitalAccountId > 0 ? request.HospitalAccountId : 1;
                int docAcctId = request.DoctorAccountId;

                // Auto-create Doctor Account in rt_account if Doctor % > 0 and no account selected
                if (request.DoctorPercentage > 0 && docAcctId <= 0 && request.AutoCreateDoctorAccountIfMissing)
                {
                    var existingDefault = await conn.ExecuteScalarAsync<int?>(
                        "SELECT DefaultAccountId FROM rt_staff WHERE HospitalId = @HospitalId AND staff_ID = @StaffId",
                        new { HospitalId = hospitalId, StaffId = request.StaffId.Trim() }, tx);

                    if (existingDefault.HasValue && existingDefault.Value > 1)
                    {
                        docAcctId = existingDefault.Value;
                    }
                    else
                    {
                        docAcctId = await conn.ExecuteScalarAsync<int>(
                            "SELECT COALESCE(MAX(Account_ID), 1) + 1 FROM rt_account WHERE HospitalId = @HospitalId",
                            new { HospitalId = hospitalId }, tx);

                        await conn.ExecuteAsync(@"
                            INSERT INTO rt_account (HospitalId, Account_ID, Account_Number, Account_Name, Account_type, Account_Description, Status)
                            VALUES (@HospitalId, @AcctId, @AcctNum, @AcctName, 'DOCTOR', 'Consultant Doctor Revenue Share Account', 'a')",
                            new
                            {
                                HospitalId = hospitalId,
                                AcctId = docAcctId,
                                AcctNum = $"DOC-{request.StaffId.Trim()}",
                                AcctName = $"{staffName.Trim()} Account"
                            }, tx);
                    }
                }

                if (request.DoctorPercentage > 0 && docAcctId <= 0)
                    throw new ArgumentException("Please select a Doctor Financial Account (or enable Auto-Create Doctor Account).");

                if (docAcctId > 1)
                {
                    await conn.ExecuteAsync(
                        "UPDATE rt_staff SET DefaultAccountId = @DocAcctId WHERE HospitalId = @HospitalId AND staff_ID = @StaffId",
                        new { HospitalId = hospitalId, StaffId = request.StaffId.Trim(), DocAcctId = docAcctId }, tx);
                }

                // Clear old default split for this doctor (DC=0, Dept=0, Srv=0)
                await conn.ExecuteAsync(@"
                    DELETE FROM rt_service_account_split
                    WHERE HospitalId = @HospitalId AND DC_ID = 0 AND Department_ID = 0 AND Service_ID = 0 AND Staff_ID = @StaffId",
                    new { HospitalId = hospitalId, StaffId = request.StaffId.Trim() }, tx);

                if (request.HospitalPercentage > 0)
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_service_account_split
                            (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID, Account_ID, Percentage, Status, CreatedBy)
                        VALUES
                            (@HospitalId, 0, 0, 0, @StaffId, @AcctId, @Pct, 'a', @By)",
                        new { HospitalId = hospitalId, StaffId = request.StaffId.Trim(), AcctId = hospAcctId, Pct = request.HospitalPercentage, By = request.UpdatedBy }, tx);
                }

                if (request.DoctorPercentage > 0)
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_service_account_split
                            (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID, Account_ID, Percentage, Status, CreatedBy)
                        VALUES
                            (@HospitalId, 0, 0, 0, @StaffId, @AcctId, @Pct, 'a', @By)",
                        new { HospitalId = hospitalId, StaffId = request.StaffId.Trim(), AcctId = docAcctId, Pct = request.DoctorPercentage, By = request.UpdatedBy }, tx);
                }

                await tx.CommitAsync();
                return (await GetStaffDefaultSplitsAsync(hospitalId)).First(x => x.StaffId == request.StaffId.Trim());
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<IEnumerable<AccountWiseReportHeaderDto>> GetAccountWiseReportHeadersAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<AccountWiseReportHeaderDto>(@"
                SELECT h.HospitalId, h.Account_ID AS AccountId,
                       CASE WHEN h.Account_ID = 0 THEN 'All Accounts (Consolidated)' ELSE COALESCE(a.Account_Name, CONCAT('Account #', h.Account_ID)) END AS AccountName,
                       h.ReportHeader, h.AddressLine, h.City, h.PinCode, h.Phone, h.ReportFooter
                FROM rt_accountwise_reportheader h
                LEFT JOIN rt_account a ON a.HospitalId = h.HospitalId AND a.Account_ID = h.Account_ID
                WHERE h.HospitalId = @HospitalId
                ORDER BY h.Account_ID", new { HospitalId = hospitalId });
        }

        public async Task<AccountWiseReportHeaderDto> SaveAccountWiseReportHeaderAsync(long hospitalId, AccountWiseReportHeaderDto request)
        {
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "accountwise_report_titles",
                "Account-Wise Custom Financial Report Letterheads require Fintal Super Premium.");

            if (string.IsNullOrWhiteSpace(request.ReportHeader))
                throw new ArgumentException("Report header title is required.");

            using var conn = CreateBillingConn();
            await conn.ExecuteAsync(@"
                INSERT INTO rt_accountwise_reportheader
                    (HospitalId, Account_ID, ReportHeader, AddressLine, City, PinCode, Phone, ReportFooter)
                VALUES
                    (@HospitalId, @AccountId, @ReportHeader, @AddressLine, @City, @PinCode, @Phone, @ReportFooter)
                ON DUPLICATE KEY UPDATE
                    ReportHeader = VALUES(ReportHeader),
                    AddressLine = VALUES(AddressLine),
                    City = VALUES(City),
                    PinCode = VALUES(PinCode),
                    Phone = VALUES(Phone),
                    ReportFooter = VALUES(ReportFooter)",
                new
                {
                    HospitalId = hospitalId,
                    request.AccountId,
                    ReportHeader = request.ReportHeader.Trim(),
                    request.AddressLine,
                    request.City,
                    request.PinCode,
                    request.Phone,
                    request.ReportFooter
                });

            return (await GetAccountWiseReportHeadersAsync(hospitalId)).First(h => h.AccountId == request.AccountId);
        }

        public async Task<AccountShareReportDto> GetAccountShareReportAsync(
            long hospitalId,
            DateTime? fromDate = null,
            DateTime? toDate = null,
            int? accountId = null,
            string? staffId = null,
            int? dcId = null)
        {
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "account_splitting",
                "Hospital vs. Doctor Account Revenue Share Reports are available in Fintal Premium and Super Premium.");

            using var conn = CreateBillingConn();
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            var summaries = (await conn.QueryAsync<AccountShareSummaryRowDto>(@"
                SELECT abd.Account_Id AS AccountId,
                       COALESCE(a.Account_Number, CONCAT('ACC-', abd.Account_Id)) AS AccountNumber,
                       COALESCE(a.Account_Name, CONCAT('Account #', abd.Account_Id)) AS AccountName,
                       COALESCE(a.Account_type, 'HOSPITAL') AS AccountType,
                       COUNT(DISTINCT abd.IntReceiptNo) AS ReceiptCount,
                       COALESCE(SUM(CASE WHEN abd.Category_Id = 1 THEN abd.NetSplitAmount ELSE 0 END), 0) AS ConsultationShare,
                       COALESCE(SUM(CASE WHEN abd.Category_Id = 2 THEN abd.NetSplitAmount ELSE 0 END), 0) AS OpdProcedureShare,
                       COALESCE(SUM(CASE WHEN abd.Category_Id = 3 THEN abd.NetSplitAmount ELSE 0 END), 0) AS InvestigationShare,
                       COALESCE(SUM(CASE WHEN abd.Category_Id = 4 THEN abd.NetSplitAmount ELSE 0 END), 0) AS IpdShare,
                       COALESCE(SUM(CASE WHEN abd.Category_Id = 5 THEN abd.NetSplitAmount ELSE 0 END), 0) AS AdvanceNetShare,
                       COALESCE(SUM(abd.NetSplitAmount), 0) AS GrossEarnedShare
                FROM rt_account_billing_details abd
                INNER JOIN rt_billing_master bm ON bm.HospitalId = abd.HospitalId AND bm.IntRecptNo = abd.IntReceiptNo
                LEFT JOIN rt_account a ON a.HospitalId = abd.HospitalId AND a.Account_ID = abd.Account_Id
                WHERE abd.HospitalId = @HospitalId
                  AND abd.Status = 'a'
                  AND bm.Status = 'a'
                  AND abd.Billing_Date BETWEEN @Start AND @End
                  AND (@AccountId IS NULL OR abd.Account_Id = @AccountId)
                  AND (@StaffId IS NULL OR @StaffId = '' OR abd.Staff_Id = @StaffId)
                  AND (@DcId IS NULL OR abd.Category_Id = @DcId)
                GROUP BY abd.Account_Id, a.Account_Number, a.Account_Name, a.Account_type
                ORDER BY CASE WHEN COALESCE(a.Account_type, 'HOSPITAL') = 'HOSPITAL' THEN 0 ELSE 1 END, GrossEarnedShare DESC",
                new { HospitalId = hospitalId, Start = start, End = end, AccountId = accountId, StaffId = staffId?.Trim(), DcId = dcId })).ToList();

            // Deduct expenditures posted to each account during the same window (when not filtering by a single DC/Staff)
            var expensesByAcct = (await conn.QueryAsync<(int AccountId, decimal ExpTotal)>(@"
                SELECT Account_ID AS AccountId, COALESCE(SUM(Total_Amount), 0) AS ExpTotal
                FROM rt_expenditure_masters
                WHERE HospitalId = @HospitalId AND Status = 'a'
                  AND Billing_Date BETWEEN @Start AND @End
                  AND (@AccountId IS NULL OR Account_ID = @AccountId)
                GROUP BY Account_ID",
                new { HospitalId = hospitalId, Start = start, End = end, AccountId = accountId })).ToDictionary(x => x.AccountId, x => x.ExpTotal);

            foreach (var row in summaries)
            {
                if (expensesByAcct.TryGetValue(row.AccountId, out var exp))
                    row.ExpenditureDeducted = exp;
            }

            var details = (await conn.QueryAsync<AccountShareReceiptLineDto>(@"
                SELECT abd.IntReceiptNo AS IntRecptNo,
                       CONCAT(COALESCE(NULLIF(rr.PrefixCode, ''), ts.ReceiptPrefix, 'FIN'), '/', YEAR(bm.Billing_Date), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo,
                       abd.Billing_Date AS BillingDate,
                       bm.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))), ''), CONCAT('Patient ', bm.PID)) AS PatientName,
                       abd.Category_Id AS DcId,
                       COALESCE(dc.DC_Name, 'Billing') AS CategoryName,
                       COALESCE(NULLIF(TRIM(sv.Service_Name), ''), bd.Notes, 'Medical Service') AS ServiceName,
                       abd.Staff_Id AS StaffId,
                       COALESCE(st.staff_name, 'Hospital') AS StaffName,
                       abd.Account_Id AS AccountId,
                       COALESCE(a.Account_Name, CONCAT('Account #', abd.Account_Id)) AS AccountName,
                       COALESCE(a.Account_type, 'HOSPITAL') AS AccountType,
                       abd.GrossAmount,
                       abd.Percentage,
                       abd.NetSplitAmount
                FROM rt_account_billing_details abd
                INNER JOIN rt_billing_master bm ON bm.HospitalId = abd.HospitalId AND bm.IntRecptNo = abd.IntReceiptNo
                LEFT JOIN rt_billing_detail bd ON bd.HospitalId = abd.HospitalId AND bd.IntRecptNo = abd.IntReceiptNo AND bd.Service_Slno = abd.Billing_Detail_Slno
                LEFT JOIN rt_receipt_register rr ON rr.HospitalId = bm.HospitalId AND rr.RR_ID = bm.RR_ID
                LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                LEFT JOIN rt_department_category dc ON dc.DC_ID = abd.Category_Id
                LEFT JOIN rt_service sv ON sv.HospitalId = abd.HospitalId AND sv.DC_ID = abd.Category_Id AND sv.Department_ID = abd.Department_Id AND sv.Service_ID = abd.Service_Id
                LEFT JOIN rt_staff st ON st.HospitalId = abd.HospitalId AND st.staff_ID = abd.Staff_Id
                LEFT JOIN rt_account a ON a.HospitalId = abd.HospitalId AND a.Account_ID = abd.Account_Id
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = bm.HospitalId AND hm.HospitalPID = bm.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                WHERE abd.HospitalId = @HospitalId
                  AND abd.Status = 'a'
                  AND bm.Status = 'a'
                  AND abd.Billing_Date BETWEEN @Start AND @End
                  AND (@AccountId IS NULL OR abd.Account_Id = @AccountId)
                  AND (@StaffId IS NULL OR @StaffId = '' OR abd.Staff_Id = @StaffId)
                  AND (@DcId IS NULL OR abd.Category_Id = @DcId)
                ORDER BY abd.IntReceiptNo DESC, abd.Billing_Detail_Slno, abd.Account_Id
                LIMIT 300",
                new { HospitalId = hospitalId, Start = start, End = end, AccountId = accountId, StaffId = staffId?.Trim(), DcId = dcId })).ToList();

            var headers = (await GetAccountWiseReportHeadersAsync(hospitalId)).ToList();
            var matchedHeader = headers.FirstOrDefault(h => h.AccountId == (accountId ?? 0))
                                ?? headers.FirstOrDefault(h => h.AccountId == 0);

            return new AccountShareReportDto
            {
                FromDate = start,
                ToDate = end,
                CustomReportHeader = matchedHeader,
                TotalRevenueBilled = summaries.Sum(s => s.GrossEarnedShare),
                TotalHospitalAccountShare = summaries.Where(s => s.AccountType.Equals("HOSPITAL", StringComparison.OrdinalIgnoreCase)).Sum(s => s.GrossEarnedShare),
                TotalDoctorAccountsShare = summaries.Where(s => s.AccountType.Equals("DOCTOR", StringComparison.OrdinalIgnoreCase)).Sum(s => s.GrossEarnedShare),
                TotalOtherAccountsShare = summaries.Where(s => !s.AccountType.Equals("HOSPITAL", StringComparison.OrdinalIgnoreCase) && !s.AccountType.Equals("DOCTOR", StringComparison.OrdinalIgnoreCase)).Sum(s => s.GrossEarnedShare),
                TotalExpenditures = summaries.Sum(s => s.ExpenditureDeducted),
                AccountSummaries = summaries,
                SplitDetails = details
            };
        }

        // =====================================================================
        // 4. CANCELLABLE POLICY, FIN YEAR, SAFE IPD RESET & MINOR MASTERS
        // =====================================================================

        public async Task<IEnumerable<CancellableReceiptPolicyDto>> GetCancellableReceiptPoliciesAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<CancellableReceiptPolicyDto>(@"
                SELECT @HospitalId AS HospitalId, dc.DC_ID AS DcId, dc.DC_Name AS DcName,
                       COALESCE(cr.IsCancellable, CASE WHEN dc.DC_ID IN (1, 2, 3) THEN 1 ELSE 0 END) AS IsCancellable,
                       COALESCE(cr.UpdatedBy, 'System') AS UpdatedBy,
                       COALESCE(cr.UpdatedAt, NOW()) AS UpdatedAt
                FROM rt_department_category dc
                LEFT JOIN rt_cancellable_receipt cr ON cr.HospitalId = @HospitalId AND cr.DC_ID = dc.DC_ID
                WHERE dc.DC_ID IN (1, 2, 3, 4, 5)
                ORDER BY dc.DC_ID", new { HospitalId = hospitalId });
        }

        public async Task<CancellableReceiptPolicyDto> SaveCancellableReceiptPolicyAsync(long hospitalId, SaveCancellableReceiptRequest request)
        {
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "receipt_cancellation",
                "Configuring Cancellable Receipt Categories requires Fintal Premium or Super Premium.");

            if (request.DcId is < 1 or > 5)
                throw new ArgumentException("Valid Billing Category (DC_ID 1..5) is required.");

            using var conn = CreateBillingConn();
            await conn.ExecuteAsync(@"
                INSERT INTO rt_cancellable_receipt (HospitalId, DC_ID, IsCancellable, UpdatedBy, UpdatedAt)
                VALUES (@HospitalId, @DcId, @IsCanc, @By, NOW())
                ON DUPLICATE KEY UPDATE IsCancellable = VALUES(IsCancellable), UpdatedBy = VALUES(UpdatedBy), UpdatedAt = NOW()",
                new { HospitalId = hospitalId, request.DcId, IsCanc = request.IsCancellable ? 1 : 0, By = request.UpdatedBy });

            return (await GetCancellableReceiptPoliciesAsync(hospitalId)).First(p => p.DcId == request.DcId);
        }

        public async Task<TenantDto> SaveFinancialYearAndAutoPrintAsync(long hospitalId, FinancialYearSettingsRequest request)
        {
            if (request.FinEndDate <= request.FinStartDate)
                throw new ArgumentException("Financial Year End Date must be after Start Date.");

            using var conn = CreateBillingConn();
            await conn.ExecuteAsync(@"
                UPDATE rt_tenant_settings
                SET FinStartDate = @Start, FinEndDate = @End,
                    AutoPrintCons = @P1, AutoPrintOpd = @P2, AutoPrintInv = @P3, AutoPrintIpd = @P4
                WHERE HospitalId = @HospitalId",
                new
                {
                    HospitalId = hospitalId,
                    Start = request.FinStartDate.Date,
                    End = request.FinEndDate.Date,
                    P1 = request.AutoPrintCons ? 1 : 0,
                    P2 = request.AutoPrintOpd ? 1 : 0,
                    P3 = request.AutoPrintInv ? 1 : 0,
                    P4 = request.AutoPrintIpd ? 1 : 0
                });

            return (await _catalogService.GetTenantSettingsAsync(hospitalId))!;
        }

        public async Task<ResetIpdPatientNoResponse> ResetIpdPatientNoAsync(long hospitalId, ResetIpdPatientNoRequest request)
        {
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "fin_year_ipd_reset",
                "Annual Building IPD Patient Number Reset requires Fintal Premium or Super Premium.");

            if (!string.Equals(request.ConfirmationText?.Trim(), "RESET IPD", StringComparison.OrdinalIgnoreCase))
                throw new ArgumentException("Type 'RESET IPD' in the confirmation box to proceed.");

            using var conn = CreateBillingConn();
            // CRITICAL LEGACY SAFETY RULE: NEVER touch ScopeId = 0 (Global IPD_Registration_No)! Only reset ScopeId > 0!
            int affected = request.BuildingId.HasValue && request.BuildingId.Value > 0
                ? await conn.ExecuteAsync(
                    "UPDATE rt_ipd_registration_no SET LastNumber = 0 WHERE HospitalId = @HospitalId AND ScopeId = @BId AND ScopeId > 0",
                    new { HospitalId = hospitalId, BId = request.BuildingId.Value })
                : await conn.ExecuteAsync(
                    "UPDATE rt_ipd_registration_no SET LastNumber = 0 WHERE HospitalId = @HospitalId AND ScopeId > 0",
                    new { HospitalId = hospitalId });

            int globalIpd = await conn.ExecuteScalarAsync<int>(
                "SELECT COALESCE(LastNumber, 0) FROM rt_ipd_registration_no WHERE HospitalId = @HospitalId AND ScopeId = 0",
                new { HospitalId = hospitalId });

            return new ResetIpdPatientNoResponse
            {
                BuildingsResetCount = affected,
                PreservedGlobalIpdRegNo = globalIpd,
                Message = $"Successfully reset annual IPD Patient Number for {affected} building scope(s). Global IPD_Registration_No (#{globalIpd}) remains intact."
            };
        }

        public async Task<IEnumerable<JobCategoryDto>> GetJobCategoriesAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<JobCategoryDto>(@"
                SELECT HospitalId, category_ID AS CategoryId, Category_Name AS CategoryName, Category_Description AS CategoryDescription
                FROM rt_job_category WHERE HospitalId = @HospitalId ORDER BY category_ID",
                new { HospitalId = hospitalId });
        }

        public async Task<JobCategoryDto> SaveJobCategoryAsync(long hospitalId, JobCategoryDto request)
        {
            if (string.IsNullOrWhiteSpace(request.CategoryName))
                throw new ArgumentException("Job Category name is required.");

            using var conn = CreateBillingConn();
            if (request.CategoryId > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_job_category SET Category_Name = @Name, Category_Description = @Desc, Update_User_ID = 'Admin', Update_Dt_Tm = NOW()
                    WHERE HospitalId = @HospitalId AND category_ID = @Id",
                    new { HospitalId = hospitalId, Id = request.CategoryId, Name = request.CategoryName.Trim(), Desc = request.CategoryDescription });
                return (await GetJobCategoriesAsync(hospitalId)).First(x => x.CategoryId == request.CategoryId);
            }

            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(category_ID), 0) + 1 FROM rt_job_category WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_job_category (HospitalId, category_ID, Category_Name, Category_Description, Create_User_ID, Create_Dt_Tm, Update_User_ID, Update_Dt_Tm)
                VALUES (@HospitalId, @Id, @Name, @Desc, 'Admin', NOW(), 'Admin', NOW())",
                new { HospitalId = hospitalId, Id = nextId, Name = request.CategoryName.Trim(), Desc = request.CategoryDescription });
            return (await GetJobCategoriesAsync(hospitalId)).First(x => x.CategoryId == nextId);
        }

        public async Task<IEnumerable<StaffQualificationDto>> GetStaffQualificationsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<StaffQualificationDto>(@"
                SELECT HospitalId, StaffQual_ID AS StaffQualId, TRIM(StaffQual_Name) AS StaffQualName, TRIM(StaffQual_Description) AS StaffQualDescription
                FROM rt_staffqualification WHERE HospitalId = @HospitalId ORDER BY StaffQual_ID",
                new { HospitalId = hospitalId });
        }

        public async Task<StaffQualificationDto> SaveStaffQualificationAsync(long hospitalId, StaffQualificationDto request)
        {
            if (string.IsNullOrWhiteSpace(request.StaffQualName))
                throw new ArgumentException("Qualification name is required.");

            using var conn = CreateBillingConn();
            if (request.StaffQualId > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_staffqualification SET StaffQual_Name = @Name, StaffQual_Description = @Desc, UpdateUser = 'Admin', UpdateDate = CURDATE(), UpdateTime = CURTIME()
                    WHERE HospitalId = @HospitalId AND StaffQual_ID = @Id",
                    new { HospitalId = hospitalId, Id = request.StaffQualId, Name = request.StaffQualName.Trim(), Desc = request.StaffQualDescription ?? "" });
                return (await GetStaffQualificationsAsync(hospitalId)).First(x => x.StaffQualId == request.StaffQualId);
            }

            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(StaffQual_ID), 0) + 1 FROM rt_staffqualification WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_staffqualification (HospitalId, StaffQual_ID, StaffQual_Name, StaffQual_Description, CreateUser, CreateDate, CreateTime, UpdateUser, UpdateDate, UpdateTime)
                VALUES (@HospitalId, @Id, @Name, @Desc, 'Admin', CURDATE(), CURTIME(), 'Admin', CURDATE(), CURTIME())",
                new { HospitalId = hospitalId, Id = nextId, Name = request.StaffQualName.Trim(), Desc = request.StaffQualDescription ?? "" });
            return (await GetStaffQualificationsAsync(hospitalId)).First(x => x.StaffQualId == nextId);
        }

        public async Task<IEnumerable<PatientOccupationDto>> GetPatientOccupationsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<PatientOccupationDto>(@"
                SELECT HospitalId, OccupationId, OccupationName, Description, Status
                FROM rt_patient_occupation WHERE HospitalId = @HospitalId ORDER BY OccupationId",
                new { HospitalId = hospitalId });
        }

        public async Task<PatientOccupationDto> SavePatientOccupationAsync(long hospitalId, PatientOccupationDto request)
        {
            if (string.IsNullOrWhiteSpace(request.OccupationName))
                throw new ArgumentException("Occupation name is required.");

            using var conn = CreateBillingConn();
            if (request.OccupationId > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_patient_occupation SET OccupationName = @Name, Description = @Desc, Status = @Status
                    WHERE HospitalId = @HospitalId AND OccupationId = @Id",
                    new { HospitalId = hospitalId, Id = request.OccupationId, Name = request.OccupationName.Trim(), Desc = request.Description, Status = request.Status == "d" ? "d" : "a" });
                return (await GetPatientOccupationsAsync(hospitalId)).First(x => x.OccupationId == request.OccupationId);
            }

            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(OccupationId), 0) + 1 FROM rt_patient_occupation WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_patient_occupation (HospitalId, OccupationId, OccupationName, Description, Status)
                VALUES (@HospitalId, @Id, @Name, @Desc, 'a')",
                new { HospitalId = hospitalId, Id = nextId, Name = request.OccupationName.Trim(), Desc = request.Description });
            return (await GetPatientOccupationsAsync(hospitalId)).First(x => x.OccupationId == nextId);
        }

        public async Task<IEnumerable<PatientBalanceDto>> GetPatientBalancesAsync(long hospitalId, string? status = null, string? search = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<PatientBalanceDto>(@"
                SELECT pb.BalanceId, pb.HospitalId, pb.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))), ''), CONCAT('Patient ', pb.PID)) AS PatientName,
                       pb.BalanceDate, pb.Amount, pb.Description AS Notes, pb.Status, pb.SettledIntRecptNo, pb.InsertUserId AS CreatedBy
                FROM rt_patient_balance pb
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = pb.HospitalId AND hm.HospitalPID = pb.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                WHERE pb.HospitalId = @HospitalId
                  AND (@Status IS NULL OR @Status = '' OR @Status = 'all' OR pb.Status = @Status)
                  AND (@Search IS NULL OR @Search = '' OR pb.PID LIKE CONCAT('%', @Search, '%') OR m.FirstName LIKE CONCAT('%', @Search, '%') OR m.LastName LIKE CONCAT('%', @Search, '%'))
                ORDER BY pb.BalanceId DESC
                LIMIT 100", new { HospitalId = hospitalId, Status = status, Search = search?.Trim() });
        }

        public async Task<PatientBalanceDto> SavePatientBalanceAsync(long hospitalId, SavePatientBalanceRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "due_collection", "Manual Patient Balance Entry requires Fintal Premium or Super Premium.");
            if (string.IsNullOrWhiteSpace(request.HospitalPID) || request.Amount <= 0)
                throw new ArgumentException("Valid Patient HospitalPID and positive Balance Amount are required.");

            using var conn = CreateBillingConn();
            var newId = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO rt_patient_balance (HospitalId, PID, BalanceDate, Amount, Description, DC_ID, Department_ID, Account_ID, Status, InsertUserId)
                VALUES (@HospitalId, @PID, CURDATE(), @Amt, @Notes, 4, 1, 1, 'n', @By);
                SELECT LAST_INSERT_ID();",
                new { HospitalId = hospitalId, PID = request.HospitalPID.Trim(), Amt = request.Amount, request.Notes, By = request.CreatedBy });

            return (await GetPatientBalancesAsync(hospitalId, "all")).First(b => b.BalanceId == newId);
        }

        public async Task<IEnumerable<StaffVisitDto>> GetStaffVisitsAsync(long hospitalId, int? ipdRegistrationNo = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<StaffVisitDto>(@"
                SELECT sv.VisitId, sv.HospitalId, sv.IPD_Registration_No AS IpdRegistrationNo,
                       im.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))), ''), CONCAT('IPD #', sv.IPD_Registration_No)) AS PatientName,
                       sv.Staff_ID AS StaffId, COALESCE(st.staff_name, sv.Staff_ID) AS StaffName,
                       sv.VisitDate, DATE_FORMAT(sv.VisitTime, '%h:%i %p') AS VisitTime,
                       sv.VisitAmount, sv.Notes, sv.CreatedBy
                FROM rt_staff_visit sv
                LEFT JOIN rt_ipd_master im ON im.HospitalId = sv.HospitalId AND im.IPD_Registration_No = sv.IPD_Registration_No
                LEFT JOIN rt_staff st ON st.HospitalId = sv.HospitalId AND st.staff_ID = sv.Staff_ID
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = im.HospitalId AND hm.HospitalPID = im.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                WHERE sv.HospitalId = @HospitalId
                  AND (@IpdNo IS NULL OR sv.IPD_Registration_No = @IpdNo)
                ORDER BY sv.VisitId DESC
                LIMIT 100", new { HospitalId = hospitalId, IpdNo = ipdRegistrationNo });
        }

        public async Task<StaffVisitDto> SaveStaffVisitAsync(long hospitalId, SaveStaffVisitRequest request)
        {
            if (request.IpdRegistrationNo <= 0 || string.IsNullOrWhiteSpace(request.StaffId))
                throw new ArgumentException("Active IPD Admission and Visiting Doctor are required.");

            using var conn = CreateBillingConn();
            var newId = await conn.ExecuteScalarAsync<long>(@"
                INSERT INTO rt_staff_visit (HospitalId, IPD_Registration_No, Staff_ID, VisitDate, VisitTime, VisitAmount, Notes, CreatedBy)
                VALUES (@HospitalId, @IpdNo, @StaffId, @VDate, CURTIME(), @Amt, @Notes, @By);
                SELECT LAST_INSERT_ID();",
                new
                {
                    HospitalId = hospitalId,
                    IpdNo = request.IpdRegistrationNo,
                    StaffId = request.StaffId.Trim(),
                    VDate = (request.VisitDate ?? DateTime.Today).Date,
                    Amt = request.VisitAmount,
                    request.Notes,
                    By = request.CreatedBy
                });

            return (await GetStaffVisitsAsync(hospitalId, request.IpdRegistrationNo)).First(v => v.VisitId == newId);
        }

        public async Task<object> AddGeoLocationAsync(AddGeoLocationRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Name))
                throw new ArgumentException("Location name is required.");

            using var conn = CreatePatientsConn();
            var level = (request.Level ?? "TALUK").Trim().ToUpperInvariant();
            switch (level)
            {
                case "STATE":
                    var stateId = await conn.ExecuteScalarAsync<int>(
                        "INSERT INTO pi_state (CountryIso, State, Status) VALUES ('IN', @Name, 'a'); SELECT LAST_INSERT_ID();",
                        new { Name = request.Name.Trim() });
                    return new StateDto { StateId = stateId, State = request.Name.Trim() };
                case "DISTRICT":
                    if (!request.ParentId.HasValue || request.ParentId.Value <= 0)
                        throw new ArgumentException("Parent StateId is required when adding a District.");
                    var distId = await conn.ExecuteScalarAsync<int>(
                        "INSERT INTO pi_district (StateId, District, Status) VALUES (@ParentId, @Name, 'a'); SELECT LAST_INSERT_ID();",
                        new { request.ParentId, Name = request.Name.Trim() });
                    return new DistrictDto { DistrictId = distId, StateId = request.ParentId.Value, District = request.Name.Trim() };
                default:
                    if (!request.ParentId.HasValue || request.ParentId.Value <= 0)
                        throw new ArgumentException("Parent DistrictId is required when adding a Taluk.");
                    var talukId = await conn.ExecuteScalarAsync<int>(
                        "INSERT INTO pi_taluk (DistrictId, TalukName, Status) VALUES (@ParentId, @Name, 'a'); SELECT LAST_INSERT_ID();",
                        new { request.ParentId, Name = request.Name.Trim() });
                    return new TalukDto { TalukId = talukId, DistrictId = request.ParentId.Value, TalukName = request.Name.Trim() };
            }
        }
    }
}
