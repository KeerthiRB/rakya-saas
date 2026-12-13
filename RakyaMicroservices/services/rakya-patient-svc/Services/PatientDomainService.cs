using Dapper;
using MySqlConnector;
using RakyaPatient.Api.Models;
using System.Data;
using System.Text.Json;

namespace RakyaPatient.Api.Services
{
    public class PatientDomainService
    {
        private readonly string _patientsConn;
        private readonly string _platformConn;
        private readonly string _billingConn;

        public PatientDomainService(IConfiguration cfg)
        {
            _patientsConn = cfg.GetConnectionString("PatientsDb")!;
            _platformConn = cfg.GetConnectionString("PlatformDb")!;
            _billingConn = cfg.GetConnectionString("BillingDb")!;
        }

        private MySqlConnection OpenPatients() => new(_patientsConn);
        private MySqlConnection OpenPlatform() => new(_platformConn);
        private MySqlConnection OpenBilling() => new(_billingConn);

        public async Task EnsureRolePermissionAsync(long hospitalId, string? operatorUser, string actionLabel, params int[] reqIds)
        {
            if (string.IsNullOrWhiteSpace(operatorUser) || reqIds.Length == 0) return;
            using var conn = OpenPlatform();
            var row = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT u.Username, u.FullName, u.Status, COALESCE(a.Description, 'Operator') AS RoleName, a.FunctionalityID
                FROM rt_user_accounts u
                LEFT JOIN rt_access_table a ON a.HospitalId = u.HospitalId AND a.Access_Code = u.Access_Code
                WHERE u.HospitalId = @HospitalId AND LOWER(u.Username) = LOWER(@User) LIMIT 1",
                new { HospitalId = hospitalId, User = operatorUser.Trim() });
            if (row == null) return;
            var ids = ((string?)row.FunctionalityID ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Select(s => int.TryParse(s.Trim(), out var id) ? id : 0).Where(id => id > 0).ToHashSet();
            if (!reqIds.Any(ids.Contains))
                throw new RolePermissionException($"Access Denied for '{(string)row.FullName}' (Role: {(string)row.RoleName}): cannot {actionLabel}.", (string)row.Username, (string)row.RoleName, reqIds);
        }

        public async Task EnsureFeatureAsync(long hospitalId, string featureKey, string customMsg)
        {
            using var conn = OpenPlatform();
            var row = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT l.PackageCode, CAST(p.FeaturesJson AS CHAR) AS FeaturesJson
                FROM rt_tenant_license l INNER JOIN rt_saas_package p ON p.PackageCode = l.PackageCode
                WHERE l.HospitalId = @HospitalId", new { HospitalId = hospitalId });
            if (row == null) return;
            var dict = JsonSerializer.Deserialize<Dictionary<string, bool>>((string?)row.FeaturesJson ?? "{}") ?? new();
            if (!dict.TryGetValue(featureKey, out var enabled) || !enabled)
                throw new PackageRestrictionException(customMsg, featureKey, (string)row.PackageCode, "PREMIUM");
        }

        // --- Geo Masters (patients_info) ---
        public async Task<IEnumerable<StateDto>> GetStatesAsync()
        {
            using var conn = OpenPatients();
            return await conn.QueryAsync<StateDto>("SELECT StateId, State FROM pi_state WHERE Status = 'a' AND State <> '/none' ORDER BY CASE WHEN StateId = 11 THEN 0 ELSE 1 END, State");
        }

        public async Task<IEnumerable<DistrictDto>> GetDistrictsAsync(int stateId)
        {
            using var conn = OpenPatients();
            return await conn.QueryAsync<DistrictDto>("SELECT DistrictId, StateId, District FROM pi_district WHERE StateId = @StateId AND Status = 'a' AND District <> '/none' ORDER BY District", new { StateId = stateId });
        }

        public async Task<IEnumerable<TalukDto>> GetTaluksAsync(int districtId)
        {
            using var conn = OpenPatients();
            var list = (await conn.QueryAsync<TalukDto>("SELECT TalukId, DistrictId, TalukName FROM pi_taluk WHERE DistrictId = @DistrictId AND Status = 'a' AND TalukName <> '/none' ORDER BY TalukName", new { DistrictId = districtId })).ToList();
            return list.Count > 0 ? list : await conn.QueryAsync<TalukDto>("SELECT TalukId, DistrictId, TalukName FROM pi_taluk WHERE Status = 'a' ORDER BY TalukName LIMIT 20");
        }

