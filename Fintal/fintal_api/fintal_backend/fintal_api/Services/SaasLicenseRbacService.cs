using Dapper;
using fintal_api.Constants;
using fintal_api.Models.DTOs;
using MySqlConnector;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace fintal_api.Services.Interfaces
{
    public interface ISaasLicenseRbacService
    {
        Task<IEnumerable<SaasPackageDto>> GetPackagesAsync();
        Task<TenantLicenseDto> GetTenantLicenseAsync(long hospitalId);
        Task<TenantLicenseDto> UpdateTenantPackageAsync(long hospitalId, UpdateTenantPackageRequest request);
        Task<IEnumerable<LicenseAuditDto>> GetLicenseAuditAsync(long hospitalId, int limit = 30);

        // Guard helpers used across all services & controllers
        Task EnsureFeatureAsync(long hospitalId, string featureKey, string? customMessage = null);
        Task EnsureQuotaAsync(long hospitalId, string quotaType, int? dcId = null);
        Task EnsureReceiptQuotaAvailableAsync(long hospitalId);
        Task<UserAccountDto?> GetOperatorAccountAsync(long hospitalId, string? operatorUsername);
        Task EnsureRolePermissionAsync(long hospitalId, string? operatorUsername, string actionLabel, params int[] requiredAnyFuncIds);

        // RBAC
        Task<IEnumerable<FunctionalityDto>> GetFunctionalitiesAsync(long hospitalId);
        Task<IEnumerable<RoleAccessDto>> GetRolesAsync(long hospitalId);
        Task<RoleAccessDto> SaveRoleAsync(long hospitalId, SaveRoleRequest request);
        Task<IEnumerable<UserAccountDto>> GetUsersAsync(long hospitalId);
        Task<UserAccountDto> SaveUserAsync(long hospitalId, SaveUserAccountRequest request);
        Task<bool> ChangePasswordAsync(long hospitalId, ChangePasswordRequest request);
        Task<LoginResponseDto> LoginAsync(long hospitalId, LoginRequest request);
    }
}

namespace fintal_api.Services
{
    using fintal_api.Services.Interfaces;

    public class SaasLicenseRbacService : ISaasLicenseRbacService
    {
        private readonly IConfiguration _configuration;

        private static readonly Dictionary<string, string> FeatureRequiredTier = new(StringComparer.OrdinalIgnoreCase)
        {
            ["core_billing"] = "STARTER",
            ["ipd_core"] = "STARTER",
            ["receipt_registries"] = "STARTER",
            ["patient_search_edit"] = "PREMIUM",
            ["ipd_ward_transfer"] = "PREMIUM",
            ["birth_death_register"] = "PREMIUM",
            ["receipt_cancellation"] = "PREMIUM",
            ["multi_user_rbac"] = "PREMIUM",
            ["due_collection"] = "PREMIUM",
            ["diagnosis_master"] = "PREMIUM",
            ["receipt_report_titles"] = "PREMIUM",
            ["per_register_titles"] = "PREMIUM",
            ["account_splitting"] = "PREMIUM",
            ["multi_account_ledger"] = "PREMIUM",
            ["fin_year_ipd_reset"] = "PREMIUM",
            ["reports_premium"] = "PREMIUM",
            ["ipd_credit_investigation"] = "SUPER_PREMIUM",
            ["expenditure_module"] = "SUPER_PREMIUM",
            ["accountwise_report_titles"] = "SUPER_PREMIUM",
            ["patient_group_tariffs"] = "SUPER_PREMIUM",
            ["insurance_tpa"] = "SUPER_PREMIUM",
            ["cheque_encashment"] = "SUPER_PREMIUM",
            ["checkin_checkout_policy"] = "SUPER_PREMIUM",
            ["reports_census_audit"] = "SUPER_PREMIUM"
        };

        public SaasLicenseRbacService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        private MySqlConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        private static Dictionary<string, bool> ParseFeatures(string? json)
        {
            if (string.IsNullOrWhiteSpace(json)) return new();
            try
            {
                return JsonSerializer.Deserialize<Dictionary<string, bool>>(json) ?? new();
            }
            catch
            {
                return new();
            }
        }

