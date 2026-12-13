using Dapper;
using fintal_api.Constants;
using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using MySqlConnector;
using System.Data;

namespace fintal_api.Services
{
    public class FintalBillingService : IFintalBillingService
    {
        private readonly IConfiguration _configuration;
        private readonly ITenantCatalogService _catalogService;
        private readonly IPatientRegistrationService _patientService;
        private readonly ISaasLicenseRbacService _saasService;

        public FintalBillingService(
            IConfiguration configuration,
            ITenantCatalogService catalogService,
            IPatientRegistrationService patientService,
            ISaasLicenseRbacService saasService)
        {
            _configuration = configuration;
            _catalogService = catalogService;
            _patientService = patientService;
            _saasService = saasService;
        }

        private IDbConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        public async Task<ConsultationEligibilityDto> CheckConsultationEligibilityAsync(long hospitalId, string hospitalPid, string staffId)
        {
            using var conn = CreateBillingConn();

            var policy = await conn.ExecuteScalarAsync<string>(
                "SELECT COALESCE(ConsultationChargesPolicy, 'SpecificDoctor') FROM rt_tenant_settings WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId }) ?? "SpecificDoctor";

            var docSql = @"
                SELECT 
                    cf.staff_ID AS StaffId,
                    COALESCE(s.staff_name, CONCAT('Doctor #', cf.staff_ID)) AS StaffName,
                    CAST(COALESCE(NULLIF(s1.Service_Amount, 0), cf.consultation_fee_1) AS DECIMAL(10,2)) AS ConsultationFee1,
                    CAST(COALESCE(NULLIF(s2.Service_Amount, 0), cf.consultation_fee_2) AS DECIMAL(10,2)) AS ConsultationFee2,
                    cf.Max_Consultations AS MaxConsultations,
                    cf.Max_Validation_Days AS ValidDays,
                    COALESCE(cf.FirstConstDeptID, 1) AS FirstConstDeptId,
                    COALESCE(cf.FirstConstSerID, 1) AS FirstConstSerId,
                    COALESCE(cf.NextConstDeptID, COALESCE(cf.FirstConstDeptID, 1)) AS NextConstDeptId,
                    COALESCE(cf.NextConstSerID, 2) AS NextConstSerId
                FROM rt_consultation_fees cf
                LEFT JOIN rt_staff s ON cf.HospitalId = s.HospitalId AND cf.staff_ID = s.staff_ID
                LEFT JOIN rt_service s1 ON s1.HospitalId = cf.HospitalId AND s1.DC_ID = 1 AND s1.Department_ID = cf.FirstConstDeptID AND s1.Service_ID = cf.FirstConstSerID
                LEFT JOIN rt_service s2 ON s2.HospitalId = cf.HospitalId AND s2.DC_ID = 1 AND s2.Department_ID = cf.NextConstDeptID AND s2.Service_ID = cf.NextConstSerID
                WHERE cf.HospitalId = @HospitalId AND cf.staff_ID = @StaffId
                LIMIT 1";

            var doc = await conn.QueryFirstOrDefaultAsync<DoctorCatalogDto>(docSql, new { HospitalId = hospitalId, StaffId = staffId });
            if (doc == null)
            {
                return new ConsultationEligibilityDto
                {
                    HospitalPID = hospitalPid,
                    StaffId = staffId,
                    StaffName = "Consultant",
                    FirstVisitFee = 300,
                    FollowUpFee = 150,
                    RecommendedFee = 300,
                    VisitTypeLabel = "First Consultation",
                    ConsultationChargesPolicy = policy,
                    NextTokenNumber = 1
                };
            }

            var validDays = doc.ValidDays > 0 ? doc.ValidDays : 7;
            var maxCons = doc.MaxConsultations > 0 ? doc.MaxConsultations : 2;

            var historySql = @"
                SELECT COUNT(*) AS VisitCount, MAX(Billing_Date) AS LastVisitDate
                FROM rt_billing_master
                WHERE HospitalId = @HospitalId
                  AND PID = @HospitalPID
                  AND (@Policy <> 'SpecificDoctor' OR Staff_ID = @StaffId)
                  AND DC_ID = 1
                  AND Status = 'a'
                  AND Billing_Date >= DATE_SUB(CURDATE(), INTERVAL @ValidDays DAY)";

            var history = await conn.QueryFirstOrDefaultAsync<dynamic>(historySql, new
            {
                HospitalId = hospitalId,
                HospitalPID = hospitalPid.Trim(),
                StaffId = staffId,
                Policy = policy,
                ValidDays = validDays
            });

            int visitCount = history?.VisitCount != null ? Convert.ToInt32(history.VisitCount) : 0;
            DateTime? lastVisit = history?.LastVisitDate != null ? Convert.ToDateTime(history.LastVisitDate) : null;
            int? daysSince = lastVisit.HasValue ? (int)(DateTime.Today - lastVisit.Value.Date).TotalDays : null;

            // Legacy ConsultationBilling.vb CheckRegistration modulo rule:
            // If visitCount > 0 within Max_Validation_Days and (visitCount % maxCons) != 0 => Follow-Up
            bool isFollowUp = visitCount > 0 && (maxCons <= 0 || (visitCount % maxCons) != 0);
            decimal recommendedFee = isFollowUp ? doc.ConsultationFee2 : doc.ConsultationFee1;

            var nextToken = await conn.ExecuteScalarAsync<int>(
                @"SELECT COALESCE(LastTokenNo, 0) + 1 FROM rt_daily_token 
                  WHERE HospitalId = @HospitalId AND TokenDate = CURDATE() AND ScopeKey = @ScopeKey",
                new { HospitalId = hospitalId, ScopeKey = $"DOC_{staffId}" });

            if (nextToken <= 0) nextToken = 1;

            return new ConsultationEligibilityDto
            {
                HospitalPID = hospitalPid,
                StaffId = staffId,
                StaffName = doc.StaffName,
                IsFollowUpEligible = isFollowUp,
                PreviousVisitsInWindow = visitCount,
                LastVisitDate = lastVisit,
                DaysSinceLastVisit = daysSince,
                MaxValidationDays = validDays,
                MaxConsultations = maxCons,
                FirstVisitFee = doc.ConsultationFee1,
                FollowUpFee = doc.ConsultationFee2,
                RecommendedFee = recommendedFee,
                RecommendedDeptId = isFollowUp ? doc.NextConstDeptId : doc.FirstConstDeptId,
                RecommendedServiceId = isFollowUp ? doc.NextConstSerId : doc.FirstConstSerId,
                VisitTypeLabel = isFollowUp
                    ? $"Follow-Up Visit #{(visitCount % maxCons) + 1} of {maxCons} (Within {validDays} Days)"
                    : "First Consultation",
                ConsultationChargesPolicy = policy,
                NextTokenNumber = nextToken
            };
        }

        public async Task<BillReceiptResponseDto> CreateBillAsync(long hospitalId, CreateBillRequest request)
        {
            // LicMgr Receipt Pack Guard: ensure hospital has remaining receipts in its license pack
            await _saasService.EnsureReceiptQuotaAvailableAsync(hospitalId);
            var license = await _saasService.GetTenantLicenseAsync(hospitalId);
            bool accountSplittingEnabled = license.Features.TryGetValue("account_splitting", out var spOn) && spOn;

            using var conn = CreateBillingConn();
            conn.Open();
            using var tx = conn.BeginTransaction();

            try
            {
                if (request.Items == null || request.Items.Count == 0)
                {
                    throw new ArgumentException("At least one billing service item is required.");
                }

                // =========================================================================
                // 1. RESOLVE RECEIPT REGISTER (RR_ID) & SINGLE-REGISTER-PER-BILL VALIDATION
                // =========================================================================
                var fallbackRrId = await conn.ExecuteScalarAsync<int?>(
                    "SELECT RR_ID FROM rt_receipt_register WHERE HospitalId = @HospitalId AND Status = 'Active' ORDER BY RR_ID LIMIT 1",
                    new { HospitalId = hospitalId }, tx) ?? 1;

                async Task<int> ResolveRegisterForItemAsync(int dcId, int deptId, string? staffId)
                {
                    if (dcId == 2 && !string.IsNullOrWhiteSpace(staffId))
                    {
                        var staffSpecific = await conn.ExecuteScalarAsync<int?>(@"
                            SELECT RR_ID FROM rt_register_department
                            WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId AND Staff_ID = @StaffId
                            LIMIT 1",
                            new { HospitalId = hospitalId, DcId = dcId, DeptId = deptId, StaffId = staffId.Trim() }, tx);
                        if (staffSpecific.HasValue) return staffSpecific.Value;
                    }

                    var deptWildcard = await conn.ExecuteScalarAsync<int?>(@"
                        SELECT RR_ID FROM rt_register_department
                        WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId AND Staff_ID = '%'
                        LIMIT 1",
                        new { HospitalId = hospitalId, DcId = dcId, DeptId = deptId }, tx);
                    if (deptWildcard.HasValue) return deptWildcard.Value;

                    var dcAny = await conn.ExecuteScalarAsync<int?>(@"
                        SELECT RR_ID FROM rt_register_department
                        WHERE HospitalId = @HospitalId AND DC_ID = @DcId
                        ORDER BY Department_ID LIMIT 1",
                        new { HospitalId = hospitalId, DcId = dcId }, tx);
                    return dcAny ?? fallbackRrId;
                }

                int resolvedRrId;
                if (request.BillingCategoryId == 4)
                {
                    // IPD Final Discharge consolidates Room Rent (DC_ID=4) + converted Credit Investigations (DC_ID=3) into IPD Register
                    var ipdItem = request.Items.FirstOrDefault(i => i.DcId == 4) ?? request.Items[0];
                    resolvedRrId = await ResolveRegisterForItemAsync(4, ipdItem.DepartmentId > 0 ? ipdItem.DepartmentId : 1, request.DoctorStaffId);
                }
                else
                {
                    var itemRegisters = new HashSet<int>();
                    foreach (var it in request.Items)
                    {
                        int iDc = it.DcId > 0 ? it.DcId : request.BillingCategoryId;
                        int iDept = it.DepartmentId > 0 ? it.DepartmentId : 1;
                        int rr = await ResolveRegisterForItemAsync(iDc, iDept, it.DoctorStaffId ?? request.DoctorStaffId);
                        itemRegisters.Add(rr);
                    }

                    if (itemRegisters.Count > 1)
                    {
                        var regNames = (await conn.QueryAsync<string>(
                            "SELECT Name FROM rt_receipt_register WHERE HospitalId = @HospitalId AND RR_ID IN @Ids ORDER BY RR_ID",
                            new { HospitalId = hospitalId, Ids = itemRegisters.ToArray() }, tx)).ToList();
                        throw new ArgumentException(
                            $"Single-Register Rule Violation: Cannot combine services from different Receipt Registers ({string.Join(" + ", regNames)}) on one bill. Please bill each register separately.");
                    }

                    resolvedRrId = itemRegisters.First();
                }

                // Atomically increment per-register sequential Receipt_Number
                var regRowsUpdated = await conn.ExecuteAsync(@"
                    UPDATE rt_receipt_register
                    SET LastReceiptNumber = CASE WHEN LastReceiptNumber < StartingNumber - 1 THEN StartingNumber ELSE LastReceiptNumber + 1 END
                    WHERE HospitalId = @HospitalId AND RR_ID = @RrId",
                    new { HospitalId = hospitalId, RrId = resolvedRrId }, tx);

                // Calculate totals
                decimal grossAmount = 0m;
                decimal itemDiscounts = 0m;
                foreach (var item in request.Items)
                {
                    if (item.Quantity <= 0) item.Quantity = 1;
                    grossAmount += item.Quantity * item.UnitAmount;
                    itemDiscounts += item.DiscountAmount;
                }

                decimal totalDiscount = itemDiscounts + request.BillLevelDiscount;
                decimal netPayable = Math.Max(0m, grossAmount - totalDiscount);

                // Normalize payments
                if (request.Payments == null || request.Payments.Count == 0)
                {
                    request.Payments = new List<PaymentSplitDto>
                    {
                        new PaymentSplitDto
                        {
                            PaymentMode = request.IsCreditBill ? "CREDIT" : "CASH",
                            Amount = netPayable,
                            CashTendered = request.IsCreditBill ? null : netPayable,
                            ChangeReturned = 0m,
                            PaymentStatus = request.IsCreditBill ? "PENDING" : "SUCCESS"
                        }
                    };
                }

                var distinctModes = request.Payments
                    .Where(p => p.Amount > 0 || request.Payments.Count == 1)
                    .Select(p => p.PaymentMode.ToUpperInvariant())
                    .Distinct()
                    .ToList();

                string modeSummary = request.IsCreditBill
                    ? "CREDIT"
                    : distinctModes.Count > 1
                        ? $"SPLIT ({string.Join("+", distinctModes)})"
                        : distinctModes.FirstOrDefault() ?? "CASH";

                // Generate next IntRecptNo for this HospitalId
                var intRecptNo = await conn.ExecuteScalarAsync<int>(
                    "SELECT IFNULL(MAX(IntRecptNo), 0) + 1 FROM rt_billing_master WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId }, tx);

                int regReceiptNo = regRowsUpdated > 0
                    ? await conn.ExecuteScalarAsync<int>(
                        "SELECT LastReceiptNumber FROM rt_receipt_register WHERE HospitalId = @HospitalId AND RR_ID = @RrId",
                        new { HospitalId = hospitalId, RrId = resolvedRrId }, tx)
                    : intRecptNo;

                // =========================================================================
                // 2. OPD REGISTER (PR_ID) & FOLLOW-UP CASE NUMBER REUSE (CONSULTATION DC=1)
                // =========================================================================
                int? resolvedPrId = null;
                string? opdCaseNo = null;
                bool isReusedFollowUp = false;

                if (request.BillingCategoryId == 1)
                {
                    int consDeptId = request.Items[0].DepartmentId > 0 ? request.Items[0].DepartmentId : 1;
                    resolvedPrId = await conn.ExecuteScalarAsync<int?>(@"
                        SELECT PR_ID FROM rt_opd_register_department
                        WHERE HospitalId = @HospitalId AND DC_ID = 1 AND Department_ID = @DeptId
                        LIMIT 1",
                        new { HospitalId = hospitalId, DeptId = consDeptId }, tx)
                        ?? await conn.ExecuteScalarAsync<int?>(
                            "SELECT PR_ID FROM rt_opd_register WHERE HospitalId = @HospitalId AND Status = 'Active' ORDER BY PR_ID LIMIT 1",
                            new { HospitalId = hospitalId }, tx);

                    if (resolvedPrId.HasValue)
                    {
                        var opdReg = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                            SELECT PR_ID, PrefixCode, ResetPolicy, LastCaseNumber, LastResetDate
                            FROM rt_opd_register
                            WHERE HospitalId = @HospitalId AND PR_ID = @PrId FOR UPDATE",
                            new { HospitalId = hospitalId, PrId = resolvedPrId.Value }, tx);

                        if (opdReg != null)
                        {
                            var policy = await conn.ExecuteScalarAsync<string?>(
                                "SELECT COALESCE(ConsultationChargesPolicy, 'SpecificDoctor') FROM rt_tenant_settings WHERE HospitalId = @HospitalId",
                                new { HospitalId = hospitalId }, tx) ?? "SpecificDoctor";

                            var feeCfg = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                                SELECT Max_Consultations, Max_Validation_Days FROM rt_consultation_fees
                                WHERE HospitalId = @HospitalId AND staff_ID = @StaffId LIMIT 1",
                                new { HospitalId = hospitalId, StaffId = request.DoctorStaffId ?? "1" }, tx);

                            int validDays = feeCfg?.Max_Validation_Days != null && Convert.ToInt32(feeCfg.Max_Validation_Days) > 0
                                ? Convert.ToInt32(feeCfg.Max_Validation_Days) : 7;
                            int maxCons = feeCfg?.Max_Consultations != null && Convert.ToInt32(feeCfg.Max_Consultations) > 0
                                ? Convert.ToInt32(feeCfg.Max_Consultations) : 2;

                            int priorVisits = await conn.ExecuteScalarAsync<int>(@"
                                SELECT COUNT(*) FROM rt_billing_master
                                WHERE HospitalId = @HospitalId AND PID = @PID AND DC_ID = 1 AND Status = 'a'
                                  AND (@Policy <> 'SpecificDoctor' OR Staff_ID = @StaffId)
                                  AND Billing_Date >= DATE_SUB(CURDATE(), INTERVAL @ValidDays DAY)",
                                new { HospitalId = hospitalId, PID = request.HospitalPID.Trim(), Policy = policy, StaffId = request.DoctorStaffId ?? "1", ValidDays = validDays }, tx);

                            bool eligibleFollowUp = priorVisits > 0 && (maxCons <= 0 || (priorVisits % maxCons) != 0);
                            if (eligibleFollowUp)
                            {
                                var prevCaseNo = await conn.ExecuteScalarAsync<string?>(@"
                                    SELECT OpdCaseNo FROM rt_opd_case_register
                                    WHERE HospitalId = @HospitalId AND PID = @PID AND PR_ID = @PrId
                                      AND (@Policy <> 'SpecificDoctor' OR Staff_ID = @StaffId)
                                      AND CaseDate >= DATE_SUB(CURDATE(), INTERVAL @ValidDays DAY)
                                    ORDER BY IntRecptNo DESC LIMIT 1",
                                    new { HospitalId = hospitalId, PID = request.HospitalPID.Trim(), PrId = resolvedPrId.Value, Policy = policy, StaffId = request.DoctorStaffId ?? "1", ValidDays = validDays }, tx);

                                if (!string.IsNullOrWhiteSpace(prevCaseNo))
                                {
                                    opdCaseNo = prevCaseNo;
                                    isReusedFollowUp = true;
                                }
                            }

                            if (string.IsNullOrWhiteSpace(opdCaseNo))
                            {
                                string resetPolicy = ((string?)opdReg.ResetPolicy ?? "YEARLY").ToUpperInvariant();
                                DateTime? lastReset = opdReg.LastResetDate != null ? Convert.ToDateTime(opdReg.LastResetDate) : null;
                                int lastNum = Convert.ToInt32(opdReg.LastCaseNumber);
                                bool shouldReset = resetPolicy switch
                                {
                                    "MONTHLY" => !lastReset.HasValue || lastReset.Value.Year < DateTime.Today.Year || lastReset.Value.Month < DateTime.Today.Month,
                                    "YEARLY" => !lastReset.HasValue || lastReset.Value.Year < DateTime.Today.Year,
                                    _ => false
                                };
                                int nextCaseNum = shouldReset ? 1 : lastNum + 1;
                                await conn.ExecuteAsync(@"
                                    UPDATE rt_opd_register SET LastCaseNumber = @NextNum, LastResetDate = CURDATE()
                                    WHERE HospitalId = @HospitalId AND PR_ID = @PrId",
                                    new { HospitalId = hospitalId, PrId = resolvedPrId.Value, NextNum = nextCaseNum }, tx);

                                string opdPrefix = (string?)opdReg.PrefixCode ?? "OPD";
                                opdCaseNo = $"{opdPrefix}-{nextCaseNum:D4}";
                            }
                        }
                    }
                }

                // Generate daily token
                string tokenScope = !string.IsNullOrWhiteSpace(request.DoctorStaffId)
                    ? $"DOC_{request.DoctorStaffId}"
                    : $"CAT_{request.BillingCategoryId}";

                await conn.ExecuteAsync(
                    @"INSERT INTO rt_daily_token (HospitalId, TokenDate, ScopeKey, LastTokenNo, IntRecptNo)
                      VALUES (@HospitalId, CURDATE(), @ScopeKey, 1, @IntRecptNo)
                      ON DUPLICATE KEY UPDATE LastTokenNo = LastTokenNo + 1, IntRecptNo = @IntRecptNo",
                    new { HospitalId = hospitalId, ScopeKey = tokenScope, IntRecptNo = intRecptNo }, tx);

                var tokenNo = await conn.ExecuteScalarAsync<int>(
                    @"SELECT LastTokenNo FROM rt_daily_token 
                      WHERE HospitalId = @HospitalId AND TokenDate = CURDATE() AND ScopeKey = @ScopeKey",
                    new { HospitalId = hospitalId, ScopeKey = tokenScope }, tx);

                int reducedPct = grossAmount > 0 ? (int)Math.Round((totalDiscount / grossAmount) * 100m) : 0;

                // Insert into rt_billing_master (stores per-register RR_ID & Receipt_Number!)
                var insertMasterSql = @"
                    INSERT INTO rt_billing_master (
                        HospitalId, IntRecptNo, PID, Billing_Date, Billing_Time,
                        Receipt_Number, Staff_ID, Total_Amount, Billing_Description,
                        DC_ID, Detail_ServiceAmount2, Transaction_Mode,
                        Insert_UserID, Update_UserID, Advance, Status,
                        RR_ID, Percentage, SerReceiptNo, Ref_Doctor,
                        PI_GroupID, PI_SubGroupID, PayStatus, ReducedPercentage
                    ) VALUES (
                        @HospitalId, @IntRecptNo, @PID, CURDATE(), CURTIME(),
                        @ReceiptNumber, @StaffId, @TotalAmount, @Description,
                        @DcId, @TokenNo, @TransactionMode,
                        @UserId, @UserId, 0.00, 'a',
                        @RrId, 100, @SerReceiptNo, @RefDoctorId,
                        @PatientGroupId, 1, @PayStatus, @ReducedPercentage
                    )";

                await conn.ExecuteAsync(insertMasterSql, new
                {
                    HospitalId = hospitalId,
                    IntRecptNo = intRecptNo,
                    PID = request.HospitalPID.Trim(),
                    ReceiptNumber = regReceiptNo,
                    StaffId = string.IsNullOrWhiteSpace(request.DoctorStaffId) ? "1" : request.DoctorStaffId,
                    TotalAmount = netPayable,
                    Description = string.IsNullOrWhiteSpace(request.Description)
                        ? GetCategoryDefaultDescription(request.BillingCategoryId)
                        : request.Description,
                    DcId = request.BillingCategoryId,
                    TokenNo = tokenNo,
                    TransactionMode = modeSummary,
                    UserId = request.CashierUserId,
                    RrId = resolvedRrId,
                    SerReceiptNo = request.BillingCategoryId == 4 ? 0 : intRecptNo,
                    RefDoctorId = request.RefDoctorId <= 0 ? 1 : request.RefDoctorId,
                    PatientGroupId = request.PatientGroupId <= 0 ? 1 : request.PatientGroupId,
                    PayStatus = request.IsCreditBill ? "c" : "f",
                    ReducedPercentage = reducedPct
                }, tx);

                // Persist OPD Case Register link if Consultation
                if (resolvedPrId.HasValue && !string.IsNullOrWhiteSpace(opdCaseNo))
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_opd_case_register (HospitalId, IntRecptNo, PR_ID, PID, Staff_ID, OpdCaseNo, IsReusedFollowUp, CaseDate)
                        VALUES (@HospitalId, @IntRecptNo, @PrId, @PID, @StaffId, @OpdCaseNo, @Reused, CURDATE())",
                        new
                        {
                            HospitalId = hospitalId,
                            IntRecptNo = intRecptNo,
                            PrId = resolvedPrId.Value,
                            PID = request.HospitalPID.Trim(),
                            StaffId = string.IsNullOrWhiteSpace(request.DoctorStaffId) ? "1" : request.DoctorStaffId,
                            OpdCaseNo = opdCaseNo,
                            Reused = isReusedFollowUp ? 1 : 0
                        }, tx);
                }

