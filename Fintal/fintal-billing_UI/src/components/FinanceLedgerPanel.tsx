'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Wallet,
  Landmark,
  ReceiptIndianRupee,
  BookOpenCheck,
  Lock,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  ShieldAlert,
  ArrowDownCircle,
  ArrowUpCircle,
  Trash2,
  Printer,
} from 'lucide-react';
import {
  fintalApi,
  FintalApiError,
  TenantLicenseDto,
  PendingDueBillDto,
  ChequeDetailDto,
  BankDto,
  ExpenditureMastersDto,
  ExpenditureVoucherDto,
  FinancialAccountDto,
  ServiceAccountSplitDto,
  GeneralLedgerResponseDto,
  AccountClosureOverviewDto,
  ServiceCatalogDto,
  UserAccountDto,
} from '@/data/fintalApi';
import { formatINR } from '@/data/indianUtils';
import { FUNC, hasAnyFunc } from '@/data/rbacUtils';

interface FinanceLedgerPanelProps {
  hospitalId: number;
  license: TenantLicenseDto | null;
  activeUser: UserAccountDto | null;
  cashierName: string;
  initialSubTab?: FinanceTab;
  initialDuePidFilter?: string;
  onRequireUpgrade: (reason: string, requiredTier: string) => void;
  onDataChanged: () => void;
}

export type FinanceTab = 'DUES' | 'CHEQUES' | 'EXPENDITURE' | 'ACCOUNTS_LEDGER';

