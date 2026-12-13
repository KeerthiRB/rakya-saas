using Dapper;
using FintalReports.Api.Models;
using MySqlConnector;
using System.Text.Json;

namespace FintalReports.Api.Services
{
    public class ReportsDomainService
    {
        private readonly string _billingReadConn;
        private readonly string _platformConn;

        public ReportsDomainService(IConfiguration cfg)
        {
            _billingReadConn = cfg.GetConnectionString("BillingReadDb")!;
            _platformConn = cfg.GetConnectionString("PlatformDb")!;
        }

        private MySqlConnection OpenRead() => new(_billingReadConn);
        private MySqlConnection OpenPlatform() => new(_platformConn);

        public async Task<OperatorAuthContext?> GetOperatorAsync(long hospitalId, string? operatorUser)
        {
            if (string.IsNullOrWhiteSpace(operatorUser)) return null;
            using var conn = OpenPlatform();
            var row = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT u.Username, u.FullName, u.Status, COALESCE(a.Description, 'Operator') AS RoleName, a.FunctionalityID
                FROM rt_user_accounts u
                LEFT JOIN rt_access_table a ON a.HospitalId = u.HospitalId AND a.Access_Code = u.Access_Code
                WHERE u.HospitalId = @HospitalId AND LOWER(u.Username) = LOWER(@User) LIMIT 1",
                new { HospitalId = hospitalId, User = operatorUser.Trim() });
            if (row == null) return null;
            var ids = ((string?)row.FunctionalityID ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Select(s => int.TryParse(s.Trim(), out var id) ? id : 0).Where(id => id > 0).ToHashSet();
            return new OperatorAuthContext
            {
                Username = (string)row.Username,
                FullName = (string)row.FullName,
                RoleName = (string)row.RoleName,
                FunctionalityIds = ids
            };
        }

        public async Task<OperatorAuthContext?> EnsureRoleAsync(long hospitalId, string? operatorUser, string actionLabel, params int[] reqIds)
        {
            var ctx = await GetOperatorAsync(hospitalId, operatorUser);
            if (ctx == null || reqIds.Length == 0) return ctx;
            if (!reqIds.Any(ctx.FunctionalityIds.Contains))
                throw new RolePermissionException($"Access Denied for '{ctx.FullName}' (Role: {ctx.RoleName}): cannot {actionLabel}.", ctx.Username, ctx.RoleName, reqIds);
            return ctx;
        }

        private async Task EnsureFeatureAsync(long hospitalId, string featureKey, string reqTier, string msg)
        {
            using var conn = OpenPlatform();
            var row = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT l.PackageCode, CAST(p.FeaturesJson AS CHAR) AS FeaturesJson
                FROM rt_tenant_license l INNER JOIN rt_saas_package p ON p.PackageCode = l.PackageCode
                WHERE l.HospitalId = @HospitalId", new { HospitalId = hospitalId });
            if (row == null) return;
            var dict = JsonSerializer.Deserialize<Dictionary<string, bool>>((string?)row.FeaturesJson ?? "{}") ?? new();
            if (!dict.TryGetValue(featureKey, out var on) || !on)
                throw new PackageRestrictionException(msg, featureKey, (string)row.PackageCode, reqTier);
        }