        // --- Master Patient Index (patients_info + rt_patient_registration_ext) ---
        public async Task<IEnumerable<PatientDetailDto>> SearchPatientsAsync(long hospitalId, string? query, int limit = 25)
        {
            using var conn = OpenPatients();
            var trimmed = query?.Trim() ?? string.Empty;
            var whereExtra = string.IsNullOrEmpty(trimmed)
                ? ""
                : @"AND (
                      hm.HospitalPID LIKE CONCAT(@Query, '%')
                      OR m.FirstName LIKE CONCAT(@Query, '%')
                      OR m.LastName LIKE CONCAT(@Query, '%')
                      OR CONCAT(m.FirstName, ' ', m.LastName) LIKE CONCAT('%', @Query, '%')
                      OR ext.AbhaNumber LIKE CONCAT(@Query, '%')
                      OR ext.AbhaAddress LIKE CONCAT(@Query, '%')
                      OR ext.EmergencyContact LIKE CONCAT(@Query, '%')
                      OR EXISTS (SELECT 1 FROM patients_info.pi_contactnumber pc2 WHERE pc2.PatientGuid = hm.PatientGuid AND pc2.NumberDigits LIKE CONCAT(@Query, '%'))
                  )";

            var sql = $@"
                SELECT hm.HospitalId, hm.HospitalPID, BIN_TO_UUID(hm.PatientGuid, 1) AS PatientId,
                       COALESCE(ext.TitlePrefix, CASE WHEN m.SexAtBirth = 1 THEN 'Mrs.' ELSE 'Mr.' END) AS TitlePrefix,
                       COALESCE(m.FirstName, '') AS FirstName, COALESCE(m.LastName, '') AS LastName, m.DOB,
                       COALESCE(ext.AgeYears, m.AgeYears) AS AgeYears, COALESCE(ext.AgeMonths, 0) AS AgeMonths,
                       COALESCE(ext.AgeDays, 0) AS AgeDays, COALESCE(ext.AgeHours, 0) AS AgeHours, m.SexAtBirth,
                       COALESCE((SELECT NumberRaw FROM patients_info.pi_contactnumber pc WHERE pc.PatientGuid = hm.PatientGuid LIMIT 1), ext.EmergencyContact) AS MobileNo,
                       ext.EmergencyContact AS AlternatePhone, m.Email,
                       (SELECT AddressLine1 FROM patients_info.pi_address pa WHERE pa.PatientGuid = hm.PatientGuid LIMIT 1) AS AddressLine1,
                       (SELECT City FROM patients_info.pi_address pa WHERE pa.PatientGuid = hm.PatientGuid LIMIT 1) AS City,
                       ext.AbhaNumber, ext.AbhaAddress, COALESCE(ext.AbhaVerificationStatus, 'NONE') AS AbhaVerificationStatus, ext.AbhaLinkedAt,
                       COALESCE(ext.AbdmShareConsentOptIn, 1) AS AbdmShareConsentOptIn, ext.AbdmConsentUpdatedAt,
                       ext.BloodGroup, ext.Occupation,
                       COALESCE(ext.PatientGroupId, 1) AS PatientGroupId,
                       COALESCE(pg.GroupName, 'General (Self Pay)') AS PatientGroupName,
                       ext.SchemeCardNumber, COALESCE(ext.IsNewbornBabyOf, 0) AS IsNewbornBabyOf,
                       ext.GuardianOrMotherName, ext.HeightCm, ext.WeightKg, hm.RegisteredAt
                FROM patients_info.hospitalpatientmap hm
                INNER JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN fintal_billing.rt_patient_registration_ext ext ON ext.HospitalId = hm.HospitalId AND ext.HospitalPID = hm.HospitalPID
                LEFT JOIN fintal_billing.rt_patient_group pg ON pg.HospitalId = hm.HospitalId AND pg.GroupID = COALESCE(ext.PatientGroupId, 1)
                WHERE hm.HospitalId = @HospitalId AND hm.IsCurrent = 1 {whereExtra}
                ORDER BY hm.UpdatedAt DESC, hm.MapId DESC LIMIT @Limit";

            return await conn.QueryAsync<PatientDetailDto>(sql, new { HospitalId = hospitalId, Query = trimmed, Limit = Math.Clamp(limit, 1, 100) });
        }