                // Pre-compute effective net per line item (prorating BillLevelDiscount proportionally so splits reconcile to exact NetPayable!)
                decimal totalItemsNetBeforeBillDisc = request.Items.Sum(i => i.NetAmount);
                var effectiveLineNets = new decimal[request.Items.Count];
                decimal runningEffectiveSum = 0m;
                for (int idx = 0; idx < request.Items.Count; idx++)
                {
                    if (idx == request.Items.Count - 1)
                    {
                        effectiveLineNets[idx] = Math.Max(0m, Math.Round(netPayable - runningEffectiveSum, 2));
                    }
                    else if (request.BillLevelDiscount > 0m && totalItemsNetBeforeBillDisc > 0m)
                    {
                        decimal shareOfBillDisc = Math.Round(request.BillLevelDiscount * request.Items[idx].NetAmount / totalItemsNetBeforeBillDisc, 2);
                        effectiveLineNets[idx] = Math.Max(0m, Math.Round(request.Items[idx].NetAmount - shareOfBillDisc, 2));
                    }
                    else
                    {
                        effectiveLineNets[idx] = Math.Round(request.Items[idx].NetAmount, 2);
                    }
                    runningEffectiveSum += effectiveLineNets[idx];
                }

                // Insert line items into rt_billing_detail + 3-Tier Hospital vs. Doctor Account Split Ledger
                int slNo = 1;
                for (int itemIdx = 0; itemIdx < request.Items.Count; itemIdx++)
                {
                    var item = request.Items[itemIdx];
                    decimal effectiveLineNet = effectiveLineNets[itemIdx];
                    string lineStaffId = !string.IsNullOrWhiteSpace(item.DoctorStaffId)
                        ? item.DoctorStaffId.Trim()
                        : (!string.IsNullOrWhiteSpace(request.DoctorStaffId) ? request.DoctorStaffId.Trim() : "");

                    int docIdInt = 0;
                    if (!string.IsNullOrWhiteSpace(lineStaffId))
                    {
                        int.TryParse(new string(lineStaffId.Where(char.IsDigit).ToArray()), out docIdInt);
                    }

                    int currentSlNo = slNo++;
                    int resolvedDcId = item.DcId > 0 ? item.DcId : request.BillingCategoryId;
                    int resolvedDeptId = item.DepartmentId > 0 ? item.DepartmentId : 1;
                    int resolvedServiceId = item.ServiceId > 0 ? item.ServiceId : 1;

                    // Resolve 3-Tier Hospital Account vs. Doctor Account Split (PREMIUM & SUPER_PREMIUM; STARTER = 100% Account 1)
                    var splits = new List<(int AccountId, decimal Percentage)>();
                    if (accountSplittingEnabled)
                    {
                        // Tier 1: Exact (DC_ID, Department_ID, Service_ID, Staff_ID) override
                        if (!string.IsNullOrWhiteSpace(lineStaffId))
                        {
                            splits = (await conn.QueryAsync<(int AccountId, decimal Percentage)>(@"
                                SELECT Account_ID AS AccountId, Percentage
                                FROM rt_service_account_split
                                WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId
                                  AND Service_ID = @ServiceId AND Staff_ID = @StaffId AND Status = 'a'
                                ORDER BY Account_ID",
                                new { HospitalId = hospitalId, DcId = resolvedDcId, DeptId = resolvedDeptId, ServiceId = resolvedServiceId, StaffId = lineStaffId }, tx)).ToList();
                        }

                        // Tier 2: Service-Wide split (DC_ID, Department_ID, Service_ID, Staff_ID = '')
                        if (splits.Count == 0)
                        {
                            splits = (await conn.QueryAsync<(int AccountId, decimal Percentage)>(@"
                                SELECT Account_ID AS AccountId, Percentage
                                FROM rt_service_account_split
                                WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId
                                  AND Service_ID = @ServiceId AND Staff_ID = '' AND Status = 'a'
                                ORDER BY Account_ID",
                                new { HospitalId = hospitalId, DcId = resolvedDcId, DeptId = resolvedDeptId, ServiceId = resolvedServiceId }, tx)).ToList();
                        }

                        // Tier 3 (Consultation DC=1 & OPD DC=2): Doctor Default Hospital/Doctor Split (DC=0, Dept=0, Srv=0, Staff_ID)
                        if (splits.Count == 0 && (resolvedDcId == 1 || resolvedDcId == 2) && !string.IsNullOrWhiteSpace(lineStaffId))
                        {
                            splits = (await conn.QueryAsync<(int AccountId, decimal Percentage)>(@"
                                SELECT Account_ID AS AccountId, Percentage
                                FROM rt_service_account_split
                                WHERE HospitalId = @HospitalId AND DC_ID = 0 AND Department_ID = 0
                                  AND Service_ID = 0 AND Staff_ID = @StaffId AND Status = 'a'
                                ORDER BY Account_ID",
                                new { HospitalId = hospitalId, StaffId = lineStaffId }, tx)).ToList();
                        }

                        // Tier 4: Department Default Account (rt_account_department)
                        if (splits.Count == 0)
                        {
                            var deptAcct = await conn.ExecuteScalarAsync<int?>(@"
                                SELECT Account_ID FROM rt_account_department
                                WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId",
                                new { HospitalId = hospitalId, DcId = resolvedDcId, DeptId = resolvedDeptId }, tx);
                            if (deptAcct.HasValue)
                                splits.Add((deptAcct.Value, 100.00m));
                        }
                    }

                    // Tier 5 (Starter or Fallback): 100% Hospital Main Account (#1)
                    if (splits.Count == 0)
                    {
                        splits.Add((1, 100.00m));
                    }

                    int primaryAccountId = splits[0].AccountId;

                    var insertDetailSql = @"
                        INSERT INTO rt_billing_detail (
                            HospitalId, IntRecptNo, Service_Slno, DC_ID, Department_ID, Service_ID,
                            Notes, Service_Amount, Discount, Account_ID, Status, Percentage,
                            ADVANCE, Margin, Doc_ID, InsuranceGroupID, InsuranceSubGrpID,
                            serviceConcStatus, serviceAdvance, serviceAdvanceStatus,
                            ServiceUnitAmt, ServiceQty
                        ) VALUES (
                            @HospitalId, @IntRecptNo, @SlNo, @DcId, @DepartmentId, @ServiceId,
                            @Notes, @ServiceAmount, @Discount, @PrimaryAcctId, 'a', 100,
                            0.00, 0.00, @DocId, @GroupId, 1,
                            @ConcStatus, 0.00, 'i',
                            @UnitAmount, @Quantity
                        )";

                    await conn.ExecuteAsync(insertDetailSql, new
                    {
                        HospitalId = hospitalId,
                        IntRecptNo = intRecptNo,
                        SlNo = currentSlNo,
                        DcId = resolvedDcId,
                        DepartmentId = resolvedDeptId,
                        ServiceId = resolvedServiceId,
                        Notes = string.IsNullOrWhiteSpace(item.Notes) ? item.ServiceName : $"{item.ServiceName} - {item.Notes}",
                        ServiceAmount = item.NetAmount,
                        Discount = item.DiscountAmount,
                        PrimaryAcctId = primaryAccountId,
                        DocId = docIdInt,
                        GroupId = request.PatientGroupId <= 0 ? 1 : request.PatientGroupId,
                        ConcStatus = item.DiscountAmount > 0 ? "a" : "i",
                        UnitAmount = (double)item.UnitAmount,
                        Quantity = item.Quantity
                    }, tx);

                    // Write exact paisa-reconciled Hospital Account vs. Doctor Account split rows into rt_account_billing_details
                    decimal allocatedSplitSum = 0m;
                    for (int spIdx = 0; spIdx < splits.Count; spIdx++)
                    {
                        var sp = splits[spIdx];
                        decimal splitAmt = (spIdx == splits.Count - 1)
                            ? Math.Round(effectiveLineNet - allocatedSplitSum, 2)
                            : Math.Round(effectiveLineNet * sp.Percentage / 100m, 2);
                        allocatedSplitSum += splitAmt;

                        await conn.ExecuteAsync(@"
                            INSERT INTO rt_account_billing_details
                                (HospitalId, IntReceiptNo, Billing_Detail_Slno, Category_Id, Department_Id, Service_Id,
                                 Account_Id, Staff_Id, Percentage, GrossAmount, NetSplitAmount, Billing_Date, Billing_Time, Status)
                            VALUES
                                (@HospitalId, @IntRecptNo, @SlNo, @DcId, @DeptId, @ServiceId,
                                 @AccountId, @StaffId, @Pct, @GrossAmt, @SplitAmt, CURDATE(), CURTIME(), 'a')",
                            new
                            {
                                HospitalId = hospitalId,
                                IntRecptNo = intRecptNo,
                                SlNo = currentSlNo,
                                DcId = resolvedDcId,
                                DeptId = resolvedDeptId,
                                ServiceId = resolvedServiceId,
                                AccountId = sp.AccountId,
                                StaffId = string.IsNullOrWhiteSpace(lineStaffId) ? "1" : lineStaffId,
                                Pct = sp.Percentage,
                                GrossAmt = item.GrossAmount,
                                SplitAmt = splitAmt
                            }, tx);
                    }
                }

