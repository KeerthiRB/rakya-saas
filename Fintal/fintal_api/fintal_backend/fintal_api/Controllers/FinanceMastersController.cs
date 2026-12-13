using fintal_api.Models.DTOs;
using fintal_api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace fintal_api.Controllers
{
    [ApiController]
    [Route("api")]
    public class FinanceMastersController : ControllerBase
    {
        private readonly IFinanceAndMastersService _service;
        private readonly ISaasLicenseRbacService _saasService;

        public FinanceMastersController(IFinanceAndMastersService service, ISaasLicenseRbacService saasService)
        {
            _service = service;
            _saasService = saasService;
        }

        private long ResolveHospitalId(long headerHospitalId) => headerHospitalId > 0 ? headerHospitalId : 1;
        private string? GetOperatorUser() =>
            Request.Headers.TryGetValue("X-Operator-User", out var val) && !string.IsNullOrWhiteSpace(val) ? val.ToString().Trim() : null;

        // --- Dues, Banks & Cheque Encashment ---
        [HttpGet("finance/dues")]
        public async Task<IActionResult> GetDues(
            [FromQuery] string? hospitalPid = null,
            [FromQuery] string? search = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetPendingDueBillsAsync(ResolveHospitalId(hospitalId), hospitalPid, search));

        [HttpGet("finance/patient-due-summary/{hospitalPid}")]
        public async Task<IActionResult> GetPatientDueSummary(
            string hospitalPid,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetPatientDueSummaryAsync(ResolveHospitalId(hospitalId), hospitalPid));

        [HttpPost("finance/dues/collect")]
        public async Task<IActionResult> CollectDues(
            [FromBody] CollectDueRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "collect pending dues", 55);
            return Ok(await _service.CollectDuesAsync(hId, request));
        }

        [HttpGet("finance/banks")]
        public async Task<IActionResult> GetBanks([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetBanksAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("finance/banks")]
        public async Task<IActionResult> SaveBank([FromBody] BankDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Bank Master", 21);
            return Ok(await _service.SaveBankAsync(hId, request));
        }

        [HttpGet("finance/cheques")]
        public async Task<IActionResult> GetCheques(
            [FromQuery] string status = "p",
            [FromQuery] int? bankId = null,
            [FromQuery] string? search = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetChequesAsync(ResolveHospitalId(hospitalId), status, bankId, search));

        [HttpPost("finance/cheques/encash")]
        public async Task<IActionResult> EncashCheques(
            [FromBody] EncashChequesRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "encash cheques / DD payments", 56);
            return Ok(new { encashedCount = await _service.EncashChequesAsync(hId, request) });
        }

        // --- Expenditure ---
        [HttpGet("finance/expenditure/masters")]
        public async Task<IActionResult> GetExpenditureMasters([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetExpenditureMastersAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("finance/expenditure/groups")]
        public async Task<IActionResult> SaveExpenditureGroup([FromBody] ExpenditureGroupDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Expenditure Groups", 20);
            return Ok(await _service.SaveExpenditureGroupAsync(hId, request));
        }

        [HttpPost("finance/expenditure/agencies")]
        public async Task<IActionResult> SaveExpenditureAgency([FromBody] ExpenditureAgencyDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Expenditure Vendors/Agencies", 20);
            return Ok(await _service.SaveExpenditureAgencyAsync(hId, request));
        }

        [HttpPost("finance/expenditure/heads")]
        public async Task<IActionResult> SaveExpenditureHead([FromBody] ExpenditureHeadDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Expenditure Service Heads", 20);
            return Ok(await _service.SaveExpenditureHeadAsync(hId, request));
        }

        [HttpGet("finance/expenditure/vouchers")]
        public async Task<IActionResult> GetExpenditureVouchers(
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] int? accountId = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view Expenditure Vouchers & Report", 32, 52, 20);
            return Ok(await _service.GetExpenditureVouchersAsync(hId, fromDate, toDate, accountId));
        }

        [HttpPost("finance/expenditure/vouchers")]
        public async Task<IActionResult> CreateExpenditureVoucher(
            [FromBody] CreateExpenditureVoucherRequest request,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "create Hospital Expenditure Vouchers", 52);
            return Ok(await _service.CreateExpenditureVoucherAsync(hId, request));
        }

        // --- Multi-Account, Splits, Ledger & Closure ---
        [HttpGet("finance/accounts")]
        public async Task<IActionResult> GetAccounts([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetAccountsAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("finance/accounts")]
        public async Task<IActionResult> SaveAccount([FromBody] FinancialAccountDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Financial Accounts", 14);
            return Ok(await _service.SaveAccountAsync(hId, request));
        }

        [HttpGet("finance/accounts/splits")]
        public async Task<IActionResult> GetSplits([FromQuery] int? dcId = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetServiceAccountSplitsAsync(ResolveHospitalId(hospitalId), dcId));

        [HttpPost("finance/accounts/splits")]
        public async Task<IActionResult> SaveSplits([FromBody] SaveServiceAccountSplitsRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "configure Service Account Revenue Splits", 14, 18);
            return Ok(new { success = await _service.SaveServiceAccountSplitsAsync(hId, request) });
        }

        [HttpGet("finance/accounts/ledger")]
        public async Task<IActionResult> GetLedger(
            [FromQuery] int? accountId = null,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view General Ledger - Cash Account Report", 76, 39, 40);
            return Ok(await _service.GetGeneralLedgerAsync(hId, accountId, fromDate, toDate));
        }

        [HttpGet("finance/accounts/closures")]
        public async Task<IActionResult> GetClosures([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "view Account Closure Status", 40, 39);
            return Ok(await _service.GetAccountClosureOverviewAsync(hId));
        }

        [HttpPost("finance/accounts/close")]
        public async Task<IActionResult> ExecuteClosure([FromBody] ExecuteAccountClosureRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "execute Account Closure", 40);
            return Ok(await _service.ExecuteAccountClosureAsync(hId, request));
        }

        // --- Patient Groups / SubGroups / Group Tariffs / Insurance / TPA ---
        [HttpPost("masters/patient-groups")]
        public async Task<IActionResult> SavePatientGroup([FromBody] SavePatientGroupRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Patient Groups", 65);
            return Ok(await _service.SavePatientGroupAsync(hId, request));
        }

        [HttpGet("masters/patient-subgroups")]
        public async Task<IActionResult> GetSubGroups([FromQuery] int? groupId = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetPatientSubGroupsAsync(ResolveHospitalId(hospitalId), groupId));

        [HttpPost("masters/patient-subgroups")]
        public async Task<IActionResult> SaveSubGroup([FromBody] SavePatientSubGroupRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Patient Sub-Groups", 65);
            return Ok(await _service.SavePatientSubGroupAsync(hId, request));
        }

        [HttpGet("masters/group-tariffs")]
        public async Task<IActionResult> GetGroupTariffs([FromQuery] int? groupId = null, [FromQuery] int? dcId = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetGroupTariffsAsync(ResolveHospitalId(hospitalId), groupId, dcId));

        [HttpPost("masters/group-tariffs")]
        public async Task<IActionResult> SaveGroupTariff([FromBody] SaveGroupTariffRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Group Tariff Overrides", 65, 19);
            return Ok(new { affected = await _service.SaveGroupTariffAsync(hId, request) });
        }

        [HttpGet("masters/resolve-tariff")]
        public async Task<IActionResult> ResolveTariff(
            [FromQuery] int dcId, [FromQuery] int deptId, [FromQuery] int serviceId,
            [FromQuery] int groupId = 1, [FromQuery] int subGroupId = 0,
            [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(new { amount = await _service.ResolveEffectiveTariffAsync(ResolveHospitalId(hospitalId), dcId, deptId, serviceId, groupId, subGroupId) });

        [HttpGet("masters/insurance/groups")]
        public async Task<IActionResult> GetInsuranceGroups([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetInsuranceGroupsAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("masters/insurance/groups")]
        public async Task<IActionResult> SaveInsuranceGroup([FromBody] InsuranceGroupDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Insurance / TPA Groups", 65);
            return Ok(await _service.SaveInsuranceGroupAsync(hId, request));
        }

        [HttpGet("masters/insurance/subgroups")]
        public async Task<IActionResult> GetInsuranceSubGroups([FromQuery] int? insGroupId = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetInsuranceSubGroupsAsync(ResolveHospitalId(hospitalId), insGroupId));

        [HttpPost("masters/insurance/subgroups")]
        public async Task<IActionResult> SaveInsuranceSubGroup([FromBody] InsuranceSubGroupDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Insurance / TPA Packages", 65);
            return Ok(await _service.SaveInsuranceSubGroupAsync(hId, request));
        }

        [HttpGet("masters/insurance/services")]
        public async Task<IActionResult> GetInsuranceServices([FromQuery] int insGroupId, [FromQuery] int insSubGroupId, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetInsuranceServicesAsync(ResolveHospitalId(hospitalId), insGroupId, insSubGroupId));

        [HttpPost("masters/insurance/services")]
        public async Task<IActionResult> SaveInsuranceService([FromBody] SaveInsuranceServiceRequest request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "configure Insurance Bundled Services", 65, 19);
            return Ok(await _service.SaveInsuranceServiceAsync(hId, request));
        }

        // --- Vital Registers & Clinical Masters ---
        [HttpGet("vitals/births")]
        public async Task<IActionResult> GetBirths([FromQuery] string? search = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetBirthRegisterAsync(ResolveHospitalId(hospitalId), search));

        [HttpPost("vitals/births")]
        public async Task<IActionResult> SaveBirth([FromBody] BirthRegisterDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "record Birth Register entries", 4);
            return Ok(await _service.SaveBirthRegisterAsync(hId, request));
        }

        [HttpGet("vitals/deaths")]
        public async Task<IActionResult> GetDeaths([FromQuery] string? search = null, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetDeathRegisterAsync(ResolveHospitalId(hospitalId), search));

        [HttpPost("vitals/deaths")]
        public async Task<IActionResult> SaveDeath([FromBody] DeathRegisterDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "record Death Register entries", 5);
            return Ok(await _service.SaveDeathRegisterAsync(hId, request));
        }

        [HttpGet("masters/diagnoses")]
        public async Task<IActionResult> GetDiagnoses([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetDiagnosesAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("masters/diagnoses")]
        public async Task<IActionResult> SaveDiagnosis([FromBody] DiagnosisDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Clinical Diagnosis Master", 62);
            return Ok(await _service.SaveDiagnosisAsync(hId, request));
        }

        [HttpGet("masters/discharge-types")]
        public async Task<IActionResult> GetDischargeTypes([FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
            => Ok(await _service.GetDischargeTypesAsync(ResolveHospitalId(hospitalId)));

        [HttpPost("masters/discharge-types")]
        public async Task<IActionResult> SaveDischargeType([FromBody] DischargeTypeDto request, [FromHeader(Name = "X-Hospital-Id")] long hospitalId = 1)
        {
            var hId = ResolveHospitalId(hospitalId);
            await _saasService.EnsureRolePermissionAsync(hId, GetOperatorUser(), "manage Discharge Types", 23);
            return Ok(await _service.SaveDischargeTypeAsync(hId, request));
        }
    }
}