        public async Task<DailySummaryReportDto> GetDailySummaryAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            await EnsureFeatureAsync(hospitalId, "reports_premium", "PREMIUM", "Daily Summary requires Fintal Premium or Super Premium.");
            var start = (fromDate ?? DateTime.Today.AddDays(-14)).Date;
            var end = (toDate ?? DateTime.Today).Date;
            using var conn = OpenRead();
            var dailyRows = (await conn.QueryAsync<DailySummaryRowDto>(@"
                SELECT bm.Billing_Date AS BillingDate, COUNT(DISTINCT bm.IntRecptNo) AS BillCount,
                       COALESCE(SUM(bm.Total_Amount), 0) + COALESCE(SUM(bd_disc.DiscSum), 0) AS GrossAmount,
                       COALESCE(SUM(bd_disc.DiscSum), 0) AS DiscountAmount, COALESCE(SUM(bm.Total_Amount), 0) AS NetAmount,
                       COALESCE(SUM(pay.CashAmt), 0) AS CashAmount, COALESCE(SUM(pay.UpiAmt), 0) AS UpiAmount,
                       COALESCE(SUM(pay.CardAmt), 0) AS CardAmount, COALESCE(SUM(pay.OtherAmt), 0) AS CreditOrOtherAmount
                FROM rt_billing_master bm
                LEFT JOIN (SELECT HospitalId, IntRecptNo, SUM(Discount) AS DiscSum FROM rt_billing_detail WHERE HospitalId = @HospitalId GROUP BY HospitalId, IntRecptNo) bd_disc
                  ON bd_disc.HospitalId = bm.HospitalId AND bd_disc.IntRecptNo = bm.IntRecptNo
                LEFT JOIN (
                    SELECT HospitalId, IntRecptNo,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'CASH' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS CashAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'UPI' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS UpiAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) = 'CARD' AND PaymentStatus = 'SUCCESS' THEN Amount ELSE 0 END) AS CardAmt,
                           SUM(CASE WHEN UPPER(PaymentMode) NOT IN ('CASH', 'UPI', 'CARD') THEN Amount ELSE 0 END) AS OtherAmt
                    FROM rt_billing_payment WHERE HospitalId = @HospitalId AND PaymentStatus <> 'CANCELLED' GROUP BY HospitalId, IntRecptNo
                ) pay ON pay.HospitalId = bm.HospitalId AND pay.IntRecptNo = bm.IntRecptNo
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a' AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY bm.Billing_Date ORDER BY bm.Billing_Date DESC", new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            var cats = (await conn.QueryAsync<CategorySummaryItem>(@"
                SELECT bm.DC_ID AS DcId, COALESCE(dc.DC_Name, 'Other') AS CategoryName, COUNT(*) AS BillCount, COALESCE(SUM(bm.Total_Amount), 0) AS TotalAmount
                FROM rt_billing_master bm LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a' AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY bm.DC_ID, dc.DC_Name ORDER BY bm.DC_ID", new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            return new DailySummaryReportDto
            {
                FromDate = start, ToDate = end,
                TotalBills = dailyRows.Sum(r => r.BillCount), TotalGross = dailyRows.Sum(r => r.GrossAmount),
                TotalDiscount = dailyRows.Sum(r => r.DiscountAmount), TotalNet = dailyRows.Sum(r => r.NetAmount),
                TotalCash = dailyRows.Sum(r => r.CashAmount), TotalUpi = dailyRows.Sum(r => r.UpiAmount),
                TotalCard = dailyRows.Sum(r => r.CardAmount), TotalCreditOther = dailyRows.Sum(r => r.CreditOrOtherAmount),
                DailyRows = dailyRows, CategoryTotals = cats
            };
        }

