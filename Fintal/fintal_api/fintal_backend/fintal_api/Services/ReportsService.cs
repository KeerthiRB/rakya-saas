using Dapper;
using fintal_api.Constants;
using fintal_api.Models.DTOs;
using MySqlConnector;

namespace fintal_api.Services.Interfaces
{
    public interface IReportsService
    {
        Task<DailySummaryReportDto> GetDailySummaryAsync(long hospitalId, DateTime? fromDate, DateTime? toDate);
        Task<OperatorCollectionReportDto> GetOperatorCollectionAsync(long hospitalId, DateTime? fromDate, DateTime? toDate, string? cashier = null);
        Task<IEnumerable<ServiceWiseReportRowDto>> GetServiceWiseReportAsync(long hospitalId, DateTime? fromDate, DateTime? toDate, int? dcId = null);
        Task<IEnumerable<ConcessionReportRowDto>> GetConcessionReportAsync(long hospitalId, DateTime? fromDate, DateTime? toDate);
        Task<IpdAnalyticsReportDto> GetIpdAnalyticsAsync(long hospitalId);
        Task<DoctorReferenceReportDto> GetDoctorReferenceReportAsync(long hospitalId, DateTime? fromDate, DateTime? toDate);
        Task<CensusReportDto> GetCensusReportAsync(long hospitalId, DateTime? fromDate, DateTime? toDate);
        Task<AuditSpyReportDto> GetAuditSpyReportAsync(long hospitalId, int limit = 80);
    }
}

namespace fintal_api.Services
{
    using fintal_api.Services.Interfaces;

    public class ReportsService : IReportsService
    {
        private readonly IConfiguration _configuration;
        private readonly ISaasLicenseRbacService _saasService;
        private readonly IIpdService _ipdService;
        private readonly IFintalBillingService _billingService;
        private readonly ITenantCatalogService _catalogService;

        public ReportsService(
            IConfiguration configuration,
            ISaasLicenseRbacService saasService,
            IIpdService ipdService,
            IFintalBillingService billingService,
            ITenantCatalogService catalogService)
        {
            _configuration = configuration;
            _saasService = saasService;
            _ipdService = ipdService;
            _billingService = billingService;
            _catalogService = catalogService;
        }

        private MySqlConnection CreateBillingConn() =>
            new MySqlConnection(_configuration.GetConnectionString(DbConstants.BillingDbName));

        public async Task<DailySummaryReportDto> GetDailySummaryAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "reports_premium", "Daily & Monthly Collection Summary reports require Fintal Premium or Super Premium.");