                // Insert payment splits into rt_billing_payment
                foreach (var p in request.Payments)
                {
                    var insertPaymentSql = @"
                        INSERT INTO rt_billing_payment (
                            HospitalId, IntRecptNo, ReceiptNumber, PaymentMode, Amount,
                            CashTendered, ChangeReturned, UpiVpa, UpiApp, UpiTransactionRef,
                            CardType, CardNetwork, CardLast4, CardAuthCode, CardTerminalId,
                            ChequeOrBankRef, PaymentStatus, Notes, CollectedBy, CollectedAt
                        ) VALUES (
                            @HospitalId, @IntRecptNo, @ReceiptNumber, @PaymentMode, @Amount,
                            @CashTendered, @ChangeReturned, @UpiVpa, @UpiApp, @UpiTransactionRef,
                            @CardType, @CardNetwork, @CardLast4, @CardAuthCode, @CardTerminalId,
                            @ChequeOrBankRef, @PaymentStatus, @Notes, @CollectedBy, NOW()
                        )";

                    await conn.ExecuteAsync(insertPaymentSql, new
                    {
                        HospitalId = hospitalId,
                        IntRecptNo = intRecptNo,
                        ReceiptNumber = regReceiptNo,
                        PaymentMode = p.PaymentMode.ToUpperInvariant(),
                        p.Amount,
                        p.CashTendered,
                        p.ChangeReturned,
                        p.UpiVpa,
                        p.UpiApp,
                        p.UpiTransactionRef,
                        p.CardType,
                        p.CardNetwork,
                        p.CardLast4,
                        p.CardAuthCode,
                        p.CardTerminalId,
                        p.ChequeOrBankRef,
                        PaymentStatus = request.IsCreditBill && p.PaymentMode.Equals("CREDIT", StringComparison.OrdinalIgnoreCase)
                            ? "PENDING"
                            : "SUCCESS",
                        p.Notes,
                        CollectedBy = request.CashierUserId
                    }, tx);
                }