        private static List<int> ParseFunctionalityIds(string? csv)
        {
            if (string.IsNullOrWhiteSpace(csv)) return new();
            return csv.Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Select(s => int.TryParse(s.Trim(), out var id) ? id : 0)
                .Where(id => id > 0)
                .Distinct()
                .OrderBy(id => id)
                .ToList();
        }

        private static string HashPassword(string plain)
        {
            var bytes = SHA256.HashData(Encoding.UTF8.GetBytes($"FINTAL_SALT_V3::{plain}"));
            return "SHA256H:" + Convert.ToHexString(bytes);
        }

        private static bool VerifyPassword(string storedHash, string input)
        {
            if (string.IsNullOrWhiteSpace(storedHash)) return false;
            if (storedHash.StartsWith("SHA256:"))
            {
                // Seeded demo password format
                return string.Equals(storedHash.Substring(7), input, StringComparison.Ordinal);
            }
            if (storedHash.StartsWith("SHA256H:"))
            {
                return string.Equals(storedHash, HashPassword(input), StringComparison.OrdinalIgnoreCase);
            }
            return string.Equals(storedHash, input, StringComparison.Ordinal);
        }

        public async Task<IEnumerable<SaasPackageDto>> GetPackagesAsync()
        {
            using var conn = CreateBillingConn();
            var rows = await conn.QueryAsync<dynamic>(@"
                SELECT PackageCode, DisplayName, Tagline, MonthlyPriceInr,
                       MaxUsers, MaxDeptsPerCategory, MaxBuildings, MaxFloors, MaxWards,
                       DefaultReceiptQuota, AllowCustomPidFormat, AllowFollowUpFeeDiff,
                       CAST(FeaturesJson AS CHAR) AS FeaturesJson, SortOrder
                FROM rt_saas_package
                ORDER BY SortOrder");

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
            using var conn = CreateBillingConn();
            var row = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT l.HospitalId, l.PackageCode, l.LicenseStatus, l.LicenseKey,
                       l.MaxReceiptsAllowed, l.BaseReceiptOffset, l.ActivatedAt, l.ExpiresAt,
                       p.DisplayName, p.Tagline, p.MonthlyPriceInr,
                       p.MaxUsers, p.MaxDeptsPerCategory, p.MaxBuildings, p.MaxFloors, p.MaxWards,
                       p.AllowCustomPidFormat, p.AllowFollowUpFeeDiff,
                       CAST(p.FeaturesJson AS CHAR) AS FeaturesJson
                FROM rt_tenant_license l
                INNER JOIN rt_saas_package p ON p.PackageCode = l.PackageCode
                WHERE l.HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            if (row == null)
            {
                // Auto-provision Starter license for any newly created tenant
                await conn.ExecuteAsync(@"
                    INSERT IGNORE INTO rt_tenant_license (HospitalId, PackageCode, LicenseStatus, MaxReceiptsAllowed, BaseReceiptOffset)
                    VALUES (@HospitalId, 'STARTER', 'ACTIVE', 2500, 0)", new { HospitalId = hospitalId });
                return await GetTenantLicenseAsync(hospitalId);
            }

            var activeUsers = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM rt_user_accounts WHERE HospitalId = @HospitalId AND Status = 'Active'",
                new { HospitalId = hospitalId });
            var activeBuildings = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM rt_building WHERE HospitalId = @HospitalId AND Status = 'a'",
                new { HospitalId = hospitalId });
            var activeFloors = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM rt_floor WHERE HospitalId = @HospitalId AND Status = 'a'",
                new { HospitalId = hospitalId });
            var activeWards = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM rt_ward WHERE HospitalId = @HospitalId AND Status = 'a'",
                new { HospitalId = hospitalId });
            var totalBills = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM rt_billing_master WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            var deptCounts = await conn.QueryAsync<(int DcId, int Cnt)>(@"
                SELECT DC_ID AS DcId, COUNT(*) AS Cnt
                FROM rt_department
                WHERE HospitalId = @HospitalId AND Status = 'a' AND DC_ID IN (2, 3, 4, 5)
                GROUP BY DC_ID", new { HospitalId = hospitalId });

            var baseOffset = Convert.ToInt32(row.BaseReceiptOffset);
            var receiptsUsed = Math.Max(0, totalBills - baseOffset);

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
                    ReceiptsUsed = receiptsUsed,
                    MaxReceiptsAllowed = Convert.ToInt32(row.MaxReceiptsAllowed)
                }
            };
        }

        public async Task<TenantLicenseDto> UpdateTenantPackageAsync(long hospitalId, UpdateTenantPackageRequest request)
        {
            using var conn = CreateBillingConn();
            var pkgCode = (request.PackageCode ?? "STARTER").Trim().ToUpperInvariant();
            var pkg = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT PackageCode, DefaultReceiptQuota FROM rt_saas_package WHERE PackageCode = @Code",
                new { Code = pkgCode });
            if (pkg == null)
                throw new ArgumentException($"Unknown SaaS package '{pkgCode}'. Valid options: STARTER, PREMIUM, SUPER_PREMIUM.");

            var current = await GetTenantLicenseAsync(hospitalId);
            int targetQuota = request.AdditionalReceiptPack.HasValue && request.AdditionalReceiptPack.Value > 0
                ? current.Quotas.MaxReceiptsAllowed + request.AdditionalReceiptPack.Value
                : Math.Max(current.Quotas.MaxReceiptsAllowed, Convert.ToInt32(pkg.DefaultReceiptQuota));

            // If downgrading package without explicit top-up, set default quota (but never below used receipts + 50)
            if (!request.AdditionalReceiptPack.HasValue && pkgCode != current.PackageCode)
            {
                targetQuota = Math.Max(current.Quotas.ReceiptsUsed + 50, Convert.ToInt32(pkg.DefaultReceiptQuota));
            }

            var newKey = string.IsNullOrWhiteSpace(request.LicenseKey)
                ? $"FINTAL-{pkgCode[..Math.Min(4, pkgCode.Length)]}-H{hospitalId}-{targetQuota}"
                : request.LicenseKey.Trim();

            await conn.ExecuteAsync(@"
                INSERT INTO rt_tenant_license (HospitalId, PackageCode, LicenseStatus, LicenseKey, MaxReceiptsAllowed, ActivatedAt, ExpiresAt, UpdatedBy)
                VALUES (@HospitalId, @PackageCode, 'ACTIVE', @LicenseKey, @MaxReceipts, NOW(), DATE_ADD(NOW(), INTERVAL 1 YEAR), @UpdatedBy)
                ON DUPLICATE KEY UPDATE
                    PackageCode = VALUES(PackageCode),
                    LicenseStatus = 'ACTIVE',
                    LicenseKey = VALUES(LicenseKey),
                    MaxReceiptsAllowed = VALUES(MaxReceiptsAllowed),
                    ExpiresAt = DATE_ADD(NOW(), INTERVAL 1 YEAR),
                    UpdatedBy = VALUES(UpdatedBy)",
                new
                {
                    HospitalId = hospitalId,
                    PackageCode = pkgCode,
                    LicenseKey = newKey,
                    MaxReceipts = targetQuota,
                    UpdatedBy = string.IsNullOrWhiteSpace(request.ChangedBy) ? "SaaS-Admin" : request.ChangedBy
                });

            await conn.ExecuteAsync(@"
                INSERT INTO rt_license_audit (HospitalId, OldPackageCode, NewPackageCode, OldQuota, NewQuota, LicenseKeyUsed, Notes, ChangedBy)
                VALUES (@HospitalId, @OldPkg, @NewPkg, @OldQuota, @NewQuota, @Key, @Notes, @ChangedBy)",
                new
                {
                    HospitalId = hospitalId,
                    OldPkg = current.PackageCode,
                    NewPkg = pkgCode,
                    OldQuota = current.Quotas.MaxReceiptsAllowed,
                    NewQuota = targetQuota,
                    Key = newKey,
                    Notes = request.Notes ?? $"Package updated from {current.PackageCode} to {pkgCode}",
                    ChangedBy = string.IsNullOrWhiteSpace(request.ChangedBy) ? "SaaS-Admin" : request.ChangedBy
                });

            return await GetTenantLicenseAsync(hospitalId);
        }

        public async Task<IEnumerable<LicenseAuditDto>> GetLicenseAuditAsync(long hospitalId, int limit = 30)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<LicenseAuditDto>(@"
                SELECT AuditId, HospitalId, OldPackageCode, NewPackageCode, OldQuota, NewQuota,
                       LicenseKeyUsed, Notes, ChangedBy, ChangedAt
                FROM rt_license_audit
                WHERE HospitalId = @HospitalId
                ORDER BY AuditId DESC
                LIMIT @Limit", new { HospitalId = hospitalId, Limit = limit });
        }

        public async Task EnsureFeatureAsync(long hospitalId, string featureKey, string? customMessage = null)
        {
            var license = await GetTenantLicenseAsync(hospitalId);
            if (license.Features.TryGetValue(featureKey, out var enabled) && enabled)
                return;

            var reqTier = FeatureRequiredTier.TryGetValue(featureKey, out var t) ? t : "PREMIUM";
            var msg = customMessage ?? $"This feature ('{featureKey}') is not available in your active '{license.PackageDisplayName}' package. Upgrade to Fintal {reqTier.Replace('_', ' ')} to unlock it.";
            throw new PackageRestrictionException(msg, featureKey, license.PackageCode, reqTier);
        }

        public async Task EnsureQuotaAsync(long hospitalId, string quotaType, int? dcId = null)
        {
            var license = await GetTenantLicenseAsync(hospitalId);
            var q = license.Quotas;

            switch (quotaType.ToUpperInvariant())
            {
                case "USER":
                    if (q.ActiveUsers >= q.MaxUsers)
                        throw new PackageRestrictionException(
                            $"Active user limit reached ({q.ActiveUsers}/{q.MaxUsers}) for {license.PackageDisplayName}. Upgrade to Fintal Premium for up to 150 users.",
                            "MAX_USERS", license.PackageCode, "PREMIUM", "QUOTA_EXCEEDED");
                    break;
                case "BUILDING":
                    if (q.ActiveBuildings >= q.MaxBuildings)
                        throw new PackageRestrictionException(
                            $"Building limit reached ({q.ActiveBuildings}/{q.MaxBuildings}) for {license.PackageDisplayName}. Upgrade to Fintal Premium for multi-building management.",
                            "MAX_BUILDINGS", license.PackageCode, "PREMIUM", "QUOTA_EXCEEDED");
                    break;
                case "FLOOR":
                    if (q.ActiveFloors >= q.MaxFloors)
                        throw new PackageRestrictionException(
                            $"Floor limit reached ({q.ActiveFloors}/{q.MaxFloors}) for {license.PackageDisplayName}. Upgrade to Fintal Premium for multi-floor wards.",
                            "MAX_FLOORS", license.PackageCode, "PREMIUM", "QUOTA_EXCEEDED");
                    break;
                case "WARD":
                    if (q.ActiveWards >= q.MaxWards)
                        throw new PackageRestrictionException(
                            $"Ward limit reached ({q.ActiveWards}/{q.MaxWards}) for {license.PackageDisplayName}. Upgrade to Fintal Premium for multi-ward management (ICU, Special, NICU).",
                            "MAX_WARDS", license.PackageCode, "PREMIUM", "QUOTA_EXCEEDED");
                    break;
                case "DEPARTMENT":
                    if (dcId.HasValue && dcId.Value != 1) // Legacy Department.vb exempts Consultation DC_ID=1
                    {
                        var currentDepts = q.ActiveDeptsByCategory.TryGetValue(dcId.Value, out var cnt) ? cnt : 0;
                        if (currentDepts >= q.MaxDeptsPerCategory)
                            throw new PackageRestrictionException(
                                $"Department limit reached ({currentDepts}/{q.MaxDeptsPerCategory}) for this category in {license.PackageDisplayName}. Upgrade to Fintal Premium for unlimited departments.",
                                "MAX_DEPARTMENTS", license.PackageCode, "PREMIUM", "QUOTA_EXCEEDED");
                    }
                    break;
            }
        }

        public async Task EnsureReceiptQuotaAvailableAsync(long hospitalId)
        {
            var license = await GetTenantLicenseAsync(hospitalId);
            if (license.Quotas.ReceiptsRemaining <= 0)
            {
                throw new PackageRestrictionException(
                    $"Your hospital's prepaid receipt pack ({license.Quotas.MaxReceiptsAllowed:N0} receipts) has been exhausted. Extend your receipt pack or upgrade your SaaS package in Subscription & License settings.",
                    "RECEIPT_QUOTA", license.PackageCode, "PREMIUM", "RECEIPT_QUOTA_EXHAUSTED");
            }
        }

        public async Task<UserAccountDto?> GetOperatorAccountAsync(long hospitalId, string? operatorUsername)
        {
            if (string.IsNullOrWhiteSpace(operatorUsername)) return null;
            var users = await GetUsersAsync(hospitalId);
            return users.FirstOrDefault(u => u.Username.Equals(operatorUsername.Trim(), StringComparison.OrdinalIgnoreCase));
        }

        public async Task EnsureRolePermissionAsync(long hospitalId, string? operatorUsername, string actionLabel, params int[] requiredAnyFuncIds)
        {
            if (string.IsNullOrWhiteSpace(operatorUsername) || requiredAnyFuncIds == null || requiredAnyFuncIds.Length == 0)
                return;

            var user = await GetOperatorAccountAsync(hospitalId, operatorUsername);
            if (user == null) return;

            if (!user.Status.Equals("Active", StringComparison.OrdinalIgnoreCase))
            {
                throw new RolePermissionException(
                    $"User account '{user.Username}' is deactivated. Contact Hospital Administrator.",
                    user.Username, user.RoleName, requiredAnyFuncIds);
            }

            if (requiredAnyFuncIds.Any(id => user.FunctionalityIds.Contains(id)))
                return;

            var funcs = (await GetFunctionalitiesAsync(hospitalId))
                .Where(f => requiredAnyFuncIds.Contains(f.FunctionalityId))
                .Select(f => $"#{f.FunctionalityId} {f.FunctionalityName}")
                .ToList();
            var neededText = funcs.Count > 0
                ? string.Join(" or ", funcs)
                : string.Join(", ", requiredAnyFuncIds.Select(id => $"#{id}"));

            throw new RolePermissionException(
                $"Access Denied for '{user.FullName}' (Role: {user.RoleName}): You do not have permission to {actionLabel}. Required legacy permission: {neededText}.",
                user.Username,
                user.RoleName,
                requiredAnyFuncIds);
        }

        public async Task<IEnumerable<FunctionalityDto>> GetFunctionalitiesAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var rows = await conn.QueryAsync<(int Id, string Name)>(@"
                SELECT DISTINCT FunctionalityID AS Id, FunctionalityName AS Name
                FROM rt_functionality
                WHERE HospitalId = @HospitalId OR HospitalId = 1
                ORDER BY FunctionalityID", new { HospitalId = hospitalId });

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
                return new FunctionalityDto
                {
                    FunctionalityId = item.Id,
                    FunctionalityName = item.Name,
                    ModuleGroup = group
                };
            }).ToList();
        }

        public async Task<IEnumerable<RoleAccessDto>> GetRolesAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var rows = await conn.QueryAsync<dynamic>(@"
                SELECT HospitalId, Access_Code AS AccessCode, Description, FunctionalityID, IsSystemRole
                FROM rt_access_table
                WHERE HospitalId = @HospitalId
                ORDER BY Access_Code", new { HospitalId = hospitalId });

            return rows.Select(r => new RoleAccessDto
            {
                HospitalId = Convert.ToInt64(r.HospitalId),
                AccessCode = Convert.ToInt32(r.AccessCode),
                Description = (string)r.Description,
                FunctionalityIds = ParseFunctionalityIds((string?)r.FunctionalityID),
                IsSystemRole = Convert.ToInt32(r.IsSystemRole) == 1
            }).ToList();
        }

        public async Task<RoleAccessDto> SaveRoleAsync(long hospitalId, SaveRoleRequest request)
        {
            await EnsureFeatureAsync(hospitalId, "multi_user_rbac");
            if (string.IsNullOrWhiteSpace(request.Description))
                throw new ArgumentException("Role name is required.");

            using var conn = CreateBillingConn();
            var csv = string.Join(",", request.FunctionalityIds.Distinct().OrderBy(x => x));
            int accessCode;

            if (request.AccessCode.HasValue && request.AccessCode.Value >= 0)
            {
                accessCode = request.AccessCode.Value;
                var existing = await conn.QueryFirstOrDefaultAsync<dynamic>(
                    "SELECT Access_Code, Description FROM rt_access_table WHERE HospitalId = @HospitalId AND Access_Code = @Code",
                    new { HospitalId = hospitalId, Code = accessCode });
                if (existing != null)
                {
                    await conn.ExecuteAsync(@"
                        UPDATE rt_access_table SET Description = @Desc, FunctionalityID = @Funcs
                        WHERE HospitalId = @HospitalId AND Access_Code = @Code",
                        new { HospitalId = hospitalId, Code = accessCode, Desc = request.Description.Trim(), Funcs = csv });
                }
                else
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_access_table (HospitalId, Access_Code, Description, FunctionalityID, IsSystemRole)
                        VALUES (@HospitalId, @Code, @Desc, @Funcs, 0)",
                        new { HospitalId = hospitalId, Code = accessCode, Desc = request.Description.Trim(), Funcs = csv });
                }
            }
            else
            {
                accessCode = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(Access_Code), 0) + 1 FROM rt_access_table WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId });
                await conn.ExecuteAsync(@"
                    INSERT INTO rt_access_table (HospitalId, Access_Code, Description, FunctionalityID, IsSystemRole)
                    VALUES (@HospitalId, @Code, @Desc, @Funcs, 0)",
                    new { HospitalId = hospitalId, Code = accessCode, Desc = request.Description.Trim(), Funcs = csv });
            }

            return (await GetRolesAsync(hospitalId)).First(r => r.AccessCode == accessCode);
        }

        public async Task<IEnumerable<UserAccountDto>> GetUsersAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var rows = await conn.QueryAsync<dynamic>(@"
                SELECT u.HospitalId, u.UserId, u.Username, u.FullName, u.Access_Code AS AccessCode,
                       COALESCE(a.Description, 'Operator') AS RoleName,
                       u.Email, u.Phone, u.Status, u.LastLoginAt, a.FunctionalityID
                FROM rt_user_accounts u
                LEFT JOIN rt_access_table a ON a.HospitalId = u.HospitalId AND a.Access_Code = u.Access_Code
                WHERE u.HospitalId = @HospitalId
                ORDER BY u.UserId", new { HospitalId = hospitalId });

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
                LastLoginAt = r.LastLoginAt == null ? null : Convert.ToDateTime(r.LastLoginAt),
                FunctionalityIds = ParseFunctionalityIds((string?)r.FunctionalityID)
            }).ToList();
        }

        public async Task<UserAccountDto> SaveUserAsync(long hospitalId, SaveUserAccountRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.FullName))
                throw new ArgumentException("Username and Full Name are required.");

            using var conn = CreateBillingConn();
            var status = request.Status.Equals("Inactive", StringComparison.OrdinalIgnoreCase) ? "Inactive" : "Active";

            if (request.UserId.HasValue && request.UserId.Value > 0)
            {
                var currentStatus = await conn.ExecuteScalarAsync<string?>(
                    "SELECT Status FROM rt_user_accounts WHERE HospitalId = @HospitalId AND UserId = @UserId",
                    new { HospitalId = hospitalId, UserId = request.UserId.Value });

                if (status == "Active" && !string.Equals(currentStatus, "Active", StringComparison.OrdinalIgnoreCase))
                {
                    await EnsureQuotaAsync(hospitalId, "USER");
                }

                await conn.ExecuteAsync(@"
                    UPDATE rt_user_accounts SET
                        FullName = @FullName,
                        Access_Code = @AccessCode,
                        Email = @Email,
                        Phone = @Phone,
                        Status = @Status
                    WHERE HospitalId = @HospitalId AND UserId = @UserId",
                    new
                    {
                        HospitalId = hospitalId,
                        UserId = request.UserId.Value,
                        FullName = request.FullName.Trim(),
                        request.AccessCode,
                        request.Email,
                        request.Phone,
                        Status = status
                    });

                if (!string.IsNullOrWhiteSpace(request.Password))
                {
                    await conn.ExecuteAsync(
                        "UPDATE rt_user_accounts SET PasswordHash = @Hash WHERE HospitalId = @HospitalId AND UserId = @UserId",
                        new { HospitalId = hospitalId, UserId = request.UserId.Value, Hash = HashPassword(request.Password) });
                }

                return (await GetUsersAsync(hospitalId)).First(u => u.UserId == request.UserId.Value);
            }
            else
            {
                await EnsureFeatureAsync(hospitalId, "multi_user_rbac", "Creating additional staff accounts requires Fintal Premium or Super Premium.");
                if (status == "Active")
                {
                    await EnsureQuotaAsync(hospitalId, "USER");
                }

                var nextId = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(UserId), 0) + 1 FROM rt_user_accounts WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId });

                var pwdHash = HashPassword(string.IsNullOrWhiteSpace(request.Password) ? "fintal123" : request.Password);

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_user_accounts (HospitalId, UserId, Username, FullName, PasswordHash, Access_Code, Email, Phone, Status)
                    VALUES (@HospitalId, @UserId, @Username, @FullName, @PasswordHash, @AccessCode, @Email, @Phone, @Status)",
                    new
                    {
                        HospitalId = hospitalId,
                        UserId = nextId,
                        Username = request.Username.Trim().ToLowerInvariant(),
                        FullName = request.FullName.Trim(),
                        PasswordHash = pwdHash,
                        request.AccessCode,
                        request.Email,
                        request.Phone,
                        Status = status
                    });

                return (await GetUsersAsync(hospitalId)).First(u => u.UserId == nextId);
            }
        }

        public async Task<bool> ChangePasswordAsync(long hospitalId, ChangePasswordRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Username) || string.IsNullOrWhiteSpace(request.NewPassword))
                throw new ArgumentException("Username and new password are required.");

            using var conn = CreateBillingConn();
            var stored = await conn.ExecuteScalarAsync<string?>(
                "SELECT PasswordHash FROM rt_user_accounts WHERE HospitalId = @HospitalId AND Username = @Username",
                new { HospitalId = hospitalId, Username = request.Username.Trim() });

            if (stored == null || !VerifyPassword(stored, request.CurrentPassword))
                return false;

            await conn.ExecuteAsync(
                "UPDATE rt_user_accounts SET PasswordHash = @Hash WHERE HospitalId = @HospitalId AND Username = @Username",
                new { HospitalId = hospitalId, Username = request.Username.Trim(), Hash = HashPassword(request.NewPassword) });
            return true;
        }

        public async Task<LoginResponseDto> LoginAsync(long hospitalId, LoginRequest request)
        {
            using var conn = CreateBillingConn();
            var row = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT UserId, Username, PasswordHash, Status
                FROM rt_user_accounts
                WHERE HospitalId = @HospitalId AND Username = @Username",
                new { HospitalId = hospitalId, Username = request.Username.Trim() });

            if (row == null)
                return new LoginResponseDto { Success = false, Message = "Invalid username for this hospital." };

            if (!string.Equals((string)row.Status, "Active", StringComparison.OrdinalIgnoreCase))
                return new LoginResponseDto { Success = false, Message = "User account is deactivated. Contact Hospital Administrator." };

            if (!VerifyPassword((string)row.PasswordHash, request.Password))
                return new LoginResponseDto { Success = false, Message = "Incorrect password." };

            await conn.ExecuteAsync(
                "UPDATE rt_user_accounts SET LastLoginAt = NOW() WHERE HospitalId = @HospitalId AND UserId = @UserId",
                new { HospitalId = hospitalId, UserId = (int)row.UserId });

            var user = (await GetUsersAsync(hospitalId)).First(u => u.UserId == (int)row.UserId);
            var license = await GetTenantLicenseAsync(hospitalId);

            return new LoginResponseDto
            {
                Success = true,
                Message = $"Welcome back, {user.FullName}!",
                User = user,
                License = license
            };
        }
    }
}
