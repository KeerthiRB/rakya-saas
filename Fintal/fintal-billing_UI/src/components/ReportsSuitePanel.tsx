'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Download,
  Printer,
  Lock,
  Calendar,
  RefreshCw,
  ShieldCheck,
  Users,
  BedDouble,
  Percent,
  Stethoscope,
  Activity,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  fintalApi,
  FintalApiError,
  TenantDto,
  TenantLicenseDto,
  DailySummaryReportDto,
  OperatorCollectionReportDto,
  ServiceWiseReportRowDto,
  ConcessionReportRowDto,
  IpdAnalyticsReportDto,
  DoctorReferenceReportDto,
  CensusReportDto,
  AuditSpyReportDto,
  SchemeBillingSummaryDto,
  UserAccountDto,
} from '@/data/fintalApi';
import { formatINR } from '@/data/indianUtils';
import { FUNC, hasAnyFunc, getRoleBadgeClasses } from '@/data/rbacUtils';

interface ReportsSuitePanelProps {
  hospitalId: number;
  currentTenant: TenantDto | null;
  license: TenantLicenseDto | null;
  activeUser: UserAccountDto | null;
  tenantUsers?: UserAccountDto[];
  onRequireUpgrade: (reason: string, requiredTier: string) => void;
}

type ReportKey =
  | 'SERVICE_WISE'
  | 'IPD_ANALYTICS'
  | 'DAILY_SUMMARY'
  | 'OPERATOR'
  | 'CONCESSIONS'
  | 'DOCTOR_REF'
  | 'CENSUS'
  | 'AUDIT_SPY'
  | 'SCHEME_SUMMARY';