                // Emit lightweight integration outbox event for Standalone ABDM M2 Care-Context / FHIR sync
                string outboxEventType = request.BillingCategoryId switch
                {
                    1 => "OPD_CONSULTATION",
                    3 => "DIAGNOSTIC_BILL",
                    4 => "IPD_DISCHARGED",
                    _ => "INVOICE_ISSUED"
                };
                var itemSummary = string.Join(", ", request.Items.Select(i => i.ServiceName).Take(3));
                var outboxPayload = System.Text.Json.JsonSerializer.Serialize(new
                {
                    intRecptNo,
                    receiptNo = regReceiptNo,
                    dcId = request.BillingCategoryId,
                    billingDate = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                    grossAmount,
                    discountAmount = totalDiscount,
                    netAmount = netPayable,
                    paymentMode = modeSummary,
                    patientGroupId = request.PatientGroupId <= 0 ? 1 : request.PatientGroupId,
                    description = itemSummary
                });
                await conn.ExecuteAsync(@"
                    INSERT IGNORE INTO rt_integration_outbox
                        (HospitalId, EventType, AggregateRef, HospitalPID, PatientName, AbhaNumber, AbhaAddress, DoctorName, HprDoctorId, SummaryText, NetAmount, PayloadJson, DeliveryStatus, CreatedAt)
                    SELECT
                        @HospitalId,
                        @EventType,
                        @AggRef,
                        @Pid,
                        COALESCE(TRIM(CONCAT_WS(' ', pe.TitlePrefix, m.FirstName, m.LastName)), @Pid),
                        pe.AbhaNumber,
                        pe.AbhaAddress,
                        COALESCE(st.staff_name, 'Duty Consultant'),
                        st.HprDoctorId,
                        @Summary,
                        @NetAmt,
                        @Payload,
                        CASE WHEN COALESCE(pe.AbdmShareConsentOptIn, 1) = 1 THEN 'PENDING' ELSE 'OPTED_OUT' END,
                        NOW()
                    FROM (SELECT 1 AS dummy) d
                    LEFT JOIN rt_patient_registration_ext pe ON pe.HospitalId = @HospitalId AND pe.HospitalPID = @Pid
                    LEFT JOIN patients_info.pi_master m ON m.PatientGuid = UUID_TO_BIN(pe.PatientGuid, 1)
                    LEFT JOIN rt_staff st ON st.HospitalId = @HospitalId AND st.staff_ID = @StaffId",
                    new
                    {
                        HospitalId = hospitalId,
                        EventType = outboxEventType,
                        AggRef = $"RCPT-{intRecptNo}",
                        Pid = request.HospitalPID,
                        StaffId = string.IsNullOrWhiteSpace(request.DoctorStaffId) ? "1" : request.DoctorStaffId,
                        Summary = $"{(request.BillingCategoryId == 1 ? "OPD Consultation" : request.BillingCategoryId == 3 ? "Lab / Investigation" : "Hospital Bill")} • Receipt #{regReceiptNo} • {itemSummary}",
                        NetAmt = netPayable,
                        Payload = outboxPayload
                    }, tx);