            var start = (fromDate ?? DateTime.Today.AddDays(-14)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            using var conn = CreateBillingConn();
            var dailyRows = (await conn.QueryAsync<DailySummaryRowDto>(@"
                SELECT bm.Billing_Date AS BillingDate,
                       COUNT(DISTINCT bm.IntRecptNo) AS BillCount,
                       COALESCE(SUM(bm.Total_Amount), 0) + COALESCE(SUM(bd_disc.DiscSum), 0) AS GrossAmount,
                       COALESCE(SUM(bd_disc.DiscSum), 0) AS DiscountAmount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS NetAmount,
                       COALESCE(SUM(pay.CashAmt), 0) AS CashAmount,
                       COALESCE(SUM(pay.UpiAmt), 0) AS UpiAmount,
                       COALESCE(SUM(pay.CardAmt), 0) AS CardAmount,
                       COALESCE(SUM(pay.OtherAmt), 0) AS CreditOrOtherAmount
                FROM rt_billing_master bm
                LEFT JOIN (
                    SELECT HospitalId, IntRecptNo, SUM(Discount) AS DiscSum
                    FROM rt_billing_detail
                    WHERE HospitalId = @HospitalId
                    GROUP BY HospitalId, IntRecptNo
                ) bd_disc ON bd_disc.HospitalId = bm.HospitalId AND bd_disc.IntRecptNo = bm.IntRecptNo
                LEFT JOIN (
                    SELECT HospitalId, IntRecptNo,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'CASH' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS CashAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'UPI' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS UpiAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'CARD' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS CardAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) NOT IN ('CASH', 'UPI', 'CARD') THEN Amount ELSE 0 END) AS OtherAmt
                    FROM rt_billing_payment
                    WHERE HospitalId = @HospitalId AND PaymentStatus <> 'CANCELLED'
                    GROUP BY HospitalId, IntRecptNo
                ) pay ON pay.HospitalId = bm.HospitalId AND pay.IntRecptNo = bm.IntRecptNo
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a'
                  AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY bm.Billing_Date
                ORDER BY bm.Billing_Date DESC",
                new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            var cats = (await conn.QueryAsync<CategorySummaryItem>(@"
                SELECT bm.DC_ID AS DcId, COALESCE(dc.DC_Name, 'Other') AS CategoryName,
                       COUNT(*) AS BillCount, COALESCE(SUM(bm.Total_Amount), 0) AS TotalAmount
                FROM rt_billing_master bm
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a'
                  AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY bm.DC_ID, dc.DC_Name
                ORDER BY bm.DC_ID",
                new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            return new DailySummaryReportDto
            {
                FromDate = start,
                ToDate = end,
                TotalBills = dailyRows.Sum(r => r.BillCount),
                TotalGross = dailyRows.Sum(r => r.GrossAmount),
                TotalDiscount = dailyRows.Sum(r => r.DiscountAmount),
                TotalNet = dailyRows.Sum(r => r.NetAmount),
                TotalCash = dailyRows.Sum(r => r.CashAmount),
                TotalUpi = dailyRows.Sum(r => r.UpiAmount),
                TotalCard = dailyRows.Sum(r => r.CardAmount),
                TotalCreditOther = dailyRows.Sum(r => r.CreditOrOtherAmount),
                DailyRows = dailyRows,
                CategoryTotals = cats
            };
        }

        public async Task<OperatorCollectionReportDto> GetOperatorCollectionAsync(long hospitalId, DateTime? fromDate, DateTime? toDate, string? cashier = null)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "reports_premium", "Operator / Cashier Shift Collection Reports require Fintal Premium or Super Premium.");

            var start = (fromDate ?? DateTime.Today.AddDays(-7)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            using var conn = CreateBillingConn();
            var summaries = (await conn.QueryAsync<OperatorSummaryRowDto>(@"
                SELECT COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId,
                       SUM(CASE WHEN bm.Status = 'a' THEN 1 ELSE 0 END) AS ActiveBillCount,
                       SUM(CASE WHEN bm.Status = 'c' THEN 1 ELSE 0 END) AS CancelledBillCount,
                       COALESCE(SUM(CASE WHEN bm.Status = 'a' THEN COALESCE(pay.CashAmt, CASE WHEN UPPER(bm.Transaction_Mode) LIKE '%CASH%' THEN bm.Total_Amount ELSE 0 END) ELSE 0 END), 0) AS CashCollected,
                       COALESCE(SUM(CASE WHEN bm.Status = 'a' THEN COALESCE(pay.UpiAmt, 0) ELSE 0 END), 0) AS UpiCollected,
                       COALESCE(SUM(CASE WHEN bm.Status = 'a' THEN COALESCE(pay.CardAmt, 0) ELSE 0 END), 0) AS CardCollected,
                       COALESCE(SUM(CASE WHEN bm.Status = 'a' THEN COALESCE(pay.OtherAmt, 0) ELSE 0 END), 0) AS OtherCollected,
                       COALESCE(SUM(CASE WHEN bm.Status = 'c' THEN bm.Total_Amount ELSE 0 END), 0) AS CancelledAmount
                FROM rt_billing_master bm
                LEFT JOIN (
                    SELECT HospitalId, IntRecptNo,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'CASH' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS CashAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'UPI' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS UpiAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'CARD' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS CardAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) NOT IN ('CASH', 'UPI', 'CARD') AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS OtherAmt
                    FROM rt_billing_payment
                    WHERE HospitalId = @HospitalId AND PaymentStatus <> 'CANCELLED'
                    GROUP BY HospitalId, IntRecptNo
                ) pay ON pay.HospitalId = bm.HospitalId AND pay.IntRecptNo = bm.IntRecptNo
                WHERE bm.HospitalId = @HospitalId
                  AND bm.Billing_Date BETWEEN @Start AND @End
                  AND (@Cashier IS NULL OR @Cashier = '' OR bm.Insert_UserID = @Cashier)
                GROUP BY COALESCE(bm.Insert_UserID, 'Cashier')",
                new { HospitalId = hospitalId, Start = start, End = end, Cashier = cashier?.Trim() }))
                .OrderByDescending(x => x.NetCollection)
                .ToList();

            var detailed = (await _billingService.GetBillsListAsync(hospitalId, start, end, null, null, null, 200))
                .Where(b => string.IsNullOrWhiteSpace(cashier) || string.Equals(b.CashierUserId, cashier.Trim(), StringComparison.OrdinalIgnoreCase))
                .ToList();

            return new OperatorCollectionReportDto
            {
                FromDate = start,
                ToDate = end,
                OperatorSummaries = summaries,
                DetailedReceipts = detailed
            };
        }

