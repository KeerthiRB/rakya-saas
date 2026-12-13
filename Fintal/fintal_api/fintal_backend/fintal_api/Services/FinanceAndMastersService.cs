using Dapper;
using fintal_api.Constants;
using fintal_api.Models.DTOs;
using MySqlConnector;

namespace fintal_api.Services.Interfaces
{
    public interface IFinanceAndMastersService
    {
        // Dues, Banks & Cheques
        Task<IEnumerable<PendingDueBillDto>> GetPendingDueBillsAsync(long hospitalId, string? hospitalPid = null, string? search = null);
        Task<PatientDueSummaryDto> GetPatientDueSummaryAsync(long hospitalId, string hospitalPid);
        Task<CollectDueResponseDto> CollectDuesAsync(long hospitalId, CollectDueRequest request);
        Task<IEnumerable<BankDto>> GetBanksAsync(long hospitalId);
        Task<BankDto> SaveBankAsync(long hospitalId, BankDto request);
        Task<IEnumerable<ChequeDetailDto>> GetChequesAsync(long hospitalId, string status = "p", int? bankId = null, string? search = null);
        Task<int> EncashChequesAsync(long hospitalId, EncashChequesRequest request);

        // Expenditure
        Task<ExpenditureMastersDto> GetExpenditureMastersAsync(long hospitalId);
        Task<ExpenditureGroupDto> SaveExpenditureGroupAsync(long hospitalId, ExpenditureGroupDto request);
        Task<ExpenditureAgencyDto> SaveExpenditureAgencyAsync(long hospitalId, ExpenditureAgencyDto request);
        Task<ExpenditureHeadDto> SaveExpenditureHeadAsync(long hospitalId, ExpenditureHeadDto request);
        Task<IEnumerable<ExpenditureVoucherDto>> GetExpenditureVouchersAsync(long hospitalId, DateTime? fromDate = null, DateTime? toDate = null, int? accountId = null);
        Task<ExpenditureVoucherDto> CreateExpenditureVoucherAsync(long hospitalId, CreateExpenditureVoucherRequest request);

        // Multi-Account, Splits, Ledger & Closure
        Task<IEnumerable<FinancialAccountDto>> GetAccountsAsync(long hospitalId);
        Task<FinancialAccountDto> SaveAccountAsync(long hospitalId, FinancialAccountDto request);
        Task<IEnumerable<ServiceAccountSplitDto>> GetServiceAccountSplitsAsync(long hospitalId, int? dcId = null);
        Task<bool> SaveServiceAccountSplitsAsync(long hospitalId, SaveServiceAccountSplitsRequest request);
        Task<GeneralLedgerResponseDto> GetGeneralLedgerAsync(long hospitalId, int? accountId = null, DateTime? fromDate = null, DateTime? toDate = null);
        Task<AccountClosureOverviewDto> GetAccountClosureOverviewAsync(long hospitalId);
        Task<AccountClosureDto> ExecuteAccountClosureAsync(long hospitalId, ExecuteAccountClosureRequest request);

        // Patient Groups/SubGroups & Tariffs + Insurance/TPA
        Task<PatientGroupDto> SavePatientGroupAsync(long hospitalId, SavePatientGroupRequest request);
        Task<IEnumerable<PatientSubGroupDto>> GetPatientSubGroupsAsync(long hospitalId, int? groupId = null);
        Task<PatientSubGroupDto> SavePatientSubGroupAsync(long hospitalId, SavePatientSubGroupRequest request);
        Task<IEnumerable<GroupTariffDto>> GetGroupTariffsAsync(long hospitalId, int? groupId = null, int? dcId = null);
        Task<int> SaveGroupTariffAsync(long hospitalId, SaveGroupTariffRequest request);
        Task<decimal> ResolveEffectiveTariffAsync(long hospitalId, int dcId, int deptId, int serviceId, int groupId, int subGroupId);

        Task<IEnumerable<InsuranceGroupDto>> GetInsuranceGroupsAsync(long hospitalId);
        Task<InsuranceGroupDto> SaveInsuranceGroupAsync(long hospitalId, InsuranceGroupDto request);
        Task<IEnumerable<InsuranceSubGroupDto>> GetInsuranceSubGroupsAsync(long hospitalId, int? insGroupId = null);
        Task<InsuranceSubGroupDto> SaveInsuranceSubGroupAsync(long hospitalId, InsuranceSubGroupDto request);
        Task<IEnumerable<InsuranceBundledServiceDto>> GetInsuranceServicesAsync(long hospitalId, int insGroupId, int insSubGroupId);
        Task<IEnumerable<InsuranceBundledServiceDto>> SaveInsuranceServiceAsync(long hospitalId, SaveInsuranceServiceRequest request);

        // Vitals & Clinical Masters
        Task<IEnumerable<BirthRegisterDto>> GetBirthRegisterAsync(long hospitalId, string? search = null);
        Task<BirthRegisterDto> SaveBirthRegisterAsync(long hospitalId, BirthRegisterDto request);
        Task<IEnumerable<DeathRegisterDto>> GetDeathRegisterAsync(long hospitalId, string? search = null);
        Task<DeathRegisterDto> SaveDeathRegisterAsync(long hospitalId, DeathRegisterDto request);
        Task<IEnumerable<DiagnosisDto>> GetDiagnosesAsync(long hospitalId);
        Task<DiagnosisDto> SaveDiagnosisAsync(long hospitalId, DiagnosisDto request);
        Task<IEnumerable<DischargeTypeDto>> GetDischargeTypesAsync(long hospitalId);
        Task<DischargeTypeDto> SaveDischargeTypeAsync(long hospitalId, DischargeTypeDto request);
    }
}

namespace fintal_api.Services
{
    using fintal_api.Services.Interfaces;

    public class FinanceAndMastersService : IFinanceAndMastersService
    {
        private readonly IConfiguration _configuration;
        private readonly ISaasLicenseRbacService _saasService;

        public FinanceAndMastersService(IConfiguration configuration, ISaasLicenseRbacService saasService)
        {
            _configuration = configuration;
            _saasService = saasService;
        }

        private MySqlConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        // =====================================================================
        // 1. DUES, CREDIT COLLECTION, BANKS & CHEQUE ENCASHMENT
        // =====================================================================

