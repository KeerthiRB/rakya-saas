'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Activity,
  Building2,
  Lock,
  RefreshCw,
  CheckCircle2,
  FileCheck2,
  Globe,
} from 'lucide-react';
import {
  abdmGatewayApi,
  AbdmBridgeConfigDto,
  AbdmHfrFacilityDto,
  AbdmHprPractitionerDto,
  AbdmReadinessScorecardDto,
  AbdmPatientConsentLedgerDto,
  AbdmCertInAuditLogDto,
} from '@/data/fintalApi';

interface AbdmCompliancePanelProps {
  hospitalId: number;
}

export default function AbdmCompliancePanel({ hospitalId }: AbdmCompliancePanelProps) {
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<AbdmBridgeConfigDto | null>(null);
  const [facilities, setFacilities] = useState<AbdmHfrFacilityDto[]>([]);
  const [practitioners, setPractitioners] = useState<AbdmHprPractitionerDto[]>([]);
  const [readiness, setReadiness] = useState<AbdmReadinessScorecardDto | null>(null);
  const [consentLedger, setConsentLedger] = useState<AbdmPatientConsentLedgerDto[]>([]);
  const [auditLogs, setAuditLogs] = useState<AbdmCertInAuditLogDto[]>([]);
  const [subView, setSubView] = useState<'SCORECARD' | 'CONSENT_LEDGER' | 'CERTIN_AUDIT' | 'HFR_HPR'>('SCORECARD');

  const loadCompliance = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, facs, pracs, rdy, ledger, logs] = await Promise.all([
        abdmGatewayApi.getConfig(hospitalId),
        abdmGatewayApi.getFacilities(hospitalId),
        abdmGatewayApi.getPractitioners(hospitalId),
        abdmGatewayApi.getReadiness(hospitalId),
        abdmGatewayApi.getConsentLedger(hospitalId),
        abdmGatewayApi.getAuditLogs(hospitalId, 40),
      ]);
      setConfig(cfg);
      setFacilities(facs);
      setPractitioners(pracs);
      setReadiness(rdy);
      setConsentLedger(ledger);
      setAuditLogs(logs);
    } catch (e) {
      console.error('Failed to load ABDM compliance governance:', e);
    } finally {
      setLoading(false);
    }
  }, [hospitalId]);

  useEffect(() => {
    loadCompliance();
  }, [loadCompliance]);

  const handleModeSwitch = async (mode: string) => {
    try {
      const updated = await abdmGatewayApi.updateMode(hospitalId, mode);
      setConfig(updated);
      await loadCompliance();
    } catch (e) {
      console.error(e);
    }
  };

  const passCount = readiness?.checklist.filter((c) => c.status === 'PASS').length ?? 0;

  return (
    <div className="bg-white rounded-2xl border border-indigo-200 shadow-xs overflow-hidden">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-extrabold">
              NHA ABDM Review Committee & CERT-In WASA Compliance Governance
            </h3>
            {readiness && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-black">
                {passCount}/{readiness.checklist.length} CHECKS PASS • ZERO AADHAAR DB
              </span>
            )}
          </div>
          <p className="text-xs text-slate-300 mt-0.5 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1">
              <Globe className="w-3.5 h-3.5 text-indigo-300" />
              Bridge: <b className="font-mono text-white">{config?.masterBridgeId || 'FINTAL-CLOUD-BRIDGE-01'}</b>
            </span>
            <span>•</span>
            <span>Region: {config?.cloudRegion || 'ap-south-1 (India Residency)'}</span>
            <span>•</span>
            <span>Isolated DB: <code className="font-mono text-emerald-300">rakya_abdm</code> (:5180)</span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl p-0.5 text-[10px] font-bold">
            {(['SIMULATOR', 'SANDBOX', 'PRODUCTION'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => handleModeSwitch(m)}
                className={`px-2.5 py-1 rounded-lg transition ${
                  config?.abdmMode === m
                    ? m === 'PRODUCTION'
                      ? 'bg-emerald-500 text-slate-950'
                      : m === 'SANDBOX'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-indigo-500 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={loadCompliance}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
            title="Refresh Compliance Telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="bg-slate-50 px-5 py-2 border-b border-slate-200 flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'SCORECARD', label: `NHA M1/M2/M3 Readiness (${passCount}/${readiness?.checklist.length ?? 8})`, icon: CheckCircle2 },
            { id: 'CONSENT_LEDGER', label: `Patient Consent Ledger (${consentLedger.length})`, icon: FileCheck2 },
            { id: 'CERTIN_AUDIT', label: `CERT-In 180d Audit Trail (${auditLogs.length})`, icon: Activity },
            { id: 'HFR_HPR', label: `HFR Facilities (${facilities.length}) & HPR Doctors (${practitioners.length})`, icon: Building2 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubView(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                subView === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="p-5">
        {subView === 'SCORECARD' && readiness && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {readiness.checklist.map((item) => (
              <div key={item.code} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">
                    {item.milestone} • {item.code}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      item.status === 'PASS' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="font-bold text-slate-900 leading-snug">{item.title}</div>
                <div className="text-[11px] text-slate-600">{item.evidence}</div>
              </div>
            ))}
          </div>
        )}

        {subView === 'CONSENT_LEDGER' && (
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-slate-50 border-y border-slate-200 text-slate-500 font-bold">
                <tr>
                  <th className="px-3 py-2">Captured (UTC)</th>
                  <th className="px-3 py-2">UHID / Patient</th>
                  <th className="px-3 py-2">Consent Category</th>
                  <th className="px-3 py-2">Decision</th>
                  <th className="px-3 py-2">Channel & Operator</th>
                  <th className="px-3 py-2">SHA-256 Digest</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {consentLedger.map((c) => (
                  <tr key={c.consentLedgerId} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-slate-600 whitespace-nowrap">
                      {new Date(c.capturedAtUtc).toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-bold text-slate-900">{c.patientName || c.hospitalPID || 'Pre-Registration'}</div>
                      <div className="font-mono text-[10px] text-slate-500">
                        {c.hospitalPID || '—'} {c.abhaAddress ? `• ${c.abhaAddress}` : ''}
                      </div>
                    </td>
                    <td className="px-3 py-2 font-mono font-bold text-indigo-800">{c.consentCategory}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          c.patientAgreed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.patientAgreed ? 'AGREED' : 'OPTED_OUT'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-600">
                      {c.channel} • <span className="font-mono">{c.operatorUser}</span>
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-400">{c.consentTextSha256.slice(0, 16)}...</td>
                  </tr>
                ))}
                {consentLedger.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                      No patient consent records logged yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {subView === 'CERTIN_AUDIT' && (
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-slate-50 border-y border-slate-200 text-slate-500 font-bold sticky top-0">
                <tr>
                  <th className="px-3 py-2">UTC Timestamp</th>
                  <th className="px-3 py-2">Milestone & Action</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Crypto</th>
                  <th className="px-3 py-2">Summary (PII Redacted)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {auditLogs.map((l) => (
                  <tr key={l.auditId} className="hover:bg-slate-50">
                    <td className="px-3 py-2 whitespace-nowrap text-slate-600">{l.utcTimestampIso}</td>
                    <td className="px-3 py-2">
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 font-bold mr-1">{l.milestone}</span>
                      <span className="font-bold text-slate-900">{l.action}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className={l.httpStatus >= 400 ? 'text-rose-700 font-bold' : 'text-emerald-700 font-bold'}>
                        {l.httpStatus}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-emerald-700 font-bold">{l.encryptionUsed}</td>
                    <td className="px-3 py-2 font-sans text-slate-700">{l.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {subView === 'HFR_HPR' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 px-3.5 py-2 font-bold text-slate-800 border-b border-slate-200 flex items-center justify-between">
                <span>Linked SaaS HFR Facilities ({facilities.length})</span>
                <span className="text-[10px] font-mono text-indigo-700 flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Single Cloud Bridge
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {facilities.map((f) => (
                  <div key={f.hospitalId} className="p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{f.hospitalName}</div>
                      <div className="font-mono text-[10px] text-indigo-700">HFR: {f.hfrFacilityId} • HIP: {f.hipId}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      {f.scanShareCounterCode}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 px-3.5 py-2 font-bold text-slate-800 border-b border-slate-200">
                Linked HPR Practitioners ({practitioners.length})
              </div>
              <div className="divide-y divide-slate-100">
                {practitioners.map((p) => (
                  <div key={p.practitionerPk} className="p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{p.doctorName}</div>
                      <div className="font-mono text-[10px] text-slate-500">
                        HPR: {p.hprDoctorId} • {p.medicalCouncilRegNo}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                      {p.specialization || 'Verified'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