        public async Task<IEnumerable<ServiceWiseReportRowDto>> GetServiceWiseReportAsync(long hospitalId, DateTime? fromDate, DateTime? toDate, int? dcId = null)
        {
            // Available on STARTER+ (matches Starter_Settings.xml MnuServiceWiseInvestigaton = True!)
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            using var conn = CreateBillingConn();
            return await conn.QueryAsync<ServiceWiseReportRowDto>(@"
                SELECT bd.DC_ID AS DcId,
                       COALESCE(dc.DC_Name, 'Billing') AS CategoryName,
                       bd.Department_ID AS DepartmentId,
                       COALESCE(d.Department_Name, 'General') AS DepartmentName,
                       bd.Service_ID AS ServiceId,
                       COALESCE(s.Service_Name, NULLIF(TRIM(bd.Notes), ''), CONCAT('Service #', bd.Service_ID)) AS ServiceName,
                       COUNT(DISTINCT bd.IntRecptNo) AS BillCount,
                       COALESCE(SUM(GREATEST(1, bd.ServiceQty)), 0) AS TotalQuantity,
                       COALESCE(SUM(bd.Service_Amount + bd.Discount), 0) AS GrossAmount,
                       COALESCE(SUM(bd.Discount), 0) AS DiscountAmount,
                       COALESCE(SUM(bd.Service_Amount), 0) AS NetAmount
                FROM rt_billing_detail bd
                INNER JOIN rt_billing_master bm ON bm.HospitalId = bd.HospitalId AND bm.IntRecptNo = bd.IntRecptNo
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bd.DC_ID
                LEFT JOIN rt_department d ON d.HospitalId = bd.HospitalId AND d.DC_ID = bd.DC_ID AND d.Department_ID = bd.Department_ID
                LEFT JOIN rt_service s ON s.HospitalId = bd.HospitalId AND s.DC_ID = bd.DC_ID AND s.Department_ID = bd.Department_ID AND s.Service_ID = bd.Service_ID
                WHERE bd.HospitalId = @HospitalId AND bm.Status = 'a' AND bd.Service_Amount > 0
                  AND bm.Billing_Date BETWEEN @Start AND @End
                  AND (@DcId IS NULL OR bd.DC_ID = @DcId)
                GROUP BY bd.DC_ID, dc.DC_Name, bd.Department_ID, d.Department_Name, bd.Service_ID, COALESCE(s.Service_Name, NULLIF(TRIM(bd.Notes), ''), CONCAT('Service #', bd.Service_ID))
                ORDER BY NetAmount DESC
                LIMIT 200",
                new { HospitalId = hospitalId, Start = start, End = end, DcId = dcId });
        }