export default function FinanceLedgerPanel({
  hospitalId,
  license,
  activeUser,
  cashierName,
  initialSubTab = 'DUES',
  initialDuePidFilter = '',
  onRequireUpgrade,
  onDataChanged,
}: FinanceLedgerPanelProps) {
  const [tab, setTab] = useState<FinanceTab>(initialSubTab);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Dues state
  const [dues, setDues] = useState<PendingDueBillDto[]>([]);
  const [dueSearch, setDueSearch] = useState(initialDuePidFilter);
  const [selectedDueIds, setSelectedDueIds] = useState<number[]>([]);
  const [duePayAmount, setDuePayAmount] = useState<number>(0);
  const [duePayMode, setDuePayMode] = useState<'CASH' | 'UPI' | 'CARD' | 'CHEQUE' | 'DD'>('CASH');
  const [dueRef, setDueRef] = useState('');
  const [dueBankId, setDueBankId] = useState<number>(1);
  const [dueNarration, setDueNarration] = useState('');

  // Cheques & Banks state
  const [banks, setBanks] = useState<BankDto[]>([]);
  const [cheques, setCheques] = useState<ChequeDetailDto[]>([]);
  const [chequeStatusFilter, setChequeStatusFilter] = useState<'p' | 'e' | 'all'>('p');
  const [selectedCheques, setSelectedCheques] = useState<number[]>([]);
  const [encashDate, setEncashDate] = useState(new Date().toISOString().slice(0, 10));
  const [newBankName, setNewBankName] = useState('');
  const [newBankBranch, setNewBankBranch] = useState('');

  // Expenditure state
  const [expMasters, setExpMasters] = useState<ExpenditureMastersDto | null>(null);
  const [vouchers, setVouchers] = useState<ExpenditureVoucherDto[]>([]);
  const [expAccountId, setExpAccountId] = useState(1);
  const [expAgencyId, setExpAgencyId] = useState(1);
  const [expPayMode, setExpPayMode] = useState('CASH');
  const [expRef, setExpRef] = useState('');
  const [expNotes, setExpNotes] = useState('');
  const [expHeadId, setExpHeadId] = useState(1);
  const [expQty, setExpQty] = useState(1);
  const [expUnitAmt, setExpUnitAmt] = useState(500);
  const [expLines, setExpLines] = useState<{ groupId: number; expServiceId: number; serviceName: string; quantity: number; unitAmount: number }[]>([]);
  const [newAgencyName, setNewAgencyName] = useState('');

  // Accounts, Splits, Ledger & Closure state
  const [accounts, setAccounts] = useState<FinancialAccountDto[]>([]);
  const [splits, setSplits] = useState<ServiceAccountSplitDto[]>([]);
  const [services, setServices] = useState<ServiceCatalogDto[]>([]);
  const [ledger, setLedger] = useState<GeneralLedgerResponseDto | null>(null);
  const [closures, setClosures] = useState<AccountClosureOverviewDto | null>(null);
  const [ledgerAccountId, setLedgerAccountId] = useState<number>(0);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState('DOCTOR');
  const [closureNotes, setClosureNotes] = useState('');
  // Service Split Form
  const [splitServiceKey, setSplitServiceKey] = useState('');
  const [splitRows, setSplitRows] = useState<{ accountId: number; percentage: number }[]>([
    { accountId: 1, percentage: 50 },
    { accountId: 2, percentage: 50 },
  ]);

  const licenseSynced = license?.hospitalId === hospitalId;
  const canDues = licenseSynced && !!license?.features?.due_collection;
  const canCheques = licenseSynced && !!license?.features?.cheque_encashment;
  const canExp = licenseSynced && !!license?.features?.expenditure_module;
  const canLedger = licenseSynced && !!license?.features?.multi_account_ledger;

  const roleDues = hasAnyFunc(activeUser, FUNC.DUE_COLLECTION);
  const roleCheques = hasAnyFunc(activeUser, FUNC.CHEQUE_ENCASHMENT, FUNC.BANK_MASTER);
  const roleExp = hasAnyFunc(activeUser, FUNC.EXPENDITURE_ENTRY, FUNC.EXP_MASTERS, FUNC.EXPENDITURE_REP);
  const roleLedger = hasAnyFunc(activeUser, FUNC.ACCOUNTS, FUNC.ACCOUNT_REP, FUNC.ACCOUNT_CLOSURE, FUNC.GENERAL_LEDGER);

  const notify = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const handleApiError = (err: unknown) => {
    if (err instanceof FintalApiError && err.status === 403 && err.code !== 'ROLE_ACCESS_DENIED') {
      onRequireUpgrade(err.message, err.requiredPackage || 'SUPER_PREMIUM');
      return;
    }
    notify('err', err instanceof Error ? err.message : 'Operation failed.');
  };

  useEffect(() => {
    if (initialDuePidFilter) setDueSearch(initialDuePidFilter);
  }, [initialDuePidFilter]);

  useEffect(() => {
    const allowedMap: Record<FinanceTab, boolean> = {
      DUES: roleDues,
      CHEQUES: roleCheques,
      EXPENDITURE: roleExp,
      ACCOUNTS_LEDGER: roleLedger,
    };
    if (!allowedMap[tab]) {
      const first = (['DUES', 'CHEQUES', 'EXPENDITURE', 'ACCOUNTS_LEDGER'] as FinanceTab[]).find((k) => allowedMap[k]);
      if (first) setTab(first);
    }
  }, [tab, roleDues, roleCheques, roleExp, roleLedger]);

  const loadTabData = useCallback(async () => {
    setLoading(true);
    try {
      const [accts, bks] = await Promise.all([fintalApi.getAccounts(hospitalId), fintalApi.getBanks(hospitalId)]);
      setAccounts(accts);
      setBanks(bks);
      if (bks.length > 0) setDueBankId(bks[0].bankId);

      if (tab === 'DUES' && roleDues) {
        const list = await fintalApi.getPendingDues(hospitalId, undefined, dueSearch);
        setDues(list);
      } else if (tab === 'CHEQUES' && roleCheques) {
        const list = await fintalApi.getCheques(hospitalId, chequeStatusFilter);
        setCheques(list);
      } else if (tab === 'EXPENDITURE' && roleExp) {
        const [m, v] = await Promise.all([
          fintalApi.getExpenditureMasters(hospitalId),
          fintalApi.getExpenditureVouchers(hospitalId),
        ]);
        setExpMasters(m);
        setVouchers(v);
        if (m.heads.length > 0) {
          setExpHeadId(m.heads[0].serviceId);
          setExpUnitAmt(m.heads[0].defaultAmount);
        }
      } else if (tab === 'ACCOUNTS_LEDGER' && canLedger && roleLedger) {
        const [sp, srvs, gl, cl] = await Promise.all([
          fintalApi.getAccountSplits(hospitalId),
          fintalApi.getServices(hospitalId),
          fintalApi.getGeneralLedger(hospitalId, ledgerAccountId > 0 ? ledgerAccountId : undefined),
          fintalApi.getAccountClosures(hospitalId),
        ]);
        setSplits(sp);
        setServices(srvs);
        setLedger(gl);
        setClosures(cl);
      }
    } catch (e) {
      handleApiError(e);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId, tab, dueSearch, chequeStatusFilter, ledgerAccountId, canLedger]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  const toggleDueBill = (bill: PendingDueBillDto) => {
    setSelectedDueIds((prev) => {
      const next = prev.includes(bill.intRecptNo) ? prev.filter((x) => x !== bill.intRecptNo) : [...prev, bill.intRecptNo];
      const total = dues.filter((d) => next.includes(d.intRecptNo)).reduce((s, d) => s + d.balanceDue, 0);
      setDuePayAmount(Number(total.toFixed(2)));
      return next;
    });
  };

  const handleCollectDues = async () => {
    if (!canDues) {
      onRequireUpgrade('Pending Due & Credit Collection requires Fintal Premium or Super Premium.', 'PREMIUM');
      return;
    }
    if (selectedDueIds.length === 0 || duePayAmount <= 0) return;
    try {
      const res = await fintalApi.collectDues(hospitalId, {
        intRecptNos: selectedDueIds,
        amountPaid: duePayAmount,
        roundOff: 0,
        paymentMode: duePayMode,
        referenceNumber: dueRef || null,
        bankId: duePayMode === 'CHEQUE' || duePayMode === 'DD' ? dueBankId : null,
        narration: dueNarration || 'Due Collection Settlement',
        accountId: 1,
        collectedBy: cashierName,
      });
      notify('ok', `Collected ${formatINR(res.totalCollected)} (Non-Cash Receipt #${res.nonCashReceiptNo}) across ${res.allocations.length} bill(s).`);
      setSelectedDueIds([]);
      setDuePayAmount(0);
      setDueRef('');
      setDueNarration('');
      await loadTabData();
      onDataChanged();
    } catch (e) {
      handleApiError(e);
    }
  };

  const handleEncashSelected = async () => {
    if (!canCheques) {
      onRequireUpgrade('Cheque & Bank Encashment Clearance is a Fintal Super Premium feature.', 'SUPER_PREMIUM');
      return;
    }
    if (selectedCheques.length === 0) return;
    try {
      const res = await fintalApi.encashCheques(hospitalId, selectedCheques, encashDate, cashierName);
      notify('ok', `Marked ${res.encashedCount} cheque/DD instrument(s) as ENCASHED.`);
      setSelectedCheques([]);
      await loadTabData();
    } catch (e) {
      handleApiError(e);
    }
  };

  const handleCreateVoucher = async () => {
    if (!canExp) {
      onRequireUpgrade('Hospital Expenditure Vouchers require Fintal Super Premium.', 'SUPER_PREMIUM');
      return;
    }
    if (expLines.length === 0) {
      notify('err', 'Add at least one expense line item first.');
      return;
    }
    try {
      const v = await fintalApi.createExpenditureVoucher(hospitalId, {
        accountId: expAccountId,
        agencyId: expAgencyId,
        paymentMode: expPayMode,
        chequeOrRefNo: expRef || null,
        expDetails: expNotes || 'Hospital Operational Expense',
        insertUserId: cashierName,
        items: expLines,
      });
      notify('ok', `Expenditure Voucher ${v.voucherNo} (${formatINR(v.totalAmount)}) recorded!`);
      setExpLines([]);
      setExpNotes('');
      setExpRef('');
      await loadTabData();
    } catch (e) {
      handleApiError(e);
    }
  };

  const handleExecuteClosure = async () => {
    if (!canLedger) {
      onRequireUpgrade('Multi-Account Closure & General Ledger require Fintal Super Premium.', 'SUPER_PREMIUM');
      return;
    }
    try {
      const c = await fintalApi.executeAccountClosure(hospitalId, cashierName, closureNotes || 'End-of-day shift closure');
      notify('ok', `Account Closure #${c.closureId} completed! Receipts up to #${c.intRecptNoFinal} are now locked against cancellation.`);
      setClosureNotes('');
      await loadTabData();
    } catch (e) {
      handleApiError(e);
    }
  };

  const renderLockedCard = (title: string, tier: 'PREMIUM' | 'SUPER_PREMIUM', desc: string) => (
    <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center max-w-xl mx-auto my-6 shadow-sm">
      <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-3">
        <Lock className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-600 mt-1.5">{desc}</p>
      <button
        onClick={() => onRequireUpgrade(desc, tier)}
        className="mt-4 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-teal-600 text-white text-xs font-bold shadow-sm"
      >
        Upgrade to Fintal {tier.replace('_', ' ')}
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      {toast && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border ${
            toast.type === 'ok' ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header & Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookOpenCheck className="w-5 h-5 text-teal-600" />
            Finance, Dues, Expenditure & Multi-Account Ledger
          </h2>
          <p className="text-xs text-slate-500">
            Waterfall Due Collection, Cheque Encashment, Expense Vouchers, 100% Revenue Splits, General Ledger & Account Closure Locks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {(
            [
              { id: 'DUES', label: 'Pending Dues', icon: Wallet, locked: !canDues, roleOk: roleDues },
              { id: 'CHEQUES', label: 'Cheque Encashment', icon: Landmark, locked: !canCheques, roleOk: roleCheques },
              { id: 'EXPENDITURE', label: 'Expenditure', icon: ReceiptIndianRupee, locked: !canExp, roleOk: roleExp },
              { id: 'ACCOUNTS_LEDGER', label: 'Accounts & Closure', icon: BookOpenCheck, locked: !canLedger, roleOk: roleLedger },
            ] as const
          )
            .filter((t) => t.roleOk)
            .map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  tab === t.id ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
                {t.locked && <Lock className="w-3 h-3 text-amber-500" />}
              </button>
            );
          })}
          <button onClick={loadTabData} className="p-1.5 rounded-lg text-slate-500 hover:bg-white">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* TAB 1: PENDING DUES & WATERFALL COLLECTION */}
      {tab === 'DUES' &&
        (!canDues ? (
          renderLockedCard(
            'Due & Credit Collection Entry (Premium)',
            'PREMIUM',
            'Track unpaid/partial hospital bills and settle multiple receipts via Cash, UPI, Card, Cheque, or DD using waterfall allocation.'
          )
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={dueSearch}
                  onChange={(e) => setDueSearch(e.target.value)}
                  placeholder="Filter by Patient PID, Name, or Receipt #..."
                  className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2"
                />
                <span className="text-xs font-bold text-rose-700">
                  Total Outstanding: {formatINR(dues.reduce((s, d) => s + d.balanceDue, 0))}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 w-8"></th>
                      <th className="px-3 py-2.5 text-left">Receipt & Date</th>
                      <th className="px-3 py-2.5 text-left">Patient</th>
                      <th className="px-3 py-2.5 text-right">Net Bill</th>
                      <th className="px-3 py-2.5 text-right">Paid</th>
                      <th className="px-3 py-2.5 text-right">Balance Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dues.map((d) => {
                      const checked = selectedDueIds.includes(d.intRecptNo);
                      return (
                        <tr
                          key={d.intRecptNo}
                          onClick={() => toggleDueBill(d)}
                          className={`cursor-pointer ${checked ? 'bg-teal-50/70' : 'hover:bg-slate-50'}`}
                        >
                          <td className="px-3 py-2.5">
                            <input type="checkbox" checked={checked} readOnly />
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-mono font-bold text-slate-900">{d.formattedReceiptNo}</div>
                            <div className="text-[10px] text-slate-500">
                              {new Date(d.billingDate).toLocaleDateString('en-IN')} • {d.categoryName}
                            </div>
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-slate-900">{d.patientName}</div>
                            <div className="text-[10px] text-slate-500">{d.hospitalPID}</div>
                          </td>
                          <td className="px-3 py-2.5 text-right">{formatINR(d.netBillAmount)}</td>
                          <td className="px-3 py-2.5 text-right text-emerald-700">{formatINR(d.paidSoFar)}</td>
                          <td className="px-3 py-2.5 text-right font-black text-rose-700">{formatINR(d.balanceDue)}</td>
                        </tr>
                      );
                    })}
                    {dues.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                          All hospital bills are settled! Zero pending dues found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3 h-fit">
              <h3 className="text-sm font-bold text-slate-900">Waterfall Due Settlement</h3>
              <p className="text-[11px] text-slate-500">
                Selected <b>{selectedDueIds.length}</b> pending bill(s). Partial or full payments allocate sequentially.
              </p>
              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Amount Collecting Now (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={duePayAmount}
                    onChange={(e) => setDuePayAmount(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold text-base"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Payment Mode</label>
                  <select
                    value={duePayMode}
                    onChange={(e) => setDuePayMode(e.target.value as 'CASH' | 'UPI' | 'CARD' | 'CHEQUE' | 'DD')}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold"
                  >
                    <option value="CASH">CASH</option>
                    <option value="UPI">UPI</option>
                    <option value="CARD">CARD POS</option>
                    <option value="CHEQUE">CHEQUE (Routes to Encashment)</option>
                    <option value="DD">DEMAND DRAFT (DD)</option>
                  </select>
                </div>
                {(duePayMode === 'CHEQUE' || duePayMode === 'DD') && (
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Clearing Bank</label>
                    <select
                      value={dueBankId}
                      onChange={(e) => setDueBankId(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                    >
                      {banks.map((b) => (
                        <option key={b.bankId} value={b.bankId}>
                          {b.bankName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {duePayMode !== 'CASH' && (
                  <input
                    type="text"
                    value={dueRef}
                    onChange={(e) => setDueRef(e.target.value)}
                    placeholder="Cheque # / DD # / UPI UTR / Card Auth"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2"
                  />
                )}
                <input
                  type="text"
                  value={dueNarration}
                  onChange={(e) => setDueNarration(e.target.value)}
                  placeholder="Settlement remarks / TPA remittance ref"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
                <button
                  onClick={handleCollectDues}
                  disabled={selectedDueIds.length === 0 || duePayAmount <= 0}
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold disabled:opacity-40"
                >
                  Settle {formatINR(duePayAmount)} Now
                </button>
              </div>
            </div>
          </div>
        ))}

      {/* TAB 2: CHEQUE ENCASHMENT & BANKS (SUPER_PREMIUM) */}
      {tab === 'CHEQUES' &&
        (!canCheques ? (
          renderLockedCard(
            'Cheque / DD Encashment & Bank Master (Super Premium)',
            'SUPER_PREMIUM',
            'Track non-cash instruments from receipt to clearing bank encashment with immutable Account Closure watermarks.'
          )
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(['p', 'e', 'all'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => setChequeStatusFilter(st)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                        chequeStatusFilter === st ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {st === 'p' ? 'Pending Clearance' : st === 'e' ? 'Encashed' : 'All Instruments'}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={encashDate}
                    onChange={(e) => setEncashDate(e.target.value)}
                    className="text-xs border border-slate-300 rounded-lg px-2 py-1"
                  />
                  <button
                    onClick={handleEncashSelected}
                    disabled={selectedCheques.length === 0}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-40"
                  >
                    Mark Encashed ({selectedCheques.length})
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 w-8"></th>
                      <th className="px-3 py-2.5 text-left">Instrument & Bank</th>
                      <th className="px-3 py-2.5 text-left">Patient / Receipt</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                      <th className="px-3 py-2.5 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cheques.map((c) => (
                      <tr key={c.serialNo} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          {c.encashStatus === 'p' && (
                            <input
                              type="checkbox"
                              checked={selectedCheques.includes(c.serialNo)}
                              onChange={() =>
                                setSelectedCheques((prev) =>
                                  prev.includes(c.serialNo) ? prev.filter((x) => x !== c.serialNo) : [...prev, c.serialNo]
                                )
                              }
                            />
                          )}
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">
                            {c.paymentMode} • {c.chequeNumber}
                          </div>
                          <div className="text-[10px] text-slate-500">{c.bankName || 'Direct'} • Acct: {c.accountName}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold">{c.patientName}</div>
                          <div className="text-[10px] text-slate-500">Bill #{c.intRecptNo} • Non-Cash #{c.nonCashReceiptNo}</div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-bold">{formatINR(c.chequeAmount)}</td>
                        <td className="px-3 py-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              c.encashStatus === 'e' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {c.encashStatus === 'e' ? `Encashed ${c.encashDate ? new Date(c.encashDate).toLocaleDateString('en-IN') : ''}` : 'Pending'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {cheques.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                          No cheque or non-cash settlement records found for this filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 h-fit">
              <h3 className="text-sm font-bold text-slate-900">Clearing Bank Master</h3>
              <div className="space-y-2 text-xs">
                <input
                  type="text"
                  placeholder="Bank Name (e.g. Axis Bank)"
                  value={newBankName}
                  onChange={(e) => setNewBankName(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Branch Name"
                  value={newBankBranch}
                  onChange={(e) => setNewBankBranch(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
                <button
                  onClick={async () => {
                    if (!newBankName.trim()) return;
                    try {
                      await fintalApi.saveBank(hospitalId, { bankName: newBankName.trim(), branchName: newBankBranch.trim() });
                      setNewBankName('');
                      setNewBankBranch('');
                      notify('ok', 'Bank added to master.');
                      loadTabData();
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold"
                >
                  + Add Bank
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs pt-2">
                {banks.map((b) => (
                  <div key={b.bankId} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-800">{b.bankName}</div>
                      <div className="text-[10px] text-slate-500">{b.branchName}</div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">{b.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}

      {/* TAB 3: HOSPITAL EXPENDITURE (SUPER_PREMIUM) */}
      {tab === 'EXPENDITURE' &&
        (!canExp ? (
          renderLockedCard(
            'Hospital Expenditure Management (Super Premium)',
            'SUPER_PREMIUM',
            'Record daily hospital expenses (Surgicals, Oxygen, Electricity, Reagents, Maintenance) by Vendor/Agency & Account with automatic General Ledger debit.'
          )
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* New Expense Voucher Form */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm h-fit">
              <h3 className="text-sm font-bold text-slate-900">Record Expense Voucher (DC_ID = 6)</h3>
              <div className="space-y-2.5 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Debit Financial Account</label>
                  <select
                    value={expAccountId}
                    onChange={(e) => setExpAccountId(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    {accounts.map((a) => (
                      <option key={a.accountId} value={a.accountId}>
                        {a.accountName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Vendor / Agency</label>
                  <select
                    value={expAgencyId}
                    onChange={(e) => setExpAgencyId(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    {expMasters?.agencies.map((ag) => (
                      <option key={ag.agencyId} value={ag.agencyId}>
                        {ag.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-700">Add Expense Item</div>
                  <select
                    value={expHeadId}
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      setExpHeadId(id);
                      const hd = expMasters?.heads.find((h) => h.serviceId === id);
                      if (hd) setExpUnitAmt(hd.defaultAmount);
                    }}
                    className="w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                  >
                    {expMasters?.heads.map((h) => (
                      <option key={h.serviceId} value={h.serviceId}>
                        [{h.groupName}] {h.serviceName}
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={1}
                      value={expQty}
                      onChange={(e) => setExpQty(Number(e.target.value))}
                      placeholder="Qty"
                      className="border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={expUnitAmt}
                      onChange={(e) => setExpUnitAmt(Number(e.target.value))}
                      placeholder="Rate ₹"
                      className="border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                    />
                    <button
                      onClick={() => {
                        const hd = expMasters?.heads.find((h) => h.serviceId === expHeadId);
                        if (!hd) return;
                        setExpLines((prev) => [
                          ...prev,
                          {
                            groupId: hd.groupId,
                            expServiceId: hd.serviceId,
                            serviceName: hd.serviceName,
                            quantity: Math.max(1, expQty),
                            unitAmount: expUnitAmt,
                          },
                        ]);
                      }}
                      className="rounded-lg bg-slate-900 text-white font-bold flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add
                    </button>
                  </div>
                  {expLines.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {expLines.map((ln, idx) => (
                        <div key={idx} className="flex items-center justify-between bg-white px-2 py-1 rounded border border-slate-200">
                          <span className="truncate">
                            {ln.serviceName} × {ln.quantity}
                          </span>
                          <div className="flex items-center gap-2">
                            <b>{formatINR(ln.quantity * ln.unitAmount)}</b>
                            <button onClick={() => setExpLines((p) => p.filter((_, i) => i !== idx))} className="text-rose-500">
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={expPayMode}
                    onChange={(e) => setExpPayMode(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white font-semibold"
                  >
                    <option value="CASH">CASH</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">NEFT / IMPS</option>
                    <option value="CHEQUE">CHEQUE</option>
                  </select>
                  <input
                    type="text"
                    value={expRef}
                    onChange={(e) => setExpRef(e.target.value)}
                    placeholder="UTR / Cheque #"
                    className="border border-slate-300 rounded-lg px-2.5 py-2"
                  />
                </div>
                <input
                  type="text"
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  placeholder="Voucher Narration / Bill Ref"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
                <button
                  onClick={handleCreateVoucher}
                  disabled={expLines.length === 0}
                  className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold disabled:opacity-40"
                >
                  Post Expense Voucher ({formatINR(expLines.reduce((s, l) => s + l.quantity * l.unitAmount, 0))})
                </button>
              </div>

              {/* Quick Add Vendor */}
              <div className="pt-3 border-t border-slate-200 flex gap-2">
                <input
                  type="text"
                  value={newAgencyName}
                  onChange={(e) => setNewAgencyName(e.target.value)}
                  placeholder="Quick add Vendor / Agency..."
                  className="flex-1 text-xs border border-slate-300 rounded-lg px-2.5 py-1.5"
                />
                <button
                  onClick={async () => {
                    if (!newAgencyName.trim()) return;
                    try {
                      await fintalApi.saveExpenditureAgency(hospitalId, { name: newAgencyName.trim() });
                      setNewAgencyName('');
                      notify('ok', 'Vendor/Agency added.');
                      loadTabData();
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold"
                >
                  + Vendor
                </button>
              </div>
            </div>

            {/* Expense Vouchers Table */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">Expenditure Voucher Register</h3>
                <span className="text-xs font-bold text-rose-700">
                  Total Outflow: {formatINR(vouchers.reduce((s, v) => s + v.totalAmount, 0))}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Voucher # & Date</th>
                      <th className="px-3 py-2.5 text-left">Vendor & Account</th>
                      <th className="px-3 py-2.5 text-left">Particulars</th>
                      <th className="px-3 py-2.5 text-center">Mode</th>
                      <th className="px-3 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {vouchers.map((v) => (
                      <tr key={v.intRecptNo} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          <div className="font-mono font-bold text-slate-900">{v.voucherNo}</div>
                          <div className="text-[10px] text-slate-500">{new Date(v.billingDate).toLocaleDateString('en-IN')}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-slate-800">{v.agencyName}</div>
                          <div className="text-[10px] text-slate-500">Acct: {v.accountName}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="text-slate-700">{v.expDetails}</div>
                          <div className="text-[10px] text-slate-400">
                            {v.items.map((i) => `${i.serviceName} (${i.quantity})`).join(', ')}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-center">
                          <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">{v.paymentMode}</span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-black text-rose-700">{formatINR(v.totalAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}

      {/* TAB 4: MULTI-ACCOUNT, SPLITS, GENERAL LEDGER & CLOSURE (PREMIUM & SUPER_PREMIUM) */}
      {tab === 'ACCOUNTS_LEDGER' &&
        (!canLedger ? (
          renderLockedCard(
            'Hospital vs. Doctor Account Splitting, General Ledger & Closure (Premium+)',
            'PREMIUM',
            'Split service revenue 100% across Hospital & Doctor accounts, inspect Account General Ledgers, and execute immutable Account Closures in Fintal Premium & Super Premium.'
          )
        ) : (
          <div className="space-y-4">
            {/* Account Closure Command Card */}
            {closures && (
              <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white rounded-2xl p-5 shadow-md grid grid-cols-1 lg:grid-cols-3 gap-4 items-center">
                <div className="lg:col-span-2 space-y-2">
                  <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
                    <ShieldAlert className="w-4 h-4" /> Account Closure Watermark & Cancellation Lock
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div className="bg-white/10 rounded-xl p-2.5">
                      <div className="text-[10px] text-teal-200">Last Closed #</div>
                      <div className="text-base font-black font-mono">#{closures.lastClosedReceiptNo}</div>
                    </div>
                    <div className="bg-white/10 rounded-xl p-2.5">
                      <div className="text-[10px] text-teal-200">Unclosed Bills</div>
                      <div className="text-base font-black">{closures.unclosedReceiptCount} (to #{closures.currentMaxReceiptNo})</div>
                    </div>
                    <div className="bg-white/10 rounded-xl p-2.5">
                      <div className="text-[10px] text-emerald-200">Unclosed Inflow</div>
                      <div className="text-base font-black text-emerald-300">
                        {formatINR(closures.unclosedCashInflow + closures.unclosedDigitalInflow + closures.unclosedEncashedInflow)}
                      </div>
                    </div>
                    <div className="bg-white/10 rounded-xl p-2.5">
                      <div className="text-[10px] text-rose-200">Unclosed Expense</div>
                      <div className="text-base font-black text-rose-300">{formatINR(closures.unclosedExpenditure)}</div>
                    </div>
                  </div>
                </div>

                <div className="bg-white/10 rounded-xl p-3.5 space-y-2">
                  <input
                    type="text"
                    value={closureNotes}
                    onChange={(e) => setClosureNotes(e.target.value)}
                    placeholder="Closure note (e.g. Shift A Closed)"
                    className="w-full text-xs bg-slate-900/70 border border-white/20 rounded-lg px-3 py-2 text-white placeholder:text-slate-400"
                  />
                  <button
                    onClick={handleExecuteClosure}
                    className="w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-colors"
                  >
                    Execute Account Closure (Lock Receipts)
                  </button>
                </div>
              </div>
            )}

            {/* General Ledger Cash Account */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">General Ledger — Cash & Account Statement (Last 30 Days)</h3>
                <div className="flex items-center gap-2">
                  <select
                    value={ledgerAccountId}
                    onChange={(e) => setLedgerAccountId(Number(e.target.value))}
                    className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  >
                    <option value={0}>All Hospital & Doctor Accounts</option>
                    {accounts.map((a) => (
                      <option key={a.accountId} value={a.accountId}>
                        {a.accountName}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => window.print()}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold flex items-center gap-1"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Ledger
                  </button>
                </div>
              </div>

              {ledger && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-semibold text-emerald-700">Total Credits (Inflows)</div>
                        <div className="text-lg font-black text-emerald-900">{formatINR(ledger.totalInflows)}</div>
                      </div>
                      <ArrowUpCircle className="w-7 h-7 text-emerald-500" />
                    </div>
                    <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between">
                      <div>
                        <div className="text-[11px] font-semibold text-rose-700">Total Debits (Expenses)</div>
                        <div className="text-lg font-black text-rose-900">{formatINR(ledger.totalOutflows)}</div>
                      </div>
                      <ArrowDownCircle className="w-7 h-7 text-rose-500" />
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-900 text-white flex items-center justify-between">
                      <div>
                        <div className="text-[11px] text-teal-200">Net Cash Account Balance</div>
                        <div className="text-lg font-black">{formatINR(ledger.netCashBalance)}</div>
                      </div>
                      <BookOpenCheck className="w-7 h-7 text-teal-400" />
                    </div>
                  </div>

                  <div className="overflow-x-auto max-h-72 overflow-y-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-50 text-[11px] text-slate-500 sticky top-0 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2 text-left">Date</th>
                          <th className="px-3 py-2 text-left">Type & Ref</th>
                          <th className="px-3 py-2 text-left">Account</th>
                          <th className="px-3 py-2 text-left">Narration</th>
                          <th className="px-3 py-2 text-right">Credit (+)</th>
                          <th className="px-3 py-2 text-right">Debit (-)</th>
                          <th className="px-3 py-2 text-right">Balance</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {ledger.entries.map((e, idx) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-3 py-2">{new Date(e.entryDate).toLocaleDateString('en-IN')}</td>
                            <td className="px-3 py-2 font-mono font-bold">
                              {e.entryType} {e.referenceNo}
                            </td>
                            <td className="px-3 py-2">{e.accountName}</td>
                            <td className="px-3 py-2 text-slate-600">{e.description}</td>
                            <td className="px-3 py-2 text-right font-semibold text-emerald-700">
                              {e.creditAmount !== 0 ? formatINR(e.creditAmount) : '—'}
                            </td>
                            <td className="px-3 py-2 text-right font-semibold text-rose-700">
                              {e.debitAmount > 0 ? formatINR(e.debitAmount) : '—'}
                            </td>
                            <td className="px-3 py-2 text-right font-black text-slate-900">{formatINR(e.runningBalance)}</td>
                          </tr>
                        ))}
                        {ledger.entries.length === 0 && (
                          <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                              No ledger entries in this period yet. Create a bill or expenditure voucher to see real-time postings.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            {/* Bottom Grid: Accounts Master + 100% Service Split Rules */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Financial Accounts Master ({accounts.length})</h3>
                <div className="flex gap-2 text-xs">
                  <input
                    type="text"
                    placeholder="New Account Name (e.g. Dr. Patel Account)"
                    value={newAccountName}
                    onChange={(e) => setNewAccountName(e.target.value)}
                    className="flex-1 border border-slate-300 rounded-lg px-3 py-2"
                  />
                  <select
                    value={newAccountType}
                    onChange={(e) => setNewAccountType(e.target.value)}
                    className="border border-slate-300 rounded-lg px-2 py-2 bg-white"
                  >
                    <option value="HOSPITAL">HOSPITAL</option>
                    <option value="DOCTOR">DOCTOR</option>
                    <option value="DIAGNOSTIC">DIAGNOSTIC</option>
                    <option value="TRUST">TRUST</option>
                  </select>
                  <button
                    onClick={async () => {
                      if (!newAccountName.trim()) return;
                      try {
                        await fintalApi.saveAccount(hospitalId, { accountName: newAccountName.trim(), accountType: newAccountType });
                        setNewAccountName('');
                        notify('ok', 'Financial Account created.');
                        loadTabData();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="px-3 py-2 rounded-lg bg-teal-600 text-white font-bold"
                  >
                    + Add
                  </button>
                </div>
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {accounts.map((a) => (
                    <div key={a.accountId} className="py-2 flex items-center justify-between">
                      <div>
                        <span className="font-mono text-slate-400 mr-2">#{a.accountId}</span>
                        <span className="font-semibold text-slate-800">{a.accountName}</span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-600">{a.accountType}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">Service Revenue Split Rules (Must Sum to 100%)</h3>
                  <span
                    className={`text-xs font-black px-2 py-0.5 rounded-full ${
                      Math.abs(splitRows.reduce((s, r) => s + r.percentage, 0) - 100) < 0.01
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    Sum: {splitRows.reduce((s, r) => s + r.percentage, 0)}%
                  </span>
                </div>
                <select
                  value={splitServiceKey}
                  onChange={(e) => setSplitServiceKey(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                >
                  <option value="">-- Choose Service to Configure Split --</option>
                  {services.slice(0, 80).map((s) => (
                    <option key={`${s.dcId}_${s.departmentId}_${s.serviceId}`} value={`${s.dcId}_${s.departmentId}_${s.serviceId}`}>
                      [{s.dcName} • {s.departmentName}] {s.serviceName} ({formatINR(s.serviceAmount)})
                    </option>
                  ))}
                </select>
                <div className="space-y-2 text-xs">
                  {splitRows.map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={row.accountId}
                        onChange={(e) =>
                          setSplitRows((prev) => prev.map((r, i) => (i === idx ? { ...r, accountId: Number(e.target.value) } : r)))
                        }
                        className="flex-1 border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                      >
                        {accounts.map((a) => (
                          <option key={a.accountId} value={a.accountId}>
                            {a.accountName}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.percentage}
                        onChange={(e) =>
                          setSplitRows((prev) => prev.map((r, i) => (i === idx ? { ...r, percentage: Number(e.target.value) } : r)))
                        }
                        className="w-20 border border-slate-300 rounded-lg px-2 py-1.5 text-right font-bold"
                      />
                      <span className="font-bold text-slate-500">%</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={async () => {
                    if (!splitServiceKey) return;
                    const [dcId, departmentId, serviceId] = splitServiceKey.split('_').map(Number);
                    try {
                      await fintalApi.saveAccountSplits(hospitalId, {
                        dcId,
                        departmentId,
                        serviceId,
                        staffId: '',
                        updatedBy: cashierName,
                        splits: splitRows,
                      });
                      notify('ok', 'Service account split rule saved (100% verified).');
                      loadTabData();
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  disabled={!splitServiceKey}
                  className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-bold disabled:opacity-40"
                >
                  Save 100% Revenue Split Rule
                </button>
                <div className="text-[11px] text-slate-500 pt-1">
                  Active Configured Split Rules: <b>{splits.length}</b> mapping rows
                </div>
              </div>
            </div>
          </div>
        ))}
    </div>
  );
}
