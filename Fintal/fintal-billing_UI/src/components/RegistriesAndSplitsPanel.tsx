'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Split,
  BookOpen,
  FileSpreadsheet,
  Sliders,
  Lock,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Printer,
  Download,
  RefreshCw,
  Building2,
  Stethoscope,
  ShieldAlert,
  Calendar,
  Hash,
  FileText,
  Sparkles,
} from 'lucide-react';
import {
  fintalApi,
  FintalApiError,
  TenantDto,
  TenantLicenseDto,
  DoctorCatalogDto,
  DepartmentCatalogDto,
  ServiceCatalogDto,
  FinancialAccountDto,
  ServiceAccountSplitDto,
  ReceiptRegisterDto,
  RegisterDepartmentMapDto,
  OpdRegisterDto,
  OpdRegisterDeptMapDto,
  AccountDepartmentMapDto,
  StaffDefaultSplitDto,
  AccountWiseReportHeaderDto,
  AccountShareReportDto,
  CancellableReceiptPolicyDto,
  JobCategoryDto,
  StaffQualificationDto,
  PatientOccupationDto,
  PatientBalanceDto,
  StaffVisitDto,
  IpdAdmissionDto,
  UserAccountDto,
} from '@/data/fintalApi';
import { formatINR } from '@/data/indianUtils';
import { FUNC, hasAnyFunc } from '@/data/rbacUtils';

interface RegistriesAndSplitsPanelProps {
  hospitalId: number;
  currentTenant: TenantDto | null;
  license: TenantLicenseDto | null;
  activeUser: UserAccountDto | null;
  cashierName: string;
  doctors: DoctorCatalogDto[];
  onRequireUpgrade: (reason: string, requiredTier: string) => void;
  onDataChanged: () => void;
}

type SubTab = 'DOCTOR_SPLITS' | 'SHARE_STATEMENT' | 'RECEIPT_REGISTERS' | 'OPD_AND_MINOR';

const DC_LABELS: Record<number, string> = {
  1: 'Consultation',
  2: 'OPD Procedures',
  3: 'Investigation / Lab',
  4: 'IPD Admission / Final',
  5: 'IPD Advance',
};