        public async Task<IEnumerable<ConcessionReportRowDto>> GetConcessionReportAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "reports_premium", "Concession / Discount Audit Report requires Fintal Premium or Super Premium.");

            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            using var conn = CreateBillingConn();
            return await conn.QueryAsync<ConcessionReportRowDto>(@"
                SELECT bm.IntRecptNo,
                       CONCAT(COALESCE(ts.ReceiptPrefix, 'FIN'), '/', YEAR(COALESCE(bm.Billing_Date, CURDATE())), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo,
                       COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate,
                       COALESCE(dc.DC_Name, 'Billing') AS CategoryName,
                       bm.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(ext.TitlePrefix, ''), ' ', COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))), ''), bm.PID) AS PatientName,
                       bm.Total_Amount + COALESCE(dsum.Disc, 0) AS GrossAmount,
                       COALESCE(dsum.Disc, 0) AS DiscountAmount,
                       bm.Total_Amount AS NetAmount,
                       bm.ReducedPercentage,
                       COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId,
                       bm.Billing_Description AS Notes
                FROM rt_billing_master bm
                INNER JOIN (
                    SELECT HospitalId, IntRecptNo, SUM(Discount) AS Disc
                    FROM rt_billing_detail
                    WHERE HospitalId = @HospitalId
                    GROUP BY HospitalId, IntRecptNo
                    HAVING SUM(Discount) > 0
                ) dsum ON dsum.HospitalId = bm.HospitalId AND dsum.IntRecptNo = bm.IntRecptNo
                LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = bm.HospitalId AND hm.HospitalPID = bm.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a'
                  AND bm.Billing_Date BETWEEN @Start AND @End
                ORDER BY bm.IntRecptNo DESC
                LIMIT 150",
                new { HospitalId = hospitalId, Start = start, End = end });
        }

        public async Task<IpdAnalyticsReportDto> GetIpdAnalyticsAsync(long hospitalId)
        {
            var facility = await _ipdService.GetFacilityHierarchyAsync(hospitalId);
            var activeRooms = facility.Rooms.Where(r => r.Status == "a").ToList();
            var admitted = (await _ipdService.GetAdmissionsAsync(hospitalId, "a", null, 200)).ToList();

            var wardOccupancy = facility.Wards.Where(w => w.Status == "a").Select(w =>
            {
                var wRooms = activeRooms.Where(r => r.WardId == w.WardId).ToList();
                return new WardOccupancyRowDto
                {
                    WardId = w.WardId,
                    WardName = w.WardName,
                    WardType = w.WardType,
                    TotalBeds = wRooms.Sum(r => r.MaxBeds),
                    OccupiedBeds = wRooms.Sum(r => r.AdmittedPatients),
                    DailyRevenuePotential = wRooms.Sum(r => r.AdmittedPatients * r.RoomRent)
                };
            }).ToList();

            int totalBeds = wardOccupancy.Sum(w => w.TotalBeds);
            int occBeds = wardOccupancy.Sum(w => w.OccupiedBeds);

            using var conn = CreateBillingConn();
            var recentAdvances = (await conn.QueryAsync<IpdAdvanceRowDto>(@"
                SELECT bm.IntRecptNo,
                       CONCAT(COALESCE(ts.ReceiptPrefix, 'FIN'), '/', YEAR(COALESCE(bm.Billing_Date, CURDATE())), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo,
                       COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate,
                       DATE_FORMAT(COALESCE(bm.Billing_Time, CURTIME()), '%h:%i %p') AS BillingTime,
                       bm.Total_Amount AS Amount,
                       bm.Transaction_Mode AS TransactionMode,
                       CONCAT('IPD #', COALESCE(bm.IPD_Registration_No, 0), ' — ', COALESCE(bm.Billing_Description, 'Advance')) AS Notes,
                       COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId,
                       bm.Status
                FROM rt_billing_master bm
                LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                WHERE bm.HospitalId = @HospitalId AND bm.DC_ID = 5 AND bm.Status = 'a'
                ORDER BY bm.IntRecptNo DESC LIMIT 50",
                new { HospitalId = hospitalId })).ToList();

            return new IpdAnalyticsReportDto
            {
                TotalBeds = totalBeds,
                OccupiedBeds = occBeds,
                VacantBeds = Math.Max(0, totalBeds - occBeds),
                OverallOccupancyPercent = totalBeds > 0 ? Math.Round((decimal)occBeds / totalBeds * 100m, 1) : 0m,
                TotalActiveAdvances = admitted.Sum(a => a.TotalAdvancesPaid),
                WardOccupancy = wardOccupancy,
                CurrentlyAdmitted = admitted,
                RecentAdvances = recentAdvances
            };
        }

        public async Task<DoctorReferenceReportDto> GetDoctorReferenceReportAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "reports_premium");
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            using var conn = CreateBillingConn();
            var hospDocs = (await conn.QueryAsync<DoctorReferenceReportRowDto>(@"
                SELECT bm.Staff_ID AS DoctorKey,
                       COALESCE(s.staff_name, CONCAT('Doctor #', bm.Staff_ID)) AS DoctorName,
                       COALESCE(NULLIF(TRIM(s.Specialization), ''), 'Consultant') AS ClinicOrSpecialization,
                       COUNT(*) AS PatientCount,
                       SUM(CASE WHEN bm.DC_ID = 1 THEN 1 ELSE 0 END) AS ConsultationCount,
                       SUM(CASE WHEN bm.DC_ID = 3 THEN 1 ELSE 0 END) AS InvestigationCount,
                       SUM(CASE WHEN bm.DC_ID IN (2, 4, 5) THEN 1 ELSE 0 END) AS OpdIpdCount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS TotalCollection
                FROM rt_billing_master bm
                LEFT JOIN rt_staff s ON s.HospitalId = bm.HospitalId AND s.staff_ID = bm.Staff_ID
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a'
                  AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY bm.Staff_ID, s.staff_name, s.Specialization
                ORDER BY TotalCollection DESC",
                new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            var refDocs = (await conn.QueryAsync<DoctorReferenceReportRowDto>(@"
                SELECT CAST(bm.Ref_Doctor AS CHAR) AS DoctorKey,
                       COALESCE(rd.DoctorName, 'Self / Walk-In') AS DoctorName,
                       COALESCE(rd.ClinicOrHospital, 'Direct') AS ClinicOrSpecialization,
                       rd.MobileNo,
                       COUNT(*) AS PatientCount,
                       SUM(CASE WHEN bm.DC_ID = 1 THEN 1 ELSE 0 END) AS ConsultationCount,
                       SUM(CASE WHEN bm.DC_ID = 3 THEN 1 ELSE 0 END) AS InvestigationCount,
                       SUM(CASE WHEN bm.DC_ID IN (2, 4, 5) THEN 1 ELSE 0 END) AS OpdIpdCount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS TotalCollection
                FROM rt_billing_master bm
                LEFT JOIN rt_refdoctor_list rd ON rd.HospitalId = bm.HospitalId AND rd.DoctorId = bm.Ref_Doctor
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a'
                  AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY bm.Ref_Doctor, rd.DoctorName, rd.ClinicOrHospital, rd.MobileNo
                ORDER BY TotalCollection DESC",
                new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            return new DoctorReferenceReportDto
            {
                HospitalDoctors = hospDocs,
                ReferringDoctors = refDocs
            };
        }

        public async Task<CensusReportDto> GetCensusReportAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "reports_census_audit", "Census & Staff-Wise Census Reports are available in Fintal Super Premium.");
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;

            using var conn = CreateBillingConn();
            var byCat = (await conn.QueryAsync<CensusRowDto>(@"
                SELECT COALESCE(dc.DC_Name, 'Other') AS GroupLabel,
                       COALESCE(pg.GroupName, 'General') AS SubLabel,
                       COUNT(*) AS TotalVisits,
                       SUM(CASE WHEN m.SexAtBirth = 2 THEN 1 ELSE 0 END) AS MaleCount,
                       SUM(CASE WHEN m.SexAtBirth = 1 THEN 1 ELSE 0 END) AS FemaleCount,
                       SUM(CASE WHEN COALESCE(ext.AgeYears, m.AgeYears, 30) < 14 THEN 1 ELSE 0 END) AS PaediatricCount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS TotalRevenue
                FROM rt_billing_master bm
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                LEFT JOIN rt_patient_group pg ON pg.HospitalId = bm.HospitalId AND pg.GroupID = bm.PI_GroupID
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = bm.HospitalId AND hm.HospitalPID = bm.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a'
                  AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY dc.DC_Name, pg.GroupName
                ORDER BY TotalVisits DESC",
                new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            var byDoc = (await conn.QueryAsync<CensusRowDto>(@"
                SELECT COALESCE(s.staff_name, 'General Consultant') AS GroupLabel,
                       COALESCE(NULLIF(TRIM(s.Specialization), ''), 'Specialty') AS SubLabel,
                       COUNT(*) AS TotalVisits,
                       SUM(CASE WHEN m.SexAtBirth = 2 THEN 1 ELSE 0 END) AS MaleCount,
                       SUM(CASE WHEN m.SexAtBirth = 1 THEN 1 ELSE 0 END) AS FemaleCount,
                       SUM(CASE WHEN COALESCE(ext.AgeYears, m.AgeYears, 30) < 14 THEN 1 ELSE 0 END) AS PaediatricCount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS TotalRevenue
                FROM rt_billing_master bm
                LEFT JOIN rt_staff s ON s.HospitalId = bm.HospitalId AND s.staff_ID = bm.Staff_ID
                LEFT JOIN patients_info.hospitalpatientmap hm ON hm.HospitalId = bm.HospitalId AND hm.HospitalPID = bm.PID AND hm.IsCurrent = 1
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = hm.PatientGuid
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a'
                  AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY s.staff_name, s.Specialization
                ORDER BY TotalVisits DESC",
                new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            return new CensusReportDto
            {
                FromDate = start,
                ToDate = end,
                ByCategoryDepartment = byCat,
                ByDoctor = byDoc
            };
        }

        public async Task<AuditSpyReportDto> GetAuditSpyReportAsync(long hospitalId, int limit = 80)
        {
            await _saasService.EnsureFeatureAsync(hospitalId, "reports_census_audit", "Security Audit / Spy Trail is available in Fintal Super Premium.");
            using var conn = CreateBillingConn();
            var patEdits = (await conn.QueryAsync<PatientAuditLogDto>(@"
                SELECT AuditId, HospitalPID, FieldChanged, OldValue, NewValue, UpdatedBy, UpdatedAt
                FROM rt_patient_audit_log
                WHERE HospitalId = @HospitalId
                ORDER BY AuditId DESC LIMIT @Limit",
                new { HospitalId = hospitalId, Limit = limit })).ToList();

            var srvEdits = (await _catalogService.GetServiceAuditLogsAsync(hospitalId, limit)).ToList();
            var licChanges = (await _saasService.GetLicenseAuditAsync(hospitalId, 30)).ToList();

            return new AuditSpyReportDto
            {
                PatientEdits = patEdits,
                ServiceEdits = srvEdits,
                LicenseChanges = licChanges
            };
        }
    }
}
