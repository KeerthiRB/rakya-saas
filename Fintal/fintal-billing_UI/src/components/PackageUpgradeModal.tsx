'use client';

import React, { useState, useEffect } from 'react';
import {
  X,
  Crown,
  CheckCircle2,
  Lock,
  Sparkles,
  KeyRound,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { fintalApi, SaasPackageDto, TenantLicenseDto } from '@/data/fintalApi';
import { formatINR } from '@/data/indianUtils';

interface PackageUpgradeModalProps {
  isOpen: boolean;
  hospitalId: number;
  hospitalName: string;
  license: TenantLicenseDto | null;
  blockedReason?: string | null;
  requiredPackage?: string | null;
  onClose: () => void;
  onLicenseUpdated: (updated: TenantLicenseDto) => void;
}

const FEATURE_HIGHLIGHTS: { key: string; label: string }[] = [
  { key: 'core_billing', label: 'OPD Consultation, Procedures, Cash Lab & Patient Registration' },
  { key: 'receipt_registries', label: 'Receipt Registers, OPD Case Registers & Follow-Up Reuse' },
  { key: 'ipd_core', label: 'Core IPD Admission, Advances & Discharge Billing' },
  { key: 'account_splitting', label: 'Hospital vs. Doctor Account Revenue Splitting & Share Reports' },
  { key: 'multi_account_ledger', label: 'Multi-Account Financial Ledger & Immutable Account Closure' },
  { key: 'per_register_titles', label: 'Per-Register Custom Receipt Letterheads (Lab / Scan / Hospital)' },
  { key: 'ipd_ward_transfer', label: 'IPD Ward / Bed Transfers & Multi-Segment Rent' },
  { key: 'birth_death_register', label: 'Statutory Birth & Death Registers' },
  { key: 'receipt_cancellation', label: 'Receipt Cancellation Policy & Pre-Closure Lock' },
  { key: 'multi_user_rbac', label: 'Multi-User Staff Accounts & 79-Permission Role Matrix' },
  { key: 'due_collection', label: 'Pending Dues & Multi-Bill Waterfall Collection' },
  { key: 'reports_premium', label: 'Daily Summary, Operator Shift, Concession & Occupancy MIS' },
  { key: 'accountwise_report_titles', label: 'Account-Wise Custom Financial Statement Letterheads' },
  { key: 'ipd_credit_investigation', label: 'IPD Credit Investigation Orders (Rolled to Discharge)' },
  { key: 'expenditure_module', label: 'Hospital Expenditure Agencies, Heads & Vouchers' },
  { key: 'patient_group_tariffs', label: 'Patient Group / Sub-Group Custom Tariff Matrix' },
  { key: 'insurance_tpa', label: 'Insurance / TPA Fixed Packages & Auto-Prorated Services' },
  { key: 'cheque_encashment', label: 'Bank Master & Cheque / DD Encashment Clearance' },
  { key: 'reports_census_audit', label: 'Hospital Census, Staff Census & Security Audit (Spy Trail)' },
];

export default function PackageUpgradeModal({
  isOpen,
  hospitalId,
  hospitalName,
  license,
  blockedReason,
  requiredPackage,
  onClose,
  onLicenseUpdated,
}: PackageUpgradeModalProps) {
  const [packages, setPackages] = useState<SaasPackageDto[]>([]);
  const [savingPkg, setSavingPkg] = useState<string | null>(null);
  const [topUpQty, setTopUpQty] = useState<number>(2500);
  const [licenseKey, setLicenseKey] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    fintalApi.getPackages().then(setPackages).catch(console.error);
    setFeedback(null);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectPackage = async (pkgCode: string) => {
    setSavingPkg(pkgCode);
    setFeedback(null);
    try {
      const updated = await fintalApi.updateTenantPackage(hospitalId, {
        packageCode: pkgCode,
        licenseKey: licenseKey.trim() || undefined,
        notes: `Switched package to ${pkgCode} from SaaS Plan Modal`,
        changedBy: 'Hospital-Owner',
      });
      onLicenseUpdated(updated);
      setFeedback(`Hospital subscription activated on ${updated.packageDisplayName}! All package modules and quotas are now live.`);
    } catch (e: unknown) {
      setFeedback(e instanceof Error ? e.message : 'Failed to update package.');
    } finally {
      setSavingPkg(null);
    }
  };

  const handleTopUpReceipts = async () => {
    if (!license || topUpQty <= 0) return;
    setSavingPkg('TOPUP');
    setFeedback(null);
    try {
      const updated = await fintalApi.updateTenantPackage(hospitalId, {
        packageCode: license.packageCode,
        additionalReceiptPack: topUpQty,
        licenseKey: licenseKey.trim() || `FINTAL-TOPUP-${topUpQty}`,
        notes: `Extended prepaid receipt pack by +${topUpQty.toLocaleString('en-IN')} receipts`,
        changedBy: 'Hospital-Owner',
      });
      onLicenseUpdated(updated);
      setFeedback(`Receipt pack extended! Remaining receipts: ${updated.quotas.receiptsRemaining.toLocaleString('en-IN')}.`);
    } catch (e: unknown) {
      setFeedback(e instanceof Error ? e.message : 'Failed to top up receipt pack.');
    } finally {
      setSavingPkg(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold tracking-tight">Fintal Cloud SaaS — Packages & License Manager</h2>
              <p className="text-xs text-teal-200">
                Tenant: <span className="font-semibold text-white">{hospitalName}</span> • Active Tier:{' '}
                <span className="font-semibold text-amber-300">{license?.packageDisplayName || 'Starter'}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Blocked / Upgrade Alert Banner */}
          {blockedReason && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Package Upgrade Required ({requiredPackage?.replace('_', ' ') || 'Higher Tier'})</p>
                <p className="text-amber-800 mt-0.5">{blockedReason}</p>
              </div>
            </div>
          )}

          {feedback && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-medium">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Prepaid Receipt Pack Meter (Legacy LicMgr + Welcome_Display) */}
          {license && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="lg:col-span-2 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-teal-600" />
                    Prepaid Receipt Quota (LicMgr Pack)
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      license.quotas.receiptHealthStatus === 'HEALTHY'
                        ? 'bg-emerald-100 text-emerald-800'
                        : license.quotas.receiptHealthStatus === 'LOW'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {license.quotas.receiptsRemaining.toLocaleString('en-IN')} Receipts Remaining
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      license.quotas.receiptHealthStatus === 'HEALTHY'
                        ? 'bg-emerald-500'
                        : license.quotas.receiptHealthStatus === 'LOW'
                        ? 'bg-amber-500'
                        : 'bg-rose-600'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round((license.quotas.receiptsUsed / Math.max(1, license.quotas.maxReceiptsAllowed)) * 100)
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-3 text-[11px] text-slate-500">
                  <span>
                    Used: <b>{license.quotas.receiptsUsed.toLocaleString('en-IN')}</b> /{' '}
                    {license.quotas.maxReceiptsAllowed.toLocaleString('en-IN')}
                  </span>
                  <span>
                    Users: <b>{license.quotas.activeUsers}/{license.quotas.maxUsers}</b>
                  </span>
                  <span>
                    Buildings: <b>{license.quotas.activeBuildings}/{license.quotas.maxBuildings}</b>
                  </span>
                  <span>
                    Wards: <b>{license.quotas.activeWards}/{license.quotas.maxWards}</b>
                  </span>
                  <span>
                    Key: <code className="bg-slate-200/70 px-1.5 py-0.5 rounded text-slate-700">{license.licenseKey || 'TRIAL'}</code>
                  </span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-2 bg-white p-3 rounded-lg border border-slate-200">
                <div className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                  <KeyRound className="w-3.5 h-3.5 text-teal-600" /> Extend Receipt Pack
                </div>
                <div className="flex gap-1.5">
                  <select
                    value={topUpQty}
                    onChange={(e) => setTopUpQty(Number(e.target.value))}
                    className="flex-1 text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                  >
                    <option value={2500}>+2,500 Receipts</option>
                    <option value={5000}>+5,000 Receipts</option>
                    <option value={10000}>+10,000 Receipts</option>
                    <option value={25000}>+25,000 Receipts</option>
                    <option value={50000}>+50,000 Receipts</option>
                  </select>
                  <button
                    onClick={handleTopUpReceipts}
                    disabled={savingPkg !== null}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {savingPkg === 'TOPUP' ? '...' : 'Top Up'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Optional Product / License Key input */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
            <span>Compare Fintal SaaS Packages (mirrors legacy Starter, Premium & Super Premium editions):</span>
            <input
              type="text"
              placeholder="Optional License Key (auto-generated if blank)"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs w-full sm:w-80"
            />
          </div>

          {/* 3-Tier Commercial Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {packages.map((pkg) => {
              const isCurrent = license?.packageCode === pkg.packageCode;
              const isHighlighted =
                requiredPackage === pkg.packageCode || (!requiredPackage && pkg.packageCode === 'SUPER_PREMIUM');
              return (
                <div
                  key={pkg.packageCode}
                  className={`relative rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isCurrent
                      ? 'border-teal-600 ring-2 ring-teal-500/20 bg-teal-50/30'
                      : isHighlighted
                      ? 'border-amber-400 bg-amber-50/20 shadow-md'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          pkg.packageCode === 'SUPER_PREMIUM'
                            ? 'bg-indigo-100 text-indigo-800'
                            : pkg.packageCode === 'PREMIUM'
                            ? 'bg-teal-100 text-teal-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {pkg.packageCode.replace('_', ' ')}
                      </span>
                      {isCurrent && (
                        <span className="text-[11px] font-bold text-teal-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900">{pkg.displayName}</h3>
                    <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{pkg.tagline}</p>

                    <div className="mt-4 pb-4 border-b border-slate-200">
                      <span className="text-2xl font-black text-slate-900">{formatINR(pkg.monthlyPriceInr)}</span>
                      <span className="text-xs text-slate-500"> / hospital / mo</span>
                    </div>

                    {/* Quotas */}
                    <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px] bg-white/80 p-2.5 rounded-lg border border-slate-100">
                      <div>Users: <b>{pkg.maxUsers}</b></div>
                      <div>Depts/Cat: <b>{pkg.maxDeptsPerCategory}</b></div>
                      <div>Buildings: <b>{pkg.maxBuildings}</b></div>
                      <div>Wards: <b>{pkg.maxWards}</b></div>
                      <div className="col-span-2">
                        Receipt Pack: <b>{pkg.defaultReceiptQuota.toLocaleString('en-IN')}</b> included
                      </div>
                    </div>

                    {/* Features Checklist */}
                    <ul className="mt-3 space-y-1.5 text-[11px]">
                      {FEATURE_HIGHLIGHTS.map((f) => {
                        const enabled = !!pkg.features[f.key];
                        return (
                          <li key={f.key} className={`flex items-start gap-1.5 ${enabled ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                            {enabled ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-slate-300 shrink-0 mt-0.5" />
                            )}
                            <span>{f.label}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <button
                    onClick={() => handleSelectPackage(pkg.packageCode)}
                    disabled={isCurrent || savingPkg !== null}
                    className={`mt-5 w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      isCurrent
                        ? 'bg-slate-100 text-slate-500 cursor-default'
                        : pkg.packageCode === 'SUPER_PREMIUM'
                        ? 'bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 text-white shadow-sm'
                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                  >
                    {savingPkg === pkg.packageCode ? (
                      'Activating...'
                    ) : isCurrent ? (
                      'Current Active Plan'
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        Switch to {pkg.displayName}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
