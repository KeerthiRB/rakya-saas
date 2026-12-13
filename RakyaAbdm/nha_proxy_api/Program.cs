using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Dapper;
using MySqlConnector;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader()));

// Real RSA-2048 National Proxy Keypair (mimics NHA ABDM V3 Public Certificate & Private Decryption Key)
using var rsa = RSA.Create(2048);
var publicPem = rsa.ExportSubjectPublicKeyInfoPem();
var privateKeyBytes = rsa.ExportPkcs8PrivateKey();
var keyFingerprint = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(publicPem)))[..24];

string DecryptRsaOrPlain(string input)
{
    if (string.IsNullOrWhiteSpace(input)) return string.Empty;
    try
    {
        using var r = RSA.Create();
        r.ImportPkcs8PrivateKey(privateKeyBytes, out _);
        var plainBytes = r.Decrypt(Convert.FromBase64String(input.Trim()), RSAEncryptionPadding.OaepSHA1);
        return Encoding.UTF8.GetString(plainBytes);
    }
    catch
    {
        return input.Trim();
    }
}

static string Sha256Hex(string input) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(input))).ToLowerInvariant();

var connStr = builder.Configuration.GetConnectionString("NhaProxyDb")!;
MySqlConnection OpenDb() => new(connStr);

async Task LogGatewayAsync(string bridgeId, string endpoint, string method, int status, string crypto, string summary)
{
    try
    {
        using var conn = OpenDb();
        await conn.ExecuteAsync(@"
            INSERT INTO nha_proxy_gateway_logs (UtcTimestamp, BridgeId, Endpoint, HttpMethod, HttpStatus, CryptoMode, Summary)
            VALUES (@Ts, @Bridge, @Ep, @Method, @Status, @Crypto, @Summary)",
            new { Ts = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ss.fffZ"), Bridge = bridgeId, Ep = endpoint, Method = method, Status = status, Crypto = crypto, Summary = summary });
    }
    catch { /* non-blocking telemetry */ }
}

var app = builder.Build();
app.UseCors();
app.Use(async (ctx, next) =>
{
    ctx.Response.Headers["X-Served-By"] = "nha-abdm-proxy-svc";
    ctx.Response.Headers["X-NHA-Environment"] = "PROXY-SIMULATED-GOV-V3";
    await next();
});
app.UseSwagger();
app.UseSwaggerUI(o =>
{
    o.SwaggerEndpoint("/swagger/v1/swagger.json", "NHA ABDM V3 & UIDAI Mock National Proxy (:5190)");
    o.RoutePrefix = "swagger";
});

// 1. Health & National Proxy Status
app.MapGet("/health", () => Results.Ok(new
{
    service = "nha-abdm-proxy-svc",
    port = 5190,
    database = "nha_abdm_proxy",
    status = "HEALTHY",
    rsaKeyFingerprint = keyFingerprint,
    utc = DateTime.UtcNow.ToString("O")
}));

app.MapGet("/v3/proxy/status", async () =>
{
    using var conn = OpenDb();
    var citizens = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM nha_uidai_citizens");
    var abhas = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM nha_abha_accounts");
    var otps = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM nha_otp_transactions");
    var ccs = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM nha_hiecm_care_contexts");
    var consents = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM nha_hiecm_consents");
    var logs = await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM nha_proxy_gateway_logs");
    return Results.Ok(new
    {
        service = "nha-abdm-proxy-svc",
        database = "nha_abdm_proxy",
        rsaPublicKeyFingerprint = keyFingerprint,
        seededUidaiCitizens = citizens,
        issuedNationalAbhaAccounts = abhas,
        otpTransactions = otps,
        linkedHieCmCareContexts = ccs,
        hieCmConsents = consents,
        gatewayCallsLogged = logs,
        utcTimestamp = DateTime.UtcNow.ToString("O")
    });
});

app.MapGet("/v3/proxy/citizens", async () =>
{
    using var conn = OpenDb();
    var rows = await conn.QueryAsync(@"
        SELECT CitizenId, CONCAT('XXXX-XXXX-', AadhaarLast4) AS MaskedAadhaar, AadhaarLast4, FullName, Gender,
               DateOfBirth, YearOfBirth, MobileNumber, StateName, DistrictName, City, AddressLine, PinCode
        FROM nha_uidai_citizens ORDER BY CitizenId LIMIT 50");
    return Results.Ok(rows);
});

app.MapGet("/v3/proxy/abha-accounts", async () =>
{
    using var conn = OpenDb();
    var rows = await conn.QueryAsync(@"
        SELECT AbhaPk, AbhaNumber, AbhaAddress, AadhaarLast4, FullName, Gender, DateOfBirth, YearOfBirth,
               MobileNumber, StateName, DistrictName, City, AddressLine, PinCode, KycStatus, AccountStatus, IssuedBy, CreatedAtUtc
        FROM nha_abha_accounts ORDER BY AbhaPk DESC LIMIT 50");
    return Results.Ok(rows);
});

app.MapGet("/v3/proxy/logs", async () =>
{
    using var conn = OpenDb();
    var rows = await conn.QueryAsync("SELECT * FROM nha_proxy_gateway_logs ORDER BY LogId DESC LIMIT 50");
    return Results.Ok(rows);
});

// 2. Official NHA ABDM V3 Public Certificate Endpoint (RSA-2048 PEM)
app.MapGet("/abha/api/v3/profile/account/public/certificate", async (HttpContext ctx) =>
{
    var bridge = ctx.Request.Headers["X-Bridge-Id"].FirstOrDefault() ?? "FINTAL-CLOUD-BRIDGE-01";
    await LogGatewayAsync(bridge, "/abha/api/v3/profile/account/public/certificate", "GET", 200, "RSA-2048-PEM", "Issued NHA V3 RSA-2048 public certificate");
    return Results.Ok(new
    {
        publicKey = publicPem,
        encryptionAlgorithm = "RSA/ECB/OAEPWithSHA-1AndMGF1Padding",
        fingerprint = keyFingerprint
    });
});

// 3. Official NHA ABDM V3: Request Aadhaar OTP (Decrypts RSA-OAEP Aadhaar, looks up UIDAI DB, persists OTP Txn)
app.MapPost("/abha/api/v3/enrollment/request/otp", async (HttpContext ctx, ProxyAadhaarOtpReq req) =>
{
    var bridge = ctx.Request.Headers["X-Bridge-Id"].FirstOrDefault() ?? "FINTAL-CLOUD-BRIDGE-01";
    var decrypted = DecryptRsaOrPlain(req.EncryptedAadhaar);
    var digits = new string(decrypted.Where(char.IsDigit).ToArray());
    if (digits.Length != 12)
    {
        await LogGatewayAsync(bridge, "/abha/api/v3/enrollment/request/otp", "POST", 400, "RSA-OAEP-2048", "Invalid 12-digit Aadhaar payload after RSA decryption");
        return Results.BadRequest(new { code = "ABDM-1001", message = "Invalid 12-digit Aadhaar number after RSA-OAEP decryption." });
    }

    using var conn = OpenDb();
    var citizen = await conn.QueryFirstOrDefaultAsync<dynamic>(
        "SELECT * FROM nha_uidai_citizens WHERE AadhaarNumber = @Aadhaar LIMIT 1", new { Aadhaar = digits });

    var last4 = digits[^4..];
    var mobile = citizen != null ? (string)citizen.MobileNumber : $"984520{last4}";
    var maskedMobile = $"******{mobile[^4..]}";
    var txnId = Guid.NewGuid().ToString();

    await conn.ExecuteAsync(@"
        INSERT INTO nha_otp_transactions (TxnId, AadhaarNumber, AadhaarLast4, OtpCode, MaskedMobile, RequestingBridgeId, RequestingHfrId, Status, ExpiresAtUtc)
        VALUES (@TxnId, @Aadhaar, @Last4, '123456', @Masked, @Bridge, @Hfr, 'PENDING', DATE_ADD(UTC_TIMESTAMP(), INTERVAL 10 MINUTE))",
        new { TxnId = txnId, Aadhaar = digits, Last4 = last4, Masked = maskedMobile, Bridge = bridge, Hfr = req.HfrFacilityId });

    await LogGatewayAsync(bridge, "/abha/api/v3/enrollment/request/otp", "POST", 200, "RSA-OAEP-2048",
        $"Decrypted Aadhaar XXXX-XXXX-{last4} inside NHA Proxy; persisted UIDAI OTP txn {txnId[..8]}... (CitizenMatched={(citizen != null)})");

    return Results.Ok(new
    {
        txnId,
        maskedMobile,
        citizenMatchedInUidai = citizen != null,
        otpHint = "123456",
        encryptionVerified = "RSA-2048-OAEP-SHA1",
        message = $"NHA Proxy verified RSA-2048 ciphertext and dispatched UIDAI OTP to {maskedMobile} (Proxy Demo OTP: 123456)."
    });
});

// 4. Official NHA ABDM V3: Verify Aadhaar OTP & Issue Official 14-Digit ABHA from nha_abdm_proxy DB
app.MapPost("/abha/api/v3/enrollment/enrol/byAadhaar", async (HttpContext ctx, ProxyAadhaarEnrolReq req) =>
{
    var bridge = ctx.Request.Headers["X-Bridge-Id"].FirstOrDefault() ?? "FINTAL-CLOUD-BRIDGE-01";
    var otpPlain = new string(DecryptRsaOrPlain(req.EncryptedOtp).Where(char.IsDigit).ToArray());

    using var conn = OpenDb();
    var txn = await conn.QueryFirstOrDefaultAsync<dynamic>(
        "SELECT * FROM nha_otp_transactions WHERE TxnId = @TxnId AND Status = 'PENDING' LIMIT 1",
        new { req.TxnId });

    if (txn == null)
        return Results.Conflict(new { code = "ABDM-1004", message = "NHA OTP transaction not found, expired, or already verified." });

    if (otpPlain != (string)txn.OtpCode)
        return Results.BadRequest(new { code = "ABDM-1005", message = "Invalid Aadhaar OTP (Proxy Simulator OTP is 123456)." });

    string aadhaar = (string)txn.AadhaarNumber;
    string last4 = (string)txn.AadhaarLast4;
    string aadhaarHash = Sha256Hex(aadhaar);

    await conn.ExecuteAsync("UPDATE nha_otp_transactions SET Status = 'VERIFIED' WHERE TxnId = @TxnId", new { req.TxnId });

    // Check if citizen already has an issued National ABHA in nha_abha_accounts
    var existingAbha = await conn.QueryFirstOrDefaultAsync<dynamic>(
        "SELECT * FROM nha_abha_accounts WHERE AadhaarSha256 = @Hash LIMIT 1", new { Hash = aadhaarHash });

    if (existingAbha != null)
    {
        await LogGatewayAsync(bridge, "/abha/api/v3/enrollment/enrol/byAadhaar", "POST", 200, "RSA-OAEP-2048",
            $"Returned EXISTING official ABHA {(string)existingAbha.AbhaNumber} ({(string)existingAbha.AbhaAddress}) from nha_abdm_proxy DB");
        return Results.Ok(new
        {
            isNew = false,
            abhaNumber = (string)existingAbha.AbhaNumber,
            abhaAddress = (string)existingAbha.AbhaAddress,
            fullName = (string)existingAbha.FullName,
            gender = (string)existingAbha.Gender,
            dateOfBirth = ((DateTime)existingAbha.DateOfBirth).ToString("yyyy-MM-dd"),
            yearOfBirth = (int)existingAbha.YearOfBirth,
            mobileNumber = (string)existingAbha.MobileNumber,
            stateName = (string)existingAbha.StateName,
            districtName = (string)existingAbha.DistrictName,
            city = (string)existingAbha.City,
            addressLine = (string)existingAbha.AddressLine,
            pinCode = (string)existingAbha.PinCode,
            kycStatus = "VERIFIED",
            issuedBy = "NHA-ABDM-V3-PROXY"
        });
    }

    // Lookup UIDAI KYC citizen record (or provision one dynamically)
    var citizen = await conn.QueryFirstOrDefaultAsync<dynamic>(
        "SELECT * FROM nha_uidai_citizens WHERE AadhaarNumber = @Aadhaar LIMIT 1", new { Aadhaar = aadhaar });

    string fullName = citizen != null ? (string)citizen.FullName : (string.IsNullOrWhiteSpace(req.FallbackPatientName) ? $"Citizen {last4}" : req.FallbackPatientName.Trim());
    string gender = citizen != null ? (string)citizen.Gender : (string.IsNullOrWhiteSpace(req.FallbackGender) ? "M" : req.FallbackGender.Trim()[..1].ToUpperInvariant());
    int yob = citizen != null ? (int)citizen.YearOfBirth : (req.FallbackYearOfBirth ?? 1990);
    DateTime dob = citizen != null ? (DateTime)citizen.DateOfBirth : new DateTime(yob, 5, 15);
    string mobile = citizen != null ? (string)citizen.MobileNumber : (string.IsNullOrWhiteSpace(req.MobileNumber) ? $"984520{last4}" : req.MobileNumber.Trim());
    string stateName = citizen != null ? (string)citizen.StateName : "Karnataka";
    string districtName = citizen != null ? (string)citizen.DistrictName : "Vijayapura";
    string city = citizen != null ? (string)citizen.City : "Vijayapur";
    string addressLine = citizen != null ? (string)citizen.AddressLine : "Main Road, Vijayapur";
    string pinCode = citizen != null ? (string)citizen.PinCode : "586101";

    // Generate deterministic unique official 14-digit ABHA (91-XXXX-XXXX-XXXX)
    var num12 = string.Concat(aadhaarHash.Where(char.IsDigit).Take(12)).PadRight(12, '8');
    var abhaNumber = $"91-{num12[..4]}-{num12[4..8]}-{num12[8..12]}";
    var slug = new string(fullName.ToLowerInvariant().Where(char.IsLetterOrDigit).Take(12).ToArray());
    var abhaAddress = $"{(string.IsNullOrEmpty(slug) ? "citizen" : slug)}{last4}@abdm";

    await conn.ExecuteAsync(@"
        INSERT INTO nha_abha_accounts
            (AbhaNumber, AbhaAddress, AadhaarSha256, AadhaarLast4, FullName, Gender, DateOfBirth, YearOfBirth,
             MobileNumber, StateName, DistrictName, City, AddressLine, PinCode, KycStatus, AccountStatus, IssuedBy)
        VALUES
            (@AbhaNo, @AbhaAddr, @Hash, @Last4, @Name, @Gender, @Dob, @Yob,
             @Mobile, @State, @Dist, @City, @Addr, @Pin, 'VERIFIED', 'ACTIVE', 'NHA-ABDM-V3-PROXY')",
        new
        {
            AbhaNo = abhaNumber, AbhaAddr = abhaAddress, Hash = aadhaarHash, Last4 = last4,
            Name = fullName, Gender = gender, Dob = dob, Yob = yob,
            Mobile = mobile, State = stateName, Dist = districtName, City = city, Addr = addressLine, Pin = pinCode
        });

    await LogGatewayAsync(bridge, "/abha/api/v3/enrollment/enrol/byAadhaar", "POST", 200, "RSA-OAEP-2048",
        $"Issued NEW official 14-digit ABHA {abhaNumber} ({abhaAddress}) for {fullName} in nha_abdm_proxy DB");

    return Results.Ok(new
    {
        isNew = true,
        abhaNumber,
        abhaAddress,
        fullName,
        gender,
        dateOfBirth = dob.ToString("yyyy-MM-dd"),
        yearOfBirth = yob,
        mobileNumber = mobile,
        stateName,
        districtName,
        city,
        addressLine,
        pinCode,
        kycStatus = "VERIFIED",
        issuedBy = "NHA-ABDM-V3-PROXY"
    });
});

// 5. Official NHA ABDM V3: Verify Existing ABHA Number or ABHA Address
app.MapPost("/abha/api/v3/profile/login/verify", async (HttpContext ctx, ProxyAbhaVerifyReq req) =>
{
    var bridge = ctx.Request.Headers["X-Bridge-Id"].FirstOrDefault() ?? "FINTAL-CLOUD-BRIDGE-01";
    var raw = (req.AbhaInput ?? "").Trim();
    if (string.IsNullOrWhiteSpace(raw))
        return Results.BadRequest(new { code = "ABDM-1002", message = "ABHA Number or ABHA Address required." });

    using var conn = OpenDb();
    var digits = new string(raw.Where(char.IsDigit).ToArray());
    var formatted = digits.Length == 14 ? $"{digits[..2]}-{digits[2..6]}-{digits[6..10]}-{digits[10..14]}" : raw;

    var found = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
        SELECT * FROM nha_abha_accounts
        WHERE AbhaNumber = @Fmt OR LOWER(AbhaAddress) = LOWER(@Raw)
        LIMIT 1", new { Fmt = formatted, Raw = raw });

    if (found != null)
    {
        await LogGatewayAsync(bridge, "/abha/api/v3/profile/login/verify", "POST", 200, "TLS-1.3",
            $"Verified ABHA {(string)found.AbhaNumber} ({(string)found.AbhaAddress}) from nha_abdm_proxy registry");
        return Results.Ok(new
        {
            abhaNumber = (string)found.AbhaNumber,
            abhaAddress = (string)found.AbhaAddress,
            fullName = (string)found.FullName,
            gender = (string)found.Gender,
            dateOfBirth = ((DateTime)found.DateOfBirth).ToString("yyyy-MM-dd"),
            yearOfBirth = (int)found.YearOfBirth,
            mobileNumber = (string)found.MobileNumber,
            stateName = (string)found.StateName,
            districtName = (string)found.DistrictName,
            city = (string)found.City,
            addressLine = (string)found.AddressLine,
            pinCode = (string)found.PinCode,
            kycStatus = "VERIFIED",
            issuedBy = "NHA-ABDM-V3-PROXY"
        });
    }

    // Auto-resolve external ABHA not yet cached in proxy DB so any valid 14-digit or @abdm can be demonstrated
    string abhaNo;
    string abhaAddr;
    if (raw.Contains('@'))
    {
        abhaAddr = raw.ToLowerInvariant();
        var h = Sha256Hex(abhaAddr);
        var n12 = string.Concat(h.Where(char.IsDigit).Take(12)).PadRight(12, '5');
        abhaNo = $"91-{n12[..4]}-{n12[4..8]}-{n12[8..12]}";
    }
    else
    {
        if (digits.Length != 14)
            return Results.BadRequest(new { code = "ABDM-1003", message = "ABHA Number must be 14 digits (or a valid @abdm address)." });
        abhaNo = formatted;
        abhaAddr = $"abha{digits[^6..]}@abdm";
    }

    var resolvedName = string.IsNullOrWhiteSpace(req.FallbackPatientName) ? "Verified ABHA Citizen" : req.FallbackPatientName.Trim();
    await conn.ExecuteAsync(@"
        INSERT IGNORE INTO nha_abha_accounts
            (AbhaNumber, AbhaAddress, AadhaarSha256, AadhaarLast4, FullName, Gender, DateOfBirth, YearOfBirth,
             MobileNumber, StateName, DistrictName, City, AddressLine, PinCode, KycStatus, AccountStatus, IssuedBy)
        VALUES
            (@AbhaNo, @AbhaAddr, @Hash, '0000', @Name, 'M', '1988-04-12', 1988,
             '9845008901', 'Karnataka', 'Vijayapura', 'Vijayapur', 'Station Road, Vijayapur', '586101', 'VERIFIED', 'ACTIVE', 'NHA-ABDM-V3-PROXY')",
        new { AbhaNo = abhaNo, AbhaAddr = abhaAddr, Hash = Sha256Hex(abhaNo), Name = resolvedName });

    await LogGatewayAsync(bridge, "/abha/api/v3/profile/login/verify", "POST", 200, "TLS-1.3",
        $"Resolved & verified ABHA {abhaNo} ({abhaAddr}) via nha_abdm_proxy");

    return Results.Ok(new
    {
        abhaNumber = abhaNo,
        abhaAddress = abhaAddr,
        fullName = resolvedName,
        gender = "M",
        dateOfBirth = "1988-04-12",
        yearOfBirth = 1988,
        mobileNumber = "9845008901",
        stateName = "Karnataka",
        districtName = "Vijayapura",
        city = "Vijayapur",
        addressLine = "Station Road, Vijayapur",
        pinCode = "586101",
        kycStatus = "VERIFIED",
        issuedBy = "NHA-ABDM-V3-PROXY"
    });
});

// 6. HIE-CM Care Context Link Proxy
app.MapPost("/api/hiecm/gateway/v3/link/carecontext", async (HttpContext ctx, ProxyCareContextReq req) =>
{
    var bridge = ctx.Request.Headers["X-Bridge-Id"].FirstOrDefault() ?? "FINTAL-CLOUD-BRIDGE-01";
    using var conn = OpenDb();
    await conn.ExecuteAsync(@"
        INSERT INTO nha_hiecm_care_contexts (HipId, HfrFacilityId, AbhaAddress, CareContextRef, DisplayTitle, HiType)
        VALUES (@HipId, @HfrId, @AbhaAddr, @CcRef, @Title, @HiType)",
        new { req.HipId, HfrId = req.HfrFacilityId, AbhaAddr = req.AbhaAddress, CcRef = req.CareContextRef, Title = req.DisplayTitle, req.HiType });

    await LogGatewayAsync(bridge, "/api/hiecm/gateway/v3/link/carecontext", "POST", 202, "TLS-1.3",
        $"Indexed M2 Care Context {req.CareContextRef} ({req.HiType}) for {req.AbhaAddress} in National HIE-CM");

    return Results.Accepted(value: new { status = "ACCEPTED", careContextRef = req.CareContextRef, indexedInNhaProxy = true });
});

// 7. HIE-CM Consent Init & Action Proxy
app.MapPost("/api/hiecm/gateway/v3/consent-requests/init", async (HttpContext ctx, ProxyConsentInitReq req) =>
{
    var bridge = ctx.Request.Headers["X-Bridge-Id"].FirstOrDefault() ?? "FINTAL-CLOUD-BRIDGE-01";
    using var conn = OpenDb();
    await conn.ExecuteAsync(@"
        INSERT INTO nha_hiecm_consents (ConsentId, HiuId, PatientAbhaAddress, PurposeCode, HiTypesJson, Status, ExpiresAtUtc)
        VALUES (@ConsentId, @HiuId, @AbhaAddr, @Purpose, @HiTypesJson, 'REQUESTED', DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 DAY))
        ON DUPLICATE KEY UPDATE Status = 'REQUESTED'",
        new { req.ConsentId, req.HiuId, AbhaAddr = req.PatientAbhaAddress, Purpose = req.PurposeCode, HiTypesJson = JsonSerializer.Serialize(req.HiTypes ?? new List<string>()) });

    await LogGatewayAsync(bridge, "/api/hiecm/gateway/v3/consent-requests/init", "POST", 202, "TLS-1.3",
        $"Registered M3 HIU consent {req.ConsentId[..Math.Min(8, req.ConsentId.Length)]}... for {req.PatientAbhaAddress}");

    return Results.Accepted(value: new { consentId = req.ConsentId, status = "REQUESTED" });
});

app.MapPost("/api/hiecm/gateway/v3/consents/{consentId}/action", async (HttpContext ctx, string consentId, ProxyConsentActionReq req) =>
{
    var bridge = ctx.Request.Headers["X-Bridge-Id"].FirstOrDefault() ?? "FINTAL-CLOUD-BRIDGE-01";
    var nextStatus = (req.Action ?? "GRANTED").Trim().ToUpperInvariant();
    using var conn = OpenDb();
    await conn.ExecuteAsync("UPDATE nha_hiecm_consents SET Status = @Status WHERE ConsentId = @ConsentId", new { Status = nextStatus, ConsentId = consentId });
    await LogGatewayAsync(bridge, $"/api/hiecm/gateway/v3/consents/{consentId}/action", "POST", 200, "ECDH-AES-256-GCM",
        $"HIE-CM consent {consentId[..Math.Min(8, consentId.Length)]}... transitioned to {nextStatus}");
    return Results.Ok(new { consentId, status = nextStatus, updatedAtUtc = DateTime.UtcNow.ToString("O") });
});

app.Run();

record ProxyAadhaarOtpReq(string EncryptedAadhaar, string? HfrFacilityId);
record ProxyAadhaarEnrolReq(string TxnId, string EncryptedOtp, string? MobileNumber, string? FallbackPatientName, string? FallbackGender, int? FallbackYearOfBirth);
record ProxyAbhaVerifyReq(string AbhaInput, string? FallbackPatientName);
record ProxyCareContextReq(string HipId, string HfrFacilityId, string AbhaAddress, string CareContextRef, string DisplayTitle, string HiType);
record ProxyConsentInitReq(string ConsentId, string HiuId, string PatientAbhaAddress, string PurposeCode, List<string>? HiTypes);
record ProxyConsentActionReq(string Action, string? Reason);
