using Dapper;
using MySqlConnector;
using RakyaPlatform.Api.Models;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace RakyaPlatform.Api.Services
{
    /// <summary>
    /// Authoritative Owner of rakya_platform DB:
    /// Multi-Tenant Hospital Settings, SaaS Packages & Quotas, and 79-Functionality Legacy RBAC.
    /// Mirrors platform mutations cleanly into fintal_billing during Strangler-Fig coexistence.
    /// </summary>
    public class PlatformDomainService
    {
        private readonly string _platformConn;
        private readonly string _billingMetricsConn;

        public PlatformDomainService(IConfiguration cfg)
        {
            _platformConn = cfg.GetConnectionString("PlatformDb")!;
            _billingMetricsConn = cfg.GetConnectionString("BillingMetricsDb")!;
        }

        private MySqlConnection OpenPlatform() => new(_platformConn);
        private MySqlConnection OpenBillingMetrics() => new(_billingMetricsConn);

        private static Dictionary<string, bool> ParseFeatures(string? json)
        {
            if (string.IsNullOrWhiteSpace(json)) return new();
            try { return JsonSerializer.Deserialize<Dictionary<string, bool>>(json) ?? new(); }
            catch { return new(); }
        }

        private static List<int> ParseIds(string? csv) =>
            string.IsNullOrWhiteSpace(csv)
                ? new()
                : csv.Split(',', StringSplitOptions.RemoveEmptyEntries)
                     .Select(s => int.TryParse(s.Trim(), out var id) ? id : 0)
                     .Where(id => id > 0).Distinct().OrderBy(id => id).ToList();

        private static string HashPassword(string plain) =>
            "SHA256H:" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"FINTAL_SALT_V3::{plain}")));

        private static bool VerifyPassword(string stored, string input)
        {
            if (string.IsNullOrWhiteSpace(stored)) return false;
            if (stored.StartsWith("SHA256:")) return string.Equals(stored[7..], input, StringComparison.Ordinal);
            if (stored.StartsWith("SHA256H:")) return string.Equals(stored, HashPassword(input), StringComparison.OrdinalIgnoreCase);
            return string.Equals(stored, input, StringComparison.Ordinal);
        }

        private const string TenantSelectSql = @"
            SELECT t.HospitalId, t.HospitalCode, t.HospitalDisplayName, t.Tagline, t.AddressLine, t.City,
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
                   COALESCE(t.AbdmDeskUrl, 'http://localhost:5000/abdm') AS AbdmDeskUrl
            FROM rt_tenant_settings t
            LEFT JOIN rt_tenant_license l ON l.HospitalId = t.HospitalId
            LEFT JOIN rt_saas_package p ON p.PackageCode = l.PackageCode";

        public async Task<IEnumerable<TenantDto>> GetTenantsAsync()
        {
            using var conn = OpenPlatform();
            return await conn.QueryAsync<TenantDto>($"{TenantSelectSql} ORDER BY t.HospitalId");
        }

        public async Task<TenantDto?> GetTenantAsync(long hospitalId)
        {
            using var conn = OpenPlatform();
            return await conn.QueryFirstOrDefaultAsync<TenantDto>($"{TenantSelectSql} WHERE t.HospitalId = @HospitalId", new { HospitalId = hospitalId });
        }

        public async Task<TenantDto> UpdateTenantAsync(long hospitalId, TenantDto request)
        {
            request.HospitalId = hospitalId;
            const string sql = @"
                UPDATE rt_tenant_settings SET
                    HospitalDisplayName = @HospitalDisplayName, Tagline = @Tagline, AddressLine = @AddressLine,
                    City = @City, StateName = @StateName, PinCode = @PinCode, Phone = @Phone, Email = @Email,
                    GstNumber = @GstNumber, ClinicalRegNumber = @ClinicalRegNumber,
                    UpiMerchantVpa = @UpiMerchantVpa, UpiMerchantName = @UpiMerchantName, ReceiptPrefix = @ReceiptPrefix,
                    ConsultationChargesPolicy = COALESCE(NULLIF(@ConsultationChargesPolicy, ''), 'SpecificDoctor'),
                    DefaultStateId = @DefaultStateId, DefaultDistrictId = @DefaultDistrictId, DefaultTalukId = @DefaultTalukId,
                    ThemePrimaryColor = @ThemePrimaryColor, ReportTitle = COALESCE(@ReportTitle, ReportTitle),
                    ConsultationReceiptTitle = COALESCE(NULLIF(@ConsultationReceiptTitle, ''), ConsultationReceiptTitle),
                    OpdReceiptTitle = COALESCE(NULLIF(@OpdReceiptTitle, ''), OpdReceiptTitle),
                    InvestigationReceiptTitle = COALESCE(NULLIF(@InvestigationReceiptTitle, ''), InvestigationReceiptTitle),
                    IpdReceiptTitle = COALESCE(NULLIF(@IpdReceiptTitle, ''), IpdReceiptTitle),
                    AutoPrintReceipt = @AutoPrintReceipt, AutoPrintCons = @AutoPrintCons, AutoPrintOpd = @AutoPrintOpd,
                    AutoPrintInv = @AutoPrintInv, AutoPrintIpd = @AutoPrintIpd,
                    FinStartDate = CASE WHEN YEAR(@FinStartDate) > 2000 THEN @FinStartDate ELSE FinStartDate END,
                    FinEndDate = CASE WHEN YEAR(@FinEndDate) > 2000 THEN @FinEndDate ELSE FinEndDate END,
                    CheckInHour = @CheckInHour, CheckOutHour = @CheckOutHour, EnableCheckInCheckOut = @EnableCheckInCheckOut,
                    HfrFacilityId = COALESCE(@HfrFacilityId, HfrFacilityId), AbdmEnabled = @AbdmEnabled,
                    AbdmBridgeId = COALESCE(NULLIF(@AbdmBridgeId, ''), AbdmBridgeId),
                    AbdmDeskUrl = COALESCE(NULLIF(@AbdmDeskUrl, ''), AbdmDeskUrl)
                WHERE HospitalId = @HospitalId";

            using (var pConn = OpenPlatform()) await pConn.ExecuteAsync(sql, request);
            using (var bConn = OpenBillingMetrics()) await bConn.ExecuteAsync(sql, request);
            return (await GetTenantAsync(hospitalId)) ?? request;
        }

        public async Task<IEnumerable<SaasPackageDto>> GetPackagesAsync()
        {
            using var conn = OpenPlatform();
            var rows = await conn.QueryAsync<dynamic>(@"
                SELECT PackageCode, DisplayName, Tagline, MonthlyPriceInr,
                       MaxUsers, MaxDeptsPerCategory, MaxBuildings, MaxFloors, MaxWards,
                       DefaultReceiptQuota, AllowCustomPidFormat, AllowFollowUpFeeDiff,
                       CAST(FeaturesJson AS CHAR) AS FeaturesJson, SortOrder
                FROM rt_saas_package ORDER BY SortOrder");

            return rows.Select(r => new SaasPackageDto
            {
                PackageCode = (string)r.PackageCode,
                DisplayName = (string)r.DisplayName,
                Tagline = (string)r.Tagline,
                MonthlyPriceInr = Convert.ToDecimal(r.MonthlyPriceInr),
                MaxUsers = Convert.ToInt32(r.MaxUsers),
                MaxDeptsPerCategory = Convert.ToInt32(r.MaxDeptsPerCategory),
                MaxBuildings = Convert.ToInt32(r.MaxBuildings),
                MaxFloors = Convert.ToInt32(r.MaxFloors),
                MaxWards = Convert.ToInt32(r.MaxWards),
                DefaultReceiptQuota = Convert.ToInt32(r.DefaultReceiptQuota),
                AllowCustomPidFormat = Convert.ToInt32(r.AllowCustomPidFormat) == 1,
                AllowFollowUpFeeDiff = Convert.ToInt32(r.AllowFollowUpFeeDiff) == 1,
                Features = ParseFeatures((string?)r.FeaturesJson),
                SortOrder = Convert.ToInt32(r.SortOrder)
            }).ToList();
        }

        public async Task<TenantLicenseDto> GetTenantLicenseAsync(long hospitalId)
        {
            using var pConn = OpenPlatform();
            var row = await pConn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT l.HospitalId, l.PackageCode, l.LicenseStatus, l.LicenseKey,
                       l.MaxReceiptsAllowed, l.BaseReceiptOffset, l.ActivatedAt, l.ExpiresAt,
                       p.DisplayName, p.Tagline, p.MonthlyPriceInr,
                       p.MaxUsers, p.MaxDeptsPerCategory, p.MaxBuildings, p.MaxFloors, p.MaxWards,
                       p.AllowCustomPidFormat, p.AllowFollowUpFeeDiff,
                       CAST(p.FeaturesJson AS CHAR) AS FeaturesJson
                FROM rt_tenant_license l
                INNER JOIN rt_saas_package p ON p.PackageCode = l.PackageCode
                WHERE l.HospitalId = @HospitalId", new { HospitalId = hospitalId });

            if (row == null)
            {
                await pConn.ExecuteAsync("INSERT IGNORE INTO rt_tenant_license (HospitalId, PackageCode, LicenseStatus, MaxReceiptsAllowed, BaseReceiptOffset) VALUES (@HospitalId, 'STARTER', 'ACTIVE', 2500, 0)", new { HospitalId = hospitalId });
                return await GetTenantLicenseAsync(hospitalId);
            }

            var activeUsers = await pConn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM rt_user_accounts WHERE HospitalId = @HospitalId AND Status = 'Active'", new { HospitalId = hospitalId });

            using var bConn = OpenBillingMetrics();
            var activeBuildings = await bConn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM rt_building WHERE HospitalId = @HospitalId AND Status = 'a'", new { HospitalId = hospitalId });
            var activeFloors = await bConn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM rt_floor WHERE HospitalId = @HospitalId AND Status = 'a'", new { HospitalId = hospitalId });
            var activeWards = await bConn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM rt_ward WHERE HospitalId = @HospitalId AND Status = 'a'", new { HospitalId = hospitalId });
            var totalBills = await bConn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM rt_billing_master WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            var deptCounts = await bConn.QueryAsync<(int DcId, int Cnt)>(@"
                SELECT DC_ID AS DcId, COUNT(*) AS Cnt FROM rt_department
                WHERE HospitalId = @HospitalId AND Status = 'a' AND DC_ID IN (2, 3, 4, 5) GROUP BY DC_ID", new { HospitalId = hospitalId });

            return new TenantLicenseDto
            {
                HospitalId = hospitalId,
                PackageCode = (string)row.PackageCode,
                PackageDisplayName = (string)row.DisplayName,
                PackageTagline = (string)row.Tagline,
                MonthlyPriceInr = Convert.ToDecimal(row.MonthlyPriceInr),
                LicenseStatus = (string)row.LicenseStatus,
                LicenseKey = (string?)row.LicenseKey,
                ActivatedAt = Convert.ToDateTime(row.ActivatedAt),
                ExpiresAt = Convert.ToDateTime(row.ExpiresAt),
                AllowCustomPidFormat = Convert.ToInt32(row.AllowCustomPidFormat) == 1,
                AllowFollowUpFeeDiff = Convert.ToInt32(row.AllowFollowUpFeeDiff) == 1,
                Features = ParseFeatures((string?)row.FeaturesJson),
                Quotas = new QuotaUsageDto
                {
                    ActiveUsers = activeUsers,
                    MaxUsers = Convert.ToInt32(row.MaxUsers),
                    ActiveBuildings = activeBuildings,
                    MaxBuildings = Convert.ToInt32(row.MaxBuildings),
                    ActiveFloors = activeFloors,
                    MaxFloors = Convert.ToInt32(row.MaxFloors),
                    ActiveWards = activeWards,
                    MaxWards = Convert.ToInt32(row.MaxWards),
                    MaxDeptsPerCategory = Convert.ToInt32(row.MaxDeptsPerCategory),
                    ActiveDeptsByCategory = deptCounts.ToDictionary(x => x.DcId, x => x.Cnt),
                    ReceiptsUsed = Math.Max(0, totalBills - Convert.ToInt32(row.BaseReceiptOffset)),
                    MaxReceiptsAllowed = Convert.ToInt32(row.MaxReceiptsAllowed)
                }
            };
        }

        public async Task<TenantLicenseDto> UpdateTenantPackageAsync(long hospitalId, UpdateTenantPackageRequest req)
        {
            using var pConn = OpenPlatform();
            var pkgCode = (req.PackageCode ?? "STARTER").Trim().ToUpperInvariant();
            var pkg = await pConn.QueryFirstOrDefaultAsync<dynamic>("SELECT PackageCode, DefaultReceiptQuota FROM rt_saas_package WHERE PackageCode = @Code", new { Code = pkgCode })
                ?? throw new ArgumentException($"Unknown SaaS package '{pkgCode}'.");

            var current = await GetTenantLicenseAsync(hospitalId);
            int targetQuota = req.AdditionalReceiptPack is > 0
                ? current.Quotas.MaxReceiptsAllowed + req.AdditionalReceiptPack.Value
                : pkgCode != current.PackageCode
                    ? Math.Max(current.Quotas.ReceiptsUsed + 50, Convert.ToInt32(pkg.DefaultReceiptQuota))
                    : Math.Max(current.Quotas.MaxReceiptsAllowed, Convert.ToInt32(pkg.DefaultReceiptQuota));

            var newKey = string.IsNullOrWhiteSpace(req.LicenseKey) ? $"FINTAL-{pkgCode[..Math.Min(4, pkgCode.Length)]}-H{hospitalId}-{targetQuota}" : req.LicenseKey.Trim();
            var updBy = string.IsNullOrWhiteSpace(req.ChangedBy) ? "SaaS-Admin" : req.ChangedBy;
            var notes = req.Notes ?? $"Package updated from {current.PackageCode} to {pkgCode}";

            const string upsertSql = @"
                INSERT INTO rt_tenant_license (HospitalId, PackageCode, LicenseStatus, LicenseKey, MaxReceiptsAllowed, ActivatedAt, ExpiresAt, UpdatedBy)
                VALUES (@HospitalId, @PackageCode, 'ACTIVE', @LicenseKey, @MaxReceipts, NOW(), DATE_ADD(NOW(), INTERVAL 1 YEAR), @UpdatedBy)
                ON DUPLICATE KEY UPDATE PackageCode=VALUES(PackageCode), LicenseStatus='ACTIVE', LicenseKey=VALUES(LicenseKey), MaxReceiptsAllowed=VALUES(MaxReceiptsAllowed), ExpiresAt=DATE_ADD(NOW(), INTERVAL 1 YEAR), UpdatedBy=VALUES(UpdatedBy)";
            const string auditSql = @"
                INSERT INTO rt_license_audit (HospitalId, OldPackageCode, NewPackageCode, OldQuota, NewQuota, LicenseKeyUsed, Notes, ChangedBy)
                VALUES (@HospitalId, @OldPkg, @NewPkg, @OldQuota, @NewQuota, @Key, @Notes, @ChangedBy)";

            var upsertParams = new { HospitalId = hospitalId, PackageCode = pkgCode, LicenseKey = newKey, MaxReceipts = targetQuota, UpdatedBy = updBy };
            var auditParams = new { HospitalId = hospitalId, OldPkg = current.PackageCode, NewPkg = pkgCode, OldQuota = current.Quotas.MaxReceiptsAllowed, NewQuota = targetQuota, Key = newKey, Notes = notes, ChangedBy = updBy };

            await pConn.ExecuteAsync(upsertSql, upsertParams);
            await pConn.ExecuteAsync(auditSql, auditParams);
            using (var bConn = OpenBillingMetrics())
            {
                await bConn.ExecuteAsync(upsertSql, upsertParams);
                await bConn.ExecuteAsync(auditSql, auditParams);
            }
            return await GetTenantLicenseAsync(hospitalId);
        }

        public async Task<IEnumerable<LicenseAuditDto>> GetLicenseAuditAsync(long hospitalId, int limit = 30)
        {
            using var conn = OpenPlatform();
            return await conn.QueryAsync<LicenseAuditDto>(@"
                SELECT AuditId, HospitalId, OldPackageCode, NewPackageCode, OldQuota, NewQuota, LicenseKeyUsed, Notes, ChangedBy, ChangedAt
                FROM rt_license_audit WHERE HospitalId = @HospitalId ORDER BY AuditId DESC LIMIT @Limit",
                new { HospitalId = hospitalId, Limit = limit });
        }

        public async Task<IEnumerable<FunctionalityDto>> GetFunctionalitiesAsync(long hospitalId)
        {
            using var conn = OpenPlatform();
            var rows = await conn.QueryAsync<(int Id, string Name)>(@"
                SELECT DISTINCT FunctionalityID AS Id, FunctionalityName AS Name
                FROM rt_functionality WHERE HospitalId = @HospitalId OR HospitalId = 1 ORDER BY FunctionalityID", new { HospitalId = hospitalId });

            return rows.GroupBy(r => r.Id).Select(g =>
            {
                var item = g.First();
                var group = item.Id switch
                {
                    >= 1 and <= 5 or 51 or 54 => "IPD & Vital Registers",
                    >= 6 and <= 10 or 55 or 56 or 79 => "Billing & Dues",
                    >= 11 and <= 23 or >= 57 and <= 67 or 70 or 71 or 72 or 73 or 74 or 75 => "Masters, Users & Settings",
                    52 => "Expenditure",
                    _ => "Reports & Analytics"
                };
                return new FunctionalityDto { FunctionalityId = item.Id, FunctionalityName = item.Name, ModuleGroup = group };
            }).ToList();
        }

        public async Task<IEnumerable<RoleAccessDto>> GetRolesAsync(long hospitalId)
        {
            using var conn = OpenPlatform();
            var rows = await conn.QueryAsync<dynamic>(@"
                SELECT HospitalId, Access_Code AS AccessCode, Description, FunctionalityID, IsSystemRole
                FROM rt_access_table WHERE HospitalId = @HospitalId ORDER BY Access_Code", new { HospitalId = hospitalId });
            return rows.Select(r => new RoleAccessDto
            {
                HospitalId = Convert.ToInt64(r.HospitalId),
                AccessCode = Convert.ToInt32(r.AccessCode),
                Description = (string)r.Description,
                FunctionalityIds = ParseIds((string?)r.FunctionalityID),
                IsSystemRole = Convert.ToInt32(r.IsSystemRole) == 1
            }).ToList();
        }

        public async Task<RoleAccessDto> SaveRoleAsync(long hospitalId, SaveRoleRequest req)
        {
            var lic = await GetTenantLicenseAsync(hospitalId);
            if (!lic.Features.TryGetValue("multi_user_rbac", out var on) || !on)
                throw new PackageRestrictionException("Multi-user RBAC requires Fintal Premium.", "multi_user_rbac", lic.PackageCode, "PREMIUM");
            if (string.IsNullOrWhiteSpace(req.Description)) throw new ArgumentException("Role name is required.");

            using var pConn = OpenPlatform();
            var csv = string.Join(",", req.FunctionalityIds.Distinct().OrderBy(x => x));
            int code = req.AccessCode is >= 0
                ? req.AccessCode.Value
                : await pConn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(Access_Code), 0) + 1 FROM rt_access_table WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });

            const string sql = @"
                INSERT INTO rt_access_table (HospitalId, Access_Code, Description, FunctionalityID, IsSystemRole)
                VALUES (@HospitalId, @Code, @Desc, @Funcs, 0)
                ON DUPLICATE KEY UPDATE Description = VALUES(Description), FunctionalityID = VALUES(FunctionalityID)";
            var prms = new { HospitalId = hospitalId, Code = code, Desc = req.Description.Trim(), Funcs = csv };
            await pConn.ExecuteAsync(sql, prms);
            using (var bConn = OpenBillingMetrics()) await bConn.ExecuteAsync(sql, prms);
            return (await GetRolesAsync(hospitalId)).First(r => r.AccessCode == code);
        }

        public async Task<IEnumerable<UserAccountDto>> GetUsersAsync(long hospitalId)
        {
            using var conn = OpenPlatform();
            var rows = await conn.QueryAsync<dynamic>(@"
                SELECT u.HospitalId, u.UserId, u.Username, u.FullName, u.Access_Code AS AccessCode,
                       COALESCE(a.Description, 'Operator') AS RoleName, u.Email, u.Phone, u.Status, u.LastLoginAt, a.FunctionalityID
                FROM rt_user_accounts u
                LEFT JOIN rt_access_table a ON a.HospitalId = u.HospitalId AND a.Access_Code = u.Access_Code
                WHERE u.HospitalId = @HospitalId ORDER BY u.UserId", new { HospitalId = hospitalId });

            return rows.Select(r => new UserAccountDto
            {
                HospitalId = Convert.ToInt64(r.HospitalId),
                UserId = Convert.ToInt32(r.UserId),
                Username = (string)r.Username,
                FullName = (string)r.FullName,
                AccessCode = Convert.ToInt32(r.AccessCode),
                RoleName = (string)r.RoleName,
                Email = (string?)r.Email,
                Phone = (string?)r.Phone,
                Status = (string)r.Status,
                LastLoginAt = r.LastLoginAt is DBNull or null ? null : Convert.ToDateTime(r.LastLoginAt),
                FunctionalityIds = ParseIds((string?)r.FunctionalityID)
            }).ToList();
        }

        public async Task<UserAccountDto> SaveUserAsync(long hospitalId, SaveUserAccountRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.Username) || string.IsNullOrWhiteSpace(req.FullName))
                throw new ArgumentException("Username and Full Name are required.");

            using var pConn = OpenPlatform();
            int uid;
            if (req.UserId is > 0)
            {
                uid = req.UserId.Value;
                var pwdHash = string.IsNullOrWhiteSpace(req.Password) ? null : HashPassword(req.Password);
                const string sql = @"
                    UPDATE rt_user_accounts SET FullName=@FullName, Access_Code=@AccessCode, Email=@Email, Phone=@Phone, Status=@Status,
                        PasswordHash = COALESCE(@PasswordHash, PasswordHash)
                    WHERE HospitalId=@HospitalId AND UserId=@UserId";
                var prms = new { HospitalId = hospitalId, UserId = uid, req.FullName, req.AccessCode, req.Email, req.Phone, req.Status, PasswordHash = pwdHash };
                await pConn.ExecuteAsync(sql, prms);
                using (var bConn = OpenBillingMetrics()) await bConn.ExecuteAsync(sql, prms);
            }
            else
            {
                var lic = await GetTenantLicenseAsync(hospitalId);
                if (lic.Quotas.ActiveUsers >= lic.Quotas.MaxUsers)
                    throw new PackageRestrictionException($"Active user limit reached ({lic.Quotas.ActiveUsers}/{lic.Quotas.MaxUsers}).", "MAX_USERS", lic.PackageCode, "PREMIUM", "QUOTA_EXCEEDED");

                uid = await pConn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(UserId), 0) + 1 FROM rt_user_accounts WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
                var pwdHash = HashPassword(string.IsNullOrWhiteSpace(req.Password) ? "fintal123" : req.Password);
                const string sql = @"
                    INSERT INTO rt_user_accounts (HospitalId, UserId, Username, FullName, PasswordHash, Access_Code, Email, Phone, Status)
                    VALUES (@HospitalId, @UserId, @Username, @FullName, @PasswordHash, @AccessCode, @Email, @Phone, @Status)";
                var prms = new { HospitalId = hospitalId, UserId = uid, Username = req.Username.Trim(), FullName = req.FullName.Trim(), PasswordHash = pwdHash, req.AccessCode, req.Email, req.Phone, Status = string.IsNullOrWhiteSpace(req.Status) ? "Active" : req.Status };
                await pConn.ExecuteAsync(sql, prms);
                using (var bConn = OpenBillingMetrics()) await bConn.ExecuteAsync(sql, prms);
            }
            return (await GetUsersAsync(hospitalId)).First(u => u.UserId == uid);
        }

        public async Task<bool> ChangePasswordAsync(long hospitalId, ChangePasswordRequest req)
        {
            using var pConn = OpenPlatform();
            var stored = await pConn.ExecuteScalarAsync<string?>("SELECT PasswordHash FROM rt_user_accounts WHERE HospitalId=@HospitalId AND Username=@Username", new { HospitalId = hospitalId, req.Username });
            if (stored == null || !VerifyPassword(stored, req.CurrentPassword)) return false;
            var newHash = HashPassword(req.NewPassword);
            const string sql = "UPDATE rt_user_accounts SET PasswordHash=@Hash WHERE HospitalId=@HospitalId AND Username=@Username";
            await pConn.ExecuteAsync(sql, new { Hash = newHash, HospitalId = hospitalId, req.Username });
            using (var bConn = OpenBillingMetrics()) await bConn.ExecuteAsync(sql, new { Hash = newHash, HospitalId = hospitalId, req.Username });
            return true;
        }

        public async Task<LoginResponseDto> LoginAsync(long hospitalId, LoginRequest req)
        {
            using var conn = OpenPlatform();
            var stored = await conn.ExecuteScalarAsync<string?>("SELECT PasswordHash FROM rt_user_accounts WHERE HospitalId=@HospitalId AND Username=@Username AND Status='Active'", new { HospitalId = hospitalId, req.Username });
            if (stored == null || !VerifyPassword(stored, req.Password))
                return new LoginResponseDto { Success = false, Message = "Invalid username or password." };

            await conn.ExecuteAsync("UPDATE rt_user_accounts SET LastLoginAt=NOW() WHERE HospitalId=@HospitalId AND Username=@Username", new { HospitalId = hospitalId, req.Username });
            var user = (await GetUsersAsync(hospitalId)).First(u => u.Username.Equals(req.Username, StringComparison.OrdinalIgnoreCase));
            return new LoginResponseDto { Success = true, Message = "Authenticated via rakya-platform-svc", User = user, License = await GetTenantLicenseAsync(hospitalId) };
        }

        public async Task EnsureRolePermissionAsync(long hospitalId, string? operatorUsername, string actionLabel, params int[] requiredAnyFuncIds)
        {
            if (string.IsNullOrWhiteSpace(operatorUsername) || requiredAnyFuncIds.Length == 0) return;
            var user = (await GetUsersAsync(hospitalId)).FirstOrDefault(u => u.Username.Equals(operatorUsername.Trim(), StringComparison.OrdinalIgnoreCase));
            if (user == null) return;
            if (!user.Status.Equals("Active", StringComparison.OrdinalIgnoreCase))
                throw new RolePermissionException($"User '{user.Username}' is deactivated.", user.Username, user.RoleName, requiredAnyFuncIds);
            if (requiredAnyFuncIds.Any(id => user.FunctionalityIds.Contains(id))) return;
            throw new RolePermissionException($"Access Denied for '{user.FullName}' (Role: {user.RoleName}): cannot {actionLabel}.", user.Username, user.RoleName, requiredAnyFuncIds);
        }
    }
}
