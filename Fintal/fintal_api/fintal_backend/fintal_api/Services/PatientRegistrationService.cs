using Dapper;
using fintal_api.Constants;
using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using MySqlConnector;
using System.Data;

namespace fintal_api.Services
{
    public class PatientRegistrationService : IPatientRegistrationService
    {
        private readonly IConfiguration _configuration;

        public PatientRegistrationService(IConfiguration configuration)
        {
            _configuration = configuration;
        }

        private IDbConnection CreatePatientsConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.PatientsDbName));

        private IDbConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        private const string BasePatientSelectSql = @"
            SELECT 
                v.HospitalId,
                v.HospitalPID,
                v.PatientId,
                COALESCE(ext.TitlePrefix, CASE WHEN v.SexAtBirth = 1 THEN 'Mrs.' ELSE 'Mr.' END) AS TitlePrefix,
                COALESCE(v.FirstName, '') AS FirstName,
                COALESCE(v.LastName, '') AS LastName,
                m.DOB,
                COALESCE(ext.AgeYears, v.AgeYears) AS AgeYears,
                COALESCE(ext.AgeMonths, 0) AS AgeMonths,
                COALESCE(ext.AgeDays, 0) AS AgeDays,
                COALESCE(ext.AgeHours, 0) AS AgeHours,
                v.SexAtBirth,
                COALESCE(c.NumberRaw, ext.EmergencyContact) AS MobileNo,
                ext.EmergencyContact AS AlternatePhone,
                v.Email,
                addr.AddressLine1,
                COALESCE(addr.City, '') AS City,
                addr.StateId,
                st.State AS StateName,
                addr.DistrictId,
                dt.District AS DistrictName,
                addr.TalukId,
                tk.TalukName,
                addr.PostalCode,
                ext.AbhaNumber,
                ext.AbhaAddress,
                COALESCE(ext.AbhaVerificationStatus, 'NONE') AS AbhaVerificationStatus,
                ext.AbhaLinkedAt,
                ext.AadhaarLast4,
                ext.BloodGroup,
                COALESCE(ext.Occupation, '') AS Occupation,
                COALESCE(ext.PatientGroupId, 1) AS PatientGroupId,
                COALESCE(pg.GroupName, 'General (Self Pay)') AS PatientGroupName,
                ext.SchemeCardNumber,
                COALESCE(ext.IsNewbornBabyOf, 0) AS IsNewbornBabyOf,
                ext.GuardianOrMotherName,
                ext.GuardianRelation,
                ext.HeightCm,
                ext.WeightKg,
                ext.HeadCircumferenceCm,
                v.RegisteredAt
            FROM patients_info.vw_hospitalpatientcurrent v
            INNER JOIN patients_info.pi_master m ON m.PatientGuid = UUID_TO_BIN(v.PatientId, 1)
            LEFT JOIN (
                SELECT PatientGuid, MIN(NumberRaw) AS NumberRaw
                FROM patients_info.pi_contactnumber
                GROUP BY PatientGuid
            ) c ON c.PatientGuid = m.PatientGuid
            LEFT JOIN (
                SELECT a1.*
                FROM patients_info.pi_address a1
                INNER JOIN (
                    SELECT PatientGuid, MIN(AddressId) AS MinAddrId
                    FROM patients_info.pi_address
                    GROUP BY PatientGuid
                ) a2 ON a1.AddressId = a2.MinAddrId
            ) addr ON addr.PatientGuid = m.PatientGuid
            LEFT JOIN patients_info.pi_state st ON addr.StateId = st.StateId
            LEFT JOIN patients_info.pi_district dt ON addr.DistrictId = dt.DistrictId
            LEFT JOIN patients_info.pi_taluk tk ON addr.TalukId = tk.TalukId
            LEFT JOIN fintal_billing.rt_patient_registration_ext ext 
                ON ext.HospitalId = v.HospitalId AND ext.HospitalPID = v.HospitalPID
            LEFT JOIN fintal_billing.rt_patient_group pg 
                ON pg.HospitalId = v.HospitalId AND pg.GroupID = COALESCE(ext.PatientGroupId, 1)";

        public async Task<IEnumerable<PatientDetailDto>> SearchPatientsAsync(long hospitalId, string? query, int limit = 20)
        {
            using var conn = CreatePatientsConn();
            var trimmed = query?.Trim() ?? string.Empty;

            if (string.IsNullOrEmpty(trimmed))
            {
                // Return latest registered/updated patients for this hospital quickly
                var recentSql = @"
                    SELECT 
                        hm.HospitalId,
                        hm.HospitalPID,
                        BIN_TO_UUID(hm.PatientGuid, 1) AS PatientId,
                        COALESCE(ext.TitlePrefix, CASE WHEN m.SexAtBirth = 1 THEN 'Mrs.' ELSE 'Mr.' END) AS TitlePrefix,
                        COALESCE(m.FirstName, '') AS FirstName,
                        COALESCE(m.LastName, '') AS LastName,
                        m.DOB,
                        COALESCE(ext.AgeYears, m.AgeYears) AS AgeYears,
                        COALESCE(ext.AgeMonths, 0) AS AgeMonths,
                        COALESCE(ext.AgeDays, 0) AS AgeDays,
                        COALESCE(ext.AgeHours, 0) AS AgeHours,
                        m.SexAtBirth,
                        COALESCE(
                            (SELECT NumberRaw FROM patients_info.pi_contactnumber pc WHERE pc.PatientGuid = hm.PatientGuid LIMIT 1),
                            ext.EmergencyContact
                        ) AS MobileNo,
                        ext.EmergencyContact AS AlternatePhone,
                        m.Email,
                        (SELECT AddressLine1 FROM patients_info.pi_address pa WHERE pa.PatientGuid = hm.PatientGuid LIMIT 1) AS AddressLine1,
                        (SELECT City FROM patients_info.pi_address pa WHERE pa.PatientGuid = hm.PatientGuid LIMIT 1) AS City,
                        ext.AbhaNumber,
                        ext.AbhaAddress,
                        COALESCE(ext.AbhaVerificationStatus, 'NONE') AS AbhaVerificationStatus,
                        ext.AbhaLinkedAt,
                        ext.BloodGroup,
                        ext.Occupation,
                        COALESCE(ext.PatientGroupId, 1) AS PatientGroupId,
                        COALESCE(pg.GroupName, 'General (Self Pay)') AS PatientGroupName,
                        ext.SchemeCardNumber,
                        COALESCE(ext.IsNewbornBabyOf, 0) AS IsNewbornBabyOf,
                        ext.GuardianOrMotherName,
                        ext.HeightCm,
                        ext.WeightKg,
                        hm.RegisteredAt
                    FROM patients_info.hospitalpatientmap hm
                    INNER JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                    LEFT JOIN fintal_billing.rt_patient_registration_ext ext 
                        ON ext.HospitalId = hm.HospitalId AND ext.HospitalPID = hm.HospitalPID
                    LEFT JOIN fintal_billing.rt_patient_group pg 
                        ON pg.HospitalId = hm.HospitalId AND pg.GroupID = COALESCE(ext.PatientGroupId, 1)
                    WHERE hm.HospitalId = @HospitalId AND hm.IsCurrent = 1
                    ORDER BY hm.UpdatedAt DESC, hm.MapId DESC
                    LIMIT @Limit";

                return await conn.QueryAsync<PatientDetailDto>(recentSql, new { HospitalId = hospitalId, Limit = limit });
            }

            // Fast indexed search by HospitalPID, Name, Mobile, or ABHA
            var searchSql = @"
                SELECT 
                    hm.HospitalId,
                    hm.HospitalPID,
                    BIN_TO_UUID(hm.PatientGuid, 1) AS PatientId,
                    COALESCE(ext.TitlePrefix, CASE WHEN m.SexAtBirth = 1 THEN 'Mrs.' ELSE 'Mr.' END) AS TitlePrefix,
                    COALESCE(m.FirstName, '') AS FirstName,
                    COALESCE(m.LastName, '') AS LastName,
                    m.DOB,
                    COALESCE(ext.AgeYears, m.AgeYears) AS AgeYears,
                    COALESCE(ext.AgeMonths, 0) AS AgeMonths,
                    COALESCE(ext.AgeDays, 0) AS AgeDays,
                    COALESCE(ext.AgeHours, 0) AS AgeHours,
                    m.SexAtBirth,
                    COALESCE(
                        (SELECT NumberRaw FROM patients_info.pi_contactnumber pc WHERE pc.PatientGuid = hm.PatientGuid LIMIT 1),
                        ext.EmergencyContact
                    ) AS MobileNo,
                    ext.EmergencyContact AS AlternatePhone,
                    m.Email,
                    (SELECT AddressLine1 FROM patients_info.pi_address pa WHERE pa.PatientGuid = hm.PatientGuid LIMIT 1) AS AddressLine1,
                    (SELECT City FROM patients_info.pi_address pa WHERE pa.PatientGuid = hm.PatientGuid LIMIT 1) AS City,
                    ext.AbhaNumber,
                    ext.AbhaAddress,
                    COALESCE(ext.AbhaVerificationStatus, 'NONE') AS AbhaVerificationStatus,
                    ext.AbhaLinkedAt,
                    ext.BloodGroup,
                    ext.Occupation,
                    COALESCE(ext.PatientGroupId, 1) AS PatientGroupId,
                    COALESCE(pg.GroupName, 'General (Self Pay)') AS PatientGroupName,
                    ext.SchemeCardNumber,
                    COALESCE(ext.IsNewbornBabyOf, 0) AS IsNewbornBabyOf,
                    ext.GuardianOrMotherName,
                    ext.HeightCm,
                    ext.WeightKg,
                    hm.RegisteredAt
                FROM patients_info.hospitalpatientmap hm
                INNER JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN fintal_billing.rt_patient_registration_ext ext 
                    ON ext.HospitalId = hm.HospitalId AND ext.HospitalPID = hm.HospitalPID
                LEFT JOIN fintal_billing.rt_patient_group pg 
                    ON pg.HospitalId = hm.HospitalId AND pg.GroupID = COALESCE(ext.PatientGroupId, 1)
                WHERE hm.HospitalId = @HospitalId
                  AND hm.IsCurrent = 1
                  AND (
                      hm.HospitalPID LIKE CONCAT(@Query, '%')
                      OR m.FirstName LIKE CONCAT(@Query, '%')
                      OR m.LastName LIKE CONCAT(@Query, '%')
                      OR CONCAT(m.FirstName, ' ', m.LastName) LIKE CONCAT('%', @Query, '%')
                      OR ext.AbhaNumber LIKE CONCAT(@Query, '%')
                      OR ext.EmergencyContact LIKE CONCAT(@Query, '%')
                      OR EXISTS (
                          SELECT 1 FROM patients_info.pi_contactnumber pc2
                          WHERE pc2.PatientGuid = hm.PatientGuid
                            AND pc2.NumberDigits LIKE CONCAT(@Query, '%')
                      )
                  )
                ORDER BY CASE WHEN hm.HospitalPID = @Query THEN 0 ELSE 1 END, hm.UpdatedAt DESC
                LIMIT @Limit";

            return await conn.QueryAsync<PatientDetailDto>(searchSql, new
            {
                HospitalId = hospitalId,
                Query = trimmed,
                Limit = limit
            });
        }

        public async Task<PatientDetailDto?> GetPatientByHospitalPidAsync(long hospitalId, string hospitalPid)
        {
            using var conn = CreatePatientsConn();
            var sql = @"
                SELECT 
                    hm.HospitalId,
                    hm.HospitalPID,
                    BIN_TO_UUID(hm.PatientGuid, 1) AS PatientId,
                    COALESCE(ext.TitlePrefix, CASE WHEN m.SexAtBirth = 1 THEN 'Mrs.' ELSE 'Mr.' END) AS TitlePrefix,
                    COALESCE(m.FirstName, '') AS FirstName,
                    COALESCE(m.LastName, '') AS LastName,
                    m.DOB,
                    COALESCE(ext.AgeYears, m.AgeYears) AS AgeYears,
                    COALESCE(ext.AgeMonths, 0) AS AgeMonths,
                    COALESCE(ext.AgeDays, 0) AS AgeDays,
                    COALESCE(ext.AgeHours, 0) AS AgeHours,
                    m.SexAtBirth,
                    COALESCE(
                        (SELECT NumberRaw FROM patients_info.pi_contactnumber pc WHERE pc.PatientGuid = hm.PatientGuid LIMIT 1),
                        ext.EmergencyContact
                    ) AS MobileNo,
                    ext.EmergencyContact AS AlternatePhone,
                    m.Email,
                    addr.AddressLine1,
                    addr.City,
                    addr.StateId,
                    st.State AS StateName,
                    addr.DistrictId,
                    dt.District AS DistrictName,
                    addr.TalukId,
                    tk.TalukName,
                    addr.PostalCode,
                    ext.AbhaNumber,
                    ext.AbhaAddress,
                    COALESCE(ext.AbhaVerificationStatus, 'NONE') AS AbhaVerificationStatus,
                    ext.AbhaLinkedAt,
                    ext.AadhaarLast4,
                    ext.BloodGroup,
                    ext.Occupation,
                    COALESCE(ext.PatientGroupId, 1) AS PatientGroupId,
                    COALESCE(pg.GroupName, 'General (Self Pay)') AS PatientGroupName,
                    ext.SchemeCardNumber,
                    COALESCE(ext.IsNewbornBabyOf, 0) AS IsNewbornBabyOf,
                    ext.GuardianOrMotherName,
                    ext.GuardianRelation,
                    ext.HeightCm,
                    ext.WeightKg,
                    ext.HeadCircumferenceCm,
                    hm.RegisteredAt
                FROM patients_info.hospitalpatientmap hm
                INNER JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN patients_info.pi_address addr ON addr.PatientGuid = hm.PatientGuid AND addr.IsPrimary = 1
                LEFT JOIN patients_info.pi_state st ON addr.StateId = st.StateId
                LEFT JOIN patients_info.pi_district dt ON addr.DistrictId = dt.DistrictId
                LEFT JOIN patients_info.pi_taluk tk ON addr.TalukId = tk.TalukId
                LEFT JOIN fintal_billing.rt_patient_registration_ext ext 
                    ON ext.HospitalId = hm.HospitalId AND ext.HospitalPID = hm.HospitalPID
                LEFT JOIN fintal_billing.rt_patient_group pg 
                    ON pg.HospitalId = hm.HospitalId AND pg.GroupID = COALESCE(ext.PatientGroupId, 1)
                WHERE hm.HospitalId = @HospitalId AND hm.HospitalPID = @HospitalPID AND hm.IsCurrent = 1
                LIMIT 1";

            return await conn.QueryFirstOrDefaultAsync<PatientDetailDto>(sql, new
            {
                HospitalId = hospitalId,
                HospitalPID = hospitalPid.Trim()
            });
        }

        public async Task<PatientDetailDto> RegisterOrUpdatePatientAsync(long hospitalId, RegisterPatientRequest request)
        {
            using var conn = CreatePatientsConn();
            conn.Open();
            using var tx = conn.BeginTransaction();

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
                        @"SELECT BIN_TO_UUID(PatientGuid, 1) FROM patients_info.hospitalpatientmap 
                          WHERE HospitalId = @HospitalId AND HospitalPID = @HospitalPID AND IsCurrent = 1",
                        new { HospitalId = hospitalId, HospitalPID = hospitalPid }, tx);

                    if (!string.IsNullOrEmpty(existingGuid))
                    {
                        patientGuidStr = existingGuid;
                        var prev = await conn.QueryFirstOrDefaultAsync<dynamic>(
                            "SELECT FirstName, LastName, AgeYears FROM patients_info.pi_master WHERE PatientGuid = UUID_TO_BIN(@G, 1)",
                            new { G = patientGuidStr }, tx);
                        await conn.ExecuteAsync(
                            @"UPDATE patients_info.pi_master SET
                                FirstName = @FirstName,
                                LastName = @LastName,
                                DOB = @DOB,
                                AgeYears = @AgeYears,
                                SexAtBirth = @SexAtBirth,
                                Email = @Email,
                                UpdatedAt = NOW(6)
                              WHERE PatientGuid = UUID_TO_BIN(@PatientGuidStr, 1)",
                            new
                            {
                                request.FirstName,
                                request.LastName,
                                DOB = computedDob,
                                AgeYears = ageYearsClamped,
                                SexAtBirth = sexCode,
                                request.Email,
                                PatientGuidStr = patientGuidStr
                            }, tx);

                        // Log Spy/Audit entry on demographic change (legacy rt_patient_info_update)
                        string oldName = $"{(string?)prev?.FirstName} {(string?)prev?.LastName}".Trim();
                        string newName = $"{request.FirstName} {request.LastName}".Trim();
                        if (!string.Equals(oldName, newName, StringComparison.OrdinalIgnoreCase) || Convert.ToInt32(prev?.AgeYears ?? 0) != ageYearsClamped)
                        {
                            await conn.ExecuteAsync(@"
                                INSERT INTO fintal_billing.rt_patient_audit_log (HospitalId, HospitalPID, FieldChanged, OldValue, NewValue, UpdatedBy)
                                VALUES (@HospitalId, @PID, 'Demographics', @OldVal, @NewVal, @By)",
                                new
                                {
                                    HospitalId = hospitalId,
                                    PID = hospitalPid,
                                    OldVal = $"{oldName} ({prev?.AgeYears}Y)",
                                    NewVal = $"{newName} ({ageYearsClamped}Y)",
                                    By = request.CreatedBy ?? "Reception"
                                }, tx);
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
                    // Generate next sequential UHID / HospitalPID for this tenant
                    var prefix = await conn.ExecuteScalarAsync<string?>(
                        "SELECT ReceiptPrefix FROM fintal_billing.rt_tenant_settings WHERE HospitalId = @HospitalId",
                        new { HospitalId = hospitalId }, tx) ?? "FIN";

                    var yearShort = DateTime.Today.ToString("yy");
                    var pattern = $"{prefix}{yearShort}-%";
                    var countExisting = await conn.ExecuteScalarAsync<int>(
                        "SELECT COUNT(*) FROM fintal_billing.rt_patient_registration_ext WHERE HospitalId = @HospitalId",
                        new { HospitalId = hospitalId }, tx);

                    var seq = countExisting + 1001;
                    hospitalPid = $"{prefix}{yearShort}-{seq}";

                    // Ensure uniqueness in hospitalpatientmap
                    while (await conn.ExecuteScalarAsync<int>(
                        "SELECT COUNT(*) FROM patients_info.hospitalpatientmap WHERE HospitalId = @HospitalId AND HospitalPID = @HospitalPID",
                        new { HospitalId = hospitalId, HospitalPID = hospitalPid }, tx) > 0)
                    {
                        seq++;
                        hospitalPid = $"{prefix}{yearShort}-{seq}";
                    }

                    patientGuidStr = Guid.NewGuid().ToString();
                    await InsertMasterAndMapAsync(conn, tx, hospitalId, hospitalPid, patientGuidStr, request, computedDob, ageYearsClamped, sexCode);
                }

                // Upsert Contact Number
                if (!string.IsNullOrWhiteSpace(request.MobileNo))
                {
                    await conn.ExecuteAsync(
                        "DELETE FROM patients_info.pi_contactnumber WHERE PatientGuid = UUID_TO_BIN(@PatientGuidStr, 1) AND IsPrimary = 1",
                        new { PatientGuidStr = patientGuidStr }, tx);

                    var digitsOnly = new string(request.MobileNo.Where(char.IsDigit).ToArray());
                    var e164 = digitsOnly.Length == 10 ? $"+91{digitsOnly}" : $"+{digitsOnly}";

                    await conn.ExecuteAsync(
                        @"INSERT INTO patients_info.pi_contactnumber
                            (PatientGuid, Label, CountryIso, NumberRaw, IsPrimary, NormalizedE164, CreatedAt, UpdatedAt)
                          VALUES
                            (UUID_TO_BIN(@PatientGuidStr, 1), 'Mobile', 'IN', @NumberRaw, 1, @NormalizedE164, NOW(6), NOW(6))",
                        new
                        {
                            PatientGuidStr = patientGuidStr,
                            NumberRaw = request.MobileNo.Trim(),
                            NormalizedE164 = e164
                        }, tx);
                }

                // Upsert Primary Address
                await conn.ExecuteAsync(
                    "DELETE FROM patients_info.pi_address WHERE PatientGuid = UUID_TO_BIN(@PatientGuidStr, 1) AND IsPrimary = 1",
                    new { PatientGuidStr = patientGuidStr }, tx);

                await conn.ExecuteAsync(
                    @"INSERT INTO patients_info.pi_address
                        (PatientGuid, AddressType, IsPrimary, CountryIso, StateId, DistrictId, TalukId, City, AddressLine1, PostalCode, CreatedAt, UpdatedAt)
                      VALUES
                        (UUID_TO_BIN(@PatientGuidStr, 1), 1, 1, 'IN', @StateId, @DistrictId, @TalukId, @City, @AddressLine1, @PostalCode, NOW(6), NOW(6))",
                    new
                    {
                        PatientGuidStr = patientGuidStr,
                        request.StateId,
                        request.DistrictId,
                        request.TalukId,
                        request.City,
                        request.AddressLine1,
                        request.PostalCode
                    }, tx);

                // Upsert Extended Registration Info in fintal_billing
                var extSql = @"
                    INSERT INTO fintal_billing.rt_patient_registration_ext (
                        HospitalId, HospitalPID, PatientGuid, TitlePrefix, IsNewbornBabyOf,
                        GuardianOrMotherName, GuardianRelation, AbhaNumber, AbhaAddress, AbhaVerificationStatus, AbhaLinkedAt, AadhaarLast4,
                        BloodGroup, Occupation, PatientGroupId, PatientSubGroupId, SchemeCardNumber,
                        AgeYears, AgeMonths, AgeDays, AgeHours,
                        HeightCm, WeightKg, HeadCircumferenceCm, EmergencyContact, CreatedBy
                    ) VALUES (
                        @HospitalId, @HospitalPID, @PatientGuidStr, @TitlePrefix, @IsNewbornBabyOf,
                        @GuardianOrMotherName, @GuardianRelation, @AbhaNumber, @AbhaAddress, @AbhaVerificationStatus, @AbhaLinkedAt, @AadhaarLast4,
                        @BloodGroup, @Occupation, @PatientGroupId, 1, @SchemeCardNumber,
                        @AgeYears, @AgeMonths, @AgeDays, @AgeHours,
                        @HeightCm, @WeightKg, @HeadCircumferenceCm, @EmergencyContact, @CreatedBy
                    ) ON DUPLICATE KEY UPDATE
                        TitlePrefix = VALUES(TitlePrefix),
                        IsNewbornBabyOf = VALUES(IsNewbornBabyOf),
                        GuardianOrMotherName = VALUES(GuardianOrMotherName),
                        GuardianRelation = VALUES(GuardianRelation),
                        AbhaNumber = COALESCE(NULLIF(VALUES(AbhaNumber), ''), AbhaNumber),
                        AbhaAddress = COALESCE(NULLIF(VALUES(AbhaAddress), ''), AbhaAddress),
                        AbhaVerificationStatus = CASE WHEN VALUES(AbhaVerificationStatus) = 'VERIFIED' THEN 'VERIFIED' ELSE AbhaVerificationStatus END,
                        AbhaLinkedAt = COALESCE(VALUES(AbhaLinkedAt), AbhaLinkedAt),
                        AadhaarLast4 = VALUES(AadhaarLast4),
                        BloodGroup = VALUES(BloodGroup),
                        Occupation = VALUES(Occupation),
                        PatientGroupId = VALUES(PatientGroupId),
                        SchemeCardNumber = VALUES(SchemeCardNumber),
                        AgeYears = VALUES(AgeYears),
                        AgeMonths = VALUES(AgeMonths),
                        AgeDays = VALUES(AgeDays),
                        AgeHours = VALUES(AgeHours),
                        HeightCm = VALUES(HeightCm),
                        WeightKg = VALUES(WeightKg),
                        HeadCircumferenceCm = VALUES(HeadCircumferenceCm),
                        EmergencyContact = VALUES(EmergencyContact)";

                await conn.ExecuteAsync(extSql, new
                {
                    HospitalId = hospitalId,
                    HospitalPID = hospitalPid,
                    PatientGuidStr = patientGuidStr,
                    request.TitlePrefix,
                    IsNewbornBabyOf = request.IsNewbornBabyOf ? 1 : 0,
                    request.GuardianOrMotherName,
                    request.GuardianRelation,
                    request.AbhaNumber,
                    request.AbhaAddress,
                    AbhaVerificationStatus = string.Equals(request.AbhaVerificationStatus, "VERIFIED", StringComparison.OrdinalIgnoreCase)
                        ? "VERIFIED"
                        : (!string.IsNullOrWhiteSpace(request.AbhaNumber) ? "SELF_DECLARED" : "NONE"),
                    AbhaLinkedAt = string.Equals(request.AbhaVerificationStatus, "VERIFIED", StringComparison.OrdinalIgnoreCase) ? DateTime.UtcNow : (DateTime?)null,
                    request.AadhaarLast4,
                    request.BloodGroup,
                    request.Occupation,
                    PatientGroupId = request.PatientGroupId <= 0 ? 1 : request.PatientGroupId,
                    request.SchemeCardNumber,
                    AgeYears = ageYearsClamped,
                    request.AgeMonths,
                    request.AgeDays,
                    request.AgeHours,
                    request.HeightCm,
                    request.WeightKg,
                    request.HeadCircumferenceCm,
                    EmergencyContact = request.MobileNo?.Trim(),
                    CreatedBy = request.CreatedBy ?? "Receptionist"
                }, tx);

                tx.Commit();

                return (await GetPatientByHospitalPidAsync(hospitalId, hospitalPid))!;
            }
            catch
            {
                tx.Rollback();
                throw;
            }
        }

        public async Task<PatientDetailDto?> LinkVerifiedAbhaAsync(long hospitalId, string hospitalPid, string abhaNumber, string abhaAddress, string? schemeCardNumber = null)
        {
            using var conn = CreateBillingConn();
            var existing = await GetPatientByHospitalPidAsync(hospitalId, hospitalPid);
            if (existing == null) return null;

            await conn.ExecuteAsync(@"
                INSERT INTO rt_patient_registration_ext
                    (HospitalId, HospitalPID, PatientGuid, TitlePrefix, AbhaNumber, AbhaAddress, AbhaVerificationStatus, AbhaLinkedAt, SchemeCardNumber, CreatedBy)
                VALUES
                    (@HospitalId, @HospitalPID, @PatientGuid, @TitlePrefix, @AbhaNumber, @AbhaAddress, 'VERIFIED', NOW(), @SchemeCardNumber, 'ABDM_GATEWAY')
                ON DUPLICATE KEY UPDATE
                    AbhaNumber = @AbhaNumber,
                    AbhaAddress = @AbhaAddress,
                    AbhaVerificationStatus = 'VERIFIED',
                    AbhaLinkedAt = NOW(),
                    SchemeCardNumber = COALESCE(NULLIF(@SchemeCardNumber, ''), SchemeCardNumber)",
                new
                {
                    HospitalId = hospitalId,
                    HospitalPID = hospitalPid.Trim(),
                    PatientGuid = existing.PatientId,
                    TitlePrefix = existing.TitlePrefix,
                    AbhaNumber = abhaNumber.Trim(),
                    AbhaAddress = abhaAddress.Trim().ToLowerInvariant(),
                    SchemeCardNumber = schemeCardNumber?.Trim()
                });

            // Also backfill ABHA onto any pending outbox events for this patient
            await conn.ExecuteAsync(@"
                UPDATE rt_integration_outbox
                SET AbhaNumber = @AbhaNumber, AbhaAddress = @AbhaAddress
                WHERE HospitalId = @HospitalId AND HospitalPID = @HospitalPID",
                new
                {
                    HospitalId = hospitalId,
                    HospitalPID = hospitalPid.Trim(),
                    AbhaNumber = abhaNumber.Trim(),
                    AbhaAddress = abhaAddress.Trim().ToLowerInvariant()
                });

            return await GetPatientByHospitalPidAsync(hospitalId, hospitalPid);
        }

        private static async Task InsertMasterAndMapAsync(
            IDbConnection conn,
            IDbTransaction tx,
            long hospitalId,
            string hospitalPid,
            string patientGuidStr,
            RegisterPatientRequest request,
            DateTime computedDob,
            int ageYearsClamped,
            int sexCode)
        {
            await conn.ExecuteAsync(
                @"INSERT INTO patients_info.pi_master
                    (PatientGuid, FirstName, LastName, DOB, AgeYears, AgeRecordedAt, SexAtBirth, Email, CreatedAt, UpdatedAt)
                  VALUES
                    (UUID_TO_BIN(@PatientGuidStr, 1), @FirstName, @LastName, @DOB, @AgeYears, CURDATE(), @SexAtBirth, @Email, NOW(6), NOW(6))",
                new
                {
                    PatientGuidStr = patientGuidStr,
                    FirstName = request.FirstName.Trim(),
                    LastName = request.LastName.Trim(),
                    DOB = computedDob,
                    AgeYears = ageYearsClamped,
                    SexAtBirth = sexCode,
                    request.Email
                }, tx);

            await conn.ExecuteAsync(
                @"INSERT INTO patients_info.hospitalpatientmap
                    (HospitalId, PatientGuid, HospitalPID, RegisteredAt, EffectiveFrom, Note, CreatedAt, UpdatedAt)
                  VALUES
                    (@HospitalId, UUID_TO_BIN(@PatientGuidStr, 1), @HospitalPID, NOW(6), NOW(6), 'Registered via Fintal SaaS', NOW(6), NOW(6))",
                new
                {
                    HospitalId = hospitalId,
                    PatientGuidStr = patientGuidStr,
                    HospitalPID = hospitalPid
                }, tx);
        }
    }
}