        public async Task<PatientDetailDto?> GetPatientByPidAsync(long hospitalId, string hospitalPid)
        {
            using var conn = OpenPatients();
            return await conn.QueryFirstOrDefaultAsync<PatientDetailDto>(@"
                SELECT hm.HospitalId, hm.HospitalPID, BIN_TO_UUID(hm.PatientGuid, 1) AS PatientId,
                       COALESCE(ext.TitlePrefix, CASE WHEN m.SexAtBirth = 1 THEN 'Mrs.' ELSE 'Mr.' END) AS TitlePrefix,
                       COALESCE(m.FirstName, '') AS FirstName, COALESCE(m.LastName, '') AS LastName, m.DOB,
                       COALESCE(ext.AgeYears, m.AgeYears) AS AgeYears, COALESCE(ext.AgeMonths, 0) AS AgeMonths,
                       COALESCE(ext.AgeDays, 0) AS AgeDays, COALESCE(ext.AgeHours, 0) AS AgeHours, m.SexAtBirth,
                       COALESCE((SELECT NumberRaw FROM patients_info.pi_contactnumber pc WHERE pc.PatientGuid = hm.PatientGuid LIMIT 1), ext.EmergencyContact) AS MobileNo,
                       ext.EmergencyContact AS AlternatePhone, m.Email,
                       addr.AddressLine1, addr.City, addr.StateId, st.State AS StateName,
                       addr.DistrictId, dt.District AS DistrictName, addr.TalukId, tk.TalukName, addr.PostalCode,
                       ext.AbhaNumber, ext.AbhaAddress, COALESCE(ext.AbhaVerificationStatus, 'NONE') AS AbhaVerificationStatus, ext.AbhaLinkedAt,
                       COALESCE(ext.AbdmShareConsentOptIn, 1) AS AbdmShareConsentOptIn, ext.AbdmConsentUpdatedAt,
                       ext.AadhaarLast4, ext.BloodGroup, ext.Occupation,
                       COALESCE(ext.PatientGroupId, 1) AS PatientGroupId, COALESCE(pg.GroupName, 'General (Self Pay)') AS PatientGroupName,
                       ext.SchemeCardNumber, COALESCE(ext.IsNewbornBabyOf, 0) AS IsNewbornBabyOf,
                       ext.GuardianOrMotherName, ext.GuardianRelation, ext.HeightCm, ext.WeightKg, ext.HeadCircumferenceCm, hm.RegisteredAt
                FROM patients_info.hospitalpatientmap hm
                INNER JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN patients_info.pi_address addr ON addr.PatientGuid = hm.PatientGuid AND addr.IsPrimary = 1
                LEFT JOIN patients_info.pi_state st ON addr.StateId = st.StateId
                LEFT JOIN patients_info.pi_district dt ON addr.DistrictId = dt.DistrictId
                LEFT JOIN patients_info.pi_taluk tk ON addr.TalukId = tk.TalukId
                LEFT JOIN fintal_billing.rt_patient_registration_ext ext ON ext.HospitalId = hm.HospitalId AND ext.HospitalPID = hm.HospitalPID
                LEFT JOIN fintal_billing.rt_patient_group pg ON pg.HospitalId = hm.HospitalId AND pg.GroupID = COALESCE(ext.PatientGroupId, 1)
                WHERE hm.HospitalId = @HospitalId AND hm.HospitalPID = @HospitalPID AND hm.IsCurrent = 1 LIMIT 1",
                new { HospitalId = hospitalId, HospitalPID = hospitalPid.Trim() });
        }

        public async Task<PatientDetailDto?> GetPatientByAbhaAsync(long hospitalId, string abha)
        {
            var raw = (abha ?? "").Trim();
            if (string.IsNullOrWhiteSpace(raw)) return null;
            using var conn = OpenPatients();
            var pid = await conn.ExecuteScalarAsync<string?>(@"
                SELECT HospitalPID FROM fintal_billing.rt_patient_registration_ext
                WHERE HospitalId = @HospitalId
                  AND (AbhaNumber = @Raw OR REPLACE(AbhaNumber, '-', '') = REPLACE(@Raw, '-', '') OR LOWER(AbhaAddress) = LOWER(@Raw))
                LIMIT 1",
                new { HospitalId = hospitalId, Raw = raw });
            return string.IsNullOrWhiteSpace(pid) ? null : await GetPatientByPidAsync(hospitalId, pid);
        }

        public async Task<PatientDetailDto?> UpdateAbdmShareConsentAsync(long hospitalId, string hospitalPid, bool optIn, string? updatedBy)
        {
            using var conn = OpenPatients();
            var prev = await conn.ExecuteScalarAsync<int?>(
                "SELECT AbdmShareConsentOptIn FROM fintal_billing.rt_patient_registration_ext WHERE HospitalId = @HospitalId AND HospitalPID = @Pid LIMIT 1",
                new { HospitalId = hospitalId, Pid = hospitalPid.Trim() });

            await conn.ExecuteAsync(@"
                UPDATE fintal_billing.rt_patient_registration_ext
                SET AbdmShareConsentOptIn = @OptIn, AbdmConsentUpdatedAt = NOW()
                WHERE HospitalId = @HospitalId AND HospitalPID = @Pid",
                new { HospitalId = hospitalId, Pid = hospitalPid.Trim(), OptIn = optIn ? 1 : 0 });

            if (!optIn)
            {
                await conn.ExecuteAsync(@"
                    UPDATE fintal_billing.rt_integration_outbox
                    SET DeliveryStatus = 'OPTED_OUT'
                    WHERE HospitalId = @HospitalId AND HospitalPID = @Pid AND DeliveryStatus = 'PENDING'",
                    new { HospitalId = hospitalId, Pid = hospitalPid.Trim() });
            }

            await conn.ExecuteAsync(@"
                INSERT INTO fintal_billing.rt_patient_audit_log (HospitalId, HospitalPID, FieldChanged, OldValue, NewValue, UpdatedBy)
                VALUES (@HospitalId, @Pid, 'ABDM M2 Share Consent', @OldVal, @NewVal, @By)",
                new
                {
                    HospitalId = hospitalId,
                    Pid = hospitalPid.Trim(),
                    OldVal = (prev ?? 1) == 1 ? "OPTED_IN" : "OPTED_OUT",
                    NewVal = optIn ? "OPTED_IN" : "OPTED_OUT",
                    By = string.IsNullOrWhiteSpace(updatedBy) ? "Reception" : updatedBy.Trim()
                });

            return await GetPatientByPidAsync(hospitalId, hospitalPid);
        }