        public async Task<OperatorCollectionReportDto> GetOperatorCollectionAsync(long hospitalId, DateTime? fromDate, DateTime? toDate, string? cashier)
        {
            await EnsureFeatureAsync(hospitalId, "reports_premium", "PREMIUM", "Operator Shift Collection requires Fintal Premium or Super Premium.");
            var start = (fromDate ?? DateTime.Today.AddDays(-7)).Date;
            var end = (toDate ?? DateTime.Today).Date;
            using var conn = OpenRead();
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
                    FROM rt_billing_payment WHERE HospitalId = @HospitalId AND PaymentStatus <> 'CANCELLED' GROUP BY HospitalId, IntRecptNo
                ) pay ON pay.HospitalId = bm.HospitalId AND pay.IntRecptNo = bm.IntRecptNo
                WHERE bm.HospitalId = @HospitalId AND bm.Billing_Date BETWEEN @Start AND @End
                  AND (@Cashier IS NULL OR @Cashier = '' OR bm.Insert_UserID = @Cashier)
                GROUP BY COALESCE(bm.Insert_UserID, 'Cashier')",
                new { HospitalId = hospitalId, Start = start, End = end, Cashier = cashier?.Trim() })).OrderByDescending(x => x.NetCollection).ToList();

            var detailed = (await conn.QueryAsync<ReceiptBriefDto>(@"
                SELECT bm.IntRecptNo, bm.Receipt_Number AS ReceiptNumber,
                       CONCAT(COALESCE(rr.PrefixCode, ts.ReceiptPrefix, 'FIN'), '/', YEAR(COALESCE(bm.Billing_Date, CURDATE())), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo,
                       COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate,
                       DATE_FORMAT(COALESCE(bm.Billing_Time, CURTIME()), '%h:%i %p') AS BillingTime,
                       bm.DC_ID AS BillingCategoryId, COALESCE(dc.DC_Name, 'Billing') AS BillingCategoryName,
                       bm.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(ext.TitlePrefix,''), ' ', COALESCE(m.FirstName,''), ' ', COALESCE(m.LastName,''))), ''), bm.PID) AS PatientName,
                       bm.Total_Amount AS NetPayable, COALESCE(bm.Transaction_Mode, 'CASH') AS TransactionModeSummary,
                       bm.Status, COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId
                FROM rt_billing_master bm
                LEFT JOIN rt_receipt_register rr ON rr.HospitalId = bm.HospitalId AND rr.RR_ID = bm.RR_ID
                LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = UUID_TO_BIN(ext.PatientGuid, 1)
                WHERE bm.HospitalId = @HospitalId AND bm.Billing_Date BETWEEN @Start AND @End
                  AND (@Cashier IS NULL OR @Cashier = '' OR bm.Insert_UserID = @Cashier)
                ORDER BY bm.IntRecptNo DESC LIMIT 150",
                new { HospitalId = hospitalId, Start = start, End = end, Cashier = cashier?.Trim() })).ToList();

            return new OperatorCollectionReportDto { FromDate = start, ToDate = end, OperatorSummaries = summaries, DetailedReceipts = detailed };
        }

        public async Task<IEnumerable<ServiceWiseReportRowDto>> GetServiceWiseAsync(long hospitalId, DateTime? fromDate, DateTime? toDate, int? dcId)
        {
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;
            using var conn = OpenRead();
            return await conn.QueryAsync<ServiceWiseReportRowDto>(@"
                SELECT bd.DC_ID AS DcId, COALESCE(dc.DC_Name, 'Billing') AS CategoryName,
                       bd.Department_ID AS DepartmentId, COALESCE(d.Department_Name, 'General') AS DepartmentName,
                       bd.Service_ID AS ServiceId, COALESCE(s.Service_Name, NULLIF(TRIM(bd.Notes), ''), CONCAT('Service #', bd.Service_ID)) AS ServiceName,
                       COUNT(DISTINCT bd.IntRecptNo) AS BillCount, COALESCE(SUM(GREATEST(1, bd.ServiceQty)), 0) AS TotalQuantity,
                       COALESCE(SUM(bd.Service_Amount + bd.Discount), 0) AS GrossAmount, COALESCE(SUM(bd.Discount), 0) AS DiscountAmount,
                       COALESCE(SUM(bd.Service_Amount), 0) AS NetAmount
                FROM rt_billing_detail bd
                INNER JOIN rt_billing_master bm ON bm.HospitalId = bd.HospitalId AND bm.IntRecptNo = bd.IntRecptNo
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bd.DC_ID
                LEFT JOIN rt_department d ON d.HospitalId = bd.HospitalId AND d.DC_ID = bd.DC_ID AND d.Department_ID = bd.Department_ID
                LEFT JOIN rt_service s ON s.HospitalId = bd.HospitalId AND s.DC_ID = bd.DC_ID AND s.Department_ID = bd.Department_ID AND s.Service_ID = bd.Service_ID
                WHERE bd.HospitalId = @HospitalId AND bm.Status = 'a' AND bd.Service_Amount > 0
                  AND bm.Billing_Date BETWEEN @Start AND @End AND (@DcId IS NULL OR bd.DC_ID = @DcId)
                GROUP BY bd.DC_ID, dc.DC_Name, bd.Department_ID, d.Department_Name, bd.Service_ID, COALESCE(s.Service_Name, NULLIF(TRIM(bd.Notes), ''), CONCAT('Service #', bd.Service_ID))
                ORDER BY NetAmount DESC LIMIT 200", new { HospitalId = hospitalId, Start = start, End = end, DcId = dcId });
        }

        public async Task<IEnumerable<ConcessionReportRowDto>> GetConcessionsAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            await EnsureFeatureAsync(hospitalId, "reports_premium", "PREMIUM", "Concession Audit requires Fintal Premium or Super Premium.");
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;
            using var conn = OpenRead();
            return await conn.QueryAsync<ConcessionReportRowDto>(@"
                SELECT bm.IntRecptNo, CONCAT(COALESCE(ts.ReceiptPrefix, 'FIN'), '/', YEAR(COALESCE(bm.Billing_Date, CURDATE())), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo,
                       COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate, COALESCE(dc.DC_Name, 'Billing') AS CategoryName, bm.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(ext.TitlePrefix, ''), ' ', COALESCE(m.FirstName, ''), ' ', COALESCE(m.LastName, ''))), ''), bm.PID) AS PatientName,
                       bm.Total_Amount + COALESCE(dsum.Disc, 0) AS GrossAmount, COALESCE(dsum.Disc, 0) AS DiscountAmount, bm.Total_Amount AS NetAmount,
                       bm.ReducedPercentage, COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId, bm.Billing_Description AS Notes
                FROM rt_billing_master bm
                INNER JOIN (SELECT HospitalId, IntRecptNo, SUM(Discount) AS Disc FROM rt_billing_detail WHERE HospitalId = @HospitalId GROUP BY HospitalId, IntRecptNo HAVING SUM(Discount) > 0) dsum
                  ON dsum.HospitalId = bm.HospitalId AND dsum.IntRecptNo = bm.IntRecptNo
                LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = UUID_TO_BIN(ext.PatientGuid, 1)
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a' AND bm.Billing_Date BETWEEN @Start AND @End
                ORDER BY bm.IntRecptNo DESC LIMIT 150", new { HospitalId = hospitalId, Start = start, End = end });
        }

        public async Task<IpdAnalyticsReportDto> GetIpdAnalyticsAsync(long hospitalId)
        {
            using var conn = OpenRead();
            var wards = (await conn.QueryAsync<WardOccupancyRowDto>(@"
                SELECT w.Ward_ID AS WardId, w.Ward_Name AS WardName, COALESCE(w.Ward_Type, 'GENERAL') AS WardType,
                       COALESCE(SUM(r.Room_Max_No_Beds), 0) AS TotalBeds,
                       COALESCE(SUM(r.Admitted_Patients), 0) AS OccupiedBeds,
                       COALESCE(SUM(r.Admitted_Patients * r.Room_Rent), 0) AS DailyRevenuePotential
                FROM rt_ward w
                LEFT JOIN rt_room r ON r.HospitalId = w.HospitalId AND r.Ward_ID = w.Ward_ID AND r.Status = 'a'
                WHERE w.HospitalId = @HospitalId AND w.Status = 'a'
                GROUP BY w.Ward_ID, w.Ward_Name, w.Ward_Type", new { HospitalId = hospitalId })).ToList();

            var admitted = (await conn.QueryAsync<IpdAdmittedRowDto>(@"
                SELECT ipd.IPD_Registration_No AS IpdRegistrationNo, ipd.PID AS HospitalPID,
                       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(ext.TitlePrefix,''), ' ', COALESCE(m.FirstName,''), ' ', COALESCE(m.LastName,''))), ''), ipd.PID) AS PatientName,
                       COALESCE(w.Ward_Name, 'Ward') AS WardName, COALESCE(r.Room_No, '-') AS RoomNo,
                       ipd.DOA AS Doa,
                       COALESCE((SELECT s.staff_name FROM rt_ipd_detail d INNER JOIN rt_staff s ON s.HospitalId = d.HospitalId AND s.staff_ID = d.Staff_ID WHERE d.HospitalId = ipd.HospitalId AND d.IPD_Registration_No = ipd.IPD_Registration_No ORDER BY d.DetailId DESC LIMIT 1), 'Duty Consultant') AS DoctorName,
                       GREATEST(1, DATEDIFF(CURDATE(), ipd.DOA) + 1) AS StayDays,
                       COALESCE((SELECT SUM(bm.Total_Amount) FROM rt_billing_master bm WHERE bm.HospitalId = ipd.HospitalId AND bm.IPD_Registration_No = ipd.IPD_Registration_No AND bm.DC_ID = 5 AND bm.Status = 'a'), 0) AS TotalAdvancesPaid
                FROM rt_ipd_master ipd
                LEFT JOIN rt_room r ON r.HospitalId = ipd.HospitalId AND r.Room_ID = ipd.Room_ID
                LEFT JOIN rt_ward w ON w.HospitalId = ipd.HospitalId AND w.Ward_ID = r.Ward_ID
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = ipd.HospitalId AND ext.HospitalPID = ipd.PID
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = UUID_TO_BIN(ext.PatientGuid, 1)
                WHERE ipd.HospitalId = @HospitalId AND ipd.IPD_Status = 'a'
                ORDER BY ipd.IPD_Registration_No DESC LIMIT 100", new { HospitalId = hospitalId })).ToList();

            var advances = (await conn.QueryAsync<IpdAdvanceRowDto>(@"
                SELECT bm.IntRecptNo, CONCAT(COALESCE(ts.ReceiptPrefix, 'FIN'), '/', YEAR(COALESCE(bm.Billing_Date, CURDATE())), '/', LPAD(bm.Receipt_Number, 5, '0')) AS FormattedReceiptNo,
                       COALESCE(bm.Billing_Date, CURDATE()) AS BillingDate, DATE_FORMAT(COALESCE(bm.Billing_Time, CURTIME()), '%h:%i %p') AS BillingTime,
                       bm.Total_Amount AS Amount, bm.Transaction_Mode AS TransactionMode,
                       CONCAT('IPD #', COALESCE(bm.IPD_Registration_No, 0), ' — ', COALESCE(bm.Billing_Description, 'Advance')) AS Notes,
                       COALESCE(bm.Insert_UserID, 'Cashier') AS CashierUserId, bm.Status
                FROM rt_billing_master bm LEFT JOIN rt_tenant_settings ts ON ts.HospitalId = bm.HospitalId
                WHERE bm.HospitalId = @HospitalId AND bm.DC_ID = 5 AND bm.Status = 'a' ORDER BY bm.IntRecptNo DESC LIMIT 50", new { HospitalId = hospitalId })).ToList();

            int totalBeds = wards.Sum(w => w.TotalBeds);
            int occBeds = wards.Sum(w => w.OccupiedBeds);
            return new IpdAnalyticsReportDto
            {
                TotalBeds = totalBeds, OccupiedBeds = occBeds, VacantBeds = Math.Max(0, totalBeds - occBeds),
                OverallOccupancyPercent = totalBeds > 0 ? Math.Round((decimal)occBeds / totalBeds * 100m, 1) : 0m,
                TotalActiveAdvances = admitted.Sum(a => a.TotalAdvancesPaid),
                WardOccupancy = wards, CurrentlyAdmitted = admitted, RecentAdvances = advances
            };
        }

        public async Task<DoctorReferenceReportDto> GetDoctorReferenceAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            await EnsureFeatureAsync(hospitalId, "reports_premium", "PREMIUM", "Doctor Reference MIS requires Fintal Premium or Super Premium.");
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;
            using var conn = OpenRead();
            var hospDocs = (await conn.QueryAsync<DoctorReferenceReportRowDto>(@"
                SELECT bm.Staff_ID AS DoctorKey, COALESCE(s.staff_name, CONCAT('Doctor #', bm.Staff_ID)) AS DoctorName,
                       COALESCE(NULLIF(TRIM(s.Specialization), ''), 'Consultant') AS ClinicOrSpecialization,
                       COUNT(*) AS PatientCount, SUM(CASE WHEN bm.DC_ID = 1 THEN 1 ELSE 0 END) AS ConsultationCount,
                       SUM(CASE WHEN bm.DC_ID = 3 THEN 1 ELSE 0 END) AS InvestigationCount, SUM(CASE WHEN bm.DC_ID IN (2, 4, 5) THEN 1 ELSE 0 END) AS OpdIpdCount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS TotalCollection
                FROM rt_billing_master bm LEFT JOIN rt_staff s ON s.HospitalId = bm.HospitalId AND s.staff_ID = bm.Staff_ID
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a' AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY bm.Staff_ID, s.staff_name, s.Specialization ORDER BY TotalCollection DESC", new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            var refDocs = (await conn.QueryAsync<DoctorReferenceReportRowDto>(@"
                SELECT CAST(bm.Ref_Doctor AS CHAR) AS DoctorKey, COALESCE(rd.DoctorName, 'Self / Walk-In') AS DoctorName,
                       COALESCE(rd.ClinicOrHospital, 'Direct') AS ClinicOrSpecialization, rd.MobileNo,
                       COUNT(*) AS PatientCount, SUM(CASE WHEN bm.DC_ID = 1 THEN 1 ELSE 0 END) AS ConsultationCount,
                       SUM(CASE WHEN bm.DC_ID = 3 THEN 1 ELSE 0 END) AS InvestigationCount, SUM(CASE WHEN bm.DC_ID IN (2, 4, 5) THEN 1 ELSE 0 END) AS OpdIpdCount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS TotalCollection
                FROM rt_billing_master bm LEFT JOIN rt_refdoctor_list rd ON rd.HospitalId = bm.HospitalId AND rd.DoctorId = bm.Ref_Doctor
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a' AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY bm.Ref_Doctor, rd.DoctorName, rd.ClinicOrHospital, rd.MobileNo ORDER BY TotalCollection DESC", new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            return new DoctorReferenceReportDto { HospitalDoctors = hospDocs, ReferringDoctors = refDocs };
        }

        public async Task<CensusReportDto> GetCensusAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            await EnsureFeatureAsync(hospitalId, "reports_census_audit", "SUPER_PREMIUM", "Hospital & Staff Census requires Fintal Super Premium.");
            var start = (fromDate ?? DateTime.Today.AddDays(-30)).Date;
            var end = (toDate ?? DateTime.Today).Date;
            using var conn = OpenRead();
            var byCat = (await conn.QueryAsync<CensusRowDto>(@"
                SELECT COALESCE(dc.DC_Name, 'Other') AS GroupLabel, COALESCE(pg.GroupName, 'General') AS SubLabel,
                       COUNT(*) AS TotalVisits, SUM(CASE WHEN m.SexAtBirth = 2 THEN 1 ELSE 0 END) AS MaleCount,
                       SUM(CASE WHEN m.SexAtBirth = 1 THEN 1 ELSE 0 END) AS FemaleCount,
                       SUM(CASE WHEN COALESCE(ext.AgeYears, m.AgeYears, 30) < 14 THEN 1 ELSE 0 END) AS PaediatricCount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS TotalRevenue
                FROM rt_billing_master bm
                LEFT JOIN rt_department_category dc ON dc.DC_ID = bm.DC_ID
                LEFT JOIN rt_patient_group pg ON pg.HospitalId = bm.HospitalId AND pg.GroupID = bm.PI_GroupID
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = UUID_TO_BIN(ext.PatientGuid, 1)
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a' AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY dc.DC_Name, pg.GroupName ORDER BY TotalVisits DESC", new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            var byDoc = (await conn.QueryAsync<CensusRowDto>(@"
                SELECT COALESCE(s.staff_name, 'General Consultant') AS GroupLabel, COALESCE(NULLIF(TRIM(s.Specialization), ''), 'Specialty') AS SubLabel,
                       COUNT(*) AS TotalVisits, SUM(CASE WHEN m.SexAtBirth = 2 THEN 1 ELSE 0 END) AS MaleCount,
                       SUM(CASE WHEN m.SexAtBirth = 1 THEN 1 ELSE 0 END) AS FemaleCount,
                       SUM(CASE WHEN COALESCE(ext.AgeYears, m.AgeYears, 30) < 14 THEN 1 ELSE 0 END) AS PaediatricCount,
                       COALESCE(SUM(bm.Total_Amount), 0) AS TotalRevenue
                FROM rt_billing_master bm
                LEFT JOIN rt_staff s ON s.HospitalId = bm.HospitalId AND s.staff_ID = bm.Staff_ID
                LEFT JOIN rt_patient_registration_ext ext ON ext.HospitalId = bm.HospitalId AND ext.HospitalPID = bm.PID
                LEFT JOIN patients_info.pi_master m ON m.PatientGuid = UUID_TO_BIN(ext.PatientGuid, 1)
                WHERE bm.HospitalId = @HospitalId AND bm.Status = 'a' AND bm.Billing_Date BETWEEN @Start AND @End
                GROUP BY s.staff_name, s.Specialization ORDER BY TotalVisits DESC", new { HospitalId = hospitalId, Start = start, End = end })).ToList();

            return new CensusReportDto { FromDate = start, ToDate = end, ByCategoryDepartment = byCat, ByDoctor = byDoc };
        }

        public async Task<AuditSpyReportDto> GetAuditSpyAsync(long hospitalId, int limit = 80)
        {
            await EnsureFeatureAsync(hospitalId, "reports_census_audit", "SUPER_PREMIUM", "Security Audit / Spy Trail requires Fintal Super Premium.");
            using var conn = OpenRead();
            var patEdits = (await conn.QueryAsync<PatientAuditLogDto>("SELECT AuditId, HospitalPID, FieldChanged, OldValue, NewValue, UpdatedBy, UpdatedAt FROM rt_patient_audit_log WHERE HospitalId = @HospitalId ORDER BY AuditId DESC LIMIT @Limit", new { HospitalId = hospitalId, Limit = limit })).ToList();
            var srvEdits = (await conn.QueryAsync<ServiceAuditLogDto>("SELECT LogID AS LogId, 0 AS DcId, 0 AS DepartmentId, Service_ID AS ServiceId, COALESCE(Old_Amount, 0) AS OldAmount, COALESCE(New_Amount, 0) AS NewAmount, COALESCE(Action, 'UPDATE') AS Action, COALESCE(Update_User, 'Admin') AS UpdateUser, COALESCE(Update_Date, NOW()) AS UpdateDate FROM rt_service_audit_log WHERE HospitalId = @HospitalId ORDER BY LogID DESC LIMIT @Limit", new { HospitalId = hospitalId, Limit = limit })).ToList();
            using var pConn = OpenPlatform();
            var licChanges = (await pConn.QueryAsync<LicenseAuditDto>("SELECT AuditId, HospitalId, OldPackageCode, NewPackageCode, OldQuota, NewQuota, Notes, ChangedBy, ChangedAt FROM rt_license_audit WHERE HospitalId = @HospitalId ORDER BY AuditId DESC LIMIT 30", new { HospitalId = hospitalId })).ToList();
            return new AuditSpyReportDto { PatientEdits = patEdits, ServiceEdits = srvEdits, LicenseChanges = licChanges };
        }

        public async Task<IEnumerable<SchemeBillingSummaryDto>> GetSchemeSummaryAsync(long hospitalId, DateTime? fromDate, DateTime? toDate)
        {
            var start = (fromDate ?? DateTime.Today.AddMonths(-6)).Date;
            var end = (toDate ?? DateTime.Today).Date;
            using var conn = OpenRead();
            return await conn.QueryAsync<SchemeBillingSummaryDto>(@"
                SELECT pg.GroupID AS GroupId, pg.GroupName, pg.SchemeType, COALESCE(pg.SchemeCode, 'SELF') AS SchemeCode,
                       (SELECT COUNT(*) FROM rt_patient_registration_ext pe WHERE pe.HospitalId = pg.HospitalId AND pe.PatientGroupId = pg.GroupID) AS RegisteredPatients,
                       (SELECT COUNT(*) FROM rt_patient_registration_ext pe WHERE pe.HospitalId = pg.HospitalId AND pe.PatientGroupId = pg.GroupID AND pe.AbhaVerificationStatus = 'VERIFIED') AS AbhaVerifiedPatients,
                       COUNT(bm.IntRecptNo) AS ActiveBillCount, COALESCE(SUM(bm.Total_Amount), 0) AS TotalBilledAmount,
                       COALESCE(SUM(CASE WHEN bm.Transaction_Mode LIKE '%CREDIT%' THEN bm.Total_Amount ELSE 0 END), 0) AS CreditOrSchemeAmount
                FROM rt_patient_group pg
                LEFT JOIN rt_billing_master bm ON bm.HospitalId = pg.HospitalId AND bm.PI_GroupID = pg.GroupID AND bm.Status = 'a' AND bm.Billing_Date BETWEEN @Start AND @End
                WHERE pg.HospitalId = @HospitalId AND pg.Status = 'a'
                GROUP BY pg.GroupID, pg.GroupName, pg.SchemeType, pg.SchemeCode ORDER BY pg.GroupID", new { HospitalId = hospitalId, Start = start, End = end });
        }
    }
}
