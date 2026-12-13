'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  X,
  FileCode2,
  Stethoscope,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Send,
  FileUp,
  Eye,
  Ban,
  Clock,
  RefreshCw,
  Copy,
  UserCheck,
  Database,
} from 'lucide-react';
import {
  fintalApi,
  abdmGatewayApi,
  PatientDetailDto,
  TenantDto,
  AbdmCareContextDto,
  AbdmConsentArtifactDto,
  AbdmPatientConsentLedgerDto,
  AbdmFhirDocumentDto,
} from '@/data/fintalApi';

interface PatientAbdmDrawerProps {
  isOpen: boolean;
  hospitalId: number;
  tenant: TenantDto | null;
  patient: PatientDetailDto | null;
  cashierName: string;
  onClose: () => void;
  onPatientUpdated: (updated: PatientDetailDto) => void;
  onOpenRegistrationToLinkAbha: () => void;
}

type DrawerTab = 'CONSENT_CARD' | 'M2_HIP' | 'M3_HIU';

const HI_TYPES = [
  'OPConsultation',
  'DiagnosticReport',
  'DischargeSummary',
  'Prescription',
  'Invoice',
  'HealthDocumentRecord',
];

export default function PatientAbdmDrawer({
  isOpen,
  hospitalId,
  tenant,
  patient,
  cashierName,
  onClose,
  onPatientUpdated,
  onOpenRegistrationToLinkAbha,
}: PatientAbdmDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('CONSENT_CARD');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const [consentLedger, setConsentLedger] = useState<AbdmPatientConsentLedgerDto[]>([]);
  const [careContexts, setCareContexts] = useState<AbdmCareContextDto[]>([]);
  const [hiuConsents, setHiuConsents] = useState<AbdmConsentArtifactDto[]>([]);
  const [inspectFhir, setInspectFhir] = useState<AbdmFhirDocumentDto | null>(null);
  const [activeTimelineConsent, setActiveTimelineConsent] = useState<AbdmConsentArtifactDto | null>(null);

  // M2 PDF FHIR Form (Consent-Gated)
  const [m2HiType, setM2HiType] = useState('DischargeSummary');
  const [m2Title, setM2Title] = useState('');
  const [m2Notes, setM2Notes] = useState('Patient clinically stable at visit / discharge.');
  const [m2ConsentChecked, setM2ConsentChecked] = useState(false);

  // M3 HIU Request Form
  const [hiuPurpose, setHiuPurpose] = useState('CAREMGT');
  const [hiuTypes, setHiuTypes] = useState<string[]>(['OPConsultation', 'DiagnosticReport', 'DischargeSummary', 'Prescription']);

  const notify = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5500);
  };

  const loadPatientAbdmData = useCallback(async () => {
    if (!isOpen || !patient) return;
    setLoading(true);
    try {
      const [ledger, ccs, consents] = await Promise.all([
        abdmGatewayApi.getConsentLedger(hospitalId, patient.hospitalPID, undefined),
        abdmGatewayApi.getCareContexts(hospitalId, patient.hospitalPID),
        patient.abhaAddress
          ? abdmGatewayApi.getHiuConsents(hospitalId, patient.abhaAddress)
          : Promise.resolve([] as AbdmConsentArtifactDto[]),
      ]);
      setConsentLedger(ledger);
      setCareContexts(ccs);
      setHiuConsents(consents);
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to load ABDM patient records.');
    } finally {
      setLoading(false);
    }
  }, [isOpen, hospitalId, patient]);

  useEffect(() => {
    if (isOpen && patient) {
      setM2Title(`${patient.fullName} — Clinical Summary (${new Date().toLocaleDateString('en-IN')})`);
      setM2ConsentChecked(false);
      setActiveTimelineConsent(null);
      setInspectFhir(null);
      loadPatientAbdmData();
    }
  }, [isOpen, patient, loadPatientAbdmData]);

  if (!isOpen || !patient) return null;

  const isAbhaVerified = patient.abhaVerificationStatus === 'VERIFIED' && !!patient.abhaNumber;
  const shareOptIn = patient.abdmShareConsentOptIn !== false;

  const handleToggleM2ShareConsent = async (nextOptIn: boolean) => {
    setBusy(true);
    try {
      const updated = await fintalApi.updatePatientAbdmConsent(hospitalId, patient.hospitalPID, nextOptIn, cashierName);
      await abdmGatewayApi.recordConsent(hospitalId, {
        hospitalPID: patient.hospitalPID,
        patientName: patient.fullName,
        abhaNumber: patient.abhaNumber,
        abhaAddress: patient.abhaAddress,
        consentCategory: 'M2_CARE_CONTEXT_LINK',
        patientAgreed: nextOptIn,
        operatorUser: cashierName,
      });
      onPatientUpdated(updated);
      notify(
        'ok',
        nextOptIn
          ? 'Patient opted IN to ABDM M2 Health Record Sharing (logged in SHA-256 Consent Ledger).'
          : 'Patient opted OUT of ABDM sharing. Pending outbox events marked OPTED_OUT; future bills remain private.'
      );
      await loadPatientAbdmData();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to update patient sharing consent.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncOutbox = async () => {
    setBusy(true);
    try {
      const res = await abdmGatewayApi.syncFintalOutbox(hospitalId);
      notify('ok', `Synced ${res.pulled} consented outbox event(s) into ${res.fhirBundlesCreated} NRCeS FHIR R4 bundle(s).`);
      await loadPatientAbdmData();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Outbox sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreatePdfBundle = async () => {
    setBusy(true);
    try {
      const samplePdf = btoa(
        `%PDF-1.4\n% ${patient.hospitalPID} ${patient.fullName} ${m2HiType}\n%%EOF`
      );
      const cc = await abdmGatewayApi.createCareContextWithPdf(hospitalId, {
        hospitalPID: patient.hospitalPID,
        patientName: patient.fullName,
        abhaNumber: patient.abhaNumber,
        abhaAddress: patient.abhaAddress,
        hiType: m2HiType,
        displayTitle: m2Title || `${m2HiType} — ${patient.fullName}`,
        clinicalNotes: m2Notes,
        pdfFileName: `${patient.hospitalPID}_${m2HiType}.pdf`,
        pdfBase64: samplePdf,
        autoLinkToAbha: !!patient.abhaAddress,
        patientConsentAccepted: m2ConsentChecked,
        operatorUser: cashierName,
      });
      notify('ok', `Generated NRCeS FHIR R4 ${cc.hiType} Care Context (${cc.careContextReference}) & recorded M2 patient consent.`);
      setM2ConsentChecked(false);
      await loadPatientAbdmData();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to create FHIR Care Context.');
    } finally {
      setBusy(false);
    }
  };

  const handleRequestHiuConsent = async () => {
    if (!patient.abhaAddress) {
      notify('err', 'Patient needs a verified ABHA Address (e.g. name@abdm) before raising an M3 HIU consent request.');
      return;
    }
    setBusy(true);
    try {
      const c = await abdmGatewayApi.createHiuConsent(hospitalId, {
        patientAbhaAddress: patient.abhaAddress,
        patientName: patient.fullName,
        purposeCode: hiuPurpose,
        hiTypes: hiuTypes,
        requestedBy: `${cashierName} (${tenant?.hospitalCode || 'HOSP'})`,
      });
      notify('ok', `HIU Consent Request ${c.consentId.slice(0, 8)}... sent to ${patient.abhaAddress}'s PHR App (Awaiting Patient Approval).`);
      await loadPatientAbdmData();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to raise HIU consent request.');
    } finally {
      setBusy(false);
    }
  };

  const handleHiuAction = async (consentId: string, action: 'APPROVE' | 'DENY' | 'REVOKE' | 'EXPIRE') => {
    setBusy(true);
    try {
      let updated: AbdmConsentArtifactDto;
      if (action === 'APPROVE') {
        updated = await abdmGatewayApi.approveHiuConsent(hospitalId, consentId);
        setActiveTimelineConsent(updated);
        notify('ok', 'Patient APPROVED consent via PHR App. Decrypted external FHIR R4 records via ECDH + AES-256-GCM.');
      } else if (action === 'DENY') {
        updated = await abdmGatewayApi.denyHiuConsent(hospitalId, consentId);
        setActiveTimelineConsent(null);
        notify('ok', 'Patient DENIED consent. Zero external health records transferred (logged in CERT-In audit).');
      } else if (action === 'REVOKE') {
        updated = await abdmGatewayApi.revokeHiuConsent(hospitalId, consentId);
        if (activeTimelineConsent?.consentId === consentId) setActiveTimelineConsent(null);
        notify('ok', 'Patient REVOKED consent! Decrypted external records IMMEDIATELY PURGED per NHA M3 & DPDP Act.');
      } else {
        updated = await abdmGatewayApi.expireHiuConsent(hospitalId, consentId);
        if (activeTimelineConsent?.consentId === consentId) setActiveTimelineConsent(null);
        notify('ok', 'Consent EXPIRED! Cached external records IMMEDIATELY PURGED & viewer locked.');
      }
      await loadPatientAbdmData();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Consent lifecycle transition failed.');
    } finally {
      setBusy(false);
    }
  };

  const parsedTimeline: {
    recordId: string;
    sourceHip: string;
    hiType: string;
    date: string;
    doctor: string;
    summary: string;
  }[] = (() => {
    if (!activeTimelineConsent?.decryptedTimelineJson) return [];
    try {
      return JSON.parse(activeTimelineConsent.decryptedTimelineJson);
    } catch {
      return [];
    }
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-black truncate">
                  ABDM Patient Consent & Health Records — {patient.fullName}
                </h2>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-teal-500/20 text-teal-200 border border-teal-400/30">
                  {patient.hospitalPID}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">
                HFR: <b className="font-mono text-indigo-200">{tenant?.hfrFacilityId || 'IN2910004821'}</b> •{' '}
                {isAbhaVerified ? (
                  <span className="text-emerald-300 font-mono">
                    ABHA: {patient.abhaNumber} ({patient.abhaAddress}) VERIFIED
                  </span>
                ) : (
                  <span className="text-amber-300">ABHA Not Yet Verified</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadPatientAbdmData}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="bg-slate-100 px-5 pt-2.5 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'CONSENT_CARD', label: `1. Patient Consent & ABHA Card (${consentLedger.length})`, icon: UserCheck },
              { id: 'M2_HIP', label: `2. M2 Share Records / FHIR R4 (${careContexts.length})`, icon: FileCode2 },
              { id: 'M3_HIU', label: `3. M3 External Hospital Records (${hiuConsents.length})`, icon: Stethoscope },
            ] as { id: DrawerTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-t-xl text-xs font-bold flex items-center gap-1.5 border-t border-x whitespace-nowrap transition ${
                  active
                    ? 'bg-white text-indigo-800 border-slate-200 -mb-px pb-2.5 shadow-xs'
                    : 'bg-slate-200/60 text-slate-600 border-transparent hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4 bg-slate-50/50">
          {toast && (
            <div
              className={`px-4 py-3 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                toast.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              {toast.type === 'ok' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{toast.msg}</span>
            </div>
          )}

          {/* TAB 1: ABHA DIGITAL CARD + EXPLICIT PATIENT CONSENT LEDGER */}
          {tab === 'CONSENT_CARD' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Digital ABHA Card & M2 Opt-In Toggle */}
              <div className="lg:col-span-5 space-y-3">
                <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-teal-950 text-white rounded-2xl p-4 shadow-md space-y-3 border border-indigo-700/50">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-teal-300">
                    <span>Ayushman Bharat Health Account</span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                      {isAbhaVerified ? 'KYC VERIFIED' : 'UNLINKED'}
                    </span>
                  </div>

                  {isAbhaVerified ? (
                    <div className="flex items-center justify-between gap-3">
                      <div className="space-y-1 text-xs min-w-0">
                        <div className="text-base font-black truncate">{patient.fullName}</div>
                        <div className="text-slate-300">
                          {patient.ageYears}Y • {patient.sexLabel} • UHID: {patient.hospitalPID}
                        </div>
                        <div className="font-mono text-emerald-300 font-bold pt-1">{patient.abhaNumber}</div>
                        <div className="font-mono text-[11px] text-teal-200">{patient.abhaAddress}</div>
                      </div>
                      <div className="bg-white p-1.5 rounded-xl shrink-0">
                        <QRCodeSVG
                          value={JSON.stringify({
                            hid: patient.abhaNumber,
                            phr: patient.abhaAddress,
                            name: patient.fullName,
                            uhid: patient.hospitalPID,
                          })}
                          size={78}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="py-3 space-y-2 text-xs text-slate-300">
                      <p>No verified ABHA is linked to this UHID yet. Link or create ABHA inside Patient Registration with explicit patient consent.</p>
                      <button
                        type="button"
                        onClick={onOpenRegistrationToLinkAbha}
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs"
                      >
                        Link / Create ABHA in Patient Profile →
                      </button>
                    </div>
                  )}
                </div>

                {/* Live M2 Sharing Privacy Toggle */}
                <div
                  className={`rounded-2xl border p-4 space-y-2.5 ${
                    shareOptIn ? 'bg-emerald-50/70 border-emerald-200' : 'bg-amber-50 border-amber-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-indigo-600" />
                      M2 Health Record Sharing Preference
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        shareOptIn ? 'bg-emerald-200 text-emerald-900' : 'bg-amber-200 text-amber-900'
                      }`}
                    >
                      {shareOptIn ? 'OPTED IN' : 'OPTED OUT'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-700 leading-relaxed">
                    {shareOptIn
                      ? 'Patient consents to link OPD/Lab/IPD bills & clinical records as ABDM Care Contexts. Any change is cryptographically logged.'
                      : 'Patient opted OUT. Hospital billing continues normally, while ABDM outbox events are marked OPTED_OUT (never shared externally).'}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busy || shareOptIn}
                      onClick={() => handleToggleM2ShareConsent(true)}
                      className="flex-1 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs font-bold"
                    >
                      Enable Sharing (Opt-In)
                    </button>
                    <button
                      type="button"
                      disabled={busy || !shareOptIn}
                      onClick={() => handleToggleM2ShareConsent(false)}
                      className="flex-1 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white text-xs font-bold"
                    >
                      Opt-Out (Hospital Private)
                    </button>
                  </div>
                </div>
              </div>

              {/* Immutable SHA-256 Patient Consent Ledger */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Signed Patient Consent Ledger (DPDP Act & NHA Audit Proof)
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500">SHA-256 Tamper-Evident</span>
                </div>
                <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                  {consentLedger.map((c) => (
                    <div key={c.consentLedgerId} className="p-3.5 text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-mono text-[10px] font-bold">
                            {c.consentCategory}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              c.patientAgreed ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {c.patientAgreed ? 'PATIENT AGREED' : 'OPTED OUT'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{c.channel}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500">
                          {new Date(c.capturedAtUtc).toLocaleString('en-IN')} UTC
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">{c.consentDeclaration}</p>
                      <div className="text-[10px] font-mono text-slate-400 flex flex-wrap gap-3">
                        <span>Operator: {c.operatorUser}</span>
                        <span>Version: {c.consentVersion}</span>
                        <span>SHA-256: {c.consentTextSha256.slice(0, 16)}...</span>
                      </div>
                    </div>
                  ))}
                  {consentLedger.length === 0 && (
                    <div className="p-8 text-center text-xs text-slate-400">
                      No consent artifacts recorded for {patient.hospitalPID} yet. Toggle M2 Consent or verify ABHA to record immutable proof.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: M2 HIP CARE CONTEXTS & CONSENT-GATED FHIR R4 */}
          {tab === 'M2_HIP' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <FileUp className="w-4 h-4 text-indigo-600" />
                      Wrap Clinical PDF / Bill into NRCeS HL7 FHIR R4 & Link to ABHA
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Explicit patient consent is enforced server-side before linking any Care Context.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSyncOutbox}
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Database className="w-3.5 h-3.5 text-teal-400" />
                    Sync Consented Billing Outbox
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <select
                    value={m2HiType}
                    onChange={(e) => setM2HiType(e.target.value)}
                    className="px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold"
                  >
                    {HI_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <input
                    value={m2Title}
                    onChange={(e) => setM2Title(e.target.value)}
                    placeholder="Document / Care Context Title"
                    className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-[11px] text-amber-950">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={m2ConsentChecked}
                      onChange={(e) => setM2ConsentChecked(e.target.checked)}
                      className="mt-0.5 rounded"
                    />
                    <span>
                      <strong>Mandatory M2 Linking Consent:</strong> Patient ({patient.fullName}) explicitly agrees to wrap and link this clinical document to their ABHA Address ({patient.abhaAddress || 'unlinked'}) under ABDM M2.
                    </span>
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCreatePdfBundle}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    Generate FHIR R4 & Link Care Context
                  </button>
                  {patient.abhaAddress && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const r = await abdmGatewayApi.simulateHipPush(hospitalId, patient.abhaAddress!, patient.fullName);
                          notify('ok', `HIP encrypted & pushed ${r.encryptedBundlesPushed} FHIR bundle(s) (${r.encryption}).`);
                        } catch (e) {
                          notify('err', e instanceof Error ? e.message : 'HIP push failed.');
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Test Encrypted HIP Push
                    </button>
                  )}
                </div>
              </div>

              {/* Care Contexts List for This Patient */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 text-xs font-bold text-slate-800">
                  Patient Care Contexts & NRCeS FHIR R4 Bundles ({careContexts.length})
                </div>
                <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {careContexts.map((cc) => (
                    <div key={cc.careContextPk} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-slate-900">
                          {cc.displayTitle}{' '}
                          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800">{cc.hiType}</span>
                        </div>
                        <div className="text-[11px] font-mono text-slate-500">
                          Ref: {cc.careContextReference} • Status:{' '}
                          <b className={cc.linkStatus === 'LINKED' ? 'text-emerald-700' : 'text-amber-700'}>{cc.linkStatus}</b>
                        </div>
                      </div>
                      {cc.documentId && (
                        <button
                          type="button"
                          onClick={async () => {
                            const doc = await abdmGatewayApi.getFhirDocument(hospitalId, cc.documentId!);
                            setInspectFhir(doc);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> Inspect FHIR R4
                        </button>
                      )}
                    </div>
                  ))}
                  {careContexts.length === 0 && (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No Care Contexts yet for {patient.hospitalPID}. Settle a bill or generate a FHIR bundle above.
                    </div>
                  )}
                </div>
              </div>

              {inspectFhir && (
                <div className="bg-slate-950 rounded-2xl overflow-hidden border border-slate-700">
                  <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-emerald-300">
                      NRCeS FHIR R4 ({inspectFhir.hiType}) • SHA-256: {inspectFhir.sha256Checksum.slice(0, 18)}...
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(inspectFhir.fhirBundleJson);
                          notify('ok', 'Copied FHIR R4 JSON.');
                        }}
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                      <button type="button" onClick={() => setInspectFhir(null)} className="text-slate-400 hover:text-white">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <pre className="p-3.5 text-[11px] font-mono text-emerald-300 max-h-56 overflow-auto">
                    {inspectFhir.fhirBundleJson}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: M3 HIU CONSENT LIFECYCLE (GRANT / DENY / REVOKE + PURGE / EXPIRE + PURGE) */}
          {tab === 'M3_HIU' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Request External Hospital Records (ABDM M3 HIU Consent Workflow)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Zero external data is accessible until the patient approves on their PHR App. Revoking or expiring immediately purges decrypted records.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200">
                    NHA M3 4-State Lifecycle: GRANTED · DENIED · REVOKED · EXPIRED
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs items-end">
                  <div className="md:col-span-4">
                    <label className="block font-bold text-slate-700 mb-1">Clinical Purpose</label>
                    <select
                      value={hiuPurpose}
                      onChange={(e) => setHiuPurpose(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white font-semibold"
                    >
                      <option value="CAREMGT">Care Management (CAREMGT)</option>
                      <option value="PATRQT">Self Requested (PATRQT)</option>
                    </select>
                  </div>
                  <div className="md:col-span-5">
                    <label className="block font-bold text-slate-700 mb-1">Requested Health Information Types</label>
                    <div className="flex flex-wrap gap-1">
                      {['OPConsultation', 'DiagnosticReport', 'DischargeSummary', 'Prescription'].map((ht) => {
                        const on = hiuTypes.includes(ht);
                        return (
                          <button
                            key={ht}
                            type="button"
                            onClick={() =>
                              setHiuTypes((prev) =>
                                prev.includes(ht) ? prev.filter((x) => x !== ht) : [...prev, ht]
                              )
                            }
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                              on ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                            }`}
                          >
                            {ht}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="md:col-span-3">
                    <button
                      type="button"
                      disabled={busy || !patient.abhaAddress}
                      onClick={handleRequestHiuConsent}
                      className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold"
                    >
                      Raise HIU Consent Request
                    </button>
                  </div>
                </div>
              </div>

              {/* Consent Artifacts with Full NHA 4-State Simulator Controls */}
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 text-xs font-bold text-slate-800">
                  Patient HIU Consent Artifacts ({hiuConsents.length})
                </div>
                <div className="divide-y divide-slate-100">
                  {hiuConsents.map((c) => (
                    <div key={c.consentId} className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900">ID: {c.consentId.slice(0, 8)}...</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                              c.status === 'GRANTED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.status === 'REQUESTED'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {c.status}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">Transfer: {c.dataTransferStatus}</span>
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Purpose: <b>{c.purposeText}</b> • Requested by: {c.requestedBy}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {c.status === 'REQUESTED' && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleHiuAction(c.consentId, 'APPROVE')}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Patient Approves & Decrypt
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleHiuAction(c.consentId, 'DENY')}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center gap-1"
                            >
                              <Ban className="w-3.5 h-3.5" /> Patient Denies
                            </button>
                          </>
                        )}
                        {c.status === 'GRANTED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setActiveTimelineConsent(c)}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> View Decrypted Records
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleHiuAction(c.consentId, 'REVOKE')}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center gap-1"
                            >
                              <Ban className="w-3.5 h-3.5" /> Revoke & Purge Data
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleHiuAction(c.consentId, 'EXPIRE')}
                              className="px-2.5 py-1.5 rounded-lg border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold flex items-center gap-1"
                            >
                              <Clock className="w-3.5 h-3.5" /> Expire & Purge
                            </button>
                          </>
                        )}
                        {(c.status === 'DENIED' || c.status === 'REVOKED' || c.status === 'EXPIRED') && (
                          <span className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            {c.status === 'DENIED' ? 'Access Denied — Zero Data Pulled' : 'Records Purged & Locked (DPDP)'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                  {hiuConsents.length === 0 && (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No external record consent requests raised for this patient yet.
                    </div>
                  )}
                </div>
              </div>

              {/* Decrypted External Clinical Timeline (ONLY visible when status === GRANTED) */}
              {activeTimelineConsent && activeTimelineConsent.status === 'GRANTED' && parsedTimeline.length > 0 && (
                <div className="bg-emerald-950 text-white rounded-2xl p-4 space-y-3 border border-emerald-700">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4" />
                      Decrypted External ABDM Clinical Timeline (ECDH + AES-256-GCM • Consent {activeTimelineConsent.consentId.slice(0, 8)}...)
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTimelineConsent(null)}
                      className="text-emerald-200 hover:text-white text-[11px]"
                    >
                      Hide Viewer
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                    {parsedTimeline.map((rec) => (
                      <div key={rec.recordId} className="bg-slate-900/90 border border-emerald-500/30 rounded-xl p-3 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                            {rec.hiType}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">{rec.date}</span>
                        </div>
                        <div className="font-bold text-white text-[11px]">{rec.sourceHip}</div>
                        <div className="text-[10px] text-teal-300">{rec.doctor}</div>
                        <p className="text-[11px] text-slate-300 pt-1">{rec.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