export default function RegistriesAndSplitsPanel({
  hospitalId,
  currentTenant,
  license,
  activeUser,
  cashierName,
  doctors,
  onRequireUpgrade,
  onDataChanged,
}: RegistriesAndSplitsPanelProps) {
  const [tab, setTab] = useState<SubTab>('DOCTOR_SPLITS');
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const licenseSynced = license?.hospitalId === hospitalId;
  const canSplit = licenseSynced && !!license?.features?.account_splitting;
  const canPerRegisterTitles = licenseSynced && !!license?.features?.per_register_titles;
  const canAccountwiseReportHeaders = licenseSynced && !!license?.features?.accountwise_report_titles;
  const canCancelPolicy = licenseSynced && !!license?.features?.receipt_cancellation;
  const canFinYearIpdReset = licenseSynced && !!license?.features?.fin_year_ipd_reset;

  const roleSplits = hasAnyFunc(activeUser, FUNC.ACCOUNTS, FUNC.ACCOUNT_DEPT, FUNC.ACCOUNTWISE_REPORT_TITLE);
  const roleShare = hasAnyFunc(activeUser, FUNC.ACCOUNT_REP, FUNC.ACCOUNT_CLOSURE);
  const roleReceiptRegs = hasAnyFunc(activeUser, FUNC.RECEIPT_REGISTER, FUNC.RECEIPT_REG_DEPT, FUNC.RECEIPT_TITLE);
  const roleOpdMinor = hasAnyFunc(activeUser, FUNC.OPD_REGISTER, FUNC.OPD_REG_DEPT, FUNC.SET_RECEIPTS, FUNC.JOB_CATEGORY, FUNC.STAFF_QUAL, FUNC.PATIENT_OCCUPATION);

  useEffect(() => {
    const map: Record<SubTab, boolean> = {
      DOCTOR_SPLITS: roleSplits,
      SHARE_STATEMENT: roleShare,
      RECEIPT_REGISTERS: roleReceiptRegs,
      OPD_AND_MINOR: roleOpdMinor,
    };
    if (!map[tab]) {
      const first = (['DOCTOR_SPLITS', 'SHARE_STATEMENT', 'RECEIPT_REGISTERS', 'OPD_AND_MINOR'] as SubTab[]).find((k) => map[k]);
      if (first) setTab(first);
    }
  }, [tab, roleSplits, roleShare, roleReceiptRegs, roleOpdMinor]);

  // Shared catalogs
  const [accounts, setAccounts] = useState<FinancialAccountDto[]>([]);
  const [allDepts, setAllDepts] = useState<DepartmentCatalogDto[]>([]);
  const [allServices, setAllServices] = useState<ServiceCatalogDto[]>([]);

  // Tab 1: Hospital vs Doctor Splits
  const [staffSplits, setStaffSplits] = useState<StaffDefaultSplitDto[]>([]);
  const [serviceSplits, setServiceSplits] = useState<ServiceAccountSplitDto[]>([]);
  const [accountDepts, setAccountDepts] = useState<AccountDepartmentMapDto[]>([]);
  const [reportHeaders, setReportHeaders] = useState<AccountWiseReportHeaderDto[]>([]);

  // Quick Doctor Split Form
  const [editStaffId, setEditStaffId] = useState<string>('');
  const [editHospAcctId, setEditHospAcctId] = useState<number>(1);
  const [editDocAcctId, setEditDocAcctId] = useState<number>(0);
  const [editHospPct, setEditHospPct] = useState<number>(35);
  const [editDocPct, setEditDocPct] = useState<number>(65);
  const [autoCreateDocAcct, setAutoCreateDocAcct] = useState<boolean>(true);

  // Service Split Override Form (2-way / 3-way)
  const [srvSplitDc, setSrvSplitDc] = useState<number>(3);
  const [srvSplitKey, setSrvSplitKey] = useState<string>('');
  const [srvSplitStaffId, setSrvSplitStaffId] = useState<string>('');
  const [srvSplitEntries, setSrvSplitEntries] = useState<{ accountId: number; percentage: number }[]>([
    { accountId: 1, percentage: 60 },
    { accountId: 2, percentage: 40 },
  ]);

  // Dept Default Account Form
  const [deptAcctDc, setDeptAcctDc] = useState<number>(3);
  const [deptAcctDeptId, setDeptAcctDeptId] = useState<number>(0);
  const [deptAcctId, setDeptAcctId] = useState<number>(1);

  // Accountwise Report Header Form (SUPER_PREMIUM)
  const [hdrAcctId, setHdrAcctId] = useState<number>(0);
  const [hdrTitle, setHdrTitle] = useState<string>('');
  const [hdrAddr, setHdrAddr] = useState<string>('');
  const [hdrCity, setHdrCity] = useState<string>('');
  const [hdrPhone, setHdrPhone] = useState<string>('');
  const [hdrFooter, setHdrFooter] = useState<string>('');

  // Tab 2: Account Share Statement
  const [shareFrom, setShareFrom] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [shareTo, setShareTo] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [shareAcctId, setShareAcctId] = useState<number>(0);
  const [shareStaffId, setShareStaffId] = useState<string>('');
  const [shareDcId, setShareDcId] = useState<number>(0);
  const [shareReport, setShareReport] = useState<AccountShareReportDto | null>(null);

  // Tab 3: Receipt Registers & Per-Register Letterheads
  const [receiptRegs, setReceiptRegs] = useState<ReceiptRegisterDto[]>([]);
  const [regDepts, setRegDepts] = useState<RegisterDepartmentMapDto[]>([]);
  const [newRegName, setNewRegName] = useState<string>('');
  const [newRegPrefix, setNewRegPrefix] = useState<string>('');
  const [newRegStart, setNewRegStart] = useState<number>(1);
  const [newRegDesc, setNewRegDesc] = useState<string>('');

  // Register Dept Map Form
  const [mapDcId, setMapDcId] = useState<number>(3);
  const [mapDeptId, setMapDeptId] = useState<number>(0);
  const [mapStaffId, setMapStaffId] = useState<string>('%');
  const [mapRrId, setMapRrId] = useState<number>(1);

  // Per-Register Title Editor
  const [titleRrId, setTitleRrId] = useState<number>(1);
  const [titleHeader, setTitleHeader] = useState<string>('');
  const [titleSub, setTitleSub] = useState<string>('');
  const [titleAddr, setTitleAddr] = useState<string>('');
  const [titleCity, setTitleCity] = useState<string>('');
  const [titlePin, setTitlePin] = useState<string>('');
  const [titlePhone, setTitlePhone] = useState<string>('');
  const [titleFooter, setTitleFooter] = useState<string>('');

  // Tab 4: OPD Registers & Minor Operations
  const [opdRegs, setOpdRegs] = useState<OpdRegisterDto[]>([]);
  const [opdRegDepts, setOpdRegDepts] = useState<OpdRegisterDeptMapDto[]>([]);
  const [newOpdName, setNewOpdName] = useState<string>('');
  const [newOpdPrefix, setNewOpdPrefix] = useState<string>('OPD');
  const [newOpdReset, setNewOpdReset] = useState<'YEARLY' | 'MONTHLY' | 'NEVER'>('YEARLY');
  const [mapOpdDeptId, setMapOpdDeptId] = useState<number>(0);
  const [mapOpdPrId, setMapOpdPrId] = useState<number>(1);

  const [cancelPolicies, setCancelPolicies] = useState<CancellableReceiptPolicyDto[]>([]);
  const [finStart, setFinStart] = useState<string>('2026-04-01');
  const [finEnd, setFinEnd] = useState<string>('2027-03-31');
  const [apCons, setApCons] = useState<boolean>(true);
  const [apOpd, setApOpd] = useState<boolean>(true);
  const [apInv, setApInv] = useState<boolean>(true);
  const [apIpd, setApIpd] = useState<boolean>(true);
  const [resetConfirmText, setResetConfirmText] = useState<string>('');

  // Minor Masters
  const [minorSection, setMinorSection] = useState<'JOB' | 'QUAL' | 'OCC' | 'BAL' | 'VISIT'>('JOB');
  const [jobCats, setJobCats] = useState<JobCategoryDto[]>([]);
  const [quals, setQuals] = useState<StaffQualificationDto[]>([]);
  const [occs, setOccs] = useState<PatientOccupationDto[]>([]);
  const [balances, setBalances] = useState<PatientBalanceDto[]>([]);
  const [staffVisits, setStaffVisits] = useState<StaffVisitDto[]>([]);
  const [activeIpdList, setActiveIpdList] = useState<IpdAdmissionDto[]>([]);

  const [minorName, setMinorName] = useState<string>('');
  const [minorDesc, setMinorDesc] = useState<string>('');
  const [balPid, setBalPid] = useState<string>('');
  const [balAmt, setBalAmt] = useState<number>(500);
  const [balNotes, setBalNotes] = useState<string>('');
  const [visitIpdNo, setVisitIpdNo] = useState<number>(0);
  const [visitStaffId, setVisitStaffId] = useState<string>('');
  const [visitAmt, setVisitAmt] = useState<number>(500);
  const [visitNotes, setVisitNotes] = useState<string>('');

  const notify = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const handleApiError = (err: unknown) => {
    if (err instanceof FintalApiError && err.status === 403 && err.code !== 'ROLE_ACCESS_DENIED') {
      onRequireUpgrade(err.message, err.requiredPackage || 'PREMIUM');
    } else {
      notify('err', err instanceof Error ? err.message : 'Operation failed.');
    }
  };

  useEffect(() => {
    if (currentTenant) {
      if (currentTenant.finStartDate) setFinStart(currentTenant.finStartDate.slice(0, 10));
      if (currentTenant.finEndDate) setFinEnd(currentTenant.finEndDate.slice(0, 10));
      setApCons(currentTenant.autoPrintCons ?? true);
      setApOpd(currentTenant.autoPrintOpd ?? true);
      setApInv(currentTenant.autoPrintInv ?? true);
      setApIpd(currentTenant.autoPrintIpd ?? true);
    }
  }, [currentTenant]);

  const loadTabData = useCallback(async () => {
    setLoading(true);
    try {
      const [accts, depts, srvs] = await Promise.all([
        fintalApi.getAccounts(hospitalId),
        fintalApi.getDepartments(hospitalId, undefined, true),
        fintalApi.getServices(hospitalId, { includeInactive: false }),
      ]);
      setAccounts(accts);
      setAllDepts(depts);
      setAllServices(srvs);

      if (tab === 'DOCTOR_SPLITS') {
        const [stSplits, svSplits, acctDepts, rHdrs] = await Promise.all([
          fintalApi.getStaffDefaultSplits(hospitalId),
          fintalApi.getAccountSplits(hospitalId),
          fintalApi.getAccountDepartments(hospitalId),
          fintalApi.getAccountWiseReportHeaders(hospitalId),
        ]);
        setStaffSplits(stSplits);
        setServiceSplits(svSplits.filter((s) => s.dcId > 0));
        setAccountDepts(acctDepts);
        setReportHeaders(rHdrs);
        if (stSplits.length > 0 && !editStaffId) {
          const first = stSplits[0];
          setEditStaffId(first.staffId);
          setEditHospAcctId(first.hospitalAccountId || 1);
          setEditDocAcctId(first.doctorAccountId || 0);
          setEditHospPct(first.hospitalPercentage);
          setEditDocPct(first.doctorPercentage);
        }
      } else if (tab === 'SHARE_STATEMENT') {
        if (canSplit && roleShare) {
          const rep = await fintalApi.getAccountShareReport(hospitalId, {
            fromDate: shareFrom,
            toDate: shareTo,
            accountId: shareAcctId > 0 ? shareAcctId : undefined,
            staffId: shareStaffId || undefined,
            dcId: shareDcId > 0 ? shareDcId : undefined,
          });
          setShareReport(rep);
        } else {
          setShareReport(null);
        }
      } else if (tab === 'RECEIPT_REGISTERS') {
        const [regs, rDepts] = await Promise.all([
          fintalApi.getReceiptRegisters(hospitalId),
          fintalApi.getRegisterDepartments(hospitalId),
        ]);
        setReceiptRegs(regs);
        setRegDepts(rDepts);
        if (regs.length > 0) {
          const sel = regs.find((r) => r.rrId === titleRrId) || regs[0];
          setTitleRrId(sel.rrId);
          setTitleHeader(sel.title?.headerTitle || currentTenant?.hospitalDisplayName || '');
          setTitleSub(sel.title?.subTitle || currentTenant?.tagline || '');
          setTitleAddr(sel.title?.addressLine || currentTenant?.addressLine || '');
          setTitleCity(sel.title?.city || currentTenant?.city || '');
          setTitlePin(sel.title?.pinCode || currentTenant?.pinCode || '');
          setTitlePhone(sel.title?.phone || currentTenant?.phone || '');
          setTitleFooter(sel.title?.footerText || 'Authorized Signatory');
        }
      } else if (tab === 'OPD_AND_MINOR') {
        const [oRegs, oDepts, cPol, jc, sq, po, pb, sv, ipds] = await Promise.all([
          fintalApi.getOpdRegisters(hospitalId),
          fintalApi.getOpdRegisterDepartments(hospitalId),
          fintalApi.getCancellableReceiptPolicies(hospitalId),
          fintalApi.getJobCategories(hospitalId),
          fintalApi.getStaffQualifications(hospitalId),
          fintalApi.getPatientOccupations(hospitalId),
          fintalApi.getPatientBalances(hospitalId, 'all'),
          fintalApi.getStaffVisits(hospitalId),
          fintalApi.getAdmissions(hospitalId, 'a'),
        ]);
        setOpdRegs(oRegs);
        setOpdRegDepts(oDepts);
        setCancelPolicies(cPol);
        setJobCats(jc);
        setQuals(sq);
        setOccs(po);
        setBalances(pb);
        setStaffVisits(sv);
        setActiveIpdList(ipds);
        if (ipds.length > 0 && visitIpdNo === 0) setVisitIpdNo(ipds[0].ipdRegistrationNo);
        if (doctors.length > 0 && !visitStaffId) setVisitStaffId(doctors[0].staffId);
      }
    } catch (e) {
      handleApiError(e);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId, tab, canSplit, shareFrom, shareTo, shareAcctId, shareStaffId, shareDcId]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  // Reset selected editStaffId when hospitalId switches
  useEffect(() => {
    setEditStaffId('');
    setShareAcctId(0);
    setShareStaffId('');
    setTitleRrId(1);
  }, [hospitalId]);

  const selectDoctorForSplit = (row: StaffDefaultSplitDto) => {
    setEditStaffId(row.staffId);
    setEditHospAcctId(row.hospitalAccountId || 1);
    setEditDocAcctId(row.doctorAccountId || 0);
    setEditHospPct(row.hospitalPercentage);
    setEditDocPct(row.doctorPercentage);
  };

  const handleSaveDoctorSplit = async () => {
    if (!editStaffId) {
      notify('err', 'Select a Consultant Doctor first.');
      return;
    }
    const sum = Math.round((editHospPct + editDocPct) * 100) / 100;
    if (Math.abs(sum - 100) > 0.01) {
      notify('err', `Hospital % + Doctor % must equal 100.00% (currently ${sum}%).`);
      return;
    }
    try {
      await fintalApi.saveStaffDefaultSplit(hospitalId, {
        staffId: editStaffId,
        hospitalAccountId: editHospAcctId,
        doctorAccountId: editDocAcctId,
        hospitalPercentage: editHospPct,
        doctorPercentage: editDocPct,
        autoCreateDoctorAccountIfMissing: autoCreateDocAcct,
        updatedBy: cashierName,
      });
      notify('ok', `Saved ${editHospPct}% Hospital / ${editDocPct}% Doctor revenue split!`);
      loadTabData();
      onDataChanged();
    } catch (e) {
      handleApiError(e);
    }
  };

  const handleSaveServiceSplit = async () => {
    if (!srvSplitKey) {
      notify('err', 'Select a service to configure a granular split override.');
      return;
    }
    const totalPct = Math.round(srvSplitEntries.reduce((s, r) => s + Number(r.percentage || 0), 0) * 100) / 100;
    if (Math.abs(totalPct - 100) > 0.01) {
      notify('err', `Service split percentages must sum to 100.00% (currently ${totalPct}%).`);
      return;
    }
    const [dcId, departmentId, serviceId] = srvSplitKey.split(':').map(Number);
    try {
      await fintalApi.saveAccountSplits(hospitalId, {
        dcId,
        departmentId,
        serviceId,
        staffId: srvSplitStaffId,
        updatedBy: cashierName,
        splits: srvSplitEntries,
      });
      notify('ok', 'Service-level 100% revenue split rule saved.');
      loadTabData();
    } catch (e) {
      handleApiError(e);
    }
  };

  const handleExportShareCsv = () => {
    if (!shareReport) return;
    const rows = [
      ['Account ID', 'Account Name', 'Type', 'Receipts', 'Consultation', 'OPD Proc', 'Investigation', 'IPD', 'Advance Offset', 'Gross Share', 'Expenditure', 'Net Payable'],
      ...shareReport.accountSummaries.map((r) => [
        r.accountId,
        `"${r.accountName}"`,
        r.accountType,
        r.receiptCount,
        r.consultationShare.toFixed(2),
        r.opdProcedureShare.toFixed(2),
        r.investigationShare.toFixed(2),
        r.ipdShare.toFixed(2),
        r.advanceNetShare.toFixed(2),
        r.grossEarnedShare.toFixed(2),
        r.expenditureDeducted.toFixed(2),
        r.netPayableShare.toFixed(2),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Fintal_Hospital_Doctor_Account_Share_${shareFrom}_to_${shareTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderLockedCard = (title: string, tier: 'PREMIUM' | 'SUPER_PREMIUM', desc: string) => (
    <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center space-y-3 shadow-sm">
      <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
        <Lock className="w-6 h-6 text-amber-600" />
      </div>
      <h3 className="text-lg font-extrabold text-slate-900">{title}</h3>
      <p className="text-sm text-slate-600 max-w-xl mx-auto">{desc}</p>
      <button
        type="button"
        onClick={() => onRequireUpgrade(desc, tier)}
        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-700 hover:to-indigo-700 text-white text-xs font-bold shadow-sm"
      >
        Upgrade to Fintal {tier.replace('_', ' ')} to Unlock
      </button>
    </div>
  );

  const srvSplitTotal = Math.round(srvSplitEntries.reduce((s, r) => s + Number(r.percentage || 0), 0) * 100) / 100;
  const filteredServicesForSplit = allServices.filter((s) => s.dcId === srvSplitDc);
  const filteredDeptsForMap = allDepts.filter((d) => d.dcId === mapDcId);
  const filteredDeptsForAcct = allDepts.filter((d) => d.dcId === deptAcctDc);
  const consDepts = allDepts.filter((d) => d.dcId === 1);

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold border shadow-sm print:hidden ${
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header + 4 Sub-Tab Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
            <Split className="w-5 h-5 text-teal-600" />
            Registries, Hospital vs. Doctor Splits & Minor Masters
          </h2>
          <p className="text-xs text-slate-500">
            Per-Register Receipt Books & Letterheads • OPD Case Numbering • Hospital vs. Doctor Revenue Splitting (Premium & Super Premium)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'DOCTOR_SPLITS' as SubTab, label: 'Hospital / Doctor Splits', icon: Split, locked: !canSplit, roleOk: roleSplits },
            { id: 'SHARE_STATEMENT' as SubTab, label: 'Account Share Statement', icon: FileSpreadsheet, locked: !canSplit, roleOk: roleShare },
            { id: 'RECEIPT_REGISTERS' as SubTab, label: 'Receipt Registers & Titles', icon: BookOpen, locked: false, roleOk: roleReceiptRegs },
            { id: 'OPD_AND_MINOR' as SubTab, label: 'OPD Registers & Minor Ops', icon: Sliders, locked: false, roleOk: roleOpdMinor },
          ]
            .filter((t) => t.roleOk)
            .map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                  tab === t.id ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                {t.locked && <Lock className="w-3 h-3 text-amber-500" />}
              </button>
            );
          })}
          <button
            type="button"
            onClick={loadTabData}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-white"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* =====================================================================
          SUB-TAB 1: HOSPITAL vs. DOCTOR REVENUE SPLITTING (PREMIUM+)
         ===================================================================== */}
      {tab === 'DOCTOR_SPLITS' &&
        (!canSplit ? (
          renderLockedCard(
            'Hospital Account vs. Doctor Account Revenue Splitting (Premium & Super Premium)',
            'PREMIUM',
            'Automatically split Consultation, OPD Procedure, Diagnostic Lab, and Surgical bills between the Hospital Operating Account and Individual Consultant Doctor Accounts (e.g., 35% Hospital / 65% Doctor). Upgrade to Fintal Premium or Super Premium to unlock.'
          )
        ) : (
          <div className="space-y-4">
            {/* Row 1: Doctor Default Share Matrix + Quick Editor */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left 7 Cols: Live Consultant Split Matrix */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-teal-50/60 to-indigo-50/40">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Stethoscope className="w-4 h-4 text-teal-600" />
                      Consultant Default Hospital vs. Doctor Share Matrix
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Applied automatically on every Consultation & OPD Procedure bill unless overridden by a specific service split below.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-teal-100 text-teal-800">
                    {staffSplits.filter((s) => s.hasCustomSplit).length} / {staffSplits.length} Doctors Split
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5 text-left">Consultant Doctor</th>
                        <th className="px-3 py-2.5 text-left">Hospital vs. Doctor Share Split</th>
                        <th className="px-3 py-2.5 text-left">Linked Doctor Account</th>
                        <th className="px-3 py-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {staffSplits.map((row) => {
                        const isSelected = editStaffId === row.staffId;
                        return (
                          <tr
                            key={row.staffId}
                            onClick={() => selectDoctorForSplit(row)}
                            className={`cursor-pointer transition ${isSelected ? 'bg-teal-50/70' : 'hover:bg-slate-50'}`}
                          >
                            <td className="px-3 py-2.5">
                              <div className="font-bold text-slate-900">{row.staffName}</div>
                              <div className="text-[10px] text-slate-500">
                                ID: {row.staffId} • {row.specialization}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 min-w-[190px]">
                              <div className="flex justify-between text-[10px] font-bold mb-1">
                                <span className="text-teal-700">Hospital {row.hospitalPercentage}%</span>
                                <span className="text-indigo-700">Doctor {row.doctorPercentage}%</span>
                              </div>
                              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden flex">
                                <div className="bg-teal-600 h-full" style={{ width: `${row.hospitalPercentage}%` }} />
                                <div className="bg-indigo-600 h-full" style={{ width: `${row.doctorPercentage}%` }} />
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              {row.doctorAccountName ? (
                                <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-[11px] font-semibold">
                                  {row.doctorAccountName}
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">100% Hospital Account</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  selectDoctorForSplit(row);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-teal-700 text-white text-[11px] font-bold"
                              >
                                Edit Split
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {staffSplits.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                            No active consultant doctors configured yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right 5 Cols: 1-Click Doctor Split Editor */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">Configure Doctor Default Share</h3>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Total: {(editHospPct + editDocPct).toFixed(2)}%
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Select Consultant Doctor</label>
                    <select
                      value={editStaffId}
                      onChange={(e) => {
                        const found = staffSplits.find((x) => x.staffId === e.target.value);
                        if (found) selectDoctorForSplit(found);
                        else setEditStaffId(e.target.value);
                      }}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white font-semibold"
                    >
                      <option value="">-- Choose Consultant Doctor --</option>
                      {staffSplits.map((s) => (
                        <option key={s.staffId} value={s.staffId}>
                          {s.staffName} ({s.specialization})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-teal-800 mb-1">Hospital Account</label>
                      <select
                        value={editHospAcctId}
                        onChange={(e) => setEditHospAcctId(Number(e.target.value))}
                        className="w-full border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                      >
                        {accounts.map((a) => (
                          <option key={a.accountId} value={a.accountId}>
                            {a.accountName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-teal-800 mb-1">Hospital Share %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={editHospPct}
                        onChange={(e) => {
                          const v = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                          setEditHospPct(v);
                          setEditDocPct(Math.round((100 - v) * 100) / 100);
                        }}
                        className="w-full border border-teal-300 rounded-xl px-3 py-2 font-mono font-bold text-teal-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-indigo-800 mb-1">Doctor Account</label>
                      <select
                        value={editDocAcctId}
                        onChange={(e) => setEditDocAcctId(Number(e.target.value))}
                        className="w-full border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                      >
                        <option value={0}>Auto-Create / Use Default Doctor Acc</option>
                        {accounts
                          .filter((a) => a.accountId !== editHospAcctId)
                          .map((a) => (
                            <option key={a.accountId} value={a.accountId}>
                              {a.accountName} ({a.accountType})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-indigo-800 mb-1">Doctor Share %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={editDocPct}
                        onChange={(e) => {
                          const v = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                          setEditDocPct(v);
                          setEditHospPct(Math.round((100 - v) * 100) / 100);
                        }}
                        className="w-full border border-indigo-300 rounded-xl px-3 py-2 font-mono font-bold text-indigo-900"
                      />
                    </div>
                  </div>

                  {/* Quick Indian Hospital Presets */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Quick Presets:</span>
                    {[
                      { h: 35, d: 65 },
                      { h: 30, d: 70 },
                      { h: 25, d: 75 },
                      { h: 40, d: 60 },
                      { h: 50, d: 50 },
                    ].map((p) => (
                      <button
                        key={`${p.h}-${p.d}`}
                        type="button"
                        onClick={() => {
                          setEditHospPct(p.h);
                          setEditDocPct(p.d);
                        }}
                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-teal-100 text-slate-700 hover:text-teal-900 text-[10px] font-bold transition"
                      >
                        {p.h}% / {p.d}%
                      </button>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 text-[11px] text-slate-600">
                    <input
                      type="checkbox"
                      checked={autoCreateDocAcct}
                      onChange={(e) => setAutoCreateDocAcct(e.target.checked)}
                    />
                    Auto-create a dedicated Financial Account for this doctor if none is linked yet
                  </label>

                  <button
                    type="button"
                    onClick={handleSaveDoctorSplit}
                    className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition"
                  >
                    Save Hospital ({editHospPct}%) vs. Doctor ({editDocPct}%) Split
                  </button>
                </div>
              </div>
            </div>

            {/* Row 2: Service-Specific 2-Way / 3-Way Overrides + Department Default Accounts */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Granular Service Split Rule Builder */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Service-Level 2-Way / 3-Way Account Split Overrides
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Override splits for specific Lab Tests, CT/MRI Scans, or Surgeries (e.g., 50% Hospital + 35% Surgeon + 15% Anaesthetist).
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-bold ${
                      Math.abs(srvSplitTotal - 100) <= 0.01 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    Sum: {srvSplitTotal.toFixed(2)}%
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <select
                    value={srvSplitDc}
                    onChange={(e) => {
                      setSrvSplitDc(Number(e.target.value));
                      setSrvSplitKey('');
                    }}
                    className="border border-slate-300 rounded-xl px-2.5 py-2 bg-white font-semibold"
                  >
                    <option value={1}>1 - Consultation</option>
                    <option value={2}>2 - OPD Procedures</option>
                    <option value={3}>3 - Lab / Imaging</option>
                    <option value={4}>4 - IPD Services</option>
                  </select>

                  <select
                    value={srvSplitKey}
                    onChange={(e) => setSrvSplitKey(e.target.value)}
                    className="border border-slate-300 rounded-xl px-2.5 py-2 bg-white sm:col-span-2"
                  >
                    <option value="">-- Select Specific Service / Test --</option>
                    {filteredServicesForSplit.slice(0, 120).map((s) => (
                      <option key={`${s.dcId}:${s.departmentId}:${s.serviceId}`} value={`${s.dcId}:${s.departmentId}:${s.serviceId}`}>
                        [{s.departmentName}] {s.serviceName} ({formatINR(s.serviceAmount)})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-xs">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Optional Specific Doctor (leave blank to apply to ALL doctors billing this service)
                  </label>
                  <select
                    value={srvSplitStaffId}
                    onChange={(e) => setSrvSplitStaffId(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                  >
                    <option value="">All Doctors (Service-Wide Split)</option>
                    {doctors.map((d) => (
                      <option key={d.staffId} value={d.staffId}>
                        Only when billed for {d.staffName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  {srvSplitEntries.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs">
                      <select
                        value={row.accountId}
                        onChange={(e) =>
                          setSrvSplitEntries((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, accountId: Number(e.target.value) } : x))
                          )
                        }
                        className="flex-1 border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white"
                      >
                        {accounts.map((a) => (
                          <option key={a.accountId} value={a.accountId}>
                            {a.accountName} ({a.accountType})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={row.percentage}
                        onChange={(e) =>
                          setSrvSplitEntries((prev) =>
                            prev.map((x, i) => (i === idx ? { ...x, percentage: Number(e.target.value) || 0 } : x))
                          )
                        }
                        className="w-24 border border-slate-300 rounded-xl px-2.5 py-1.5 font-mono font-bold text-right"
                      />
                      <span className="text-slate-500 font-bold">%</span>
                      {srvSplitEntries.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setSrvSplitEntries((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setSrvSplitEntries((prev) => [...prev, { accountId: accounts[0]?.accountId || 1, percentage: 0 }])
                      }
                      className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add 3rd / Additional Account Share
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveServiceSplit}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-teal-700 text-white text-xs font-bold"
                    >
                      Save 100% Service Split
                    </button>
                  </div>
                </div>

                {/* Configured Service-Level Splits List */}
                {serviceSplits.length > 0 && (
                  <div className="border-t border-slate-200 pt-3">
                    <div className="text-[11px] font-bold text-slate-500 uppercase mb-2">
                      Active Service-Level Split Overrides ({serviceSplits.length} rows)
                    </div>
                    <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 text-xs">
                      {serviceSplits.map((sp) => (
                        <div key={sp.splitId} className="py-1.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <span className="font-bold text-slate-800">{sp.serviceName}</span>
                            <span className="text-[10px] text-slate-500 ml-1.5">
                              ({DC_LABELS[sp.dcId] || `DC ${sp.dcId}`} • {sp.departmentName}
                              {sp.staffName ? ` • Dr: ${sp.staffName}` : ''})
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-mono font-bold text-[11px] shrink-0">
                            {sp.accountName}: {sp.percentage}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right 5 Cols: Department Default Account Map + SuperPremium Accountwise Report Letterheads */}
              <div className="lg:col-span-5 space-y-4">
                {/* Department Default Accounts */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-teal-600" />
                    Department Default Financial Accounts
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Used when no granular service split exists (e.g., route CT & MRI Department to Imaging Trust Account).
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <select
                      value={deptAcctDc}
                      onChange={(e) => {
                        setDeptAcctDc(Number(e.target.value));
                        setDeptAcctDeptId(0);
                      }}
                      className="border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                    >
                      <option value={3}>3 - Lab / Imaging</option>
                      <option value={4}>4 - IPD Wards/Room</option>
                      <option value={2}>2 - OPD Procedures</option>
                      <option value={1}>1 - Consultation</option>
                    </select>
                    <select
                      value={deptAcctDeptId}
                      onChange={(e) => setDeptAcctDeptId(Number(e.target.value))}
                      className="border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                    >
                      <option value={0}>-- Department --</option>
                      {filteredDeptsForAcct.map((d) => (
                        <option key={d.departmentId} value={d.departmentId}>
                          {d.departmentName}
                        </option>
                      ))}
                    </select>
                    <select
                      value={deptAcctId}
                      onChange={(e) => setDeptAcctId(Number(e.target.value))}
                      className="border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                    >
                      {accounts.map((a) => (
                        <option key={a.accountId} value={a.accountId}>
                          {a.accountName}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!deptAcctDeptId) {
                          notify('err', 'Select a department first.');
                          return;
                        }
                        try {
                          await fintalApi.saveAccountDepartment(hospitalId, {
                            dcId: deptAcctDc,
                            departmentId: deptAcctDeptId,
                            accountId: deptAcctId,
                          });
                          notify('ok', 'Department default financial account updated.');
                          loadTabData();
                        } catch (e) {
                          handleApiError(e);
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
                    >
                      Map Account
                    </button>
                  </div>

                  <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 text-xs">
                    {accountDepts.map((ad) => (
                      <div key={`${ad.dcId}-${ad.departmentId}`} className="py-1.5 flex items-center justify-between">
                        <span>
                          <span className="text-[10px] font-bold text-slate-400 mr-1">[{ad.dcName}]</span>
                          <span className="font-semibold text-slate-800">{ad.departmentName}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-bold text-[11px]">
                          {ad.accountName}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Account-Wise Custom Report Letterheads (SUPER_PREMIUM) */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-indigo-600" />
                      Account-Wise Report Letterheads
                    </h3>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                      Super Premium
                    </span>
                  </div>
                  {!canAccountwiseReportHeaders ? (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-2">
                      <span>Custom per-account financial statement letterheads require Fintal Super Premium.</span>
                      <button
                        type="button"
                        onClick={() =>
                          onRequireUpgrade(
                            'Account-Wise Custom Financial Report Letterheads require Fintal Super Premium.',
                            'SUPER_PREMIUM'
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold shrink-0"
                      >
                        Upgrade
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      <select
                        value={hdrAcctId}
                        onChange={(e) => {
                          const id = Number(e.target.value);
                          setHdrAcctId(id);
                          const existing = reportHeaders.find((h) => h.accountId === id);
                          setHdrTitle(existing?.reportHeader || '');
                          setHdrAddr(existing?.addressLine || currentTenant?.addressLine || '');
                          setHdrCity(existing?.city || currentTenant?.city || '');
                          setHdrPhone(existing?.phone || currentTenant?.phone || '');
                          setHdrFooter(existing?.reportFooter || 'Verified by Accounts Desk');
                        }}
                        className="w-full border border-slate-300 rounded-xl px-2.5 py-2 bg-white font-semibold"
                      >
                        <option value={0}>0 - All Accounts (Consolidated Statement)</option>
                        {accounts.map((a) => (
                          <option key={a.accountId} value={a.accountId}>
                            #{a.accountId} - {a.accountName}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="Custom Report Header Title"
                        value={hdrTitle}
                        onChange={(e) => setHdrTitle(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-1.5"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Address Line"
                          value={hdrAddr}
                          onChange={(e) => setHdrAddr(e.target.value)}
                          className="border border-slate-300 rounded-xl px-2.5 py-1.5"
                        />
                        <input
                          type="text"
                          placeholder="City"
                          value={hdrCity}
                          onChange={(e) => setHdrCity(e.target.value)}
                          className="border border-slate-300 rounded-xl px-2.5 py-1.5"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Phone"
                          value={hdrPhone}
                          onChange={(e) => setHdrPhone(e.target.value)}
                          className="border border-slate-300 rounded-xl px-2.5 py-1.5"
                        />
                        <input
                          type="text"
                          placeholder="Footer Signatory Label"
                          value={hdrFooter}
                          onChange={(e) => setHdrFooter(e.target.value)}
                          className="border border-slate-300 rounded-xl px-2.5 py-1.5"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await fintalApi.saveAccountWiseReportHeader(hospitalId, {
                              accountId: hdrAcctId,
                              reportHeader: hdrTitle,
                              addressLine: hdrAddr,
                              city: hdrCity,
                              phone: hdrPhone,
                              reportFooter: hdrFooter,
                            });
                            notify('ok', 'Account-wise statement letterhead saved.');
                            loadTabData();
                          } catch (e) {
                            handleApiError(e);
                          }
                        }}
                        className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                      >
                        Save Account Statement Header
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}

      {/* =====================================================================
          SUB-TAB 2: HOSPITAL vs. DOCTOR ACCOUNT SHARE STATEMENT (PREMIUM+)
         ===================================================================== */}
      {tab === 'SHARE_STATEMENT' &&
        (!canSplit ? (
          renderLockedCard(
            'Hospital vs. Doctor Account Share & Payout Statement (Premium & Super Premium)',
            'PREMIUM',
            'Generate auditable Hospital Share vs. Consultant Doctor Payout statements across Consultation, OPD, Lab/Scan, and IPD categories with receipt-level split drilldown.'
          )
        ) : (
          <div className="space-y-4">
            {/* Filters & Export Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-end justify-between gap-3 print:hidden">
              <div className="flex flex-wrap items-end gap-2 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">From Date</label>
                  <input
                    type="date"
                    value={shareFrom}
                    onChange={(e) => setShareFrom(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">To Date</label>
                  <input
                    type="date"
                    value={shareTo}
                    onChange={(e) => setShareTo(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Account</label>
                  <select
                    value={shareAcctId}
                    onChange={(e) => setShareAcctId(Number(e.target.value))}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value={0}>All Accounts (Hospital + Doctors)</option>
                    {accounts.map((a) => (
                      <option key={a.accountId} value={a.accountId}>
                        {a.accountName} ({a.accountType})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Doctor</label>
                  <select
                    value={shareStaffId}
                    onChange={(e) => setShareStaffId(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value="">All Doctors</option>
                    {doctors.map((d) => (
                      <option key={d.staffId} value={d.staffId}>
                        {d.staffName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Category</label>
                  <select
                    value={shareDcId}
                    onChange={(e) => setShareDcId(Number(e.target.value))}
                    className="border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value={0}>All Categories</option>
                    <option value={1}>Consultation</option>
                    <option value={2}>OPD Procedures</option>
                    <option value={3}>Investigation / Lab</option>
                    <option value={4}>IPD Final / Adm</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportShareCsv}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> CSV Export
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" /> Print A4 Statement
                </button>
              </div>
            </div>

            {shareReport && (
              <>
                {/* Custom Account Letterhead Preview */}
                {shareReport.customReportHeader && (
                  <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-widest text-teal-300">
                        Account Statement Header
                      </div>
                      <div className="text-base font-black">{shareReport.customReportHeader.reportHeader}</div>
                      <div className="text-xs text-slate-300">
                        {shareReport.customReportHeader.addressLine}
                        {shareReport.customReportHeader.city ? `, ${shareReport.customReportHeader.city}` : ''}
                        {shareReport.customReportHeader.phone ? ` • Ph: ${shareReport.customReportHeader.phone}` : ''}
                      </div>
                    </div>
                    <div className="text-right text-xs text-teal-200 font-mono">
                      Period: {shareFrom} to {shareTo}
                    </div>
                  </div>
                )}

                {/* 4 KPI Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
                    <div className="text-[11px] font-bold uppercase text-slate-500">Total Revenue Billed (Split)</div>
                    <div className="text-2xl font-black font-mono text-slate-900 mt-1">
                      {formatINR(shareReport.totalRevenueBilled)}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {shareReport.accountSummaries.length} active account(s)
                    </div>
                  </div>
                  <div className="bg-teal-50/70 rounded-2xl border border-teal-200 p-4 shadow-xs">
                    <div className="text-[11px] font-bold uppercase text-teal-700">Hospital Account Share</div>
                    <div className="text-2xl font-black font-mono text-teal-900 mt-1">
                      {formatINR(shareReport.totalHospitalAccountShare)}
                    </div>
                    <div className="text-[11px] text-teal-700 mt-1">
                      {shareReport.totalRevenueBilled > 0
                        ? `${Math.round((shareReport.totalHospitalAccountShare / shareReport.totalRevenueBilled) * 100)}% of total`
                        : '0%'}
                    </div>
                  </div>
                  <div className="bg-indigo-50/70 rounded-2xl border border-indigo-200 p-4 shadow-xs">
                    <div className="text-[11px] font-bold uppercase text-indigo-700">Doctor Accounts Share</div>
                    <div className="text-2xl font-black font-mono text-indigo-900 mt-1">
                      {formatINR(shareReport.totalDoctorAccountsShare)}
                    </div>
                    <div className="text-[11px] text-indigo-700 mt-1">
                      {shareReport.totalRevenueBilled > 0
                        ? `${Math.round((shareReport.totalDoctorAccountsShare / shareReport.totalRevenueBilled) * 100)}% payable to consultants`
                        : '0%'}
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
                    <div className="text-[11px] font-bold uppercase text-slate-500">Other Accounts & Less Expenses</div>
                    <div className="text-2xl font-black font-mono text-emerald-800 mt-1">
                      {formatINR(shareReport.totalRevenueBilled - shareReport.totalExpenditures)}
                    </div>
                    <div className="text-[11px] text-rose-600 mt-1">
                      Expenses Deducted: -{formatINR(shareReport.totalExpenditures)}
                    </div>
                  </div>
                </div>

                {/* Consolidated Account Breakdown Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Hospital Account vs. Doctor Accounts Payout Summary
                    </h3>
                    <span className="text-xs text-slate-500">Exact paisa-reconciled splits from rt_account_billing_details</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2.5 text-left">Account Name</th>
                          <th className="px-3 py-2.5 text-center">Type</th>
                          <th className="px-3 py-2.5 text-center">Bills</th>
                          <th className="px-3 py-2.5 text-right">Consultation</th>
                          <th className="px-3 py-2.5 text-right">OPD Proc</th>
                          <th className="px-3 py-2.5 text-right">Lab / Scan</th>
                          <th className="px-3 py-2.5 text-right">IPD</th>
                          <th className="px-3 py-2.5 text-right">Gross Share</th>
                          <th className="px-3 py-2.5 text-right">Expenses</th>
                          <th className="px-3 py-2.5 text-right">Net Payable</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {shareReport.accountSummaries.map((row) => (
                          <tr key={row.accountId} className="hover:bg-slate-50">
                            <td className="px-3 py-2.5">
                              <div className="font-bold text-slate-900">{row.accountName}</div>
                              <div className="text-[10px] font-mono text-slate-400">{row.accountNumber}</div>
                            </td>
                            <td className="px-3 py-2.5 text-center">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  row.accountType === 'DOCTOR'
                                    ? 'bg-indigo-100 text-indigo-800'
                                    : row.accountType === 'HOSPITAL'
                                    ? 'bg-teal-100 text-teal-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {row.accountType}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono">{row.receiptCount}</td>
                            <td className="px-3 py-2.5 text-right font-mono">{formatINR(row.consultationShare)}</td>
                            <td className="px-3 py-2.5 text-right font-mono">{formatINR(row.opdProcedureShare)}</td>
                            <td className="px-3 py-2.5 text-right font-mono">{formatINR(row.investigationShare)}</td>
                            <td className="px-3 py-2.5 text-right font-mono">{formatINR(row.ipdShare)}</td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">
                              {formatINR(row.grossEarnedShare)}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-rose-600">
                              {row.expenditureDeducted > 0 ? `-${formatINR(row.expenditureDeducted)}` : '₹0.00'}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-black text-emerald-800">
                              {formatINR(row.netPayableShare)}
                            </td>
                          </tr>
                        ))}
                        {shareReport.accountSummaries.length === 0 && (
                          <tr>
                            <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                              No billed revenue splits found in this date range. Generate a consultation or lab bill to see live Hospital vs. Doctor splits!
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Receipt-Level Split Drilldown */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                  <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Itemized Receipt Split Ledger ({shareReport.splitDetails.length} entries)
                    </h3>
                  </div>
                  <div className="overflow-x-auto max-h-[380px]">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200 sticky top-0">
                        <tr>
                          <th className="px-3 py-2 text-left">Receipt & Date</th>
                          <th className="px-3 py-2 text-left">Patient</th>
                          <th className="px-3 py-2 text-left">Service / Doctor</th>
                          <th className="px-3 py-2 text-left">Credited Account</th>
                          <th className="px-3 py-2 text-right">Gross Line</th>
                          <th className="px-3 py-2 text-center">Split %</th>
                          <th className="px-3 py-2 text-right">Net Share</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {shareReport.splitDetails.map((d, i) => (
                          <tr key={`${d.intRecptNo}-${d.accountId}-${i}`} className="hover:bg-slate-50">
                            <td className="px-3 py-2">
                              <div className="font-mono font-bold text-teal-800">{d.formattedReceiptNo}</div>
                              <div className="text-[10px] text-slate-400">
                                {new Date(d.billingDate).toLocaleDateString('en-IN')}
                              </div>
                            </td>
                            <td className="px-3 py-2">
                              <div className="font-semibold text-slate-800">{d.patientName}</div>
                              <div className="text-[10px] font-mono text-slate-400">{d.hospitalPID}</div>
                            </td>
                            <td className="px-3 py-2">
                              <div className="font-semibold text-slate-800">{d.serviceName}</div>
                              <div className="text-[10px] text-slate-500">
                                {d.categoryName} • {d.staffName}
                              </div>
                            </td>
                            <td className="px-3 py-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  d.accountType === 'DOCTOR'
                                    ? 'bg-indigo-50 text-indigo-800'
                                    : 'bg-teal-50 text-teal-800'
                                }`}
                              >
                                {d.accountName}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-slate-600">{formatINR(d.grossAmount)}</td>
                            <td className="px-3 py-2 text-center font-mono font-bold text-slate-700">{d.percentage}%</td>
                            <td
                              className={`px-3 py-2 text-right font-mono font-black ${
                                d.netSplitAmount < 0 ? 'text-rose-600' : 'text-emerald-800'
                              }`}
                            >
                              {formatINR(d.netSplitAmount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        ))}

      {/* =====================================================================
          SUB-TAB 3: RECEIPT REGISTERS & PER-REGISTER LETTERHEADS
         ===================================================================== */}
      {tab === 'RECEIPT_REGISTERS' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Receipt Registers Master */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-teal-600" />
                  Hospital Receipt Registers (Independent Receipt Number Sequences)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Separate receipt books for Consultation, Lab, Ultrasound/Scan, CT/MRI, OPD Procedures, IPD & Advances. Mixing two registers on one bill is automatically blocked.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                <input
                  type="text"
                  placeholder="Register Name (e.g. Echo Center Book)"
                  value={newRegName}
                  onChange={(e) => setNewRegName(e.target.value)}
                  className="sm:col-span-5 border border-slate-300 rounded-xl px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Prefix (e.g. SAN-ECHO)"
                  value={newRegPrefix}
                  onChange={(e) => setNewRegPrefix(e.target.value)}
                  className="sm:col-span-3 border border-slate-300 rounded-xl px-3 py-2 font-mono uppercase"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="Start #"
                  value={newRegStart}
                  onChange={(e) => setNewRegStart(Number(e.target.value) || 1)}
                  className="sm:col-span-2 border border-slate-300 rounded-xl px-2.5 py-2 font-mono"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!newRegName.trim()) return;
                    try {
                      await fintalApi.saveReceiptRegister(hospitalId, {
                        name: newRegName.trim(),
                        prefixCode: newRegPrefix.trim() || 'REG',
                        startingNumber: newRegStart,
                        description: newRegDesc.trim() || undefined,
                      });
                      setNewRegName('');
                      setNewRegPrefix('');
                      setNewRegDesc('');
                      notify('ok', 'Receipt Register created.');
                      loadTabData();
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
                >
                  + Add Book
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2 text-left">RR #</th>
                      <th className="px-3 py-2 text-left">Register Name & Letterhead</th>
                      <th className="px-3 py-2 text-center">Prefix</th>
                      <th className="px-3 py-2 text-center">Last Issued #</th>
                      <th className="px-3 py-2 text-center">Depts</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {receiptRegs.map((r) => (
                      <tr
                        key={r.rrId}
                        onClick={() => {
                          setTitleRrId(r.rrId);
                          setTitleHeader(r.title?.headerTitle || currentTenant?.hospitalDisplayName || '');
                          setTitleSub(r.title?.subTitle || '');
                          setTitleAddr(r.title?.addressLine || currentTenant?.addressLine || '');
                          setTitleCity(r.title?.city || currentTenant?.city || '');
                          setTitlePin(r.title?.pinCode || currentTenant?.pinCode || '');
                          setTitlePhone(r.title?.phone || currentTenant?.phone || '');
                          setTitleFooter(r.title?.footerText || 'Authorized Signatory');
                        }}
                        className={`cursor-pointer ${titleRrId === r.rrId ? 'bg-teal-50/70' : 'hover:bg-slate-50'}`}
                      >
                        <td className="px-3 py-2 font-mono font-bold text-slate-500">#{r.rrId}</td>
                        <td className="px-3 py-2">
                          <div className="font-bold text-slate-900">{r.name}</div>
                          {r.title?.headerTitle && (
                            <div className="text-[10px] text-teal-700 font-semibold">
                              Letterhead: {r.title.headerTitle}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className="px-2 py-0.5 rounded bg-slate-100 font-mono font-bold text-[11px]">
                            {r.prefixCode}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-center font-mono font-bold text-indigo-700">
                          {r.lastReceiptNumber}
                        </td>
                        <td className="px-3 py-2 text-center font-mono">{r.mappedDeptCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Per-Register Receipt Title Editor (PREMIUM+) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-teal-600" />
                  Per-Register Custom Receipt Letterhead
                </h3>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                  Premium+
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Print distinct headers per unit (e.g. &ldquo;SANJEEVINI DIAGNOSTIC LABORATORY&rdquo; on Lab receipts, &ldquo;SANJEEVINI SCAN CENTER&rdquo; on USG receipts).
              </p>

              {!canPerRegisterTitles ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
                  <p className="font-bold">Custom Per-Register Letterheads require Fintal Premium or Super Premium.</p>
                  <button
                    type="button"
                    onClick={() =>
                      onRequireUpgrade(
                        'Per-Register Custom Receipt Letterheads require Fintal Premium or Super Premium.',
                        'PREMIUM'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold"
                  >
                    Upgrade to Premium
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 text-xs">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">Receipt Register</label>
                    <select
                      value={titleRrId}
                      onChange={(e) => {
                        const id = Number(e.target.value);
                        setTitleRrId(id);
                        const found = receiptRegs.find((r) => r.rrId === id);
                        if (found) {
                          setTitleHeader(found.title?.headerTitle || currentTenant?.hospitalDisplayName || '');
                          setTitleSub(found.title?.subTitle || '');
                          setTitleAddr(found.title?.addressLine || currentTenant?.addressLine || '');
                          setTitleCity(found.title?.city || currentTenant?.city || '');
                          setTitlePin(found.title?.pinCode || currentTenant?.pinCode || '');
                          setTitlePhone(found.title?.phone || currentTenant?.phone || '');
                          setTitleFooter(found.title?.footerText || 'Authorized Signatory');
                        }
                      }}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white font-bold"
                    >
                      {receiptRegs.map((r) => (
                        <option key={r.rrId} value={r.rrId}>
                          #{r.rrId} {r.name} ({r.prefixCode})
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Printed Header Title (e.g. SANJEEVINI DIAGNOSTIC LABORATORY)"
                    value={titleHeader}
                    onChange={(e) => setTitleHeader(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-bold"
                  />
                  <input
                    type="text"
                    placeholder="Subtitle / Accreditation Line"
                    value={titleSub}
                    onChange={(e) => setTitleSub(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-1.5"
                  />
                  <input
                    type="text"
                    placeholder="Address Line"
                    value={titleAddr}
                    onChange={(e) => setTitleAddr(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-1.5"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="City"
                      value={titleCity}
                      onChange={(e) => setTitleCity(e.target.value)}
                      className="border border-slate-300 rounded-xl px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      placeholder="PIN"
                      value={titlePin}
                      onChange={(e) => setTitlePin(e.target.value)}
                      className="border border-slate-300 rounded-xl px-2.5 py-1.5"
                    />
                    <input
                      type="text"
                      placeholder="Phone"
                      value={titlePhone}
                      onChange={(e) => setTitlePhone(e.target.value)}
                      className="border border-slate-300 rounded-xl px-2.5 py-1.5"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Footer Signatory Label"
                    value={titleFooter}
                    onChange={(e) => setTitleFooter(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await fintalApi.saveReceiptTitle(hospitalId, {
                          rrId: titleRrId,
                          headerTitle: titleHeader,
                          subTitle: titleSub,
                          addressLine: titleAddr,
                          city: titleCity,
                          pinCode: titlePin,
                          phone: titlePhone,
                          footerText: titleFooter,
                        });
                        notify('ok', 'Per-register receipt letterhead saved.');
                        loadTabData();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
                  >
                    Save Register Letterhead
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Register <-> Department / Staff Routing Matrix */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Department / Doctor → Receipt Register Routing Map
                </h3>
                <p className="text-[11px] text-slate-500">
                  Every billing department routes to exactly ONE Receipt Register. OPD Procedures (DC=2) also allow doctor-specific register routing.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
              <select
                value={mapDcId}
                onChange={(e) => {
                  const dc = Number(e.target.value);
                  setMapDcId(dc);
                  setMapDeptId(0);
                  if (dc !== 2) setMapStaffId('%');
                }}
                className="sm:col-span-2 border border-slate-300 rounded-xl px-2.5 py-2 bg-white font-semibold"
              >
                <option value={1}>1 - Consultation</option>
                <option value={2}>2 - OPD Proc</option>
                <option value={3}>3 - Lab / Scan</option>
                <option value={4}>4 - IPD</option>
                <option value={5}>5 - Advance</option>
              </select>
              <select
                value={mapDeptId}
                onChange={(e) => setMapDeptId(Number(e.target.value))}
                className="sm:col-span-3 border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
              >
                <option value={0}>-- Select Department --</option>
                {filteredDeptsForMap.map((d) => (
                  <option key={d.departmentId} value={d.departmentId}>
                    {d.departmentName}
                  </option>
                ))}
              </select>
              <select
                value={mapStaffId}
                disabled={mapDcId !== 2}
                onChange={(e) => setMapStaffId(e.target.value)}
                className="sm:col-span-2 border border-slate-300 rounded-xl px-2.5 py-2 bg-white disabled:bg-slate-100"
              >
                <option value="%">All Staff (%)</option>
                {mapDcId === 2 &&
                  doctors.map((d) => (
                    <option key={d.staffId} value={d.staffId}>
                      {d.staffName}
                    </option>
                  ))}
              </select>
              <select
                value={mapRrId}
                onChange={(e) => setMapRrId(Number(e.target.value))}
                className="sm:col-span-3 border border-slate-300 rounded-xl px-2.5 py-2 bg-white font-semibold"
              >
                {receiptRegs.map((r) => (
                  <option key={r.rrId} value={r.rrId}>
                    {r.name} ({r.prefixCode})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={async () => {
                  if (!mapDeptId) {
                    notify('err', 'Select a department to map.');
                    return;
                  }
                  try {
                    await fintalApi.saveRegisterDepartment(hospitalId, {
                      dcId: mapDcId,
                      departmentId: mapDeptId,
                      staffId: mapDcId === 2 ? mapStaffId : '%',
                      rrId: mapRrId,
                    });
                    notify('ok', 'Department routed to Receipt Register.');
                    loadTabData();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-teal-700 text-white font-bold"
              >
                Map Dept
              </button>
            </div>

            <div className="overflow-x-auto max-h-60">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left">Category</th>
                    <th className="px-3 py-2 text-left">Department</th>
                    <th className="px-3 py-2 text-left">Doctor / Scope</th>
                    <th className="px-3 py-2 text-left">Mapped Receipt Register</th>
                    <th className="px-3 py-2 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {regDepts.map((m) => (
                    <tr key={`${m.dcId}-${m.departmentId}-${m.staffId}`} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-semibold text-slate-600">{m.dcName}</td>
                      <td className="px-3 py-2 font-bold text-slate-900">{m.departmentName}</td>
                      <td className="px-3 py-2 text-slate-600">{m.staffName}</td>
                      <td className="px-3 py-2">
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-bold text-[11px]">
                          {m.registerName} ({m.prefixCode})
                        </span>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await fintalApi.deleteRegisterDepartment(hospitalId, m.dcId, m.departmentId, m.staffId);
                              notify('ok', 'Mapping removed.');
                              loadTabData();
                            } catch (e) {
                              handleApiError(e);
                            }
                          }}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 4: OPD REGISTERS, CANCELLABLE POLICY, FIN YEAR & MINOR MASTERS
         ===================================================================== */}
      {tab === 'OPD_AND_MINOR' && (
        <div className="space-y-4">
          {/* Row 1: OPD Registers + Cancellable Receipt Policy */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* OPD Case Registers */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Hash className="w-4 h-4 text-indigo-600" />
                OPD Case Number Registers & Follow-Up Reuse
              </h3>
              <p className="text-[11px] text-slate-500">
                Assigns sequential OPD Case Numbers (e.g., OPD-0001) on First Consultations with automatic Yearly/Monthly reset, and reuses the same Case Number on eligible Follow-Up visits.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                <input
                  type="text"
                  placeholder="OPD Register Name"
                  value={newOpdName}
                  onChange={(e) => setNewOpdName(e.target.value)}
                  className="sm:col-span-5 border border-slate-300 rounded-xl px-3 py-1.5"
                />
                <input
                  type="text"
                  placeholder="Prefix"
                  value={newOpdPrefix}
                  onChange={(e) => setNewOpdPrefix(e.target.value)}
                  className="sm:col-span-2 border border-slate-300 rounded-xl px-2.5 py-1.5 font-mono uppercase"
                />
                <select
                  value={newOpdReset}
                  onChange={(e) => setNewOpdReset(e.target.value as 'YEARLY' | 'MONTHLY' | 'NEVER')}
                  className="sm:col-span-3 border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white"
                >
                  <option value="YEARLY">Reset Yearly</option>
                  <option value="MONTHLY">Reset Monthly</option>
                  <option value="NEVER">Never Reset</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    if (!newOpdName.trim()) return;
                    try {
                      await fintalApi.saveOpdRegister(hospitalId, {
                        name: newOpdName.trim(),
                        prefixCode: newOpdPrefix.trim() || 'OPD',
                        resetPolicy: newOpdReset,
                      });
                      setNewOpdName('');
                      notify('ok', 'OPD Register saved.');
                      loadTabData();
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  className="sm:col-span-2 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                >
                  + Add
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {opdRegs.map((r) => (
                  <div key={r.prId} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{r.name}</div>
                      <div className="text-[10px] text-slate-500">
                        Prefix: <strong className="font-mono">{r.prefixCode}</strong> • Reset: <strong>{r.resetPolicy}</strong> • {r.mappedDeptCount} depts
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400">Last Case #</div>
                      <div className="font-mono font-black text-indigo-700 text-sm">{r.lastCaseNumber}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Map Consultation Department -> OPD Register */}
              <div className="pt-2 border-t border-slate-200 flex flex-wrap gap-2 text-xs">
                <select
                  value={mapOpdDeptId}
                  onChange={(e) => setMapOpdDeptId(Number(e.target.value))}
                  className="flex-1 border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white"
                >
                  <option value={0}>-- Map Consultation Dept to OPD Register --</option>
                  {consDepts.map((d) => (
                    <option key={d.departmentId} value={d.departmentId}>
                      {d.departmentName}
                    </option>
                  ))}
                </select>
                <select
                  value={mapOpdPrId}
                  onChange={(e) => setMapOpdPrId(Number(e.target.value))}
                  className="border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white"
                >
                  {opdRegs.map((r) => (
                    <option key={r.prId} value={r.prId}>
                      {r.name} ({r.prefixCode})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    if (!mapOpdDeptId) return;
                    try {
                      await fintalApi.saveOpdRegisterDepartment(hospitalId, { dcId: 1, departmentId: mapOpdDeptId, prId: mapOpdPrId });
                      notify('ok', 'Consultation department mapped to OPD register.');
                      loadTabData();
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white font-bold"
                >
                  Map Dept
                </button>
              </div>
              {opdRegDepts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {opdRegDepts.slice(0, 12).map((m) => (
                    <span key={m.departmentId} className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 text-[10px] font-semibold">
                      {m.departmentName} → {m.prefixCode}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Cancellable Receipt Category Policy (rt_cancellable_receipt) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  Cancellable Receipt Category Policy
                </h3>
                {!canCancelPolicy && <Lock className="w-3.5 h-3.5 text-amber-500" />}
              </div>
              <p className="text-[11px] text-slate-500">
                Mirrors legacy Cancellable Receipt Entry: control which receipt categories may be cancelled before Account Closure. IPD & Advance receipts are protected by default.
              </p>

              <div className="space-y-2">
                {cancelPolicies.map((pol) => (
                  <div
                    key={pol.dcId}
                    className="flex items-center justify-between px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        DC #{pol.dcId}: {pol.dcName}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {pol.isCancellable ? 'Cashier/Supervisor can cancel before closure' : 'Protected — Cancellation Blocked'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await fintalApi.saveCancellableReceiptPolicy(hospitalId, {
                            dcId: pol.dcId,
                            isCancellable: !pol.isCancellable,
                            updatedBy: cashierName,
                          });
                          notify('ok', `${pol.dcName} cancellation ${!pol.isCancellable ? 'ENABLED' : 'LOCKED'}.`);
                          loadTabData();
                        } catch (e) {
                          handleApiError(e);
                        }
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                        pol.isCancellable
                          ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                          : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                      }`}
                    >
                      {pol.isCancellable ? 'Allowed' : 'Locked'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Financial Year, Per-Module Auto-Print & Safe Annual IPD Reset */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-teal-600" />
                Financial Year Period & Per-Module Auto-Print Settings
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Financial Year Start</label>
                  <input
                    type="date"
                    value={finStart}
                    onChange={(e) => setFinStart(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Financial Year End</label>
                  <input
                    type="date"
                    value={finEnd}
                    onChange={(e) => setFinEnd(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                {[
                  { label: 'Consultation Auto-Print', val: apCons, set: setApCons },
                  { label: 'OPD Proc Auto-Print', val: apOpd, set: setApOpd },
                  { label: 'Lab / Scan Auto-Print', val: apInv, set: setApInv },
                  { label: 'IPD Bill Auto-Print', val: apIpd, set: setApIpd },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer"
                  >
                    <input type="checkbox" checked={item.val} onChange={(e) => item.set(e.target.checked)} />
                    <span className="font-semibold text-slate-700 text-[11px]">{item.label}</span>
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await fintalApi.saveFinancialYearSettings(hospitalId, {
                      finStartDate: finStart,
                      finEndDate: finEnd,
                      autoPrintCons: apCons,
                      autoPrintOpd: apOpd,
                      autoPrintInv: apInv,
                      autoPrintIpd: apIpd,
                    });
                    notify('ok', 'Financial Year & Per-Module Auto-Print preferences saved.');
                    onDataChanged();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
              >
                Save Financial Year & Print Preferences
              </button>
            </div>

            {/* Safe Annual IPD Patient No Reset */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-rose-200 shadow-xs p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-rose-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-rose-600" />
                  Annual Building IPD Patient No Reset
                </h3>
                {!canFinYearIpdReset && <Lock className="w-3.5 h-3.5 text-amber-500" />}
              </div>
              <p className="text-[11px] text-slate-600">
                Resets only per-building display numbers (<code className="font-mono">ScopeId &gt; 0</code>) to 0 at Financial Year start. Global <code className="font-mono">IPD_Registration_No</code> (<code className="font-mono">ScopeId = 0</code>) is permanently preserved so foreign keys never collide!
              </p>
              <div className="flex gap-2 text-xs">
                <input
                  type="text"
                  placeholder="Type RESET IPD to confirm"
                  value={resetConfirmText}
                  onChange={(e) => setResetConfirmText(e.target.value)}
                  className="flex-1 border border-rose-300 rounded-xl px-3 py-2 font-mono"
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fintalApi.resetIpdPatientNo(hospitalId, {
                        confirmationText: resetConfirmText,
                        resetBy: cashierName,
                      });
                      setResetConfirmText('');
                      notify('ok', res.message);
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold"
                >
                  Reset Annual IPD #
                </button>
              </div>
            </div>
          </div>

          {/* Row 3: Minor Clinical & HR Masters */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-slate-900">
                Minor Hospital Masters & Clinical Registers (Legacy Complete)
              </h3>
              <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl text-xs">
                {[
                  { id: 'JOB' as const, label: `Staff Job Categories (${jobCats.length})` },
                  { id: 'QUAL' as const, label: `Qualifications (${quals.length})` },
                  { id: 'OCC' as const, label: `Patient Occupations (${occs.length})` },
                  { id: 'BAL' as const, label: `Patient Balances (${balances.length})` },
                  { id: 'VISIT' as const, label: `IPD Doctor Visits (${staffVisits.length})` },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMinorSection(m.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition ${
                      minorSection === m.id ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {minorSection === 'JOB' && (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Job Category Name (e.g. Visiting Surgeon)"
                    value={minorName}
                    onChange={(e) => setMinorName(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    placeholder="Description"
                    value={minorDesc}
                    onChange={(e) => setMinorDesc(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!minorName.trim()) return;
                      try {
                        await fintalApi.saveJobCategory(hospitalId, { categoryName: minorName, categoryDescription: minorDesc });
                        setMinorName('');
                        setMinorDesc('');
                        notify('ok', 'Staff Job Category added.');
                        loadTabData();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold"
                  >
                    + Add Category
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {jobCats.map((j) => (
                    <span key={j.categoryId} className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 font-semibold">
                      #{j.categoryId} {j.categoryName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {minorSection === 'QUAL' && (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Qualification (e.g. MBBS, MS, MCh Neuro)"
                    value={minorName}
                    onChange={(e) => setMinorName(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2"
                  />
                  <input
                    type="text"
                    placeholder="Description"
                    value={minorDesc}
                    onChange={(e) => setMinorDesc(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!minorName.trim()) return;
                      try {
                        await fintalApi.saveStaffQualification(hospitalId, { staffQualName: minorName, staffQualDescription: minorDesc });
                        setMinorName('');
                        setMinorDesc('');
                        notify('ok', 'Staff Qualification added.');
                        loadTabData();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold"
                  >
                    + Add Qualification
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {quals.map((q) => (
                    <span key={q.staffQualId} className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 font-semibold text-indigo-900">
                      {q.staffQualName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {minorSection === 'OCC' && (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Patient Occupation (e.g. Teacher / Professor)"
                    value={minorName}
                    onChange={(e) => setMinorName(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!minorName.trim()) return;
                      try {
                        await fintalApi.savePatientOccupation(hospitalId, { occupationName: minorName });
                        setMinorName('');
                        notify('ok', 'Patient Occupation added.');
                        loadTabData();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold"
                  >
                    + Add Occupation
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {occs.map((o) => (
                    <span key={o.occupationId} className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 font-semibold text-emerald-900">
                      {o.occupationName}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {minorSection === 'BAL' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Patient Hospital PID (e.g. 1112-1)"
                    value={balPid}
                    onChange={(e) => setBalPid(e.target.value)}
                    className="sm:col-span-3 border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Balance Amount ₹"
                    value={balAmt}
                    onChange={(e) => setBalAmt(Number(e.target.value) || 0)}
                    className="sm:col-span-2 border border-slate-300 rounded-xl px-3 py-2 font-mono font-bold"
                  />
                  <input
                    type="text"
                    placeholder="Reason / Notes (auto-added at IPD discharge)"
                    value={balNotes}
                    onChange={(e) => setBalNotes(e.target.value)}
                    className="sm:col-span-5 border border-slate-300 rounded-xl px-3 py-2"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await fintalApi.savePatientBalance(hospitalId, {
                          hospitalPID: balPid,
                          amount: balAmt,
                          notes: balNotes,
                          createdBy: cashierName,
                        });
                        setBalPid('');
                        setBalNotes('');
                        notify('ok', 'Manual patient balance posted.');
                        loadTabData();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="sm:col-span-2 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
                  >
                    + Post Balance
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {balances.map((b) => (
                    <div key={b.balanceId} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900">{b.patientName}</span>
                        <span className="font-mono text-slate-400 ml-2">{b.hospitalPID}</span>
                        {b.notes && <span className="text-slate-500 ml-2">• {b.notes}</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-rose-700">{formatINR(b.amount)}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            b.status === 'p' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {b.status === 'p' ? 'Settled' : 'Pending'}
                        </span>
                      </div>
                    </div>
                  ))}
                  {balances.length === 0 && <div className="text-slate-400 py-4 text-center">No manual patient balances recorded.</div>}
                </div>
              </div>
            )}

            {minorSection === 'VISIT' && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <select
                    value={visitIpdNo}
                    onChange={(e) => setVisitIpdNo(Number(e.target.value))}
                    className="sm:col-span-4 border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                  >
                    <option value={0}>-- Active IPD Admission --</option>
                    {activeIpdList.map((a) => (
                      <option key={a.ipdRegistrationNo} value={a.ipdRegistrationNo}>
                        IPD #{a.ipdRegistrationNo} - {a.patientName} (Bed {a.roomNo})
                      </option>
                    ))}
                  </select>
                  <select
                    value={visitStaffId}
                    onChange={(e) => setVisitStaffId(e.target.value)}
                    className="sm:col-span-3 border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                  >
                    {doctors.map((d) => (
                      <option key={d.staffId} value={d.staffId}>
                        {d.staffName}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={visitAmt}
                    onChange={(e) => setVisitAmt(Number(e.target.value) || 0)}
                    className="sm:col-span-2 border border-slate-300 rounded-xl px-2.5 py-2 font-mono font-bold"
                  />
                  <input
                    type="text"
                    placeholder="Clinical Round Note"
                    value={visitNotes}
                    onChange={(e) => setVisitNotes(e.target.value)}
                    className="sm:col-span-2 border border-slate-300 rounded-xl px-2.5 py-2"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!visitIpdNo) {
                        notify('err', 'Select an active IPD patient first.');
                        return;
                      }
                      try {
                        await fintalApi.saveStaffVisit(hospitalId, {
                          ipdRegistrationNo: visitIpdNo,
                          staffId: visitStaffId,
                          visitAmount: visitAmt,
                          notes: visitNotes || 'Consultant IPD Ward Round',
                          createdBy: cashierName,
                        });
                        setVisitNotes('');
                        notify('ok', 'IPD Consultant Visit logged.');
                        loadTabData();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="sm:col-span-1 px-2 py-2 rounded-xl bg-teal-600 text-white font-bold"
                  >
                    + Log
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {staffVisits.map((v) => (
                    <div key={v.visitId} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900">IPD #{v.ipdRegistrationNo} ({v.patientName})</span>
                        <span className="text-indigo-700 font-semibold ml-2">Dr. {v.staffName}</span>
                        {v.notes && <span className="text-slate-500 ml-2">• {v.notes}</span>}
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-teal-800">{formatINR(v.visitAmount)}</span>
                        <span className="text-[10px] text-slate-400 ml-2">
                          {new Date(v.visitDate).toLocaleDateString('en-IN')} {v.visitTime}
                        </span>
                      </div>
                    </div>
                  ))}
                  {staffVisits.length === 0 && <div className="text-slate-400 py-4 text-center">No IPD Doctor visits logged yet.</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