                tx.Commit();

                return (await GetBillReceiptAsync(hospitalId, intRecptNo))!;
            }
            catch
            {
                tx.Rollback();
                throw;
            }
        }

        public async Task<BillReceiptResponseDto?> GetBillReceiptAsync(long hospitalId, int intRecptNo)
        {
            using var conn = CreateBillingConn();

            var masterSql = @"
                SELECT 
                    bm.HospitalId,
                    bm.IntRecptNo,
                    bm.Receipt_Number AS ReceiptNumber,
                    COALESCE(bm.RR_ID, 1) AS ReceiptRegisterId,
                    rr.Name AS ReceiptRegisterName,
                    rr.PrefixCode AS ReceiptRegisterPrefix,
                    ocr.OpdCaseNo,
                    COALESCE(ocr.IsReusedFollowUp, 0) AS IsFollowUpCaseReused,
                    bm.Detail_ServiceAmount2 AS TokenNumber,
                    COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate,
                    DATE_FORMAT(COALESCE(bm.Billing_Time, CURTIME()), '%h:%i %p') AS BillingTime,
                    bm.DC_ID AS BillingCategoryId,
                    COALESCE(dc.DC_Name, 'Billing') AS BillingCategoryName,
                    bm.PID AS HospitalPID,
                    bm.Staff_ID AS DoctorStaffId,
                    s.staff_name AS DoctorName,
                    s.Qualification AS DoctorQualification,
                    rd.DoctorName AS RefDoctorName,
                    COALESCE(pg.GroupName, 'General (Self Pay)') AS PatientGroupName,
                    bm.Total_Amount AS NetPayable,
                    COALESCE(bm.Advance, 0) AS AdvanceAdjusted,
                    bm.Transaction_Mode AS TransactionModeSummary,
                    bm.Status,
                    bm.cancelNote AS CancelNote,
                    COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId
                FROM rt_billing_master bm
                LEFT JOIN rt_receipt_register rr ON rr.HospitalId = bm.HospitalId AND rr.RR_ID = bm.RR_ID
                LEFT JOIN rt_opd_case_register ocr ON ocr.HospitalId = bm.HospitalId AND ocr.IntRecptNo = bm.IntRecptNo
                LEFT JOIN rt_department_category dc ON bm.DC_ID = dc.DC_ID
                LEFT JOIN rt_staff s ON bm.HospitalId = s.HospitalId AND bm.Staff_ID = s.staff_ID
                LEFT JOIN rt_refdoctor_list rd ON bm.HospitalId = rd.HospitalId AND bm.Ref_Doctor = rd.DoctorId
                LEFT JOIN rt_patient_group pg ON bm.HospitalId = pg.HospitalId AND bm.PI_GroupID = pg.GroupID
                WHERE bm.HospitalId = @HospitalId AND bm.IntRecptNo = @IntRecptNo
                LIMIT 1";

            var receipt = await conn.QueryFirstOrDefaultAsync<BillReceiptResponseDto>(masterSql, new
            {
                HospitalId = hospitalId,
                IntRecptNo = intRecptNo
            });

            if (receipt == null) return null;

            // Load Tenant settings & per-register letterhead (when per_register_titles enabled on PREMIUM+)
            var tenant = await _catalogService.GetTenantSettingsAsync(hospitalId);
            receipt.Tenant = tenant;
            var prefix = !string.IsNullOrWhiteSpace(receipt.ReceiptRegisterPrefix)
                ? receipt.ReceiptRegisterPrefix
                : (tenant?.ReceiptPrefix ?? "FIN");
            receipt.FormattedReceiptNo = $"{prefix}/{receipt.BillingDate:yyyy}/{receipt.ReceiptNumber:D5}";

            var license = await _saasService.GetTenantLicenseAsync(hospitalId);
            if (license.Features.TryGetValue("per_register_titles", out var prtOn) && prtOn)
            {
                receipt.ReceiptTitle = await conn.QueryFirstOrDefaultAsync<ReceiptTitleDto>(@"
                    SELECT rt.HospitalId, rt.RR_ID AS RrId, rr.Name AS RegisterName,
                           rt.HeaderTitle, rt.SubTitle, rt.AddressLine, rt.City, rt.PinCode,
                           rt.Phone, rt.FooterText, rt.Qualification, rt.Specialisation
                    FROM rt_receipt_title rt
                    LEFT JOIN rt_receipt_register rr ON rr.HospitalId = rt.HospitalId AND rr.RR_ID = rt.RR_ID
                    WHERE rt.HospitalId = @HospitalId AND rt.RR_ID = @RrId
                    LIMIT 1",
                    new { HospitalId = hospitalId, RrId = receipt.ReceiptRegisterId });
            }

            // Load Hospital Account vs. Doctor Account Splits breakdown
            receipt.AccountSplits = (await conn.QueryAsync<ReceiptAccountSplitDto>(@"
                SELECT abd.Account_Id AS AccountId,
                       COALESCE(a.Account_Name, CONCAT('Account #', abd.Account_Id)) AS AccountName,
                       COALESCE(a.Account_type, 'HOSPITAL') AS AccountType,
                       CASE WHEN SUM(ABS(abd.NetSplitAmount)) > 0
                            THEN ROUND(AVG(abd.Percentage), 2)
                            ELSE 100.00 END AS Percentage,
                       SUM(abd.NetSplitAmount) AS Amount
                FROM rt_account_billing_details abd
                LEFT JOIN rt_account a ON a.HospitalId = abd.HospitalId AND a.Account_ID = abd.Account_Id
                WHERE abd.HospitalId = @HospitalId AND abd.IntReceiptNo = @IntRecptNo AND abd.Status = 'a'
                GROUP BY abd.Account_Id, a.Account_Name, a.Account_type
                ORDER BY abd.Account_Id",
                new { HospitalId = hospitalId, IntRecptNo = intRecptNo })).ToList();

            // Load Patient details
            var patient = await _patientService.GetPatientByHospitalPidAsync(hospitalId, receipt.HospitalPID);
            if (patient != null)
            {
                receipt.PatientName = patient.FullName;
                receipt.AgeGenderLabel = $"{patient.AgeYears}Y / {patient.SexLabel}";
                receipt.MobileNo = patient.MobileNo;
                receipt.AbhaNumber = patient.AbhaNumber;
                if (!string.IsNullOrEmpty(patient.PatientGroupName))
                    receipt.PatientGroupName = patient.PatientGroupName;
            }
            else
            {
                receipt.PatientName = $"Patient ({receipt.HospitalPID})";
                receipt.AgeGenderLabel = "N/A";
            }

            // Load line items
            var detailSql = @"
                SELECT 
                    bd.Service_Slno AS SlNo,
                    bd.DC_ID AS DcId,
                    bd.Department_ID AS DepartmentId,
                    COALESCE(d.Department_Name, 'General') AS DepartmentName,
                    bd.Service_ID AS ServiceId,
                    COALESCE(NULLIF(TRIM(sv.Service_Name), ''), bd.Notes, 'Medical Service') AS ServiceName,
                    bd.ServiceQty AS Quantity,
                    CAST(CASE WHEN bd.ServiceUnitAmt > 0 THEN bd.ServiceUnitAmt ELSE bd.Service_Amount + bd.Discount END AS DECIMAL(12,2)) AS UnitAmount,
                    bd.Discount AS DiscountAmount,
                    bd.Notes
                FROM rt_billing_detail bd
                LEFT JOIN rt_department d ON bd.HospitalId = d.HospitalId AND bd.DC_ID = d.DC_ID AND bd.Department_ID = d.Department_ID
                LEFT JOIN rt_service sv ON bd.HospitalId = sv.HospitalId AND bd.DC_ID = sv.DC_ID AND bd.Department_ID = sv.Department_ID AND bd.Service_ID = sv.Service_ID
                WHERE bd.HospitalId = @HospitalId AND bd.IntRecptNo = @IntRecptNo AND bd.Service_Amount >= 0
                ORDER BY bd.Service_Slno";

            var items = (await conn.QueryAsync<BillLineItemDto>(detailSql, new { HospitalId = hospitalId, IntRecptNo = intRecptNo })).ToList();
            if (items.Count == 0)
            {
                // Legacy consultation bills that only wrote to rt_billing_master
                items.Add(new BillLineItemDto
                {
                    SlNo = 1,
                    DcId = receipt.BillingCategoryId,
                    DepartmentId = 1,
                    DepartmentName = receipt.BillingCategoryName,
                    ServiceId = 1,
                    ServiceName = receipt.BillingCategoryId == 1
                        ? $"Consultation - {receipt.DoctorName ?? "Specialist"}"
                        : receipt.BillingCategoryName,
                    Quantity = 1,
                    UnitAmount = receipt.NetPayable,
                    DiscountAmount = 0m
                });
            }
            receipt.Items = items;

            // Load payments
            var paymentsSql = @"
                SELECT 
                    PaymentId, PaymentMode, Amount, CashTendered, ChangeReturned,
                    UpiVpa, UpiApp, UpiTransactionRef,
                    CardType, CardNetwork, CardLast4, CardAuthCode, CardTerminalId,
                    ChequeOrBankRef, PaymentStatus, Notes, CollectedAt
                FROM rt_billing_payment
                WHERE HospitalId = @HospitalId AND IntRecptNo = @IntRecptNo
                ORDER BY PaymentId";

            var payments = (await conn.QueryAsync<PaymentSplitDto>(paymentsSql, new { HospitalId = hospitalId, IntRecptNo = intRecptNo })).ToList();
            if (payments.Count == 0)
            {
                payments.Add(new PaymentSplitDto
                {
                    PaymentId = 0,
                    PaymentMode = receipt.TransactionModeSummary.ToUpperInvariant(),
                    Amount = receipt.NetPayable,
                    PaymentStatus = "SUCCESS"
                });
            }
            receipt.Payments = payments;

            receipt.GrossAmount = items.Sum(i => i.Quantity * i.UnitAmount);
            receipt.TotalDiscount = Math.Max(0m, receipt.GrossAmount - receipt.NetPayable);
            bool isCancelledReceipt = string.Equals(receipt.Status, "c", StringComparison.OrdinalIgnoreCase);
            receipt.TotalPaid = isCancelledReceipt
                ? 0m
                : payments.Where(p => p.PaymentStatus == "SUCCESS" && p.PaymentMode != "CREDIT").Sum(p => p.Amount);
            var effectiveDueBase = receipt.BillingCategoryId == 4
                ? Math.Max(0m, receipt.NetPayable - receipt.AdvanceAdjusted)
                : receipt.NetPayable;
            receipt.BalanceDue = isCancelledReceipt ? 0m : Math.Max(0m, effectiveDueBase - receipt.TotalPaid);

            return receipt;
        }

        public async Task<IEnumerable<BillReceiptResponseDto>> GetBillsListAsync(
            long hospitalId,
            DateTime? fromDate,
            DateTime? toDate,
            int? dcId,
            string? paymentMode,
            string? search,
            int limit = 100)
        {
            using var conn = CreateBillingConn();

            var sql = @"
                SELECT 
                    bm.HospitalId,
                    bm.IntRecptNo,
                    bm.Receipt_Number AS ReceiptNumber,
                    COALESCE(bm.RR_ID, 1) AS ReceiptRegisterId,
                    rr.Name AS ReceiptRegisterName,
                    rr.PrefixCode AS ReceiptRegisterPrefix,
                    ocr.OpdCaseNo,
                    COALESCE(ocr.IsReusedFollowUp, 0) AS IsFollowUpCaseReused,
                    bm.Detail_ServiceAmount2 AS TokenNumber,
                    COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate,
                    DATE_FORMAT(COALESCE(bm.Billing_Time, CURTIME()), '%h:%i %p') AS BillingTime,
                    bm.DC_ID AS BillingCategoryId,
                    COALESCE(dc.DC_Name, 'Billing') AS BillingCategoryName,
                    bm.PID AS HospitalPID,
                    COALESCE(CONCAT(m.FirstName, ' ', m.LastName), CONCAT('Patient ', bm.PID)) AS PatientName,
                    CASE WHEN m.AgeYears IS NOT NULL THEN CONCAT(m.AgeYears, 'Y / ', CASE WHEN m.SexAtBirth = 1 THEN 'F' ELSE 'M' END) ELSE '' END AS AgeGenderLabel,
                    ext.EmergencyContact AS MobileNo,
                    bm.Staff_ID AS DoctorStaffId,
                    COALESCE(s.staff_name, 'General') AS DoctorName,
                    s.Qualification AS DoctorQualification,
                    COALESCE(pg.GroupName, 'General') AS PatientGroupName,
                    bm.Total_Amount AS GrossAmount,
                    0.00 AS TotalDiscount,
                    bm.Total_Amount AS NetPayable,
                    bm.Total_Amount AS TotalPaid,
                    0.00 AS BalanceDue,
                    bm.Transaction_Mode AS TransactionModeSummary,
                    bm.Status,
                    bm.cancelNote AS CancelNote,
                    COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId,
                    CONCAT(COALESCE(NULLIF(rr.PrefixCode, ''), ts.ReceiptPrefix, 'FIN'), '/', YEAR(COALESCE(bm.Billing_Date, CURDATE())), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo
                FROM rt_billing_master bm
                LEFT JOIN rt_receipt_register rr ON rr.HospitalId = bm.HospitalId AND rr.RR_ID = bm.RR_ID
                LEFT JOIN rt_opd_case_register ocr ON ocr.HospitalId = bm.HospitalId AND ocr.IntRecptNo = bm.IntRecptNo
                LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                LEFT JOIN rt_department_category dc ON bm.DC_ID = dc.DC_ID
                LEFT JOIN rt_staff s ON bm.HospitalId = s.HospitalId AND bm.Staff_ID = s.staff_ID
                LEFT JOIN rt_patient_group pg ON bm.HospitalId = pg.HospitalId AND bm.PI_GroupID = pg.GroupID
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = bm.HospitalId AND hm.HospitalPID = bm.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                WHERE bm.HospitalId = @HospitalId
                  AND (@FromDate IS NULL OR bm.Billing_Date >= @FromDate)
                  AND (@ToDate IS NULL OR bm.Billing_Date <= @ToDate)
                  AND (@DcId IS NULL OR bm.DC_ID = @DcId)
                  AND (@PaymentMode IS NULL OR @PaymentMode = '' OR bm.Transaction_Mode LIKE CONCAT('%', @PaymentMode, '%'))
                  AND (@Search IS NULL OR @Search = '' 
                       OR bm.PID LIKE CONCAT('%', @Search, '%')
                       OR CAST(bm.Receipt_Number AS CHAR) LIKE CONCAT('%', @Search, '%')
                       OR m.FirstName LIKE CONCAT('%', @Search, '%')
                       OR m.LastName LIKE CONCAT('%', @Search, '%'))
                ORDER BY bm.IntRecptNo DESC
                LIMIT @Limit";

            return await conn.QueryAsync<BillReceiptResponseDto>(sql, new
            {
                HospitalId = hospitalId,
                FromDate = fromDate?.Date,
                ToDate = toDate?.Date,
                DcId = dcId,
                PaymentMode = paymentMode?.Trim(),
                Search = search?.Trim(),
                Limit = limit
            });
        }

        public async Task<bool> CancelBillAsync(long hospitalId, int intRecptNo, CancelBillRequest request)
        {
            // Gate 1: Package Feature Check (legacy frmReceipt.vb blocks Starter/Basic)
            await _saasService.EnsureFeatureAsync(
                hospitalId,
                "receipt_cancellation",
                "Receipt cancellation is not available in Fintal Starter. Upgrade to Fintal Premium to cancel receipts.");

            if (string.IsNullOrWhiteSpace(request.CancelNote))
                throw new ArgumentException("A cancellation reason (CancelNote) is mandatory.");

            using var conn = CreateBillingConn();

            // Gate 2: Cancellable Receipt Category Allowlist (legacy rt_cancellable_receipt)
            var billMeta = await conn.QueryFirstOrDefaultAsync<(int DcId, string DcName)?>(@"
                SELECT bm.DC_ID AS DcId, COALESCE(dc.DC_Name, CONCAT('Category #', bm.DC_ID)) AS DcName
                FROM rt_billing_master bm
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                WHERE bm.HospitalId = @HospitalId AND bm.IntRecptNo = @IntRecptNo",
                new { HospitalId = hospitalId, IntRecptNo = intRecptNo });

            if (billMeta == null) return false;

            var isAllowedCat = await conn.ExecuteScalarAsync<int?>(@"
                SELECT IsCancellable FROM rt_cancellable_receipt
                WHERE HospitalId = @HospitalId AND DC_ID = @DcId",
                new { HospitalId = hospitalId, DcId = billMeta.Value.DcId });

            if (isAllowedCat.HasValue && isAllowedCat.Value == 0)
            {
                throw new InvalidOperationException(
                    $"Cancellation of '{billMeta.Value.DcName}' receipts (DC_ID={billMeta.Value.DcId}) is locked by Hospital Cancellable Receipt Policy. Enable it in Registries & Splits -> Minor Operations.");
            }

            // Gate 3: Account Closure Lock (legacy frmReceipt.vb blocks canceling closed receipts)
            var lastClosedReceipt = await conn.ExecuteScalarAsync<int?>(@"
                SELECT MAX(IntRecptNoFinal) FROM rt_account_close
                WHERE HospitalId = @HospitalId AND Status = 'a'",
                new { HospitalId = hospitalId }) ?? 0;

            if (intRecptNo <= lastClosedReceipt)
            {
                throw new InvalidOperationException(
                    $"Receipt #{intRecptNo} belongs to a closed accounting period (closed up to #{lastClosedReceipt}) and cannot be cancelled.");
            }

            var rows = await conn.ExecuteAsync(
                @"UPDATE rt_billing_master 
                  SET Status = 'c', cancelNote = @CancelNote, cancelDate = CURDATE(), CanceledUserID = @CanceledBy
                  WHERE HospitalId = @HospitalId AND IntRecptNo = @IntRecptNo",
                new
                {
                    HospitalId = hospitalId,
                    IntRecptNo = intRecptNo,
                    request.CancelNote,
                    request.CanceledBy
                });

            await conn.ExecuteAsync(
                @"UPDATE rt_billing_payment
                  SET PaymentStatus = 'CANCELLED'
                  WHERE HospitalId = @HospitalId AND IntRecptNo = @IntRecptNo",
                new { HospitalId = hospitalId, IntRecptNo = intRecptNo });

            await conn.ExecuteAsync(
                @"UPDATE rt_account_billing_details
                  SET Status = 'c'
                  WHERE HospitalId = @HospitalId AND IntReceiptNo = @IntRecptNo",
                new { HospitalId = hospitalId, IntRecptNo = intRecptNo });

            return rows > 0;
        }

        public async Task<DashboardSummaryDto> GetDashboardSummaryAsync(long hospitalId, DateTime? date)
        {
            using var conn = CreateBillingConn();
            var targetDate = (date ?? DateTime.Today).Date;

            var summary = new DashboardSummaryDto { HospitalId = hospitalId };

            // 1. Payment mode totals for target date
            var modeSql = @"
                SELECT 
                    p.PaymentMode,
                    COUNT(DISTINCT p.IntRecptNo) AS TransactionCount,
                    COALESCE(SUM(p.Amount), 0) AS TotalAmount
                FROM rt_billing_payment p
                INNER JOIN rt_billing_master bm ON p.HospitalId = bm.HospitalId AND p.IntRecptNo = bm.IntRecptNo
                WHERE p.HospitalId = @HospitalId
                  AND bm.Billing_Date = @TargetDate
                  AND bm.Status = 'a'
                  AND p.PaymentStatus IN ('SUCCESS', 'PENDING')
                GROUP BY p.PaymentMode";

            var modes = (await conn.QueryAsync<ModeSummaryItem>(modeSql, new { HospitalId = hospitalId, TargetDate = targetDate })).ToList();

            // Fallback for bills that only exist in rt_billing_master without rt_billing_payment rows
            if (modes.Count == 0)
            {
                var fallbackModeSql = @"
                    SELECT 
                        UPPER(Transaction_Mode) AS PaymentMode,
                        COUNT(*) AS TransactionCount,
                        COALESCE(SUM(Total_Amount), 0) AS TotalAmount
                    FROM rt_billing_master
                    WHERE HospitalId = @HospitalId AND Billing_Date = @TargetDate AND Status = 'a'
                    GROUP BY UPPER(Transaction_Mode)";
                modes = (await conn.QueryAsync<ModeSummaryItem>(fallbackModeSql, new { HospitalId = hospitalId, TargetDate = targetDate })).ToList();
            }

            summary.PaymentModeBreakdown = modes;
            summary.TodayCashCollection = modes.Where(m => m.PaymentMode == "CASH").Sum(m => m.TotalAmount);
            summary.TodayUpiCollection = modes.Where(m => m.PaymentMode == "UPI").Sum(m => m.TotalAmount);
            summary.TodayCardCollection = modes.Where(m => m.PaymentMode == "CARD").Sum(m => m.TotalAmount);
            summary.TodayCreditAmount = modes.Where(m => m.PaymentMode == "CREDIT").Sum(m => m.TotalAmount);
            summary.TodayTotalCollection = summary.TodayCashCollection + summary.TodayUpiCollection + summary.TodayCardCollection;

            // 2. Category breakdown
            var catSql = @"
                SELECT 
                    bm.DC_ID AS DcId,
                    COALESCE(dc.DC_Name, 'Other') AS CategoryName,
                    COUNT(*) AS BillCount,
                    COALESCE(SUM(bm.Total_Amount), 0) AS TotalAmount
                FROM rt_billing_master bm
                LEFT JOIN rt_department_category dc ON bm.DC_ID = dc.DC_ID
                WHERE bm.HospitalId = @HospitalId AND bm.Billing_Date = @TargetDate AND bm.Status = 'a'
                GROUP BY bm.DC_ID, dc.DC_Name";

            var cats = (await conn.QueryAsync<CategorySummaryItem>(catSql, new { HospitalId = hospitalId, TargetDate = targetDate })).ToList();
            summary.CategoryBreakdown = cats;
            summary.TodayBillsCount = cats.Sum(c => c.BillCount);
            summary.TodayConsultationsCount = cats.Where(c => c.DcId == 1).Sum(c => c.BillCount);
            summary.TodayOpdProceduresCount = cats.Where(c => c.DcId == 2).Sum(c => c.BillCount);
            summary.TodayInvestigationsCount = cats.Where(c => c.DcId == 3).Sum(c => c.BillCount);

            // 3. Today's discounts
            summary.TodayDiscountAmount = await conn.ExecuteScalarAsync<decimal>(
                @"SELECT COALESCE(SUM(bd.Discount), 0)
                  FROM rt_billing_detail bd
                  INNER JOIN rt_billing_master bm ON bd.HospitalId = bm.HospitalId AND bd.IntRecptNo = bm.IntRecptNo
                  WHERE bd.HospitalId = @HospitalId AND bm.Billing_Date = @TargetDate AND bm.Status = 'a'",
                new { HospitalId = hospitalId, TargetDate = targetDate });

            // 4. Doctor-wise collection breakdown
            var docSql = @"
                SELECT 
                    bm.Staff_ID AS StaffId,
                    COALESCE(s.staff_name, 'General OPD') AS DoctorName,
                    COALESCE(NULLIF(TRIM(s.Specialization), ''), 'Specialist') AS Specialization,
                    COUNT(*) AS PatientCount,
                    COALESCE(SUM(bm.Total_Amount), 0) AS CollectionAmount
                FROM rt_billing_master bm
                LEFT JOIN rt_staff s ON bm.HospitalId = s.HospitalId AND bm.Staff_ID = s.staff_ID
                WHERE bm.HospitalId = @HospitalId AND bm.Billing_Date = @TargetDate AND bm.Status = 'a'
                GROUP BY bm.Staff_ID, s.staff_name, s.Specialization
                ORDER BY CollectionAmount DESC";
            summary.DoctorBreakdown = (await conn.QueryAsync<DoctorSummaryItem>(docSql, new { HospitalId = hospitalId, TargetDate = targetDate })).ToList();

            // 5. Patient counts
            summary.TodayRegistrationsCount = await conn.ExecuteScalarAsync<int>(
                @"SELECT COUNT(*) FROM patients_info.hospitalpatientmap 
                  WHERE HospitalId = @HospitalId AND DATE(RegisteredAt) = @TargetDate",
                new { HospitalId = hospitalId, TargetDate = targetDate });

            summary.TotalRegisteredPatients = await conn.ExecuteScalarAsync<int>(
                @"SELECT COUNT(*) FROM patients_info.hospitalpatientmap 
                  WHERE HospitalId = @HospitalId AND IsCurrent = 1",
                new { HospitalId = hospitalId });

            // 6. Recent receipts
            summary.RecentReceipts = (await GetBillsListAsync(hospitalId, null, null, null, null, null, 12)).ToList();

            return summary;
        }

        private static string GetCategoryDefaultDescription(int dcId) => dcId switch
        {
            1 => "OPD Doctor Consultation",
            2 => "OPD Procedure / Day-Care",
            3 => "Diagnostic Investigation / Lab & Radiology",
            _ => "Hospital Billing"
        };
    }
}