function exportToCsv(filename: string, headers: string[], rows: (string | number | undefined | null)[][]) {
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsSuitePanel({
  hospitalId,
  currentTenant,
  license,
  activeUser,
  tenantUsers = [],
  onRequireUpgrade,
}: ReportsSuitePanelProps) {
  const todayStr = new Date().toISOString().slice(0, 10);
  const monthAgoStr = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

  const [reportKey, setReportKey] = useState<ReportKey>('SERVICE_WISE');
  const [fromDate, setFromDate] = useState(monthAgoStr);
  const [toDate, setToDate] = useState(todayStr);
  const [dcFilter, setDcFilter] = useState<number>(0);
  const [selectedCashierFilter, setSelectedCashierFilter] = useState<string>('');
  const canViewAmounts = !activeUser || hasAnyFunc(activeUser, FUNC.DISPLAY_REG_AMOUNTS);
  const [showAmounts, setShowAmounts] = useState(true); // Legacy FuncID=69 Show/Hide Amount toggle
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [serviceRows, setServiceRows] = useState<ServiceWiseReportRowDto[]>([]);
  const [ipdAnalytics, setIpdAnalytics] = useState<IpdAnalyticsReportDto | null>(null);
  const [dailySummary, setDailySummary] = useState<DailySummaryReportDto | null>(null);
  const [operatorReport, setOperatorReport] = useState<OperatorCollectionReportDto | null>(null);
  const [concessions, setConcessions] = useState<ConcessionReportRowDto[]>([]);
  const [docRef, setDocRef] = useState<DoctorReferenceReportDto | null>(null);
  const [census, setCensus] = useState<CensusReportDto | null>(null);
  const [auditSpy, setAuditSpy] = useState<AuditSpyReportDto | null>(null);
  const [schemeRows, setSchemeRows] = useState<SchemeBillingSummaryDto[]>([]);

  const licenseSynced = license?.hospitalId === hospitalId;
  const canPremiumReports = licenseSynced && !!license?.features?.reports_premium;
  const canCensusAudit = licenseSynced && !!license?.features?.reports_census_audit;

  // Legacy FuncID=68: if user lacks 68, restrict Operator Collection report strictly to own cashier username!
  const canSelectAllOperators = hasAnyFunc(activeUser, FUNC.SELECT_ALL_OPERATORS);

  // Legacy Service-Wise category scoping (e.g. Lab Operator ONLY has Func #46 -> Investigation DC=3!)
  const isLabOnlyServiceScope =
    !!activeUser &&
    hasAnyFunc(activeUser, FUNC.SERVICE_INV_REP) &&
    !hasAnyFunc(activeUser, FUNC.SERVICE_OPD_REP, FUNC.SERVICE_IPD_REP, FUNC.SERVICE_AMT_REP);

  const tabs: {
    id: ReportKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    requiredFuncs: number[];
    funcHint: string;
    roleAllowed: boolean;
    pkgLocked: boolean;
    reqTier?: 'PREMIUM' | 'SUPER_PREMIUM';
  }[] = [
    {
      id: 'SCHEME_SUMMARY',
      label: 'PM-JAY / Govt Schemes',
      icon: ShieldCheck,
      requiredFuncs: [FUNC.DAILY_SUMMARY_REP, FUNC.COLLECTION_SUMMARY_REP, FUNC.CONCESSION_REP, FUNC.VIEW_REGISTER],
      funcHint: 'Func #24/#26/#28/#33',
      roleAllowed: hasAnyFunc(activeUser, FUNC.DAILY_SUMMARY_REP, FUNC.COLLECTION_SUMMARY_REP, FUNC.CONCESSION_REP, FUNC.VIEW_REGISTER),
      pkgLocked: false,
    },
    {
      id: 'SERVICE_WISE',
      label: isLabOnlyServiceScope ? 'Service-Wise (Lab Only)' : 'Service-Wise Revenue',
      icon: BarChart3,
      requiredFuncs: [FUNC.SERVICE_OPD_REP, FUNC.SERVICE_INV_REP, FUNC.SERVICE_IPD_REP, FUNC.SERVICE_AMT_REP],
      funcHint: 'Func #45/#46/#47/#53',
      roleAllowed: hasAnyFunc(activeUser, FUNC.SERVICE_OPD_REP, FUNC.SERVICE_INV_REP, FUNC.SERVICE_IPD_REP, FUNC.SERVICE_AMT_REP),
      pkgLocked: false,
    },
    {
      id: 'IPD_ANALYTICS',
      label: 'IPD Occupancy & Admitted',
      icon: BedDouble,
      requiredFuncs: [FUNC.IPD_ADMISSION_REP, FUNC.IPD_ADVANCE_REP, FUNC.IPD_OCCUPANCY_REP, FUNC.ROOM_REP],
      funcHint: 'Func #31/#34/#35/#36',
      roleAllowed: hasAnyFunc(activeUser, FUNC.IPD_ADMISSION_REP, FUNC.IPD_ADVANCE_REP, FUNC.IPD_OCCUPANCY_REP, FUNC.ROOM_REP),
      pkgLocked: false,
    },
    {
      id: 'DAILY_SUMMARY',
      label: 'Daily / Monthly Summary',
      icon: Calendar,
      requiredFuncs: [FUNC.DAILY_SUMMARY_REP, FUNC.COLLECTION_SUMMARY_REP],
      funcHint: 'Func #26/#28',
      roleAllowed: hasAnyFunc(activeUser, FUNC.DAILY_SUMMARY_REP, FUNC.COLLECTION_SUMMARY_REP),
      pkgLocked: !canPremiumReports,
      reqTier: 'PREMIUM',
    },
    {
      id: 'OPERATOR',
      label: canSelectAllOperators ? 'Operator Shift Collection (All)' : 'My Shift Collection',
      icon: Users,
      requiredFuncs: [FUNC.OPERATOR_COLL_DETAIL, FUNC.OPERATOR_COLL_SUMMARY],
      funcHint: 'Func #29/#30',
      roleAllowed: hasAnyFunc(activeUser, FUNC.OPERATOR_COLL_DETAIL, FUNC.OPERATOR_COLL_SUMMARY),
      pkgLocked: !canPremiumReports,
      reqTier: 'PREMIUM',
    },
    {
      id: 'CONCESSIONS',
      label: 'Concession Audit',
      icon: Percent,
      requiredFuncs: [FUNC.CONCESSION_REP],
      funcHint: 'Func #33',
      roleAllowed: hasAnyFunc(activeUser, FUNC.CONCESSION_REP),
      pkgLocked: !canPremiumReports,
      reqTier: 'PREMIUM',
    },
    {
      id: 'DOCTOR_REF',
      label: 'Doctor & Referral MIS',
      icon: Stethoscope,
      requiredFuncs: [FUNC.REFERENCE_REP, FUNC.REF_DOC_CONTACT_REP],
      funcHint: 'Func #48/#77',
      roleAllowed: hasAnyFunc(activeUser, FUNC.REFERENCE_REP, FUNC.REF_DOC_CONTACT_REP),
      pkgLocked: !canPremiumReports,
      reqTier: 'PREMIUM',
    },
    {
      id: 'CENSUS',
      label: 'Hospital & Staff Census',
      icon: Activity,
      requiredFuncs: [FUNC.CENSUS_REP, FUNC.STAFF_CENSUS_REP],
      funcHint: 'Func #37/#38',
      roleAllowed: hasAnyFunc(activeUser, FUNC.CENSUS_REP, FUNC.STAFF_CENSUS_REP),
      pkgLocked: !canCensusAudit,
      reqTier: 'SUPER_PREMIUM',
    },
    {
      id: 'AUDIT_SPY',
      label: 'Security Audit / Spy',
      icon: ShieldCheck,
      requiredFuncs: [FUNC.CANCELED_RECEIPTS_REP, FUNC.ACCOUNT_CLOSURE, FUNC.USER_LEVELS],
      funcHint: 'Func #25/#40/#67',
      roleAllowed: hasAnyFunc(activeUser, FUNC.CANCELED_RECEIPTS_REP, FUNC.ACCOUNT_CLOSURE, FUNC.USER_LEVELS),
      pkgLocked: !canCensusAudit,
      reqTier: 'SUPER_PREMIUM',
    },
  ];

  const permittedTabs = tabs.filter((t) => t.roleAllowed);
  const restrictedTabs = tabs.filter((t) => !t.roleAllowed);
  const activeTabMeta = tabs.find((t) => t.id === reportKey);

  // Sync Show Amounts toggle with Func #69 whenever active operator changes
  useEffect(() => {
    setShowAmounts(canViewAmounts);
  }, [canViewAmounts, activeUser?.username]);

  // Lock dcFilter=3 for Lab-only operators
  useEffect(() => {
    if (isLabOnlyServiceScope) setDcFilter(3);
  }, [isLabOnlyServiceScope]);

  // Auto-switch to first role-permitted report whenever operator changes
  useEffect(() => {
    if (!activeUser) return;
    const currentAllowed = tabs.find((t) => t.id === reportKey)?.roleAllowed;
    if (!currentAllowed && permittedTabs.length > 0) {
      setReportKey(permittedTabs[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUser?.username, activeUser?.accessCode, hospitalId]);

  const loadReport = useCallback(async () => {
    if (!activeUser || !activeTabMeta || !activeTabMeta.roleAllowed || activeTabMeta.pkgLocked) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      if (reportKey === 'SERVICE_WISE') {
        const effDc = isLabOnlyServiceScope ? 3 : dcFilter > 0 ? dcFilter : undefined;
        const res = await fintalApi.getServiceWiseReport(hospitalId, fromDate, toDate, effDc);
        setServiceRows(res);
      } else if (reportKey === 'IPD_ANALYTICS') {
        const res = await fintalApi.getIpdAnalyticsReport(hospitalId);
        setIpdAnalytics(res);
      } else if (reportKey === 'DAILY_SUMMARY' && canPremiumReports) {
        setDailySummary(await fintalApi.getDailySummaryReport(hospitalId, fromDate, toDate));
      } else if (reportKey === 'OPERATOR' && canPremiumReports) {
        const cashierParam = canSelectAllOperators
          ? selectedCashierFilter || undefined
          : activeUser.username;
        setOperatorReport(await fintalApi.getOperatorCollectionReport(hospitalId, fromDate, toDate, cashierParam));
      } else if (reportKey === 'CONCESSIONS' && canPremiumReports) {
        setConcessions(await fintalApi.getConcessionReport(hospitalId, fromDate, toDate));
      } else if (reportKey === 'DOCTOR_REF' && canPremiumReports) {
        setDocRef(await fintalApi.getDoctorReferenceReport(hospitalId, fromDate, toDate));
      } else if (reportKey === 'CENSUS' && canCensusAudit) {
        setCensus(await fintalApi.getCensusReport(hospitalId, fromDate, toDate));
      } else if (reportKey === 'AUDIT_SPY' && canCensusAudit) {
        setAuditSpy(await fintalApi.getAuditSpyReport(hospitalId));
      } else if (reportKey === 'SCHEME_SUMMARY') {
        setSchemeRows(await fintalApi.getSchemeSummaryReport(hospitalId, fromDate, toDate));
      }
    } catch (e) {
      if (e instanceof FintalApiError && e.status === 403 && e.code !== 'ROLE_ACCESS_DENIED') {
        onRequireUpgrade(e.message, e.requiredPackage || 'PREMIUM');
      } else {
        setErrorMsg(e instanceof Error ? e.message : 'Failed to load report data.');
      }
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId, reportKey, fromDate, toDate, dcFilter, selectedCashierFilter, canPremiumReports, canCensusAudit, canSelectAllOperators, isLabOnlyServiceScope, activeUser?.username, activeUser?.accessCode]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = () => {
    const prefix = currentTenant?.hospitalCode || 'FINTAL';
    const csvAmt = (v: number) => (showAmounts ? v : 'LOCKED');
    if (reportKey === 'SERVICE_WISE') {
      exportToCsv(
        `${prefix}_ServiceWise_${fromDate}_to_${toDate}.csv`,
        ['Category', 'Department', 'Service', 'Bills', 'Qty', 'Gross', 'Discount', 'Net'],
        serviceRows.map((r) => [r.categoryName, r.departmentName, r.serviceName, r.billCount, r.totalQuantity, csvAmt(r.grossAmount), csvAmt(r.discountAmount), csvAmt(r.netAmount)])
      );
    } else if (reportKey === 'DAILY_SUMMARY' && dailySummary) {
      exportToCsv(
        `${prefix}_DailySummary_${fromDate}_to_${toDate}.csv`,
        ['Date', 'Bills', 'Gross', 'Discount', 'Net', 'Cash', 'UPI', 'Card', 'Credit/Other'],
        dailySummary.dailyRows.map((r) => [r.billingDate.slice(0, 10), r.billCount, csvAmt(r.grossAmount), csvAmt(r.discountAmount), csvAmt(r.netAmount), csvAmt(r.cashAmount), csvAmt(r.upiAmount), csvAmt(r.cardAmount), csvAmt(r.creditOrOtherAmount)])
      );
    } else if (reportKey === 'OPERATOR' && operatorReport) {
      exportToCsv(
        `${prefix}_OperatorCollection_${fromDate}_to_${toDate}.csv`,
        ['Operator', 'Active Bills', 'Cancelled', 'Cash', 'UPI', 'Card', 'Other', 'Net Collection'],
        operatorReport.operatorSummaries.map((o) => [o.cashierUserId, o.activeBillCount, o.cancelledBillCount, csvAmt(o.cashCollected), csvAmt(o.upiCollected), csvAmt(o.cardCollected), csvAmt(o.otherCollected), csvAmt(o.netCollection)])
      );
    } else if (reportKey === 'IPD_ANALYTICS' && ipdAnalytics) {
      exportToCsv(
        `${prefix}_AdmittedIPD_${todayStr}.csv`,
        ['IPD#', 'PID', 'Patient', 'Ward', 'Bed', 'DOA', 'Doctor', 'StayDays', 'Advances'],
        ipdAnalytics.currentlyAdmitted.map((a) => [a.ipdRegistrationNo, a.hospitalPID, a.patientName, a.wardName, a.roomNo, a.doa.slice(0, 10), a.doctorName, a.stayDays, csvAmt(a.totalAdvancesPaid)])
      );
    } else if (reportKey === 'CONCESSIONS') {
      exportToCsv(
        `${prefix}_Concessions_${fromDate}_to_${toDate}.csv`,
        ['Receipt', 'Date', 'Category', 'PID', 'Patient', 'Gross', 'Discount', 'Net', 'Cashier'],
        concessions.map((c) => [c.formattedReceiptNo, c.billingDate.slice(0, 10), c.categoryName, c.hospitalPID, c.patientName, csvAmt(c.grossAmount), csvAmt(c.discountAmount), csvAmt(c.netAmount), c.cashierUserId])
      );
    } else if (reportKey === 'DOCTOR_REF' && docRef) {
      exportToCsv(
        `${prefix}_DoctorCollections_${fromDate}_to_${toDate}.csv`,
        ['Type', 'Doctor', 'Clinic/Spec', 'Patients', 'Consultations', 'Investigations', 'OPD/IPD', 'Collection'],
        [
          ...docRef.hospitalDoctors.map((d) => ['Hospital Doctor', d.doctorName, d.clinicOrSpecialization, d.patientCount, d.consultationCount, d.investigationCount, d.opdIpdCount, csvAmt(d.totalCollection)]),
          ...docRef.referringDoctors.map((d) => ['Referring Doctor', d.doctorName, d.clinicOrSpecialization, d.patientCount, d.consultationCount, d.investigationCount, d.opdIpdCount, csvAmt(d.totalCollection)]),
        ]
      );
    } else if (reportKey === 'SCHEME_SUMMARY') {
      exportToCsv(
        `${prefix}_Scheme_PMJAY_${fromDate}_to_${toDate}.csv`,
        ['Scheme Group', 'Scheme Code', 'Type', 'Registered Patients', 'ABHA Verified', 'Active Bills', 'Total Billed', 'Scheme/Credit Amount'],
        schemeRows.map((s) => [s.groupName, s.schemeCode, s.schemeType, s.registeredPatients, s.abhaVerifiedPatients, s.activeBillCount, csvAmt(s.totalBilledAmount), csvAmt(s.creditOrSchemeAmount)])
      );
    } else if (reportKey === 'CENSUS' && census) {
      exportToCsv(
        `${prefix}_HospitalStaffCensus_${fromDate}_to_${toDate}.csv`,
        ['Section', 'Category / Doctor', 'Sub-Label', 'Total Visits', 'Male', 'Female', 'Paediatric', 'Total Revenue'],
        [
          ...census.byCategoryDepartment.map((r) => ['Category/Dept', r.groupLabel, r.subLabel, r.totalVisits, r.maleCount, r.femaleCount, r.paediatricCount, csvAmt(r.totalRevenue)]),
          ...census.byDoctor.map((r) => ['Doctor Census', r.groupLabel, r.subLabel, r.totalVisits, r.maleCount, r.femaleCount, r.paediatricCount, csvAmt(r.totalRevenue)]),
        ]
      );
    } else if (reportKey === 'AUDIT_SPY' && auditSpy) {
      exportToCsv(
        `${prefix}_SecurityAuditSpy_${todayStr}.csv`,
        ['Audit Type', 'Target / UHID / Service', 'Detail / Field', 'Old Value', 'New Value', 'Updated By', 'Timestamp'],
        [
          ...auditSpy.patientEdits.map((p) => ['Patient Edit', p.hospitalPID, p.fieldChanged, p.oldValue, p.newValue, p.updatedBy, p.updatedAt]),
          ...auditSpy.serviceEdits.map((s) => ['Service Tariff', `Service #${s.serviceId}`, s.action, csvAmt(s.oldAmount), csvAmt(s.newAmount), s.updateUser, s.updateDate]),
          ...auditSpy.licenseChanges.map((l) => ['SaaS License', `Hospital #${l.hospitalId}`, l.notes || 'Package Change', `${l.oldPackageCode || ''} (${l.oldQuota ?? ''})`, `${l.newPackageCode} (${l.newQuota ?? ''})`, l.changedBy, l.changedAt]),
        ]
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3 print:border-0 print:shadow-none">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-teal-600" />
                {currentTenant?.reportTitle || `${currentTenant?.hospitalDisplayName} — MIS & Analytics Suite`}
              </h2>
              {activeUser && (
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getRoleBadgeClasses(activeUser.accessCode)}`}>
                  {activeUser.roleName} • {permittedTabs.length} of {tabs.length} Reports Enabled
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Role-level MIS analytics (legacy 79-permission security) with A4 print view & CSV/Excel export
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <div className="flex items-center gap-1.5">
              <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5" />
              <span className="text-xs text-slate-400 px-0.5">to</span>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5" />
            </div>
            <button
              type="button"
              disabled={!canViewAmounts}
              onClick={() => canViewAmounts && setShowAmounts((s) => !s)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 ${
                !canViewAmounts
                  ? 'border-amber-200 bg-amber-50 text-amber-800 cursor-not-allowed'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
              title={
                canViewAmounts
                  ? 'Legacy FuncID=69 Show/Hide Financial Amounts Toggle'
                  : 'Role lacks Func #69 (Display amount in View register reports) — Financial totals masked'
              }
            >
              {showAmounts ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {!canViewAmounts ? 'Amounts Locked (#69)' : showAmounts ? 'Amounts On' : 'Amounts Masked'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV/Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" /> Print A4
            </button>
            <button type="button" onClick={loadReport} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50">
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Role-Permitted Report Selector Pills */}
        <div className="space-y-2 pt-2 border-t border-slate-100 print:hidden">
          <div className="flex flex-wrap gap-1.5">
            {permittedTabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setReportKey(t.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                    reportKey === t.id
                      ? 'bg-teal-600 text-white border-teal-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                  {t.pkgLocked && <Lock className="w-3 h-3 text-amber-400" />}
                </button>
              );
            })}
          </div>

          {restrictedTabs.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 pt-1">
              <span className="font-semibold text-slate-500 flex items-center gap-1">
                <Lock className="w-3 h-3 text-rose-400" />
                Restricted for {activeUser?.roleName}:
              </span>
              {restrictedTabs.map((t) => (
                <span
                  key={t.id}
                  title={`Role '${activeUser?.roleName}' lacks legacy permission ${t.funcHint}`}
                  className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-400 line-through border border-slate-200/70"
                >
                  {t.label} ({t.funcHint})
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Role-Denied or Package-Gated Card */}
      {!activeTabMeta?.roleAllowed ? (
        <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-xl mx-auto shadow-sm">
          <Lock className="w-9 h-9 text-rose-500 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">Report Restricted by Role Access Level</h3>
          <p className="text-xs text-slate-600 mt-1">
            Your active role <b>{activeUser?.roleName}</b> does not have permission to view <b>{activeTabMeta?.label}</b> (requires legacy permission <code>{activeTabMeta?.funcHint}</code>). Contact your Hospital Administrator to grant access in Settings & RBAC.
          </p>
        </div>
      ) : activeTabMeta?.pkgLocked ? (
        <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center max-w-xl mx-auto shadow-sm">
          <Lock className="w-9 h-9 text-amber-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900">{activeTabMeta.label}</h3>
          <p className="text-xs text-slate-600 mt-1">
            This MIS report requires <b>Fintal {activeTabMeta.reqTier?.replace('_', ' ')}</b>. Upgrade your hospital subscription to unlock full financial analytics, shift reconciliation, and audit trails.
          </p>
          <button
            type="button"
            onClick={() =>
              onRequireUpgrade(`${activeTabMeta.label} requires Fintal ${activeTabMeta.reqTier?.replace('_', ' ')}.`, activeTabMeta.reqTier || 'PREMIUM')
            }
            className="mt-4 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
          >
            Unlock with Fintal {activeTabMeta.reqTier?.replace('_', ' ')}
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm overflow-hidden">
          {errorMsg && (
            <div className="mb-3 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              Report Error: {errorMsg}
            </div>
          )}
          {/* 1. SERVICE-WISE REVENUE (STARTER+) */}
          {reportKey === 'SERVICE_WISE' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                  {isLabOnlyServiceScope ? (
                    <span className="px-3 py-1 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-900 text-xs font-bold">
                      Investigation / Lab Only (Role Scope: Func #46)
                    </span>
                  ) : (
                    [
                      { id: 0, label: 'All Categories' },
                      { id: 1, label: 'Consultation' },
                      { id: 2, label: 'OPD' },
                      { id: 3, label: 'Investigation' },
                      { id: 4, label: 'IPD' },
                    ].map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setDcFilter(c.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          dcFilter === c.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))
                  )}
                </div>
                {showAmounts && (
                  <div className="text-xs font-bold text-teal-800">
                    Total Net Revenue: {formatINR(serviceRows.reduce((s, r) => s + r.netAmount, 0))} ({serviceRows.length} services)
                  </div>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 text-left">Category / Dept</th>
                      <th className="px-3 py-2 text-left">Service Name</th>
                      <th className="px-3 py-2 text-right">Bills</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      {showAmounts && <th className="px-3 py-2 text-right">Gross</th>}
                      {showAmounts && <th className="px-3 py-2 text-right">Discount</th>}
                      {showAmounts && <th className="px-3 py-2 text-right">Net Revenue</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {serviceRows.map((r, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2">
                          <span className="font-semibold text-slate-800">{r.categoryName}</span> • {r.departmentName}
                        </td>
                        <td className="px-3 py-2 font-bold text-slate-900">{r.serviceName}</td>
                        <td className="px-3 py-2 text-right">{r.billCount}</td>
                        <td className="px-3 py-2 text-right">{r.totalQuantity}</td>
                        {showAmounts && <td className="px-3 py-2 text-right">{formatINR(r.grossAmount)}</td>}
                        {showAmounts && <td className="px-3 py-2 text-right text-amber-700">{formatINR(r.discountAmount)}</td>}
                        {showAmounts && <td className="px-3 py-2 text-right font-black text-teal-700">{formatINR(r.netAmount)}</td>}
                      </tr>
                    ))}
                    {serviceRows.length === 0 && (
                      <tr><td colSpan={7} className="py-8 text-center text-slate-400">No billed services in this date range.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 2. IPD OCCUPANCY & ADMITTED PATIENTS */}
          {reportKey === 'IPD_ANALYTICS' && ipdAnalytics && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[11px] text-slate-500 font-semibold">Total Hospital Beds</div>
                  <div className="text-xl font-black text-slate-900">{ipdAnalytics.totalBeds}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-[11px] text-rose-700 font-semibold">Occupied Beds</div>
                  <div className="text-xl font-black text-rose-900">{ipdAnalytics.occupiedBeds} ({ipdAnalytics.overallOccupancyPercent}%)</div>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[11px] text-emerald-700 font-semibold">Vacant Ready Beds</div>
                  <div className="text-xl font-black text-emerald-900">{ipdAnalytics.vacantBeds}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200">
                  <div className="text-[11px] text-teal-700 font-semibold">Active IPD Advances</div>
                  <div className="text-xl font-black text-teal-900">{showAmounts ? formatINR(ipdAnalytics.totalActiveAdvances) : '—'}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Ward-Wise Occupancy</h4>
                  <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                      <tr>
                        <th className="px-3 py-2 text-left">Ward</th>
                        <th className="px-3 py-2 text-right">Beds</th>
                        <th className="px-3 py-2 text-right">Occupied</th>
                        <th className="px-3 py-2 text-right">Occupancy %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ipdAnalytics.wardOccupancy.map((w) => (
                        <tr key={w.wardId}>
                          <td className="px-3 py-2 font-semibold">{w.wardName}</td>
                          <td className="px-3 py-2 text-right">{w.totalBeds}</td>
                          <td className="px-3 py-2 text-right font-bold text-rose-700">{w.occupiedBeds}</td>
                          <td className="px-3 py-2 text-right font-bold">{w.occupancyPercent}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Currently Admitted Patients ({ipdAnalytics.currentlyAdmitted.length})</h4>
                  <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                      <tr>
                        <th className="px-3 py-2 text-left">IPD# / Patient</th>
                        <th className="px-3 py-2 text-left">Bed / Ward</th>
                        <th className="px-3 py-2 text-right">Stay</th>
                        {showAmounts && <th className="px-3 py-2 text-right">Advances</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ipdAnalytics.currentlyAdmitted.map((a) => (
                        <tr key={a.ipdRegistrationNo}>
                          <td className="px-3 py-2 font-semibold">#{a.ipdRegistrationNo} • {a.patientName}</td>
                          <td className="px-3 py-2">{a.roomNo} ({a.wardName})</td>
                          <td className="px-3 py-2 text-right">{a.stayDays}d</td>
                          {showAmounts && <td className="px-3 py-2 text-right font-bold text-teal-700">{formatINR(a.totalAdvancesPaid)}</td>}
                        </tr>
                      ))}
                      {ipdAnalytics.currentlyAdmitted.length === 0 && (
                        <tr><td colSpan={4} className="py-6 text-center text-slate-400">No patients currently admitted.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 3. DAILY & MONTHLY SUMMARY (PREMIUM+) */}
          {reportKey === 'DAILY_SUMMARY' && dailySummary && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-xl bg-slate-900 text-white">
                  <div className="text-[10px] text-teal-200">Total Net Revenue</div>
                  <div className="text-lg font-black">{showAmounts ? formatINR(dailySummary.totalNet) : '—'}</div>
                  <div className="text-[10px] text-slate-400">{dailySummary.totalBills} active bills</div>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[10px] text-emerald-700 font-bold">Cash</div>
                  <div className="text-lg font-black text-emerald-900">{showAmounts ? formatINR(dailySummary.totalCash) : '—'}</div>
                </div>
                <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200">
                  <div className="text-[10px] text-indigo-700 font-bold">UPI</div>
                  <div className="text-lg font-black text-indigo-900">{showAmounts ? formatINR(dailySummary.totalUpi) : '—'}</div>
                </div>
                <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
                  <div className="text-[10px] text-sky-700 font-bold">Card POS</div>
                  <div className="text-lg font-black text-sky-900">{showAmounts ? formatINR(dailySummary.totalCard) : '—'}</div>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-[10px] text-amber-700 font-bold">Concessions</div>
                  <div className="text-lg font-black text-amber-900">{showAmounts ? formatINR(dailySummary.totalDiscount) : '—'}</div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                    <tr>
                      <th className="px-3 py-2 text-left">Date</th>
                      <th className="px-3 py-2 text-right">Bills</th>
                      {showAmounts && <th className="px-3 py-2 text-right">Cash</th>}
                      {showAmounts && <th className="px-3 py-2 text-right">UPI</th>}
                      {showAmounts && <th className="px-3 py-2 text-right">Card</th>}
                      {showAmounts && <th className="px-3 py-2 text-right">Credit/Other</th>}
                      {showAmounts && <th className="px-3 py-2 text-right">Discount</th>}
                      {showAmounts && <th className="px-3 py-2 text-right">Net Total</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dailySummary.dailyRows.map((r, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="px-3 py-2 font-bold">{new Date(r.billingDate).toLocaleDateString('en-IN')}</td>
                        <td className="px-3 py-2 text-right">{r.billCount}</td>
                        {showAmounts && <td className="px-3 py-2 text-right">{formatINR(r.cashAmount)}</td>}
                        {showAmounts && <td className="px-3 py-2 text-right">{formatINR(r.upiAmount)}</td>}
                        {showAmounts && <td className="px-3 py-2 text-right">{formatINR(r.cardAmount)}</td>}
                        {showAmounts && <td className="px-3 py-2 text-right">{formatINR(r.creditOrOtherAmount)}</td>}
                        {showAmounts && <td className="px-3 py-2 text-right text-amber-700">{formatINR(r.discountAmount)}</td>}
                        {showAmounts && <td className="px-3 py-2 text-right font-black text-teal-700">{formatINR(r.netAmount)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. OPERATOR SHIFT COLLECTION */}
          {reportKey === 'OPERATOR' && operatorReport && (
            <div className="space-y-3">
              {!canSelectAllOperators ? (
                <div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 px-3 py-2 rounded-lg flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    <b>Role Scope (Func #68 Locked):</b> Restricted to your own shift collections (<b>{activeUser?.username}</b>). Only Owner / Admin / Accounts Manager can inspect other cashiers.
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl text-xs print:hidden">
                  <span className="font-semibold text-slate-700">
                    All-Operators Scope Unlocked (Func #68) — Filter by Cashier:
                  </span>
                  <select
                    value={selectedCashierFilter}
                    onChange={(e) => setSelectedCashierFilter(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1 bg-white text-slate-900 font-semibold"
                  >
                    <option value="">All Hospital Operators</option>
                    {tenantUsers.map((u) => (
                      <option key={u.userId} value={u.username}>
                        {u.fullName} (@{u.username})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                  <tr>
                    <th className="px-3 py-2 text-left">Cashier / Operator</th>
                    <th className="px-3 py-2 text-right">Active Bills</th>
                    <th className="px-3 py-2 text-right">Cancelled</th>
                    {showAmounts && <th className="px-3 py-2 text-right">Cash</th>}
                    {showAmounts && <th className="px-3 py-2 text-right">UPI</th>}
                    {showAmounts && <th className="px-3 py-2 text-right">Card</th>}
                    {showAmounts && <th className="px-3 py-2 text-right">Net Handover</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {operatorReport.operatorSummaries.map((op) => (
                    <tr key={op.cashierUserId} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 font-bold text-slate-900">{op.cashierUserId}</td>
                      <td className="px-3 py-2.5 text-right">{op.activeBillCount}</td>
                      <td className="px-3 py-2.5 text-right text-rose-600">{op.cancelledBillCount}</td>
                      {showAmounts && <td className="px-3 py-2.5 text-right">{formatINR(op.cashCollected)}</td>}
                      {showAmounts && <td className="px-3 py-2.5 text-right">{formatINR(op.upiCollected)}</td>}
                      {showAmounts && <td className="px-3 py-2.5 text-right">{formatINR(op.cardCollected)}</td>}
                      {showAmounts && <td className="px-3 py-2.5 text-right font-black text-teal-700">{formatINR(op.netCollection)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. CONCESSIONS AUDIT */}
          {reportKey === 'CONCESSIONS' && (
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                <tr>
                  <th className="px-3 py-2 text-left">Receipt & Date</th>
                  <th className="px-3 py-2 text-left">Patient</th>
                  <th className="px-3 py-2 text-left">Category</th>
                  <th className="px-3 py-2 text-right">Gross</th>
                  <th className="px-3 py-2 text-right">Discount</th>
                  <th className="px-3 py-2 text-right">Net</th>
                  <th className="px-3 py-2 text-left">Operator</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {concessions.map((c) => (
                  <tr key={c.intRecptNo}>
                    <td className="px-3 py-2 font-mono font-bold">{c.formattedReceiptNo}</td>
                    <td className="px-3 py-2">{c.patientName} ({c.hospitalPID})</td>
                    <td className="px-3 py-2">{c.categoryName}</td>
                    <td className="px-3 py-2 text-right">{formatINR(c.grossAmount)}</td>
                    <td className="px-3 py-2 text-right font-bold text-rose-600">- {formatINR(c.discountAmount)}</td>
                    <td className="px-3 py-2 text-right font-bold">{formatINR(c.netAmount)}</td>
                    <td className="px-3 py-2">{c.cashierUserId}</td>
                  </tr>
                ))}
                {concessions.length === 0 && (
                  <tr><td colSpan={7} className="py-8 text-center text-slate-400">No discounted/concession receipts in this range.</td></tr>
                )}
              </tbody>
            </table>
          )}

          {/* 6. DOCTOR & REFERRAL MIS */}
          {reportKey === 'DOCTOR_REF' && docRef && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Hospital Consultants Collection</h4>
                <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                    <tr>
                      <th className="px-3 py-2 text-left">Consultant</th>
                      <th className="px-3 py-2 text-right">Visits</th>
                      {showAmounts && <th className="px-3 py-2 text-right">Collection</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {docRef.hospitalDoctors.map((d) => (
                      <tr key={d.doctorKey}>
                        <td className="px-3 py-2 font-bold">{d.doctorName} <span className="text-[10px] font-normal text-slate-500">({d.clinicOrSpecialization})</span></td>
                        <td className="px-3 py-2 text-right">{d.patientCount}</td>
                        {showAmounts && <td className="px-3 py-2 text-right font-black text-teal-700">{formatINR(d.totalCollection)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Referring Doctors Performance & Directory</h4>
                <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                    <tr>
                      <th className="px-3 py-2 text-left">Referring Doctor</th>
                      <th className="px-3 py-2 text-right">Referrals</th>
                      {showAmounts && <th className="px-3 py-2 text-right">Revenue</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {docRef.referringDoctors.map((d) => (
                      <tr key={d.doctorKey}>
                        <td className="px-3 py-2 font-bold">{d.doctorName} <span className="text-[10px] font-normal text-slate-500">{d.mobileNo ? `• ${d.mobileNo}` : ''}</span></td>
                        <td className="px-3 py-2 text-right">{d.patientCount}</td>
                        {showAmounts && <td className="px-3 py-2 text-right font-black text-indigo-700">{formatINR(d.totalCollection)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. CENSUS & STAFF-WISE CENSUS (SUPER_PREMIUM) */}
          {reportKey === 'CENSUS' && census && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Category & Scheme Census</h4>
                <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                    <tr>
                      <th className="px-3 py-2 text-left">Category / Scheme</th>
                      <th className="px-3 py-2 text-right">Total</th>
                      <th className="px-3 py-2 text-right">M / F / Paed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {census.byCategoryDepartment.map((c, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-semibold">{c.groupLabel} — {c.subLabel}</td>
                        <td className="px-3 py-2 text-right font-bold">{c.totalVisits}</td>
                        <td className="px-3 py-2 text-right">{c.maleCount} / {c.femaleCount} / {c.paediatricCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">Staff-Wise Clinical Census</h4>
                <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                    <tr>
                      <th className="px-3 py-2 text-left">Doctor</th>
                      <th className="px-3 py-2 text-right">Patients</th>
                      <th className="px-3 py-2 text-right">M / F / Paed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {census.byDoctor.map((c, idx) => (
                      <tr key={idx}>
                        <td className="px-3 py-2 font-semibold">{c.groupLabel}</td>
                        <td className="px-3 py-2 text-right font-bold">{c.totalVisits}</td>
                        <td className="px-3 py-2 text-right">{c.maleCount} / {c.femaleCount} / {c.paediatricCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 9. PM-JAY / AYUSHMAN BHARAT & GOVT SCHEME SUMMARY */}
          {reportKey === 'SCHEME_SUMMARY' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-indigo-50/70 border border-indigo-200 rounded-xl px-4 py-2.5 text-xs">
                <div className="font-bold text-indigo-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-600" />
                  Ayushman Bharat (AB-PMJAY / AB-ArK), Govt Schemes & TPA Billing Summary
                </div>
                <span className="text-[11px] font-mono text-indigo-700">
                  HFR: {currentTenant?.hfrFacilityId || 'Not Linked'} • Period: {fromDate} to {toDate}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-y border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-3 py-2.5">Scheme / Patient Group</th>
                      <th className="px-3 py-2.5">Standard Code</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5 text-right">Patients</th>
                      <th className="px-3 py-2.5 text-right">ABHA Verified</th>
                      <th className="px-3 py-2.5 text-right">Active Bills</th>
                      {showAmounts && <th className="px-3 py-2.5 text-right">Total Billed (₹)</th>}
                      {showAmounts && <th className="px-3 py-2.5 text-right">Credit / Scheme (₹)</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schemeRows.map((s) => (
                      <tr key={s.groupId} className={s.schemeCode === 'AB_PMJAY' ? 'bg-emerald-50/60 font-semibold' : 'hover:bg-slate-50'}>
                        <td className="px-3 py-2.5 font-bold text-slate-900">{s.groupName}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px]">
                          <span className={`px-2 py-0.5 rounded-full font-bold ${
                            s.schemeCode === 'AB_PMJAY' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                          }`}>{s.schemeCode}</span>
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{s.schemeType}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{s.registeredPatients}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-emerald-700 font-bold">{s.abhaVerifiedPatients}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{s.activeBillCount}</td>
                        {showAmounts && <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">{formatINR(s.totalBilledAmount)}</td>}
                        {showAmounts && <td className="px-3 py-2.5 text-right font-mono font-bold text-indigo-700">{formatINR(s.creditOrSchemeAmount)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 8. SECURITY AUDIT / SPY LOG (SUPER_PREMIUM) */}
          {reportKey === 'AUDIT_SPY' && auditSpy && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                <h4 className="font-bold text-slate-900">Modified Patient Records ({auditSpy.patientEdits.length})</h4>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {auditSpy.patientEdits.map((p) => (
                    <div key={p.auditId} className="py-2">
                      <div className="font-mono font-bold text-slate-800">{p.hospitalPID} • {p.fieldChanged}</div>
                      <div className="text-[11px] text-slate-600">{p.oldValue} → <b>{p.newValue}</b></div>
                      <div className="text-[10px] text-slate-400">By {p.updatedBy} • {new Date(p.updatedAt).toLocaleString('en-IN')}</div>
                    </div>
                  ))}
                  {auditSpy.patientEdits.length === 0 && <p className="text-slate-400 py-4 text-center">No demographic edits logged yet.</p>}
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                <h4 className="font-bold text-slate-900">Service Price Changes ({auditSpy.serviceEdits.length})</h4>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {auditSpy.serviceEdits.map((s) => (
                    <div key={s.logId} className="py-2">
                      <div className="font-bold text-slate-800">Service #{s.serviceId} ({s.action})</div>
                      <div className="text-[11px] text-slate-600">{formatINR(s.oldAmount)} → <b className="text-teal-700">{formatINR(s.newAmount)}</b></div>
                      <div className="text-[10px] text-slate-400">By {s.updateUser} • {new Date(s.updateDate).toLocaleString('en-IN')}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                <h4 className="font-bold text-slate-900">SaaS License & Package Audit ({auditSpy.licenseChanges.length})</h4>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {auditSpy.licenseChanges.map((l) => (
                    <div key={l.auditId} className="py-2">
                      <div className="font-bold text-indigo-800">{l.oldPackageCode || 'INIT'} → {l.newPackageCode}</div>
                      <div className="text-[11px] text-slate-600">Quota: {l.oldQuota} → {l.newQuota}</div>
                      <div className="text-[10px] text-slate-400">{l.notes}</div>
                    </div>
                  ))}
                  {auditSpy.licenseChanges.length === 0 && <p className="text-slate-400 py-4 text-center">No package switches logged yet.</p>}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