        public async Task<PatientDetailDto> RegisterOrUpdatePatientAsync(long hospitalId, RegisterPatientRequest request)
        {
            using var conn = OpenPatients();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();
            try
            {
                string hospitalPid = request.ExistingHospitalPID?.Trim() ?? string.Empty;
                string patientGuidStr;
                var ageYearsClamped = Math.Clamp(request.AgeYears, 0, 125);
                var sexCode = request.SexAtBirth is 1 or 2 or 3 ? request.SexAtBirth : 2;
                var computedDob = request.DOB ?? DateTime.Today.AddYears(-ageYearsClamped).AddMonths(-request.AgeMonths).AddDays(-request.AgeDays);

                if (!string.IsNullOrEmpty(hospitalPid))
                {
                    var existingGuid = await conn.ExecuteScalarAsync<string?>(
                        "SELECT BIN_TO_UUID(PatientGuid, 1) FROM patients_info.hospitalpatientmap WHERE HospitalId = @HospitalId AND HospitalPID = @HospitalPID AND IsCurrent = 1",
                        new { HospitalId = hospitalId, HospitalPID = hospitalPid }, tx);
                    if (!string.IsNullOrEmpty(existingGuid))
                    {
                        patientGuidStr = existingGuid;
                        var prev = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                            SELECT m.FirstName, m.LastName, m.AgeYears, m.SexAtBirth, m.Email,
                                   c.NumberRaw AS MobileNo,
                                   a.City, a.AddressLine1,
                                   ext.AbhaNumber, ext.PatientGroupId
                            FROM patients_info.pi_master m
                            LEFT JOIN patients_info.pi_contactnumber c ON c.PatientGuid = m.PatientGuid AND c.IsPrimary = 1
                            LEFT JOIN patients_info.pi_address a ON a.PatientGuid = m.PatientGuid AND a.IsPrimary = 1
                            LEFT JOIN fintal_billing.rt_patient_registration_ext ext ON ext.HospitalId = @HospitalId AND ext.HospitalPID = @HospitalPID
                            WHERE m.PatientGuid = UUID_TO_BIN(@G, 1) LIMIT 1",
                            new { HospitalId = hospitalId, HospitalPID = hospitalPid, G = patientGuidStr }, tx);
                        await conn.ExecuteAsync(@"
                            UPDATE patients_info.pi_master SET FirstName=@FirstName, LastName=@LastName, DOB=@DOB, AgeYears=@AgeYears, SexAtBirth=@SexAtBirth, Email=@Email, UpdatedAt=NOW(6)
                            WHERE PatientGuid = UUID_TO_BIN(@PatientGuidStr, 1)",
                            new { request.FirstName, request.LastName, DOB = computedDob, AgeYears = ageYearsClamped, SexAtBirth = sexCode, request.Email, PatientGuidStr = patientGuidStr }, tx);

                        string auditBy = string.IsNullOrWhiteSpace(request.CreatedBy) ? "Reception" : request.CreatedBy.Trim();
                        var changes = new List<(string Field, string OldV, string NewV)>();
                        string oldName = $"{(string?)prev?.FirstName} {(string?)prev?.LastName}".Trim();
                        string newName = $"{request.FirstName} {request.LastName}".Trim();
                        if (!string.Equals(oldName, newName, StringComparison.OrdinalIgnoreCase))
                            changes.Add(("Patient Name", oldName, newName));
                        int oldAge = Convert.ToInt32(prev?.AgeYears ?? 0);
                        if (oldAge != ageYearsClamped)
                            changes.Add(("Age (Years)", $"{oldAge}Y", $"{ageYearsClamped}Y"));
                        int oldSex = Convert.ToInt32(prev?.SexAtBirth ?? 0);
                        if (oldSex != sexCode)
                            changes.Add(("Sex", oldSex == 1 ? "Female" : oldSex == 2 ? "Male" : "Other", sexCode == 1 ? "Female" : sexCode == 2 ? "Male" : "Other"));
                        string oldMob = ((string?)prev?.MobileNo ?? "").Trim();
                        string newMob = (request.MobileNo ?? "").Trim();
                        if (!string.IsNullOrEmpty(newMob) && !string.Equals(oldMob, newMob, StringComparison.OrdinalIgnoreCase))
                            changes.Add(("Mobile Number", oldMob, newMob));
                        string oldCity = ((string?)prev?.City ?? "").Trim();
                        string newCity = (request.City ?? "").Trim();
                        if (!string.Equals(oldCity, newCity, StringComparison.OrdinalIgnoreCase))
                            changes.Add(("City", oldCity, newCity));
                        string oldAddr = ((string?)prev?.AddressLine1 ?? "").Trim();
                        string newAddr = (request.AddressLine1 ?? "").Trim();
                        if (!string.Equals(oldAddr, newAddr, StringComparison.OrdinalIgnoreCase))
                            changes.Add(("Address", oldAddr, newAddr));
                        string oldAbha = ((string?)prev?.AbhaNumber ?? "").Trim();
                        string newAbha = (request.AbhaNumber ?? "").Trim();
                        if (!string.IsNullOrEmpty(newAbha) && !string.Equals(oldAbha, newAbha, StringComparison.OrdinalIgnoreCase))
                            changes.Add(("ABHA Number", string.IsNullOrEmpty(oldAbha) ? "None" : oldAbha, newAbha));
                        int oldGrp = Convert.ToInt32(prev?.PatientGroupId ?? 1);
                        int newGrp = request.PatientGroupId <= 0 ? 1 : request.PatientGroupId;
                        if (oldGrp != newGrp)
                            changes.Add(("Patient Scheme/Group", $"Group #{oldGrp}", $"Group #{newGrp}"));

                        foreach (var ch in changes)
                        {
                            await conn.ExecuteAsync(
                                @"INSERT INTO fintal_billing.rt_patient_audit_log (HospitalId, HospitalPID, FieldChanged, OldValue, NewValue, UpdatedBy) VALUES (@HospitalId, @PID, @Field, @OldVal, @NewVal, @By)",
                                new { HospitalId = hospitalId, PID = hospitalPid, Field = ch.Field, OldVal = ch.OldV, NewVal = ch.NewV, By = auditBy }, tx);
                        }
                    }
                    else
                    {
                        patientGuidStr = Guid.NewGuid().ToString();
                        await InsertMasterAndMapAsync(conn, tx, hospitalId, hospitalPid, patientGuidStr, request, computedDob, ageYearsClamped, sexCode);
                    }
                }
                else
                {
                    var prefix = await conn.ExecuteScalarAsync<string?>("SELECT ReceiptPrefix FROM rakya_platform.rt_tenant_settings WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId }, tx) ?? "FIN";
                    var yearShort = DateTime.Today.ToString("yy");
                    var countExisting = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM fintal_billing.rt_patient_registration_ext WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId }, tx);
                    var seq = countExisting + 1001;
                    hospitalPid = $"{prefix}{yearShort}-{seq}";
                    while (await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM patients_info.hospitalpatientmap WHERE HospitalId = @HospitalId AND HospitalPID = @HospitalPID", new { HospitalId = hospitalId, HospitalPID = hospitalPid }, tx) > 0)
                    {
                        seq++;
                        hospitalPid = $"{prefix}{yearShort}-{seq}";
                    }
                    patientGuidStr = Guid.NewGuid().ToString();
                    await InsertMasterAndMapAsync(conn, tx, hospitalId, hospitalPid, patientGuidStr, request, computedDob, ageYearsClamped, sexCode);
                }

                if (!string.IsNullOrWhiteSpace(request.MobileNo))
                {
                    await conn.ExecuteAsync("DELETE FROM patients_info.pi_contactnumber WHERE PatientGuid = UUID_TO_BIN(@G, 1) AND IsPrimary = 1", new { G = patientGuidStr }, tx);
                    var digits = new string(request.MobileNo.Where(char.IsDigit).ToArray());
                    var e164 = digits.Length == 10 ? $"+91{digits}" : $"+{digits}";
                    await conn.ExecuteAsync(@"INSERT INTO patients_info.pi_contactnumber (PatientGuid, Label, CountryIso, NumberRaw, IsPrimary, NormalizedE164, CreatedAt, UpdatedAt) VALUES (UUID_TO_BIN(@G, 1), 'Mobile', 'IN', @Raw, 1, @E164, NOW(6), NOW(6))",
                        new { G = patientGuidStr, Raw = request.MobileNo.Trim(), E164 = e164 }, tx);
                }

                await conn.ExecuteAsync("DELETE FROM patients_info.pi_address WHERE PatientGuid = UUID_TO_BIN(@G, 1) AND IsPrimary = 1", new { G = patientGuidStr }, tx);
                await conn.ExecuteAsync(@"INSERT INTO patients_info.pi_address (PatientGuid, AddressType, IsPrimary, CountryIso, StateId, DistrictId, TalukId, City, AddressLine1, PostalCode, CreatedAt, UpdatedAt) VALUES (UUID_TO_BIN(@G, 1), 1, 1, 'IN', @StateId, @DistrictId, @TalukId, @City, @AddressLine1, @PostalCode, NOW(6), NOW(6))",
                    new { G = patientGuidStr, request.StateId, request.DistrictId, request.TalukId, request.City, request.AddressLine1, request.PostalCode }, tx);

                await conn.ExecuteAsync(@"
                    INSERT INTO fintal_billing.rt_patient_registration_ext (
                        HospitalId, HospitalPID, PatientGuid, TitlePrefix, IsNewbornBabyOf, GuardianOrMotherName, GuardianRelation,
                        AbhaNumber, AbhaAddress, AbhaVerificationStatus, AbhaLinkedAt, AbdmShareConsentOptIn, AbdmConsentUpdatedAt,
                        AadhaarLast4, BloodGroup, Occupation,
                        PatientGroupId, PatientSubGroupId, SchemeCardNumber, AgeYears, AgeMonths, AgeDays, AgeHours,
                        HeightCm, WeightKg, HeadCircumferenceCm, EmergencyContact, CreatedBy
                    ) VALUES (
                        @HospitalId, @HospitalPID, @PatientGuidStr, @TitlePrefix, @IsNewbornBabyOf, @GuardianOrMotherName, @GuardianRelation,
                        @AbhaNumber, @AbhaAddress, @AbhaVerificationStatus, @AbhaLinkedAt, @AbdmShareConsentOptIn, NOW(),
                        @AadhaarLast4, @BloodGroup, @Occupation,
                        @PatientGroupId, 1, @SchemeCardNumber, @AgeYears, @AgeMonths, @AgeDays, @AgeHours,
                        @HeightCm, @WeightKg, @HeadCircumferenceCm, @EmergencyContact, @CreatedBy
                    ) ON DUPLICATE KEY UPDATE
                        TitlePrefix=VALUES(TitlePrefix), IsNewbornBabyOf=VALUES(IsNewbornBabyOf), GuardianOrMotherName=VALUES(GuardianOrMotherName),
                        GuardianRelation=VALUES(GuardianRelation), AbhaNumber=COALESCE(NULLIF(VALUES(AbhaNumber),''),AbhaNumber),
                        AbhaAddress=COALESCE(NULLIF(VALUES(AbhaAddress),''),AbhaAddress),
                        AbhaVerificationStatus=CASE WHEN VALUES(AbhaVerificationStatus)='VERIFIED' THEN 'VERIFIED' ELSE AbhaVerificationStatus END,
                        AbhaLinkedAt=COALESCE(VALUES(AbhaLinkedAt),AbhaLinkedAt),
                        AbdmShareConsentOptIn=VALUES(AbdmShareConsentOptIn),
                        AbdmConsentUpdatedAt=NOW(),
                        AadhaarLast4=VALUES(AadhaarLast4),
                        BloodGroup=VALUES(BloodGroup), Occupation=VALUES(Occupation), PatientGroupId=VALUES(PatientGroupId),
                        SchemeCardNumber=VALUES(SchemeCardNumber), AgeYears=VALUES(AgeYears), AgeMonths=VALUES(AgeMonths),
                        AgeDays=VALUES(AgeDays), AgeHours=VALUES(AgeHours), HeightCm=VALUES(HeightCm), WeightKg=VALUES(WeightKg),
                        HeadCircumferenceCm=VALUES(HeadCircumferenceCm), EmergencyContact=VALUES(EmergencyContact)",
                    new
                    {
                        HospitalId = hospitalId, HospitalPID = hospitalPid, PatientGuidStr = patientGuidStr,
                        request.TitlePrefix, IsNewbornBabyOf = request.IsNewbornBabyOf ? 1 : 0,
                        request.GuardianOrMotherName, request.GuardianRelation, request.AbhaNumber, request.AbhaAddress,
                        AbhaVerificationStatus = string.Equals(request.AbhaVerificationStatus, "VERIFIED", StringComparison.OrdinalIgnoreCase) ? "VERIFIED" : (!string.IsNullOrWhiteSpace(request.AbhaNumber) ? "SELF_DECLARED" : "NONE"),
                        AbhaLinkedAt = string.Equals(request.AbhaVerificationStatus, "VERIFIED", StringComparison.OrdinalIgnoreCase) ? DateTime.UtcNow : (DateTime?)null,
                        AbdmShareConsentOptIn = request.AbdmShareConsentOptIn ? 1 : 0,
                        request.AadhaarLast4, request.BloodGroup, request.Occupation,
                        PatientGroupId = request.PatientGroupId <= 0 ? 1 : request.PatientGroupId, request.SchemeCardNumber,
                        AgeYears = ageYearsClamped, request.AgeMonths, request.AgeDays, request.AgeHours,
                        request.HeightCm, request.WeightKg, request.HeadCircumferenceCm,
                        EmergencyContact = request.MobileNo?.Trim(), CreatedBy = request.CreatedBy ?? "Receptionist"
                    }, tx);

                await tx.CommitAsync();
                return (await GetPatientByPidAsync(hospitalId, hospitalPid))!;
            }
            catch { await tx.RollbackAsync(); throw; }
        }

        private static async Task InsertMasterAndMapAsync(IDbConnection conn, IDbTransaction tx, long hospitalId, string hospitalPid, string guidStr, RegisterPatientRequest req, DateTime dob, int age, int sex)
        {
            await conn.ExecuteAsync(@"INSERT INTO patients_info.pi_master (PatientGuid, FirstName, LastName, DOB, AgeYears, AgeRecordedAt, SexAtBirth, Email, CreatedAt, UpdatedAt) VALUES (UUID_TO_BIN(@G, 1), @FirstName, @LastName, @DOB, @AgeYears, CURDATE(), @SexAtBirth, @Email, NOW(6), NOW(6))",
                new { G = guidStr, FirstName = req.FirstName.Trim(), LastName = req.LastName.Trim(), DOB = dob, AgeYears = age, SexAtBirth = sex, req.Email }, tx);
            await conn.ExecuteAsync(@"INSERT INTO patients_info.hospitalpatientmap (HospitalId, PatientGuid, HospitalPID, RegisteredAt, EffectiveFrom, Note, CreatedAt, UpdatedAt) VALUES (@HospitalId, UUID_TO_BIN(@G, 1), @HospitalPID, NOW(6), NOW(6), 'Registered via rakya-patient-svc', NOW(6), NOW(6))",
                new { HospitalId = hospitalId, G = guidStr, HospitalPID = hospitalPid }, tx);
        }

        // --- Vital Registers (Birth & Death) ---
        public async Task<IEnumerable<BirthRegisterDto>> GetBirthsAsync(long hospitalId, string? search = null)
        {
            using var conn = OpenBilling();
            return await conn.QueryAsync<BirthRegisterDto>(@"
                SELECT SlNo, MotherHospitalPID, MotherName, FatherName, BabyName, BirthDate, BirthTime,
                       BabySex, BabyWeightKg, DeliveryType, DoctorName, Address, MobileNo, CreatedBy
                FROM rt_birth_register WHERE HospitalId = @HospitalId
                  AND (@Search IS NULL OR @Search = '' OR MotherName LIKE CONCAT('%', @Search, '%') OR BabyName LIKE CONCAT('%', @Search, '%'))
                ORDER BY SlNo DESC LIMIT 150", new { HospitalId = hospitalId, Search = search?.Trim() });
        }

        public async Task<BirthRegisterDto> SaveBirthAsync(long hospitalId, BirthRegisterDto req)
        {
            await EnsureFeatureAsync(hospitalId, "birth_death_register", "Birth Register requires Fintal Premium or Super Premium.");
            if (string.IsNullOrWhiteSpace(req.MotherName)) throw new ArgumentException("Mother's name is required.");
            using var conn = OpenBilling();
            if (req.SlNo > 0)
            {
                await conn.ExecuteAsync(@"UPDATE rt_birth_register SET MotherHospitalPID=@MotherHospitalPID, MotherName=@MotherName, FatherName=@FatherName, BabyName=@BabyName, BirthDate=@BirthDate, BirthTime=@BirthTime, BabySex=@BabySex, BabyWeightKg=@BabyWeightKg, DeliveryType=@DeliveryType, DoctorName=@DoctorName, Address=@Address, MobileNo=@MobileNo WHERE HospitalId=@HospitalId AND SlNo=@SlNo",
                    new { HospitalId = hospitalId, req.SlNo, req.MotherHospitalPID, req.MotherName, req.FatherName, req.BabyName, BirthDate = req.BirthDate.Date, req.BirthTime, req.BabySex, req.BabyWeightKg, req.DeliveryType, req.DoctorName, req.Address, req.MobileNo });
                return req;
            }
            req.SlNo = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(SlNo), 0) + 1 FROM rt_birth_register WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"INSERT INTO rt_birth_register (HospitalId, SlNo, MotherHospitalPID, MotherName, FatherName, BabyName, BirthDate, BirthTime, BabySex, BabyWeightKg, DeliveryType, DoctorName, Address, MobileNo, CreatedBy) VALUES (@HospitalId, @SlNo, @MotherHospitalPID, @MotherName, @FatherName, @BabyName, @BirthDate, @BirthTime, @BabySex, @BabyWeightKg, @DeliveryType, @DoctorName, @Address, @MobileNo, @CreatedBy)",
                new { HospitalId = hospitalId, req.SlNo, req.MotherHospitalPID, MotherName = req.MotherName.Trim(), req.FatherName, BabyName = string.IsNullOrWhiteSpace(req.BabyName) ? $"B/O {req.MotherName.Trim()}" : req.BabyName.Trim(), BirthDate = req.BirthDate.Date, req.BirthTime, req.BabySex, req.BabyWeightKg, req.DeliveryType, req.DoctorName, req.Address, req.MobileNo, CreatedBy = req.CreatedBy ?? "Reception" });
            return req;
        }

        public async Task<IEnumerable<DeathRegisterDto>> GetDeathsAsync(long hospitalId, string? search = null)
        {
            using var conn = OpenBilling();
            return await conn.QueryAsync<DeathRegisterDto>(@"
                SELECT SlNo, HospitalPID, IPD_Registration_No AS IpdRegistrationNo, PatientName, DeathDate, DeathTime,
                       Sex, AgeYears, AgeMonths, AgeDays, AgeHours, StayHours, CauseOfDeath, CertifyingDoctor, Address, CreatedBy
                FROM rt_death_register WHERE HospitalId = @HospitalId
                  AND (@Search IS NULL OR @Search = '' OR PatientName LIKE CONCAT('%', @Search, '%') OR CauseOfDeath LIKE CONCAT('%', @Search, '%'))
                ORDER BY SlNo DESC LIMIT 150", new { HospitalId = hospitalId, Search = search?.Trim() });
        }

        public async Task<DeathRegisterDto> SaveDeathAsync(long hospitalId, DeathRegisterDto req)
        {
            await EnsureFeatureAsync(hospitalId, "birth_death_register", "Death Register requires Fintal Premium or Super Premium.");
            if (string.IsNullOrWhiteSpace(req.PatientName) || string.IsNullOrWhiteSpace(req.CauseOfDeath)) throw new ArgumentException("Patient name and Cause of Death are mandatory.");
            using var conn = OpenBilling();
            if (req.SlNo > 0)
            {
                await conn.ExecuteAsync(@"UPDATE rt_death_register SET HospitalPID=@HospitalPID, IPD_Registration_No=@IpdRegistrationNo, PatientName=@PatientName, DeathDate=@DeathDate, DeathTime=@DeathTime, Sex=@Sex, AgeYears=@AgeYears, AgeMonths=@AgeMonths, AgeDays=@AgeDays, AgeHours=@AgeHours, StayHours=@StayHours, CauseOfDeath=@CauseOfDeath, CertifyingDoctor=@CertifyingDoctor, Address=@Address WHERE HospitalId=@HospitalId AND SlNo=@SlNo",
                    new { HospitalId = hospitalId, req.SlNo, req.HospitalPID, req.IpdRegistrationNo, req.PatientName, DeathDate = req.DeathDate.Date, req.DeathTime, req.Sex, req.AgeYears, req.AgeMonths, req.AgeDays, req.AgeHours, req.StayHours, req.CauseOfDeath, req.CertifyingDoctor, req.Address });
                return req;
            }
            req.SlNo = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(SlNo), 0) + 1 FROM rt_death_register WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"INSERT INTO rt_death_register (HospitalId, SlNo, HospitalPID, IPD_Registration_No, PatientName, DeathDate, DeathTime, Sex, AgeYears, AgeMonths, AgeDays, AgeHours, StayHours, CauseOfDeath, CertifyingDoctor, Address, CreatedBy) VALUES (@HospitalId, @SlNo, @HospitalPID, @IpdRegistrationNo, @PatientName, @DeathDate, @DeathTime, @Sex, @AgeYears, @AgeMonths, @AgeDays, @AgeHours, @StayHours, @CauseOfDeath, @CertifyingDoctor, @Address, @CreatedBy)",
                new { HospitalId = hospitalId, req.SlNo, req.HospitalPID, req.IpdRegistrationNo, PatientName = req.PatientName.Trim(), DeathDate = req.DeathDate.Date, req.DeathTime, req.Sex, req.AgeYears, req.AgeMonths, req.AgeDays, req.AgeHours, req.StayHours, CauseOfDeath = req.CauseOfDeath.Trim(), req.CertifyingDoctor, req.Address, CreatedBy = req.CreatedBy ?? "Reception" });
            return req;
        }
    }
}