        public async Task<IEnumerable<PendingDueBillDto>> GetPendingDueBillsAsync(long hospitalId, string? hospitalPid = null, string? search = null)
        {
            using var conn = CreateBillingConn();
            var sql = @"
                SELECT bm.IntRecptNo,
                       CONCAT(COALESCE(ts.ReceiptPrefix, 'FIN'), '/', YEAR(COALESCE(bm.Billing_Date, CURDATE())), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo,
                       COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate,
                       bm.DC_ID AS DcId,
                       COALESCE(dc.DC_Name, 'Billing') AS CategoryName,
                       bm.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(ext.TitlePrefix, ''), ' ', COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))), ''), CONCAT('Patient ', bm.PID)) AS PatientName,
                       COALESCE((SELECT NumberRaw FROM patients_info.pi_contactnumber pc WHERE pc.PatientGuid = hm.PatientGuid LIMIT 1), ext.EmergencyContact) AS MobileNo,
                       CASE WHEN bm.DC_ID = 5 THEN bm.Total_Amount ELSE GREATEST(0, bm.Total_Amount - COALESCE(bm.Advance, 0)) END AS NetBillAmount,
                       COALESCE((SELECT SUM(p.Amount) FROM rt_billing_payment p WHERE p.HospitalId = bm.HospitalId AND p.IntRecptNo = bm.IntRecptNo AND UPPER(p.PaymentMode) <> 'CREDIT' AND p.PaymentStatus = 'SUCCESS'), 0) AS PaidSoFar,
                       bm.PayStatus,
                       bm.Transaction_Mode AS TransactionMode
                FROM rt_billing_master bm
                LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = bm.HospitalId AND hm.HospitalPID = bm.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                WHERE bm.HospitalId = @HospitalId
                  AND bm.Status = 'a'
                  AND COALESCE(bm.PayStatus, 'f') IN ('u', 'p', 'c')
                  AND (@PID IS NULL OR @PID = '' OR bm.PID = @PID)
                  AND (@Search IS NULL OR @Search = ''
                       OR bm.PID LIKE CONCAT('%', @Search, '%')
                       OR CAST(bm.Receipt_Number AS CHAR) LIKE CONCAT('%', @Search, '%')
                       OR m.FirstName LIKE CONCAT('%', @Search, '%')
                       OR m.LastName LIKE CONCAT('%', @Search, '%'))
                ORDER BY bm.IntRecptNo DESC
                LIMIT 150";

            var rows = (await conn.QueryAsync<PendingDueBillDto>(sql, new
            {
                HospitalId = hospitalId,
                PID = hospitalPid?.Trim(),
                Search = search?.Trim()
            })).ToList();

            foreach (var r in rows)
            {
                r.BalanceDue = Math.Max(0, r.NetBillAmount - r.PaidSoFar);
            }
            return rows.Where(r => r.BalanceDue > 0.01m).ToList();
        }

        public async Task<PatientDueSummaryDto> GetPatientDueSummaryAsync(long hospitalId, string hospitalPid)
        {
            var dues = (await GetPendingDueBillsAsync(hospitalId, hospitalPid)).ToList();
            return new PatientDueSummaryDto
            {
                HospitalPID = hospitalPid,
                PendingBillsCount = dues.Count,
                TotalDueAmount = dues.Sum(d => d.BalanceDue)
            };
        }

        public async Task<CollectDueResponseDto> CollectDuesAsync(long hospitalId, CollectDueRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "due_collection", "Due/Credit collection is available in Fintal Premium and Super Premium.");

            if (request.IntRecptNos == null || request.IntRecptNos.Count == 0)
                throw new ArgumentException("Select at least one pending bill to settle.");
            decimal effectivePayment = request.AmountPaid + request.RoundOff;
            if (effectivePayment <= 0)
                throw new ArgumentException("Payment amount must be greater than zero.");

            var allPending = (await GetPendingDueBillsAsync(hospitalId)).ToDictionary(x => x.IntRecptNo);
            var selectedBills = request.IntRecptNos
                .Where(id => allPending.ContainsKey(id))
                .Select(id => allPending[id])
                .ToList();

            if (selectedBills.Count == 0)
                throw new InvalidOperationException("None of the selected bills have an outstanding balance.");

            decimal totalAvailableDue = selectedBills.Sum(b => b.BalanceDue);
            if (effectivePayment > totalAvailableDue + 0.01m)
                throw new ArgumentException($"Payment ₹{effectivePayment:N2} exceeds selected outstanding balance ₹{totalAvailableDue:N2}.");

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                int nonCashNo = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(NonCashReceiptNo), 0) + 1 FROM rt_cheque_details WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId }, tx);

                string mode = (request.PaymentMode ?? "CASH").Trim().ToUpperInvariant();
                bool isChequeOrDd = mode is "CHEQUE" or "DD";
                decimal remaining = effectivePayment;
                var allocations = new List<DueAllocationItem>();

                // Waterfall settlement (fixes legacy frmReceiptPayment_Credit.vb full-settlement over-allocation bug!)
                foreach (var bill in selectedBills)
                {
                    if (remaining <= 0.005m) break;

                    decimal allocated = Math.Min(remaining, bill.BalanceDue);
                    decimal newRemainingDue = Math.Max(0, bill.BalanceDue - allocated);
                    string newPayStatus = newRemainingDue <= 0.01m ? "f" : "p";

                    await conn.ExecuteAsync(
                        "UPDATE rt_billing_master SET PayStatus = @PayStatus WHERE HospitalId = @HospitalId AND IntRecptNo = @RecptNo",
                        new { HospitalId = hospitalId, PayStatus = newPayStatus, RecptNo = bill.IntRecptNo }, tx);

                    // Record into rt_billing_payment
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_billing_payment (
                            HospitalId, IntRecptNo, ReceiptNumber, PaymentMode, Amount,
                            CashTendered, ChangeReturned, UpiTransactionRef, CardAuthCode, ChequeOrBankRef,
                            PaymentStatus, Notes, CollectedBy, CollectedAt
                        ) VALUES (
                            @HospitalId, @RecptNo, @RecptNo, @Mode, @Amt,
                            @CashT, 0, @UpiRef, @CardRef, @ChqRef,
                            'SUCCESS', @Notes, @By, NOW()
                        )",
                        new
                        {
                            HospitalId = hospitalId,
                            RecptNo = bill.IntRecptNo,
                            Mode = mode,
                            Amt = allocated,
                            CashT = mode == "CASH" ? (decimal?)allocated : null,
                            UpiRef = mode == "UPI" ? request.ReferenceNumber : null,
                            CardRef = mode == "CARD" ? request.ReferenceNumber : null,
                            ChqRef = isChequeOrDd ? request.ReferenceNumber : null,
                            Notes = $"Due Collection #{nonCashNo}" + (string.IsNullOrWhiteSpace(request.Narration) ? "" : $" - {request.Narration}"),
                            By = request.CollectedBy
                        }, tx);

                    // Record into rt_cheque_details for audit & encashment tracking
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_cheque_details (
                            HospitalId, NonCashReceiptNo, IntRecptNo, RecptBillDate, PaymentMode,
                            ChequeNumber, ChequeAmount, RoundOff, ChequeDate, PayableName, Narration,
                            BankId, AccountId, EncashStatus, EncashDate, EncashEntryUser, EncashEntryDate,
                            EncashIntRecptNo, CreateUserId
                        ) VALUES (
                            @HospitalId, @NonCashNo, @RecptNo, @BillDate, @Mode,
                            @ChqNo, @Amt, @RoundOff, @ChqDate, @Payable, @Narr,
                            @BankId, @AcctId, @EncStatus, @EncDate, @EncUser, @EncEntryDate,
                            0, @By
                        )",
                        new
                        {
                            HospitalId = hospitalId,
                            NonCashNo = nonCashNo,
                            RecptNo = bill.IntRecptNo,
                            BillDate = bill.BillingDate,
                            Mode = mode,
                            ChqNo = string.IsNullOrWhiteSpace(request.ReferenceNumber) ? $"DUE-{nonCashNo}" : request.ReferenceNumber,
                            Amt = allocated,
                            RoundOff = request.RoundOff,
                            ChqDate = request.InstrumentDate ?? DateTime.Today,
                            Payable = request.PayableName ?? bill.PatientName,
                            Narr = request.Narration ?? $"Due Settlement for {bill.FormattedReceiptNo}",
                            request.BankId,
                            AcctId = request.AccountId > 0 ? request.AccountId : 1,
                            EncStatus = isChequeOrDd ? "p" : "e",
                            EncDate = isChequeOrDd ? (DateTime?)null : DateTime.Today,
                            EncUser = isChequeOrDd ? null : request.CollectedBy,
                            EncEntryDate = isChequeOrDd ? (DateTime?)null : DateTime.Today,
                            By = request.CollectedBy
                        }, tx);

                    allocations.Add(new DueAllocationItem
                    {
                        IntRecptNo = bill.IntRecptNo,
                        AllocatedAmount = allocated,
                        RemainingDue = newRemainingDue,
                        NewPayStatus = newPayStatus
                    });

                    remaining -= allocated;
                }

                await tx.CommitAsync();
                return new CollectDueResponseDto
                {
                    NonCashReceiptNo = nonCashNo,
                    TotalCollected = allocations.Sum(a => a.AllocatedAmount),
                    Allocations = allocations
                };
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<IEnumerable<BankDto>> GetBanksAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<BankDto>(@"
                SELECT HospitalId, BankId, BankName, BranchName, IfscPrefix, Status
                FROM rt_bank_name WHERE HospitalId = @HospitalId ORDER BY BankId",
                new { HospitalId = hospitalId });
        }

        public async Task<BankDto> SaveBankAsync(long hospitalId, BankDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "cheque_encashment");
            if (string.IsNullOrWhiteSpace(request.BankName))
                throw new ArgumentException("Bank name is required.");

            using var conn = CreateBillingConn();
            if (request.BankId > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_bank_name SET BankName = @BankName, BranchName = @BranchName, IfscPrefix = @IfscPrefix, Status = @Status
                    WHERE HospitalId = @HospitalId AND BankId = @BankId",
                    new { HospitalId = hospitalId, request.BankId, BankName = request.BankName.Trim(), request.BranchName, request.IfscPrefix, Status = request.Status ?? "Active" });
                return (await GetBanksAsync(hospitalId)).First(b => b.BankId == request.BankId);
            }

            var nextId = await conn.ExecuteScalarAsync<int>(
                "SELECT COALESCE(MAX(BankId), 0) + 1 FROM rt_bank_name WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_bank_name (HospitalId, BankId, BankName, BranchName, IfscPrefix, Status)
                VALUES (@HospitalId, @BankId, @BankName, @BranchName, @IfscPrefix, 'Active')",
                new { HospitalId = hospitalId, BankId = nextId, BankName = request.BankName.Trim(), request.BranchName, request.IfscPrefix });
            return (await GetBanksAsync(hospitalId)).First(b => b.BankId == nextId);
        }

        public async Task<IEnumerable<ChequeDetailDto>> GetChequesAsync(long hospitalId, string status = "p", int? bankId = null, string? search = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<ChequeDetailDto>(@"
                SELECT c.SerialNo, c.NonCashReceiptNo, c.IntRecptNo, c.RecptBillDate, c.PaymentMode,
                       c.ChequeNumber, c.ChequeAmount, c.RoundOff, c.ChequeDate, c.PayableName, c.Narration,
                       c.BankId, b.BankName, c.AccountId, a.Account_Name AS AccountName,
                       bm.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))), ''), c.PayableName) AS PatientName,
                       c.EncashStatus, c.EncashDate, c.EncashEntryUser, c.EncashIntRecptNo
                FROM rt_cheque_details c
                LEFT JOIN rt_bank_name b ON b.HospitalId = c.HospitalId AND b.BankId = c.BankId
                LEFT JOIN rt_account a ON a.HospitalId = c.HospitalId AND a.Account_ID = c.AccountId
                LEFT JOIN rt_billing_master bm ON bm.HospitalId = c.HospitalId AND bm.IntRecptNo = c.IntRecptNo
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = bm.HospitalId AND hm.HospitalPID = bm.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                WHERE c.HospitalId = @HospitalId
                  AND (@Status = 'all' OR c.EncashStatus = @Status)
                  AND (@BankId IS NULL OR c.BankId = @BankId)
                  AND (@Search IS NULL OR @Search = ''
                       OR c.ChequeNumber LIKE CONCAT('%', @Search, '%')
                       OR c.PayableName LIKE CONCAT('%', @Search, '%')
                       OR bm.PID LIKE CONCAT('%', @Search, '%'))
                ORDER BY c.SerialNo DESC
                LIMIT 150",
                new { HospitalId = hospitalId, Status = status, BankId = bankId, Search = search?.Trim() });
        }

        public async Task<int> EncashChequesAsync(long hospitalId, EncashChequesRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "cheque_encashment", "Cheque / DD Encashment Clearance is a Fintal Super Premium feature.");
            if (request.SerialNos == null || request.SerialNos.Count == 0)
                throw new ArgumentException("Select at least one pending instrument to mark encashed.");

            var encashDate = (request.EncashDate ?? DateTime.Today).Date;
            if (encashDate > DateTime.Today)
                throw new ArgumentException("Encashment date cannot be in the future.");

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                int nextEncNo = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(EncashIntRecptNo), 0) FROM rt_cheque_details WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId }, tx);

                int updated = 0;
                foreach (var serial in request.SerialNos)
                {
                    nextEncNo++;
                    var rows = await conn.ExecuteAsync(@"
                        UPDATE rt_cheque_details
                        SET EncashStatus = 'e', EncashDate = @EncDate, EncashEntryUser = @By,
                            EncashEntryDate = CURDATE(), EncashIntRecptNo = @EncNo
                        WHERE HospitalId = @HospitalId AND SerialNo = @SerialNo AND EncashStatus = 'p'",
                        new { HospitalId = hospitalId, SerialNo = serial, EncDate = encashDate, By = request.EncashedBy, EncNo = nextEncNo }, tx);
                    updated += rows;
                }

                await tx.CommitAsync();
                return updated;
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        // =====================================================================
        // 2. EXPENDITURE MANAGEMENT (SUPER_PREMIUM)
        // =====================================================================

        public async Task<ExpenditureMastersDto> GetExpenditureMastersAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            var groups = (await conn.QueryAsync<ExpenditureGroupDto>(
                "SELECT Group_ID AS GroupId, Group_Name AS GroupName, Group_Description AS GroupDescription, Status FROM rt_expenditure_groups WHERE HospitalId = @HospitalId ORDER BY Group_ID",
                new { HospitalId = hospitalId })).ToList();
            var agencies = (await conn.QueryAsync<ExpenditureAgencyDto>(
                "SELECT AgencyID AS AgencyId, Name, Phone, GstNo, Description, Status FROM rt_expenditure_agency_name WHERE HospitalId = @HospitalId ORDER BY AgencyID",
                new { HospitalId = hospitalId })).ToList();
            var heads = (await conn.QueryAsync<ExpenditureHeadDto>(@"
                SELECT s.Service_ID AS ServiceId, s.Group_ID AS GroupId, g.Group_Name AS GroupName,
                       s.Service_Name AS ServiceName, s.Service_Description AS ServiceDescription,
                       s.Default_Amount AS DefaultAmount, s.Service_Unit AS ServiceUnit, s.Status
                FROM rt_expenditure_service s
                LEFT JOIN rt_expenditure_groups g ON g.HospitalId = s.HospitalId AND g.Group_ID = s.Group_ID
                WHERE s.HospitalId = @HospitalId ORDER BY s.Service_ID",
                new { HospitalId = hospitalId })).ToList();

            return new ExpenditureMastersDto { Groups = groups, Agencies = agencies, Heads = heads };
        }

        public async Task<ExpenditureGroupDto> SaveExpenditureGroupAsync(long hospitalId, ExpenditureGroupDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "expenditure_module");
            using var conn = CreateBillingConn();
            if (request.GroupId > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE rt_expenditure_groups SET Group_Name = @GroupName, Group_Description = @GroupDescription, Status = @Status WHERE HospitalId = @HospitalId AND Group_ID = @GroupId",
                    new { HospitalId = hospitalId, request.GroupId, request.GroupName, request.GroupDescription, Status = request.Status ?? "a" });
                return request;
            }
            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(Group_ID), 0) + 1 FROM rt_expenditure_groups WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(
                "INSERT INTO rt_expenditure_groups (HospitalId, Group_ID, Group_Name, Group_Description, Status) VALUES (@HospitalId, @Id, @Name, @Desc, 'a')",
                new { HospitalId = hospitalId, Id = nextId, Name = request.GroupName.Trim(), Desc = request.GroupDescription });
            request.GroupId = nextId;
            return request;
        }

        public async Task<ExpenditureAgencyDto> SaveExpenditureAgencyAsync(long hospitalId, ExpenditureAgencyDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "expenditure_module");
            using var conn = CreateBillingConn();
            if (request.AgencyId > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE rt_expenditure_agency_name SET Name = @Name, Phone = @Phone, GstNo = @GstNo, Description = @Description, Status = @Status WHERE HospitalId = @HospitalId AND AgencyID = @AgencyId",
                    new { HospitalId = hospitalId, request.AgencyId, request.Name, request.Phone, request.GstNo, request.Description, Status = request.Status ?? "a" });
                return request;
            }
            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(AgencyID), 0) + 1 FROM rt_expenditure_agency_name WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(
                "INSERT INTO rt_expenditure_agency_name (HospitalId, AgencyID, Name, Phone, GstNo, Description, Status) VALUES (@HospitalId, @Id, @Name, @Phone, @GstNo, @Desc, 'a')",
                new { HospitalId = hospitalId, Id = nextId, Name = request.Name.Trim(), request.Phone, request.GstNo, Desc = request.Description });
            request.AgencyId = nextId;
            return request;
        }

        public async Task<ExpenditureHeadDto> SaveExpenditureHeadAsync(long hospitalId, ExpenditureHeadDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "expenditure_module");
            using var conn = CreateBillingConn();
            if (request.ServiceId > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE rt_expenditure_service SET Group_ID = @GroupId, Service_Name = @ServiceName, Service_Description = @ServiceDescription, Default_Amount = @DefaultAmount, Service_Unit = @ServiceUnit, Status = @Status WHERE HospitalId = @HospitalId AND Service_ID = @ServiceId",
                    new { HospitalId = hospitalId, request.ServiceId, request.GroupId, request.ServiceName, request.ServiceDescription, request.DefaultAmount, request.ServiceUnit, Status = request.Status ?? "a" });
                return request;
            }
            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(Service_ID), 0) + 1 FROM rt_expenditure_service WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(
                "INSERT INTO rt_expenditure_service (HospitalId, Service_ID, Group_ID, Service_Name, Service_Description, Default_Amount, Service_Unit, Status) VALUES (@HospitalId, @Id, @GroupId, @Name, @Desc, @Amt, @Unit, 'a')",
                new { HospitalId = hospitalId, Id = nextId, request.GroupId, Name = request.ServiceName.Trim(), Desc = request.ServiceDescription, Amt = request.DefaultAmount, Unit = request.ServiceUnit ?? "Nos" });
            request.ServiceId = nextId;
            return request;
        }

        public async Task<IEnumerable<ExpenditureVoucherDto>> GetExpenditureVouchersAsync(long hospitalId, DateTime? fromDate = null, DateTime? toDate = null, int? accountId = null)
        {
            using var conn = CreateBillingConn();
            var vouchers = (await conn.QueryAsync<ExpenditureVoucherDto>(@"
                SELECT em.IntRecptNo, em.VoucherNo, em.Billing_Date AS BillingDate,
                       em.Account_ID AS AccountId, COALESCE(a.Account_Name, 'Hospital Acc') AS AccountName,
                       em.Agency_ID AS AgencyId, COALESCE(ag.Name, 'Direct Expense') AS AgencyName,
                       em.PaymentMode, em.ChequeOrRefNo, em.Total_Amount AS TotalAmount,
                       em.ExpDetails, em.Insert_UserID AS InsertUserId
                FROM rt_expenditure_masters em
                LEFT JOIN rt_account a ON a.HospitalId = em.HospitalId AND a.Account_ID = em.Account_ID
                LEFT JOIN rt_expenditure_agency_name ag ON ag.HospitalId = em.HospitalId AND ag.AgencyID = em.Agency_ID
                WHERE em.HospitalId = @HospitalId AND em.Status = 'a'
                  AND (@FromDate IS NULL OR em.Billing_Date >= @FromDate)
                  AND (@ToDate IS NULL OR em.Billing_Date <= @ToDate)
                  AND (@AccountId IS NULL OR em.Account_ID = @AccountId)
                ORDER BY em.IntRecptNo DESC
                LIMIT 150",
                new { HospitalId = hospitalId, FromDate = fromDate?.Date, ToDate = toDate?.Date, AccountId = accountId })).ToList();

            foreach (var v in vouchers)
            {
                v.Items = (await conn.QueryAsync<ExpenditureLineDto>(@"
                    SELECT Group_ID AS GroupId, ExpService_ID AS ExpServiceId, Service_Name AS ServiceName,
                           Quantity, Unit_Amount AS UnitAmount, Notes
                    FROM rt_expenditure_details
                    WHERE HospitalId = @HospitalId AND IntRecptNo = @RecptNo",
                    new { HospitalId = hospitalId, RecptNo = v.IntRecptNo })).ToList();
            }
            return vouchers;
        }

        public async Task<ExpenditureVoucherDto> CreateExpenditureVoucherAsync(long hospitalId, CreateExpenditureVoucherRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "expenditure_module", "Hospital Expenditure management requires Fintal Super Premium.");
            if (request.Items == null || request.Items.Count == 0)
                throw new ArgumentException("Add at least one expenditure line item.");

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                int nextNo = await conn.ExecuteScalarAsync<int>(
                    "SELECT COALESCE(MAX(IntRecptNo), 0) + 1 FROM rt_expenditure_masters WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId }, tx);
                var prefix = await conn.ExecuteScalarAsync<string?>(
                    "SELECT ReceiptPrefix FROM rt_tenant_settings WHERE HospitalId = @HospitalId",
                    new { HospitalId = hospitalId }, tx) ?? "FIN";
                string voucherNo = $"{prefix}-EXP-{nextNo:D4}";
                decimal total = request.Items.Sum(i => Math.Round(Math.Max(0.01m, i.Quantity) * i.UnitAmount, 2));

                await conn.ExecuteAsync(@"
                    INSERT INTO rt_expenditure_masters (
                        HospitalId, IntRecptNo, VoucherNo, Billing_Date, Account_ID, Agency_ID,
                        PaymentMode, ChequeOrRefNo, BankId, Total_Amount, ExpDetails, Status, Insert_UserID
                    ) VALUES (
                        @HospitalId, @No, @VoucherNo, @Date, @AcctId, @AgencyId,
                        @Mode, @Ref, @BankId, @Total, @Details, 'a', @By
                    )",
                    new
                    {
                        HospitalId = hospitalId,
                        No = nextNo,
                        VoucherNo = voucherNo,
                        Date = (request.BillingDate ?? DateTime.Today).Date,
                        AcctId = request.AccountId > 0 ? request.AccountId : 1,
                        AgencyId = request.AgencyId > 0 ? request.AgencyId : 1,
                        Mode = (request.PaymentMode ?? "CASH").ToUpperInvariant(),
                        Ref = request.ChequeOrRefNo,
                        request.BankId,
                        Total = total,
                        Details = request.ExpDetails,
                        By = request.InsertUserId
                    }, tx);

                foreach (var it in request.Items)
                {
                    decimal qty = Math.Max(0.01m, it.Quantity);
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_expenditure_details (
                            HospitalId, IntRecptNo, Group_ID, ExpService_ID, Service_Name,
                            Quantity, Unit_Amount, Line_Amount, Notes, Account_ID
                        ) VALUES (
                            @HospitalId, @No, @GId, @SId, @Name,
                            @Qty, @Unit, @LineAmt, @Notes, @AcctId
                        )",
                        new
                        {
                            HospitalId = hospitalId,
                            No = nextNo,
                            GId = it.GroupId > 0 ? it.GroupId : 1,
                            SId = it.ExpServiceId > 0 ? it.ExpServiceId : 1,
                            Name = it.ServiceName,
                            Qty = qty,
                            Unit = it.UnitAmount,
                            LineAmt = Math.Round(qty * it.UnitAmount, 2),
                            it.Notes,
                            AcctId = request.AccountId > 0 ? request.AccountId : 1
                        }, tx);
                }

                await tx.CommitAsync();
                return (await GetExpenditureVouchersAsync(hospitalId)).First(v => v.IntRecptNo == nextNo);
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        // =====================================================================
        // 3. MULTI-ACCOUNT MASTER, REVENUE SPLITS, LEDGER & ACCOUNT CLOSURE
        // =====================================================================

        public async Task<IEnumerable<FinancialAccountDto>> GetAccountsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<FinancialAccountDto>(@"
                SELECT Account_ID AS AccountId, Account_Number AS AccountNumber, Account_Name AS AccountName,
                       COALESCE(Account_type, 'HOSPITAL') AS AccountType, Account_Description AS AccountDescription, Status
                FROM rt_account WHERE HospitalId = @HospitalId ORDER BY Account_ID",
                new { HospitalId = hospitalId });
        }

        public async Task<FinancialAccountDto> SaveAccountAsync(long hospitalId, FinancialAccountDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "multi_account_ledger");
            if (string.IsNullOrWhiteSpace(request.AccountName))
                throw new ArgumentException("Account name is required.");

            using var conn = CreateBillingConn();
            if (request.AccountId > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_account SET Account_Number = @Num, Account_Name = @Name, Account_type = @Type,
                           Account_Description = @Desc, Status = @Status
                    WHERE HospitalId = @HospitalId AND Account_ID = @Id",
                    new { HospitalId = hospitalId, Id = request.AccountId, Num = request.AccountNumber, Name = request.AccountName.Trim(), Type = request.AccountType, Desc = request.AccountDescription, Status = request.Status ?? "a" });
                return (await GetAccountsAsync(hospitalId)).First(a => a.AccountId == request.AccountId);
            }

            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(Account_ID), 0) + 1 FROM rt_account WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_account (HospitalId, Account_ID, Account_Number, Account_Name, Account_type, Account_Description, Status)
                VALUES (@HospitalId, @Id, @Num, @Name, @Type, @Desc, 'a')",
                new { HospitalId = hospitalId, Id = nextId, Num = request.AccountNumber, Name = request.AccountName.Trim(), Type = request.AccountType ?? "HOSPITAL", Desc = request.AccountDescription });
            return (await GetAccountsAsync(hospitalId)).First(a => a.AccountId == nextId);
        }

        public async Task<IEnumerable<ServiceAccountSplitDto>> GetServiceAccountSplitsAsync(long hospitalId, int? dcId = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<ServiceAccountSplitDto>(@"
                SELECT sp.SplitId, sp.DC_ID AS DcId, sp.Department_ID AS DepartmentId,
                       CASE WHEN sp.DC_ID = 0 THEN 'All Consultation / OPD (Doctor Default)' ELSE COALESCE(d.Department_Name, 'Department') END AS DepartmentName,
                       sp.Service_ID AS ServiceId,
                       CASE WHEN sp.DC_ID = 0 THEN 'Doctor Default Share Split' ELSE COALESCE(s.Service_Name, 'Service') END AS ServiceName,
                       sp.Staff_ID AS StaffId,
                       st.staff_name AS StaffName,
                       sp.Account_ID AS AccountId, a.Account_Name AS AccountName,
                       COALESCE(a.Account_type, 'HOSPITAL') AS AccountType,
                       sp.Percentage
                FROM rt_service_account_split sp
                LEFT JOIN rt_department d ON d.HospitalId = sp.HospitalId AND d.DC_ID = sp.DC_ID AND d.Department_ID = sp.Department_ID
                LEFT JOIN rt_service s ON s.HospitalId = sp.HospitalId AND s.DC_ID = sp.DC_ID AND s.Department_ID = sp.Department_ID AND s.Service_ID = sp.Service_ID
                LEFT JOIN rt_staff st ON st.HospitalId = sp.HospitalId AND st.staff_ID = sp.Staff_ID
                LEFT JOIN rt_account a ON a.HospitalId = sp.HospitalId AND a.Account_ID = sp.Account_ID
                WHERE sp.HospitalId = @HospitalId AND sp.Status = 'a'
                  AND (@DcId IS NULL OR sp.DC_ID = @DcId)
                ORDER BY sp.DC_ID, sp.Department_ID, sp.Service_ID, sp.Staff_ID, sp.Account_ID",
                new { HospitalId = hospitalId, DcId = dcId });
        }

        public async Task<bool> SaveServiceAccountSplitsAsync(long hospitalId, SaveServiceAccountSplitsRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "account_splitting", "Hospital vs. Doctor Account Revenue Splitting requires Fintal Premium or Super Premium.");
            if (request.Splits == null || request.Splits.Count == 0)
                throw new ArgumentException("At least one account split is required.");

            // Hard legacy Frmaccountdetailsforservice.CheckPercentageSave invariant: sum MUST equal 100.00%
            var totalPct = Math.Round(request.Splits.Sum(s => s.Percentage), 2);
            if (Math.Abs(totalPct - 100.00m) > 0.01m)
                throw new ArgumentException($"Account revenue split percentages must sum to exactly 100.00% (currently {totalPct:N2}%).");

            using var conn = CreateBillingConn();
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();

            try
            {
                await conn.ExecuteAsync(@"
                    DELETE FROM rt_service_account_split
                    WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId
                      AND Service_ID = @SrvId AND Staff_ID = @StaffId",
                    new { HospitalId = hospitalId, request.DcId, DeptId = request.DepartmentId, SrvId = request.ServiceId, StaffId = request.StaffId ?? "" }, tx);

                foreach (var sp in request.Splits)
                {
                    await conn.ExecuteAsync(@"
                        INSERT INTO rt_service_account_split
                            (HospitalId, DC_ID, Department_ID, Service_ID, Staff_ID, Account_ID, Percentage, Status, CreatedBy)
                        VALUES
                            (@HospitalId, @DcId, @DeptId, @SrvId, @StaffId, @AcctId, @Pct, 'a', @By)",
                        new
                        {
                            HospitalId = hospitalId,
                            request.DcId,
                            DeptId = request.DepartmentId,
                            SrvId = request.ServiceId,
                            StaffId = request.StaffId ?? "",
                            AcctId = sp.AccountId,
                            Pct = sp.Percentage,
                            By = request.UpdatedBy
                        }, tx);
                }

                await tx.CommitAsync();
                return true;
            }
            catch
            {
                await tx.RollbackAsync();
                throw;
            }
        }

        public async Task<GeneralLedgerResponseDto> GetGeneralLedgerAsync(long hospitalId, int? accountId = null, DateTime? fromDate = null, DateTime? toDate = null)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "multi_account_ledger");
            using var conn = CreateBillingConn();
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            var entries = new List<AccountLedgerEntryDto>();

            // 1. Account split billing inflows (or fallback from rt_billing_master into Account 1)
            var receiptCredits = (await conn.QueryAsync<AccountLedgerEntryDto>(@"
                SELECT abd.Billing_Date AS EntryDate,
                       'RECEIPT' AS EntryType,
                       CONCAT('#', abd.IntReceiptNo) AS ReferenceNo,
                       abd.Account_Id AS AccountId,
                       COALESCE(a.Account_Name, 'Hospital Acc') AS AccountName,
                       CONCAT(COALESCE(dc.DC_Name, 'Billing'), ' (', abd.Percentage, '% split)') AS Description,
                       SUM(abd.NetSplitAmount) AS CreditAmount,
                       0.00 AS DebitAmount
                FROM rt_account_billing_details abd
                INNER JOIN rt_billing_master bm ON bm.HospitalId = abd.HospitalId AND bm.IntRecptNo = abd.IntReceiptNo
                LEFT JOIN rt_account a ON a.HospitalId = abd.HospitalId AND a.Account_ID = abd.Account_Id
                LEFT JOIN rt_department_category dc ON dc.DC_ID = abd.Category_Id
                WHERE abd.HospitalId = @HospitalId AND abd.Status = 'a' AND bm.Status = 'a'
                  AND abd.Billing_Date BETWEEN @Start AND @End
                  AND (@AccountId IS NULL OR abd.Account_Id = @AccountId)
                GROUP BY abd.Billing_Date, abd.IntReceiptNo, abd.Account_Id, a.Account_Name, dc.DC_Name, abd.Percentage
                ORDER BY abd.Billing_Date, abd.IntReceiptNo",
                new { HospitalId = hospitalId, Start = start, End = end, AccountId = accountId })).ToList();
            entries.AddRange(receiptCredits);

            // 2. Encashed cheques / due settlements
            var encashed = (await conn.QueryAsync<AccountLedgerEntryDto>(@"
                SELECT COALESCE(c.EncashDate, c.RecptBillDate) AS EntryDate,
                       'ENCASHMENT' AS EntryType,
                       CONCAT('CHQ-', c.NonCashReceiptNo) AS ReferenceNo,
                       c.AccountId,
                       COALESCE(a.Account_Name, 'Hospital Acc') AS AccountName,
                       CONCAT(c.PaymentMode, ' Encashed — ', COALESCE(c.PayableName, '')) AS Description,
                       c.ChequeAmount AS CreditAmount,
                       0.00 AS DebitAmount
                FROM rt_cheque_details c
                LEFT JOIN rt_account a ON a.HospitalId = c.HospitalId AND a.Account_ID = c.AccountId
                WHERE c.HospitalId = @HospitalId AND c.EncashStatus = 'e'
                  AND COALESCE(c.EncashDate, c.RecptBillDate) BETWEEN @Start AND @End
                  AND (@AccountId IS NULL OR c.AccountId = @AccountId)",
                new { HospitalId = hospitalId, Start = start, End = end, AccountId = accountId })).ToList();
            entries.AddRange(encashed);

            // 3. Expenditure outflows
            var expenses = (await conn.QueryAsync<AccountLedgerEntryDto>(@"
                SELECT em.Billing_Date AS EntryDate,
                       'EXPENDITURE' AS EntryType,
                       em.VoucherNo AS ReferenceNo,
                       em.Account_ID AS AccountId,
                       COALESCE(a.Account_Name, 'Hospital Acc') AS AccountName,
                       CONCAT(COALESCE(ag.Name, 'Expense'), ': ', COALESCE(em.ExpDetails, 'Hospital Expense')) AS Description,
                       0.00 AS CreditAmount,
                       em.Total_Amount AS DebitAmount
                FROM rt_expenditure_masters em
                LEFT JOIN rt_account a ON a.HospitalId = em.HospitalId AND a.Account_ID = em.Account_ID
                LEFT JOIN rt_expenditure_agency_name ag ON ag.HospitalId = em.HospitalId AND ag.AgencyID = em.Agency_ID
                WHERE em.HospitalId = @HospitalId AND em.Status = 'a'
                  AND em.Billing_Date BETWEEN @Start AND @End
                  AND (@AccountId IS NULL OR em.Account_ID = @AccountId)",
                new { HospitalId = hospitalId, Start = start, End = end, AccountId = accountId })).ToList();
            entries.AddRange(expenses);

            // Sort chronologically & compute running balance
            var ordered = entries.OrderBy(e => e.EntryDate).ThenBy(e => e.EntryType == "EXPENDITURE" ? 1 : 0).ToList();
            decimal running = 0m;
            foreach (var e in ordered)
            {
                running += e.CreditAmount - e.DebitAmount;
                e.RunningBalance = running;
            }

            var summaries = ordered
                .GroupBy(e => new { e.AccountId, e.AccountName })
                .Select(g => new AccountSummaryRowDto
                {
                    AccountId = g.Key.AccountId,
                    AccountName = g.Key.AccountName,
                    TotalCredits = g.Where(x => x.EntryType == "RECEIPT").Sum(x => x.CreditAmount),
                    TotalEncashed = g.Where(x => x.EntryType == "ENCASHMENT").Sum(x => x.CreditAmount),
                    TotalExpenditures = g.Sum(x => x.DebitAmount)
                }).OrderBy(s => s.AccountId).ToList();

            return new GeneralLedgerResponseDto
            {
                TotalInflows = ordered.Sum(e => e.CreditAmount),
                TotalOutflows = ordered.Sum(e => e.DebitAmount),
                AccountSummaries = summaries,
                Entries = ordered
            };
        }

        public async Task<AccountClosureOverviewDto> GetAccountClosureOverviewAsync(long hospitalId)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "multi_account_ledger");
            using var conn = CreateBillingConn();

            var history = (await conn.QueryAsync<AccountClosureDto>(@"
                SELECT ClosureId, ClosedBy, ClosureDate, DATE_FORMAT(ClosureTime, '%h:%i %p') AS ClosureTime,
                       IntRecptNoPrevious, IntRecptNoFinal, CreditIntRecptNoPrevious, CreditIntRecptNoFinal,
                       EncashIntRecptNoPrevious, EncashIntRecptNoFinal, ExpIntRecptNoPrevious, ExpIntRecptNoFinal,
                       TotalCashInflow, TotalDigitalInflow, TotalEncashedInflow, TotalExpenditure, NetClosingBalance, Notes
                FROM rt_account_close
                WHERE HospitalId = @HospitalId AND Status = 'a'
                ORDER BY ClosureId DESC LIMIT 30",
                new { HospitalId = hospitalId })).ToList();

            var last = history.FirstOrDefault();
            int prevRecpt = last?.IntRecptNoFinal ?? 0;
            int prevEncash = last?.EncashIntRecptNoFinal ?? 0;
            int prevExp = last?.ExpIntRecptNoFinal ?? 0;

            int curMaxRecpt = await conn.ExecuteScalarAsync<int>(
                "SELECT COALESCE(MAX(IntRecptNo), 0) FROM rt_billing_master WHERE HospitalId = @HospitalId",
                new { HospitalId = hospitalId });

            int unclosedCount = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM rt_billing_master WHERE HospitalId = @HospitalId AND IntRecptNo > @Prev AND Status = 'a'",
                new { HospitalId = hospitalId, Prev = prevRecpt });

            var cashInflow = await conn.ExecuteScalarAsync<decimal>(@"
                SELECT COALESCE(SUM(p.Amount), 0) FROM rt_billing_payment p
                INNER JOIN rt_billing_master bm ON bm.HospitalId = p.HospitalId AND bm.IntRecptNo = p.IntRecptNo
                WHERE p.HospitalId = @HospitalId AND bm.IntRecptNo > @Prev AND bm.Status = 'a'
                  AND p.PaymentStatus = 'SUCCESS' AND UPPER(p.PaymentMode) = 'CASH'",
                new { HospitalId = hospitalId, Prev = prevRecpt });

            var digitalInflow = await conn.ExecuteScalarAsync<decimal>(@"
                SELECT COALESCE(SUM(p.Amount), 0) FROM rt_billing_payment p
                INNER JOIN rt_billing_master bm ON bm.HospitalId = p.HospitalId AND bm.IntRecptNo = p.IntRecptNo
                WHERE p.HospitalId = @HospitalId AND bm.IntRecptNo > @Prev AND bm.Status = 'a'
                  AND p.PaymentStatus = 'SUCCESS' AND UPPER(p.PaymentMode) IN ('UPI', 'CARD')",
                new { HospitalId = hospitalId, Prev = prevRecpt });

            var encashedInflow = await conn.ExecuteScalarAsync<decimal>(@"
                SELECT COALESCE(SUM(ChequeAmount), 0) FROM rt_cheque_details
                WHERE HospitalId = @HospitalId AND EncashStatus = 'e' AND EncashIntRecptNo > @PrevEnc",
                new { HospitalId = hospitalId, PrevEnc = prevEncash });

            var expOutflow = await conn.ExecuteScalarAsync<decimal>(@"
                SELECT COALESCE(SUM(Total_Amount), 0) FROM rt_expenditure_masters
                WHERE HospitalId = @HospitalId AND Status = 'a' AND IntRecptNo > @PrevExp",
                new { HospitalId = hospitalId, PrevExp = prevExp });

            return new AccountClosureOverviewDto
            {
                LastClosedReceiptNo = prevRecpt,
                CurrentMaxReceiptNo = curMaxRecpt,
                UnclosedReceiptCount = unclosedCount,
                UnclosedCashInflow = cashInflow,
                UnclosedDigitalInflow = digitalInflow,
                UnclosedEncashedInflow = encashedInflow,
                UnclosedExpenditure = expOutflow,
                History = history
            };
        }

        public async Task<AccountClosureDto> ExecuteAccountClosureAsync(long hospitalId, ExecuteAccountClosureRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "multi_account_ledger", "Account Closure requires Fintal Premium or Super Premium.");
            var overview = await GetAccountClosureOverviewAsync(hospitalId);

            using var conn = CreateBillingConn();
            var last = overview.History.FirstOrDefault();
            int prevRecpt = last?.IntRecptNoFinal ?? 0;
            int prevCredit = last?.CreditIntRecptNoFinal ?? 0;
            int prevEncash = last?.EncashIntRecptNoFinal ?? 0;
            int prevExp = last?.ExpIntRecptNoFinal ?? 0;

            int maxCredit = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(IntRecptNo), 0) FROM rt_billing_credit_master WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            int maxEncash = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(EncashIntRecptNo), 0) FROM rt_cheque_details WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            int maxExp = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(IntRecptNo), 0) FROM rt_expenditure_masters WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });

            if (overview.CurrentMaxReceiptNo <= prevRecpt && maxCredit <= prevCredit && maxEncash <= prevEncash && maxExp <= prevExp)
                throw new InvalidOperationException("No new unclosed receipts, encashments, or expenditures found since the last Account Closure.");

            await conn.ExecuteAsync(@"
                INSERT INTO rt_account_close (
                    HospitalId, ClosedBy, ClosureDate, ClosureTime,
                    IntRecptNoPrevious, IntRecptNoFinal,
                    CreditIntRecptNoPrevious, CreditIntRecptNoFinal,
                    EncashIntRecptNoPrevious, EncashIntRecptNoFinal,
                    ExpIntRecptNoPrevious, ExpIntRecptNoFinal,
                    TotalCashInflow, TotalDigitalInflow, TotalEncashedInflow, TotalExpenditure, NetClosingBalance, Notes, Status
                ) VALUES (
                    @HospitalId, @ClosedBy, CURDATE(), CURTIME(),
                    @PrevR, @MaxR, @PrevC, @MaxC, @PrevE, @MaxE, @PrevX, @MaxX,
                    @CashIn, @DigIn, @EncIn, @ExpOut, @NetBal, @Notes, 'a'
                )",
                new
                {
                    HospitalId = hospitalId,
                    ClosedBy = string.IsNullOrWhiteSpace(request.ClosedBy) ? "Finance" : request.ClosedBy,
                    PrevR = prevRecpt,
                    MaxR = overview.CurrentMaxReceiptNo,
                    PrevC = prevCredit,
                    MaxC = maxCredit,
                    PrevE = prevEncash,
                    MaxE = maxEncash,
                    PrevX = prevExp,
                    MaxX = maxExp,
                    CashIn = overview.UnclosedCashInflow,
                    DigIn = overview.UnclosedDigitalInflow,
                    EncIn = overview.UnclosedEncashedInflow,
                    ExpOut = overview.UnclosedExpenditure,
                    NetBal = overview.UnclosedNetBalance,
                    Notes = request.Notes ?? $"Period closed up to Receipt #{overview.CurrentMaxReceiptNo}"
                });

            return (await GetAccountClosureOverviewAsync(hospitalId)).History.First();
        }

        // =====================================================================
        // 4. PATIENT GROUPS, SUBGROUPS, GROUP TARIFFS & INSURANCE/TPA PACKAGES
        // =====================================================================

        public async Task<PatientGroupDto> SavePatientGroupAsync(long hospitalId, SavePatientGroupRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "patient_group_tariffs");
            using var conn = CreateBillingConn();
            if (request.GroupId.HasValue && request.GroupId.Value > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_patient_group SET GroupName = @Name, SchemeType = @Scheme,
                           DefaultDiscountPercent = @Disc, AllowsCreditBilling = @Credit, Status = @Status
                    WHERE HospitalId = @HospitalId AND GroupID = @Id",
                    new { HospitalId = hospitalId, Id = request.GroupId.Value, Name = request.GroupName.Trim(), Scheme = request.SchemeType, Disc = request.DefaultDiscountPercent, Credit = request.AllowsCreditBilling ? 1 : 0, Status = request.Status ?? "a" });
                return new PatientGroupDto { HospitalId = hospitalId, GroupId = request.GroupId.Value, GroupName = request.GroupName, SchemeType = request.SchemeType, DefaultDiscountPercent = request.DefaultDiscountPercent, AllowsCreditBilling = request.AllowsCreditBilling };
            }
            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(GroupID), 0) + 1 FROM rt_patient_group WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_patient_group (HospitalId, GroupID, GroupName, SchemeType, DefaultDiscountPercent, AllowsCreditBilling, Status)
                VALUES (@HospitalId, @Id, @Name, @Scheme, @Disc, @Credit, 'a')",
                new { HospitalId = hospitalId, Id = nextId, Name = request.GroupName.Trim(), Scheme = request.SchemeType, Disc = request.DefaultDiscountPercent, Credit = request.AllowsCreditBilling ? 1 : 0 });
            return new PatientGroupDto { HospitalId = hospitalId, GroupId = nextId, GroupName = request.GroupName, SchemeType = request.SchemeType, DefaultDiscountPercent = request.DefaultDiscountPercent, AllowsCreditBilling = request.AllowsCreditBilling };
        }

        public async Task<IEnumerable<PatientSubGroupDto>> GetPatientSubGroupsAsync(long hospitalId, int? groupId = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<PatientSubGroupDto>(@"
                SELECT sg.SubGroupID AS SubGroupId, sg.GroupID AS GroupId, g.GroupName,
                       sg.SubGroupName, sg.Description, sg.Status
                FROM rt_patient_subgroup sg
                LEFT JOIN rt_patient_group g ON g.HospitalId = sg.HospitalId AND g.GroupID = sg.GroupID
                WHERE sg.HospitalId = @HospitalId AND (@GroupId IS NULL OR sg.GroupID = @GroupId)
                ORDER BY sg.GroupID, sg.SubGroupID",
                new { HospitalId = hospitalId, GroupId = groupId });
        }

        public async Task<PatientSubGroupDto> SavePatientSubGroupAsync(long hospitalId, SavePatientSubGroupRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "patient_group_tariffs");
            using var conn = CreateBillingConn();
            if (request.SubGroupId.HasValue && request.SubGroupId.Value > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_patient_subgroup SET GroupID = @GId, SubGroupName = @Name, Description = @Desc, Status = @Status
                    WHERE HospitalId = @HospitalId AND SubGroupID = @Id",
                    new { HospitalId = hospitalId, Id = request.SubGroupId.Value, GId = request.GroupId, Name = request.SubGroupName.Trim(), Desc = request.Description, Status = request.Status ?? "a" });
                return (await GetPatientSubGroupsAsync(hospitalId)).First(s => s.SubGroupId == request.SubGroupId.Value);
            }
            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(SubGroupID), 0) + 1 FROM rt_patient_subgroup WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_patient_subgroup (HospitalId, SubGroupID, GroupID, SubGroupName, Description, Status)
                VALUES (@HospitalId, @Id, @GId, @Name, @Desc, 'a')",
                new { HospitalId = hospitalId, Id = nextId, GId = request.GroupId, Name = request.SubGroupName.Trim(), Desc = request.Description });
            return (await GetPatientSubGroupsAsync(hospitalId)).First(s => s.SubGroupId == nextId);
        }

        public async Task<IEnumerable<GroupTariffDto>> GetGroupTariffsAsync(long hospitalId, int? groupId = null, int? dcId = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<GroupTariffDto>(@"
                SELECT gt.DC_ID AS DcId, gt.Department_ID AS DepartmentId, d.Department_Name AS DepartmentName,
                       gt.Service_ID AS ServiceId, s.Service_Name AS ServiceName, COALESCE(s.Service_Amount, 0) AS BaseServiceAmount,
                       gt.PatientGrp_ID AS PatientGroupId, pg.GroupName AS PatientGroupName,
                       gt.PatientSubGrp_ID AS PatientSubGroupId, COALESCE(psg.SubGroupName, 'All Sub-Groups') AS PatientSubGroupName,
                       gt.Service_Amt AS ServiceAmount
                FROM rt_service_patient_group gt
                LEFT JOIN rt_department d ON d.HospitalId = gt.HospitalId AND d.DC_ID = gt.DC_ID AND d.Department_ID = gt.Department_ID
                LEFT JOIN rt_service s ON s.HospitalId = gt.HospitalId AND s.DC_ID = gt.DC_ID AND s.Department_ID = gt.Department_ID AND s.Service_ID = gt.Service_ID
                LEFT JOIN rt_patient_group pg ON pg.HospitalId = gt.HospitalId AND pg.GroupID = gt.PatientGrp_ID
                LEFT JOIN rt_patient_subgroup psg ON psg.HospitalId = gt.HospitalId AND psg.SubGroupID = gt.PatientSubGrp_ID
                WHERE gt.HospitalId = @HospitalId AND gt.Status = 'a'
                  AND (@GroupId IS NULL OR gt.PatientGrp_ID = @GroupId)
                  AND (@DcId IS NULL OR gt.DC_ID = @DcId)
                ORDER BY gt.PatientGrp_ID, gt.DC_ID, d.Department_Name, s.Service_Name",
                new { HospitalId = hospitalId, GroupId = groupId, DcId = dcId });
        }

        public async Task<int> SaveGroupTariffAsync(long hospitalId, SaveGroupTariffRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "patient_group_tariffs");
            using var conn = CreateBillingConn();
            var targetSubGroups = new List<int>();
            if (request.PatientSubGroupId == -1)
            {
                // Bulk apply to ALL active subgroups of this Patient Group (legacy ServiceGroupList.vb)
                targetSubGroups = (await conn.QueryAsync<int>(
                    "SELECT SubGroupID FROM rt_patient_subgroup WHERE HospitalId = @HospitalId AND GroupID = @GId AND Status = 'a'",
                    new { HospitalId = hospitalId, GId = request.PatientGroupId })).ToList();
                if (targetSubGroups.Count == 0) targetSubGroups.Add(0);
            }
            else
            {
                targetSubGroups.Add(Math.Max(0, request.PatientSubGroupId));
            }

            int affected = 0;
            foreach (var sgId in targetSubGroups)
            {
                affected += await conn.ExecuteAsync(@"
                    INSERT INTO rt_service_patient_group (HospitalId, DC_ID, Department_ID, Service_ID, PatientGrp_ID, PatientSubGrp_ID, Service_Amt, Status, UpdatedBy)
                    VALUES (@HospitalId, @DcId, @DeptId, @SrvId, @GId, @SgId, @Amt, 'a', @By)
                    ON DUPLICATE KEY UPDATE Service_Amt = VALUES(Service_Amt), Status = 'a', UpdatedBy = VALUES(UpdatedBy)",
                    new
                    {
                        HospitalId = hospitalId,
                        request.DcId,
                        DeptId = request.DepartmentId,
                        SrvId = request.ServiceId,
                        GId = request.PatientGroupId,
                        SgId = sgId,
                        Amt = request.ServiceAmount,
                        By = request.UpdatedBy
                    });
            }
            return affected;
        }

        public async Task<decimal> ResolveEffectiveTariffAsync(long hospitalId, int dcId, int deptId, int serviceId, int groupId, int subGroupId)
        {
            using var conn = CreateBillingConn();
            var overrideAmt = await conn.ExecuteScalarAsync<decimal?>(@"
                SELECT Service_Amt FROM rt_service_patient_group
                WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId AND Service_ID = @SrvId
                  AND PatientGrp_ID = @GId AND PatientSubGrp_ID IN (@SgId, 0) AND Status = 'a'
                ORDER BY CASE WHEN PatientSubGrp_ID = @SgId THEN 0 ELSE 1 END
                LIMIT 1",
                new { HospitalId = hospitalId, DcId = dcId, DeptId = deptId, SrvId = serviceId, GId = groupId, SgId = subGroupId });

            if (overrideAmt.HasValue) return overrideAmt.Value;

            return await conn.ExecuteScalarAsync<decimal?>(@"
                SELECT Service_Amount FROM rt_service
                WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId AND Service_ID = @SrvId",
                new { HospitalId = hospitalId, DcId = dcId, DeptId = deptId, SrvId = serviceId }) ?? 0m;
        }

        public async Task<IEnumerable<InsuranceGroupDto>> GetInsuranceGroupsAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<InsuranceGroupDto>(
                "SELECT InsuranceGrpID AS InsuranceGrpId, InsuranceGrpName, TpaCode, Description, Status FROM rt_insurance_group WHERE HospitalId = @HospitalId ORDER BY InsuranceGrpID",
                new { HospitalId = hospitalId });
        }

        public async Task<InsuranceGroupDto> SaveInsuranceGroupAsync(long hospitalId, InsuranceGroupDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "insurance_tpa");
            using var conn = CreateBillingConn();
            if (request.InsuranceGrpId > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE rt_insurance_group SET InsuranceGrpName = @Name, TpaCode = @Code, Description = @Desc, Status = @Status WHERE HospitalId = @HospitalId AND InsuranceGrpID = @Id",
                    new { HospitalId = hospitalId, Id = request.InsuranceGrpId, Name = request.InsuranceGrpName.Trim(), Code = request.TpaCode, Desc = request.Description, Status = request.Status ?? "a" });
                return request;
            }
            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(InsuranceGrpID), 0) + 1 FROM rt_insurance_group WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(
                "INSERT INTO rt_insurance_group (HospitalId, InsuranceGrpID, InsuranceGrpName, TpaCode, Description, Status) VALUES (@HospitalId, @Id, @Name, @Code, @Desc, 'a')",
                new { HospitalId = hospitalId, Id = nextId, Name = request.InsuranceGrpName.Trim(), Code = request.TpaCode, Desc = request.Description });
            request.InsuranceGrpId = nextId;
            return request;
        }

        public async Task<IEnumerable<InsuranceSubGroupDto>> GetInsuranceSubGroupsAsync(long hospitalId, int? insGroupId = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<InsuranceSubGroupDto>(@"
                SELECT sg.InsuranceSubGrpID AS InsuranceSubGrpId, sg.InsuranceGrpID AS InsuranceGrpId,
                       g.InsuranceGrpName, sg.InsuranceSubGrpName, sg.Description, sg.PackageAmount, sg.Status,
                       (SELECT COUNT(*) FROM rt_insurance_service_details isd WHERE isd.HospitalId = sg.HospitalId AND isd.InsuranceGrpID = sg.InsuranceGrpID AND isd.InsuranceSubGrpID = sg.InsuranceSubGrpID AND isd.Status = 'a') AS ServiceCount
                FROM rt_insurance_subgroup sg
                LEFT JOIN rt_insurance_group g ON g.HospitalId = sg.HospitalId AND g.InsuranceGrpID = sg.InsuranceGrpID
                WHERE sg.HospitalId = @HospitalId AND (@GId IS NULL OR sg.InsuranceGrpID = @GId)
                ORDER BY sg.InsuranceGrpID, sg.InsuranceSubGrpID",
                new { HospitalId = hospitalId, GId = insGroupId });
        }

        public async Task<InsuranceSubGroupDto> SaveInsuranceSubGroupAsync(long hospitalId, InsuranceSubGroupDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "insurance_tpa");
            using var conn = CreateBillingConn();
            int subId;
            if (request.InsuranceSubGrpId > 0)
            {
                subId = request.InsuranceSubGrpId;
                await conn.ExecuteAsync(@"
                    UPDATE rt_insurance_subgroup SET InsuranceGrpID = @GId, InsuranceSubGrpName = @Name,
                           Description = @Desc, PackageAmount = @Amt, Status = @Status
                    WHERE HospitalId = @HospitalId AND InsuranceSubGrpID = @Id",
                    new { HospitalId = hospitalId, Id = subId, GId = request.InsuranceGrpId, Name = request.InsuranceSubGrpName.Trim(), Desc = request.Description, Amt = request.PackageAmount, Status = request.Status ?? "a" });
                await RecalculateInsuranceProrationAsync(conn, hospitalId, request.InsuranceGrpId, subId);
            }
            else
            {
                subId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(InsuranceSubGrpID), 0) + 1 FROM rt_insurance_subgroup WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
                await conn.ExecuteAsync(@"
                    INSERT INTO rt_insurance_subgroup (HospitalId, InsuranceSubGrpID, InsuranceGrpID, InsuranceSubGrpName, Description, PackageAmount, Status)
                    VALUES (@HospitalId, @Id, @GId, @Name, @Desc, @Amt, 'a')",
                    new { HospitalId = hospitalId, Id = subId, GId = request.InsuranceGrpId, Name = request.InsuranceSubGrpName.Trim(), Desc = request.Description, Amt = request.PackageAmount });
            }
            return (await GetInsuranceSubGroupsAsync(hospitalId)).First(s => s.InsuranceSubGrpId == subId);
        }

        public async Task<IEnumerable<InsuranceBundledServiceDto>> GetInsuranceServicesAsync(long hospitalId, int insGroupId, int insSubGroupId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<InsuranceBundledServiceDto>(@"
                SELECT isd.InsuranceGrpID AS InsuranceGrpId, isd.InsuranceSubGrpID AS InsuranceSubGrpId,
                       isd.DC_ID AS DcId, isd.Department_ID AS DepartmentId, d.Department_Name AS DepartmentName,
                       isd.Service_ID AS ServiceId, COALESCE(s.Service_Name, 'Service') AS ServiceName,
                       isd.CatalogAmount, isd.InsuranceServiceAmount, isd.Status
                FROM rt_insurance_service_details isd
                LEFT JOIN rt_department d ON d.HospitalId = isd.HospitalId AND d.DC_ID = isd.DC_ID AND d.Department_ID = isd.Department_ID
                LEFT JOIN rt_service s ON s.HospitalId = isd.HospitalId AND s.DC_ID = isd.DC_ID AND s.Department_ID = isd.Department_ID AND s.Service_ID = isd.Service_ID
                WHERE isd.HospitalId = @HospitalId AND isd.InsuranceGrpID = @GId AND isd.InsuranceSubGrpID = @SgId AND isd.Status = 'a'
                ORDER BY isd.DC_ID, d.Department_Name, s.Service_Name",
                new { HospitalId = hospitalId, GId = insGroupId, SgId = insSubGroupId });
        }

        public async Task<IEnumerable<InsuranceBundledServiceDto>> SaveInsuranceServiceAsync(long hospitalId, SaveInsuranceServiceRequest request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "insurance_tpa");
            using var conn = CreateBillingConn();
            var catalogAmt = await conn.ExecuteScalarAsync<decimal?>(
                "SELECT Service_Amount FROM rt_service WHERE HospitalId = @HospitalId AND DC_ID = @DcId AND Department_ID = @DeptId AND Service_ID = @SrvId",
                new { HospitalId = hospitalId, request.DcId, DeptId = request.DepartmentId, SrvId = request.ServiceId }) ?? 0m;

            await conn.ExecuteAsync(@"
                INSERT INTO rt_insurance_service_details
                    (HospitalId, InsuranceGrpID, InsuranceSubGrpID, DC_ID, Department_ID, Service_ID, CatalogAmount, InsuranceServiceAmount, Status)
                VALUES
                    (@HospitalId, @GId, @SgId, @DcId, @DeptId, @SrvId, @CatAmt, @CatAmt, @Status)
                ON DUPLICATE KEY UPDATE CatalogAmount = VALUES(CatalogAmount), Status = VALUES(Status)",
                new
                {
                    HospitalId = hospitalId,
                    GId = request.InsuranceGrpId,
                    SgId = request.InsuranceSubGrpId,
                    request.DcId,
                    DeptId = request.DepartmentId,
                    SrvId = request.ServiceId,
                    CatAmt = catalogAmt,
                    Status = request.Status == "r" ? "r" : "a"
                });

            // Legacy InsuranceGroupServices.CalculateServiceAmount (fixing the legacy sGroupID vs sSubGroupID bug!)
            await RecalculateInsuranceProrationAsync(conn, hospitalId, request.InsuranceGrpId, request.InsuranceSubGrpId);

            return await GetInsuranceServicesAsync(hospitalId, request.InsuranceGrpId, request.InsuranceSubGrpId);
        }

        private static async Task RecalculateInsuranceProrationAsync(MySqlConnection conn, long hospitalId, int insGrpId, int insSubGrpId)
        {
            var pkgAmt = await conn.ExecuteScalarAsync<decimal?>(
                "SELECT PackageAmount FROM rt_insurance_subgroup WHERE HospitalId = @HospitalId AND InsuranceGrpID = @GId AND InsuranceSubGrpID = @SgId",
                new { HospitalId = hospitalId, GId = insGrpId, SgId = insSubGrpId }) ?? 0m;

            var activeItems = (await conn.QueryAsync<(int DcId, int DeptId, int SrvId, decimal CatAmt)>(@"
                SELECT DC_ID AS DcId, Department_ID AS DeptId, Service_ID AS SrvId, CatalogAmount AS CatAmt
                FROM rt_insurance_service_details
                WHERE HospitalId = @HospitalId AND InsuranceGrpID = @GId AND InsuranceSubGrpID = @SgId AND Status = 'a'",
                new { HospitalId = hospitalId, GId = insGrpId, SgId = insSubGrpId })).ToList();

            if (activeItems.Count == 0) return;
            decimal sumCat = activeItems.Sum(x => x.CatAmt);

            foreach (var it in activeItems)
            {
                decimal prorated = sumCat > 0
                    ? Math.Round(pkgAmt * (it.CatAmt / sumCat), 2)
                    : Math.Round(pkgAmt / activeItems.Count, 2);

                await conn.ExecuteAsync(@"
                    UPDATE rt_insurance_service_details
                    SET InsuranceServiceAmount = @Prorated
                    WHERE HospitalId = @HospitalId AND InsuranceGrpID = @GId AND InsuranceSubGrpID = @SgId
                      AND DC_ID = @DcId AND Department_ID = @DeptId AND Service_ID = @SrvId",
                    new { HospitalId = hospitalId, GId = insGrpId, SgId = insSubGrpId, it.DcId, DeptId = it.DeptId, SrvId = it.SrvId, Prorated = prorated });
            }
        }

        // =====================================================================
        // 5. BIRTH REGISTER, DEATH REGISTER & CLINICAL MASTERS
        // =====================================================================

        public async Task<IEnumerable<BirthRegisterDto>> GetBirthRegisterAsync(long hospitalId, string? search = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<BirthRegisterDto>(@"
                SELECT SlNo, MotherHospitalPID, MotherName, FatherName, BabyName, BirthDate, BirthTime,
                       BabySex, BabyWeightKg, DeliveryType, DoctorName, Address, MobileNo, CreatedBy
                FROM rt_birth_register
                WHERE HospitalId = @HospitalId
                  AND (@Search IS NULL OR @Search = '' OR MotherName LIKE CONCAT('%', @Search, '%') OR FatherName LIKE CONCAT('%', @Search, '%') OR BabyName LIKE CONCAT('%', @Search, '%'))
                ORDER BY SlNo DESC LIMIT 150",
                new { HospitalId = hospitalId, Search = search?.Trim() });
        }

        public async Task<BirthRegisterDto> SaveBirthRegisterAsync(long hospitalId, BirthRegisterDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "birth_death_register", "Birth Register is available in Fintal Premium and Super Premium.");
            if (string.IsNullOrWhiteSpace(request.MotherName))
                throw new ArgumentException("Mother's name is required.");
            if (request.BirthDate.Date > DateTime.Today)
                throw new ArgumentException("Birth date cannot be in the future.");
            if (request.BabyWeightKg <= 0 || request.BabyWeightKg > 20)
                throw new ArgumentException("Baby birth weight must be between 0.1 and 20 kg.");

            using var conn = CreateBillingConn();
            if (request.SlNo > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_birth_register SET MotherHospitalPID = @MotherHospitalPID, MotherName = @MotherName,
                           FatherName = @FatherName, BabyName = @BabyName, BirthDate = @BirthDate, BirthTime = @BirthTime,
                           BabySex = @BabySex, BabyWeightKg = @BabyWeightKg, DeliveryType = @DeliveryType,
                           DoctorName = @DoctorName, Address = @Address, MobileNo = @MobileNo
                    WHERE HospitalId = @HospitalId AND SlNo = @SlNo",
                    new { HospitalId = hospitalId, request.SlNo, request.MotherHospitalPID, request.MotherName, request.FatherName, request.BabyName, BirthDate = request.BirthDate.Date, request.BirthTime, request.BabySex, request.BabyWeightKg, request.DeliveryType, request.DoctorName, request.Address, request.MobileNo });
                return request;
            }

            var nextSl = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(SlNo), 0) + 1 FROM rt_birth_register WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_birth_register
                    (HospitalId, SlNo, MotherHospitalPID, MotherName, FatherName, BabyName, BirthDate, BirthTime,
                     BabySex, BabyWeightKg, DeliveryType, DoctorName, Address, MobileNo, CreatedBy)
                VALUES
                    (@HospitalId, @SlNo, @MotherHospitalPID, @MotherName, @FatherName, @BabyName, @BirthDate, @BirthTime,
                     @BabySex, @BabyWeightKg, @DeliveryType, @DoctorName, @Address, @MobileNo, @CreatedBy)",
                new { HospitalId = hospitalId, SlNo = nextSl, request.MotherHospitalPID, MotherName = request.MotherName.Trim(), request.FatherName, BabyName = string.IsNullOrWhiteSpace(request.BabyName) ? $"B/O {request.MotherName.Trim()}" : request.BabyName.Trim(), BirthDate = request.BirthDate.Date, request.BirthTime, request.BabySex, request.BabyWeightKg, request.DeliveryType, request.DoctorName, request.Address, request.MobileNo, CreatedBy = request.CreatedBy ?? "Reception" });
            request.SlNo = nextSl;
            return request;
        }

        public async Task<IEnumerable<DeathRegisterDto>> GetDeathRegisterAsync(long hospitalId, string? search = null)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<DeathRegisterDto>(@"
                SELECT SlNo, HospitalPID, IPD_Registration_No AS IpdRegistrationNo, PatientName, DeathDate, DeathTime,
                       Sex, AgeYears, AgeMonths, AgeDays, AgeHours, StayHours, CauseOfDeath, CertifyingDoctor, Address, CreatedBy
                FROM rt_death_register
                WHERE HospitalId = @HospitalId
                  AND (@Search IS NULL OR @Search = '' OR PatientName LIKE CONCAT('%', @Search, '%') OR HospitalPID LIKE CONCAT('%', @Search, '%') OR CauseOfDeath LIKE CONCAT('%', @Search, '%'))
                ORDER BY SlNo DESC LIMIT 150",
                new { HospitalId = hospitalId, Search = search?.Trim() });
        }

        public async Task<DeathRegisterDto> SaveDeathRegisterAsync(long hospitalId, DeathRegisterDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "birth_death_register", "Death Register is available in Fintal Premium and Super Premium.");
            if (string.IsNullOrWhiteSpace(request.PatientName) || string.IsNullOrWhiteSpace(request.CauseOfDeath))
                throw new ArgumentException("Patient name and Cause of Death are mandatory.");
            if (request.DeathDate.Date > DateTime.Today)
                throw new ArgumentException("Date of death cannot be in the future.");

            using var conn = CreateBillingConn();
            if (request.SlNo > 0)
            {
                await conn.ExecuteAsync(@"
                    UPDATE rt_death_register SET HospitalPID = @HospitalPID, IPD_Registration_No = @IpdRegistrationNo,
                           PatientName = @PatientName, DeathDate = @DeathDate, DeathTime = @DeathTime,
                           Sex = @Sex, AgeYears = @AgeYears, AgeMonths = @AgeMonths, AgeDays = @AgeDays, AgeHours = @AgeHours,
                           StayHours = @StayHours, CauseOfDeath = @CauseOfDeath, CertifyingDoctor = @CertifyingDoctor, Address = @Address
                    WHERE HospitalId = @HospitalId AND SlNo = @SlNo",
                    new { HospitalId = hospitalId, request.SlNo, request.HospitalPID, request.IpdRegistrationNo, request.PatientName, DeathDate = request.DeathDate.Date, request.DeathTime, request.Sex, request.AgeYears, request.AgeMonths, request.AgeDays, request.AgeHours, request.StayHours, request.CauseOfDeath, request.CertifyingDoctor, request.Address });
                return request;
            }

            var nextSl = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(SlNo), 0) + 1 FROM rt_death_register WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(@"
                INSERT INTO rt_death_register
                    (HospitalId, SlNo, HospitalPID, IPD_Registration_No, PatientName, DeathDate, DeathTime,
                     Sex, AgeYears, AgeMonths, AgeDays, AgeHours, StayHours, CauseOfDeath, CertifyingDoctor, Address, CreatedBy)
                VALUES
                    (@HospitalId, @SlNo, @HospitalPID, @IpdRegistrationNo, @PatientName, @DeathDate, @DeathTime,
                     @Sex, @AgeYears, @AgeMonths, @AgeDays, @AgeHours, @StayHours, @CauseOfDeath, @CertifyingDoctor, @Address, @CreatedBy)",
                new { HospitalId = hospitalId, SlNo = nextSl, request.HospitalPID, request.IpdRegistrationNo, PatientName = request.PatientName.Trim(), DeathDate = request.DeathDate.Date, request.DeathTime, request.Sex, request.AgeYears, request.AgeMonths, request.AgeDays, request.AgeHours, request.StayHours, CauseOfDeath = request.CauseOfDeath.Trim(), request.CertifyingDoctor, request.Address, CreatedBy = request.CreatedBy ?? "Reception" });
            request.SlNo = nextSl;
            return request;
        }

        public async Task<IEnumerable<DiagnosisDto>> GetDiagnosesAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<DiagnosisDto>(
                "SELECT DiagnosisId, DiagnosisCode, DiagnosisName, Category, Status FROM rt_diagnosis_master WHERE HospitalId = @HospitalId ORDER BY DiagnosisName",
                new { HospitalId = hospitalId });
        }

        public async Task<DiagnosisDto> SaveDiagnosisAsync(long hospitalId, DiagnosisDto request)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "diagnosis_master");
            using var conn = CreateBillingConn();
            if (request.DiagnosisId > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE rt_diagnosis_master SET DiagnosisCode = @DiagnosisCode, DiagnosisName = @DiagnosisName, Category = @Category, Status = @Status WHERE HospitalId = @HospitalId AND DiagnosisId = @DiagnosisId",
                    new { HospitalId = hospitalId, request.DiagnosisId, request.DiagnosisCode, request.DiagnosisName, request.Category, Status = request.Status ?? "a" });
                return request;
            }
            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(DiagnosisId), 0) + 1 FROM rt_diagnosis_master WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(
                "INSERT INTO rt_diagnosis_master (HospitalId, DiagnosisId, DiagnosisCode, DiagnosisName, Category, Status) VALUES (@HospitalId, @Id, @Code, @Name, @Cat, 'a')",
                new { HospitalId = hospitalId, Id = nextId, Code = request.DiagnosisCode, Name = request.DiagnosisName.Trim(), Cat = request.Category ?? "General Medicine" });
            request.DiagnosisId = nextId;
            return request;
        }

        public async Task<IEnumerable<DischargeTypeDto>> GetDischargeTypesAsync(long hospitalId)
        {
            using var conn = CreateBillingConn();
            return await conn.QueryAsync<DischargeTypeDto>(
                "SELECT DischargeID AS DischargeId, DischargeType, Status FROM rt_discharge_type WHERE HospitalId = @HospitalId AND Status = 'a' ORDER BY DischargeID",
                new { HospitalId = hospitalId });
        }

        public async Task<DischargeTypeDto> SaveDischargeTypeAsync(long hospitalId, DischargeTypeDto request)
        {
            using var conn = CreateBillingConn();
            if (request.DischargeId > 0)
            {
                await conn.ExecuteAsync(
                    "UPDATE rt_discharge_type SET DischargeType = @Type, Status = @Status WHERE HospitalId = @HospitalId AND DischargeID = @Id",
                    new { HospitalId = hospitalId, Id = request.DischargeId, Type = request.DischargeType.Trim(), Status = request.Status ?? "a" });
                return request;
            }
            var nextId = await conn.ExecuteScalarAsync<int>("SELECT COALESCE(MAX(DischargeID), 0) + 1 FROM rt_discharge_type WHERE HospitalId = @HospitalId", new { HospitalId = hospitalId });
            await conn.ExecuteAsync(
                "INSERT INTO rt_discharge_type (HospitalId, DischargeID, DischargeType, Status) VALUES (@HospitalId, @Id, @Type, 'a')",
                new { HospitalId = hospitalId, Id = nextId, Type = request.DischargeType.Trim() });
            request.DischargeId = nextId;
            return request;
        }
    }
}
