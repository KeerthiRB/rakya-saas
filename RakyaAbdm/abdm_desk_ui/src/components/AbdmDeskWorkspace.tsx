'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  Building2,
  QrCode,
  FileCode2,
  FileUp,
  Stethoscope,
  Lock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  ChevronDown,
  Check,
  Send,
  KeyRound,
  Activity,
  Printer,
  Copy,
  X,
  Database,
  Sparkles,
  UserCheck,
  Globe,
} from 'lucide-react';
import {
  abdmApi,
  BridgeConfigDto,
  HfrFacilityDto,
  HprPractitionerDto,
  AadhaarOtpResponse,
  AbhaRegistryDto,
  ScanShareQrDto,
  ScanShareTokenDto,
  CareContextDto,
  FhirDocumentDto,
  ConsentArtifactDto,
  CertInAuditLogDto,
  NhaReadinessScorecardDto,
} from '@/lib/abdmApi';

type DeskTab = 'M1_ABHA' | 'M1_SCAN_SHARE' | 'M2_HIP_FHIR' | 'M3_HIU_CONSENT' | 'HFR_HPR' | 'CERTIN_AUDIT';

interface ExternalRecordEntry {
  recordId: string;
  sourceHip: string;
  hiType: string;
  date: string;
  doctor: string;
  summary: string;
  fhirProfile: string;
}

const HI_TYPES = [
  'OPConsultation',
  'DiagnosticReport',
  'DischargeSummary',
  'Prescription',
  'Invoice',
  'HealthDocumentRecord',
  'ImmunizationRecord',
  'WellnessRecord',
];

export default function AbdmDeskWorkspace() {
  const searchParams = useSearchParams();
  const initHosp = Number(searchParams.get('hospitalId') || '1') || 1;
  const initPid = searchParams.get('pid') || '';
  const initName = searchParams.get('name') || '';
  const initTab = (searchParams.get('tab') as DeskTab) || 'M1_ABHA';

  const [activeTab, setActiveTab] = useState<DeskTab>(initTab);
  const [hospitalId, setHospitalId] = useState<number>(initHosp);
  const [isFacilityOpen, setIsFacilityOpen] = useState(false);

  // Core state
  const [config, setConfig] = useState<BridgeConfigDto | null>(null);
  const [facilities, setFacilities] = useState<HfrFacilityDto[]>([]);
  const [practitioners, setPractitioners] = useState<HprPractitionerDto[]>([]);
  const [abhaList, setAbhaList] = useState<AbhaRegistryDto[]>([]);
  const [scanQr, setScanQr] = useState<ScanShareQrDto | null>(null);
  const [scanQueue, setScanQueue] = useState<ScanShareTokenDto[]>([]);
  const [careContexts, setCareContexts] = useState<CareContextDto[]>([]);
  const [consents, setConsents] = useState<ConsentArtifactDto[]>([]);
  const [auditLogs, setAuditLogs] = useState<CertInAuditLogDto[]>([]);
  const [readiness, setReadiness] = useState<NhaReadinessScorecardDto | null>(null);

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // M1 ABHA Aadhaar OTP Enrollment
  const [aadhaarNo, setAadhaarNo] = useState('4298 6120 7741');
  const [otpRes, setOtpRes] = useState<AadhaarOtpResponse | null>(null);
  const [otpCode, setOtpCode] = useState('123456');
  const [enrolMobile, setEnrolMobile] = useState('9845123490');
  const [enrolName, setEnrolName] = useState(initName || 'Ramesh Patil');
  const [enrolGender, setEnrolGender] = useState('M');
  const [enrolYob, setEnrolYob] = useState(1986);
  const [enrolPid, setEnrolPid] = useState(initPid);
  const [enrolSchemeCard, setEnrolSchemeCard] = useState('PMJAY-KA-2026-88412');

  // M1 Existing ABHA Verification
  const [verifyInput, setVerifyInput] = useState('ramesh.patil@abdm');
  const [verifyPid, setVerifyPid] = useState(initPid);
  const [verifyName, setVerifyName] = useState(initName || 'Ramesh Patil');

  // M2 PDF-to-FHIR R4 Upload Form
  const [pdfPid, setPdfPid] = useState(initPid || 'SAN-2026-0001');
  const [pdfPatName, setPdfPatName] = useState(initName || 'Ramesh Patil');
  const [pdfAbhaAddr, setPdfAbhaAddr] = useState('');
  const [pdfHiType, setPdfHiType] = useState('DischargeSummary');
  const [pdfTitle, setPdfTitle] = useState('IPD Discharge Summary — Post-Op Recovery');
  const [pdfNotes, setPdfNotes] = useState('Admitted for acute appendicitis; laparoscopic appendectomy performed under GA; discharged stable on oral antibiotics.');
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfBase64, setPdfBase64] = useState('');
  const [inspectFhir, setInspectFhir] = useState<FhirDocumentDto | null>(null);
  const [linkModalCc, setLinkModalCc] = useState<CareContextDto | null>(null);
  const [linkAbhaAddr, setLinkAbhaAddr] = useState('');

  // M3 HIU Consent Request Form
  const [hiuAbhaAddr, setHiuAbhaAddr] = useState('');
  const [hiuPatName, setHiuPatName] = useState('');
  const [hiuPurpose, setHiuPurpose] = useState('CAREMGT');
  const [hiuHiTypes, setHiuHiTypes] = useState<string[]>(['OPConsultation', 'DiagnosticReport', 'DischargeSummary', 'Prescription']);
  const [selectedTimelineConsent, setSelectedTimelineConsent] = useState<ConsentArtifactDto | null>(null);

  // HFR / HPR Forms
  const [newHprId, setNewHprId] = useState('');
  const [newDocName, setNewDocName] = useState('');
  const [newDocReg, setNewDocReg] = useState('');
  const [newDocSpec, setNewDocSpec] = useState('');

  const currentFacility = facilities.find((f) => f.hospitalId === hospitalId) || facilities[0] || null;

  const notify = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 6500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, facs, pracs, abhas, qr, queue, ccs, cons, logs, rdy] = await Promise.all([
        abdmApi.getConfig(),
        abdmApi.getFacilities(),
        abdmApi.getPractitioners(hospitalId),
        abdmApi.getAbhaRegistry(hospitalId),
        abdmApi.getScanShareQr(hospitalId),
        abdmApi.getScanShareQueue(hospitalId),
        abdmApi.getCareContexts(hospitalId),
        abdmApi.getConsents(hospitalId),
        abdmApi.getAuditLogs(hospitalId),
        abdmApi.getReadiness(),
      ]);
      setConfig(cfg);
      setFacilities(facs);
      setPractitioners(pracs);
      setAbhaList(abhas);
      setScanQr(qr);
      setScanQueue(queue);
      setCareContexts(ccs);
      setConsents(cons);
      setAuditLogs(logs);
      setReadiness(rdy);

      if (abhas.length > 0 && !pdfAbhaAddr) setPdfAbhaAddr(abhas[0].abhaAddress);
      if (abhas.length > 0 && !hiuAbhaAddr) {
        setHiuAbhaAddr(abhas[0].abhaAddress);
        setHiuPatName(abhas[0].fullName);
      }
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to connect to Rakya ABDM Service (:5180)');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleModeChange = async (mode: string) => {
    try {
      const updated = await abdmApi.updateMode(mode);
      setConfig(updated);
      notify('ok', `Cloud ABDM Gateway switched to ${updated.abdmMode} mode (X-CM-ID: ${updated.cmId}).`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to switch mode');
    }
  };

  const handleRequestOtp = async () => {
    try {
      const res = await abdmApi.requestAadhaarOtp({
        hospitalId,
        aadhaarNumber: aadhaarNo,
        hospitalPID: enrolPid || undefined,
      });
      setOtpRes(res);
      notify('ok', res.message);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'OTP request failed');
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpRes) return;
    try {
      const created = await abdmApi.verifyAadhaarOtp({
        hospitalId,
        txnId: otpRes.txnId,
        otp: otpCode,
        mobileNumber: enrolMobile,
        patientName: enrolName,
        gender: enrolGender,
        yearOfBirth: enrolYob,
        hospitalPID: enrolPid || undefined,
        schemeCardNumber: enrolSchemeCard || undefined,
      });
      setOtpRes(null);
      setPdfAbhaAddr(created.abhaAddress);
      setHiuAbhaAddr(created.abhaAddress);
      setHiuPatName(created.fullName);
      notify(
        'ok',
        `ABHA Created & Verified: ${created.abhaNumber} (${created.abhaAddress}). ${created.fintalCallbackMessage || ''}`
      );
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'OTP verification failed');
    }
  };

  const handleVerifyExistingAbha = async () => {
    try {
      const res = await abdmApi.verifyExistingAbha({
        hospitalId,
        abhaInput: verifyInput,
        hospitalPID: verifyPid || undefined,
        patientName: verifyName || undefined,
      });
      notify('ok', `Verified ${res.abhaNumber} (${res.abhaAddress}). ${res.fintalCallbackMessage || ''}`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'ABHA verification failed');
    }
  };

  const handleSimulateScan = async () => {
    try {
      const tok = await abdmApi.simulatePatientScan({ hospitalId });
      notify('ok', `Scan & Share Token #${tok.tokenNumber} issued for ${tok.patientName} (${tok.abhaAddress})!`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to simulate scan');
    }
  };

  const handleClaimToken = async (tokenId: number) => {
    try {
      const claimed = await abdmApi.claimScanShareToken(tokenId);
      notify('ok', `Token #${claimed.tokenNumber} accepted & registered in Fintal Core as UHID: ${claimed.linkedHospitalPID}!`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to claim token');
    }
  };

  const handleSyncFintalOutbox = async () => {
    try {
      const res = await abdmApi.syncFromFintal(hospitalId);
      notify('ok', `Pulled ${res.pulled} Fintal outbox event(s) -> generated ${res.fhirBundlesCreated} NRCeS HL7 FHIR R4 bundle(s).`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Outbox sync failed');
    }
  };

  const handlePdfFilePick = (file: File | null) => {
    if (!file) return;
    setPdfFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const b64 = result.includes(',') ? result.split(',')[1] : result;
      setPdfBase64(b64);
    };
    reader.readAsDataURL(file);
  };

  const handleAttachSamplePdf = () => {
    const minimalPdf = '%PDF-1.4\n1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] >> endobj\n%%EOF';
    setPdfFileName(`Discharge_Summary_${pdfPid || 'SAN'}.pdf`);
    setPdfBase64(btoa(minimalPdf));
  };

  const handleCreatePdfFhir = async () => {
    try {
      const cc = await abdmApi.createCareContextWithPdf({
        hospitalId,
        hospitalPID: pdfPid,
        patientName: pdfPatName,
        abhaAddress: pdfAbhaAddr || undefined,
        hiType: pdfHiType,
        displayTitle: pdfTitle,
        clinicalNotes: pdfNotes,
        doctorName: practitioners[0]?.doctorName || 'Dr. S. B. Sonnad',
        hprDoctorId: practitioners[0]?.hprDoctorId || '19-4821-0001-0001',
        pdfFileName: pdfFileName || undefined,
        pdfBase64: pdfBase64 || undefined,
        autoLinkToAbha: !!pdfAbhaAddr,
      });
      notify('ok', `Built NRCeS FHIR R4 ${cc.hiType} bundle (${cc.careContextReference}) • Status: ${cc.linkStatus}`);
      setPdfFileName('');
      setPdfBase64('');
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to create FHIR bundle');
    }
  };

  const handleLinkCareContext = async () => {
    if (!linkModalCc || !linkAbhaAddr.trim()) return;
    try {
      const updated = await abdmApi.linkCareContext(linkModalCc.careContextPk, {
        abhaAddress: linkAbhaAddr.trim(),
        linkMode: 'DIRECT',
      });
      setLinkModalCc(null);
      notify('ok', `Care Context ${updated.careContextReference} linked to ${updated.abhaAddress}!`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Care context link failed');
    }
  };

  const handleSimulateHipPush = async () => {
    try {
      const addr = abhaList[0]?.abhaAddress || 'ramesh.patil@abdm';
      const res = await abdmApi.simulateHipConsentPush({
        hospitalId,
        patientAbhaAddress: addr,
        patientName: abhaList[0]?.fullName || 'Verified Patient',
        requestingHiuName: 'Narayana Health Bengaluru (HIU)',
      });
      notify('ok', `HIP Consent ${res.consentId.slice(0, 8)}... GRANTED -> Pushed ${res.encryptedBundlesPushed} FHIR bundle(s) via ${res.encryption}.`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'HIP consent push failed');
    }
  };

  const handleCreateHiuConsent = async () => {
    try {
      const c = await abdmApi.createHiuConsent({
        hospitalId,
        patientAbhaAddress: hiuAbhaAddr || 'ramesh.patil@abdm',
        patientName: hiuPatName || 'ABHA Citizen',
        purposeCode: hiuPurpose,
        hiTypes: hiuHiTypes,
        requestedBy: practitioners[0]?.doctorName || 'Dr. S. B. Sonnad',
      });
      notify('ok', `M3 HIU Consent Request sent to ${c.patientAbhaAddress} PHR App (ID: ${c.consentId.slice(0, 8)}...).`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'HIU consent request failed');
    }
  };

  const handleApproveFetchHiu = async (consentId: string) => {
    try {
      const updated = await abdmApi.approveAndFetchHiu(consentId);
      setSelectedTimelineConsent(updated);
      notify('ok', `Patient approved consent -> HIU fetched & decrypted external FHIR R4 records via AES-256-GCM!`);
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'HIU record fetch failed');
    }
  };

  const handleAddPractitioner = async () => {
    if (!newHprId.trim() || !newDocName.trim()) return;
    try {
      await abdmApi.savePractitioner({
        hospitalId,
        hprDoctorId: newHprId.trim(),
        doctorName: newDocName.trim(),
        medicalCouncilRegNo: newDocReg.trim(),
        specialization: newDocSpec.trim(),
      });
      setNewHprId('');
      setNewDocName('');
      setNewDocReg('');
      setNewDocSpec('');
      notify('ok', 'HPR Doctor linked to hospital facility.');
      await loadAll();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Failed to save HPR doctor');
    }
  };

  const parseExternalTimeline = (jsonStr?: string): ExternalRecordEntry[] => {
    if (!jsonStr) return [];
    try {
      return JSON.parse(jsonStr) as ExternalRecordEntry[];
    } catch {
      return [];
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Government-Grade Cloud ABDM Bar */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800 shadow-lg print:hidden">
        <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Brand + High-Contrast White Multi-Tenant HFR Switcher */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-400 via-blue-500 to-emerald-400 flex items-center justify-center text-slate-950 font-black text-sm shadow-md">
                ABDM
              </div>
              <div className="hidden lg:block">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-sm tracking-tight text-white">RAKYA ABDM DESK</span>
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    NHA M1 • M2 • M3
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  Standalone Cloud Microservice • Zero Hospital Install
                </div>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-800 hidden xl:block shrink-0" />

            {/* High-Contrast White Popover: Multi-Tenant HFR Facility Switcher */}
            <div className="relative min-w-0">
              <button
                type="button"
                aria-label="Active HFR Facility"
                aria-expanded={isFacilityOpen}
                onClick={() => setIsFacilityOpen((o) => !o)}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl px-2.5 py-1.5 text-left transition max-w-full"
              >
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-none mb-0.5 truncate">
                    Linked HFR Facility (Single Bridge)
                  </div>
                  <div className="text-xs font-bold text-white truncate max-w-[170px] md:max-w-[230px] xl:max-w-[280px]">
                    {currentFacility
                      ? `${currentFacility.hospitalName} (${currentFacility.hfrFacilityId})`
                      : 'Loading HFR...'}
                  </div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-300 transition-transform ${isFacilityOpen ? 'rotate-180' : ''}`} />
              </button>

              {isFacilityOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsFacilityOpen(false)} />
                  <div className="absolute left-0 mt-2 w-[380px] max-w-[92vw] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 py-2 z-50">
                    <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between whitespace-nowrap">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">
                        Switch Multi-Tenant HFR Facility
                      </span>
                      <span className="text-[10px] font-mono font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded">
                        {config?.masterBridgeId}
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {facilities.map((f) => {
                        const isSel = f.hospitalId === hospitalId;
                        return (
                          <button
                            key={f.hospitalId}
                            type="button"
                            onClick={() => {
                              setHospitalId(f.hospitalId);
                              setIsFacilityOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-2 transition ${
                              isSel ? 'bg-indigo-50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div>
                              <div className="text-xs font-extrabold text-slate-900">{f.hospitalName}</div>
                              <div className="text-[11px] font-mono text-indigo-700 font-bold mt-0.5">
                                HFR: {f.hfrFacilityId} • HIP: {f.hipId}
                              </div>
                              <div className="text-[10px] text-slate-500 mt-0.5">
                                {f.city}, {f.stateName} • Counter: {f.scanShareCounterCode}
                              </div>
                            </div>
                            {isSel && <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Mode Switcher + Back to Fintal SaaS */}
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <div className="hidden lg:flex items-center bg-slate-900 border border-slate-700 rounded-xl p-0.5 text-[10px] font-bold">
              {(['SIMULATOR', 'SANDBOX', 'PRODUCTION'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleModeChange(m)}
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
              onClick={loadAll}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
              title="Refresh ABDM Data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>

            <a
              href={`http://localhost:5000/finance?hospitalId=${hospitalId}`}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-950 hover:bg-emerald-900 text-emerald-200 border border-emerald-500/50 font-bold text-xs whitespace-nowrap transition hidden sm:inline-flex items-center gap-1"
            >
              Finance Portal
            </a>

            <a
              href="http://localhost:5000/"
              className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Front Desk
            </a>
          </div>
        </div>

        {/* Navigation Sub-Bar */}
        <div className="bg-slate-900/95 border-t border-slate-800">
          <div className="max-w-[1600px] mx-auto px-4 flex items-center gap-1 overflow-x-auto py-1.5">
            {(
              [
                { id: 'M1_ABHA', label: 'M1: ABHA Enroll & Verify', icon: UserCheck },
                { id: 'M1_SCAN_SHARE', label: 'M1: Scan & Share Desk', icon: QrCode },
                { id: 'M2_HIP_FHIR', label: 'M2: HIP Care Contexts & FHIR R4', icon: FileCode2 },
                { id: 'M3_HIU_CONSENT', label: 'M3: HIU Consent & Records', icon: Stethoscope },
                { id: 'HFR_HPR', label: 'HFR & HPR Registry', icon: Building2 },
                { id: 'CERTIN_AUDIT', label: 'CERT-In Audit & NHA Readiness', icon: ShieldCheck },
              ] as { id: DeskTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                    activeTab === t.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1600px] w-full mx-auto px-4 py-5 space-y-4 flex-1">
        {/* Cloud Perimeter Info Strip */}
        <div className="bg-white border border-indigo-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 font-bold flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" /> 100% Cloud Web Microservice (:5180)
            </span>
            <span className="text-slate-700 font-medium">
              Bridge: <b className="font-mono text-slate-900">{config?.masterBridgeId || 'FINTAL-CLOUD-BRIDGE-01'}</b> •{' '}
              HFR: <b className="font-mono text-indigo-700">{currentFacility?.hfrFacilityId}</b> •{' '}
              Region: <b>{config?.cloudRegion}</b>
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-semibold text-emerald-700">
            <Lock className="w-3.5 h-3.5" />
            RSA-2048 OAEP • Zero Aadhaar Stored • Isolated DB (rakya_abdm)
          </div>
        </div>

        {/* Toast */}
        {toast && (
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-bold border shadow-sm print:hidden ${
              toast.type === 'ok'
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* TAB 1: M1 ABHA ENROLLMENT & VERIFICATION */}
        {activeTab === 'M1_ABHA' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Create ABHA via Aadhaar OTP (RSA-OAEP) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-indigo-600" />
                      M1: Create ABHA via Aadhaar OTP (ABDM V3)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Encrypts Aadhaar in-memory with RSA/ECB/OAEPWithSHA-1AndMGF1Padding — never persisted in DB.
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold whitespace-nowrap">
                    Zero Aadhaar DB
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">12-Digit Aadhaar Number</label>
                    <input
                      type="text"
                      value={aadhaarNo}
                      onChange={(e) => setAadhaarNo(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono font-bold"
                      placeholder="XXXX XXXX XXXX"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Fintal Hospital UHID (Optional Auto-Link)</label>
                    <input
                      type="text"
                      value={enrolPid}
                      onChange={(e) => setEnrolPid(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                      placeholder="e.g. SAN-2026-0001"
                    />
                  </div>
                </div>

                {!otpRes ? (
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Encrypt Aadhaar (RSA-OAEP) & Request NHA OTP
                  </button>
                ) : (
                  <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-indigo-950">Step 2: Enter Aadhaar OTP (Demo: {otpRes.demoOtpHint})</span>
                      <span className="font-mono text-[10px] text-indigo-700">Txn: {otpRes.txnId.slice(0, 8)}...</span>
                    </div>
                    <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-indigo-100 font-mono text-[10px] text-slate-600 truncate">
                      RSA-2048 Ciphertext Sent: {otpRes.ciphertextPreview}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">6-Digit OTP</label>
                        <input value={otpCode} onChange={(e) => setOtpCode(e.target.value)} className="w-full px-2.5 py-1.5 border border-indigo-300 rounded-lg font-mono font-bold bg-white" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Patient Name</label>
                        <input value={enrolName} onChange={(e) => setEnrolName(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Mobile Number</label>
                        <input value={enrolMobile} onChange={(e) => setEnrolMobile(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono bg-white" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Gender</label>
                        <select value={enrolGender} onChange={(e) => setEnrolGender(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white">
                          <option value="M">Male</option>
                          <option value="F">Female</option>
                          <option value="O">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Birth Year</label>
                        <input type="number" value={enrolYob} onChange={(e) => setEnrolYob(Number(e.target.value))} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono bg-white" />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">PM-JAY Card # (Opt)</label>
                        <input value={enrolSchemeCard} onChange={(e) => setEnrolSchemeCard(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono bg-white" />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyOtp}
                      className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Verify OTP, Generate ABHA & Push Callback to Fintal
                    </button>
                  </div>
                )}
              </div>

              {/* Verify Existing ABHA Number or ABHA Address */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    M1: Verify Existing ABHA Number / ABHA Address
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verifies returning patient ABHA credentials via ABDM V3 and updates Fintal UHID via HTTP callback.
                  </p>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">ABHA Number (14-digit) or ABHA Address</label>
                    <input
                      type="text"
                      value={verifyInput}
                      onChange={(e) => setVerifyInput(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                      placeholder="91-1234-5678-9012 or name@abdm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Patient Full Name</label>
                      <input
                        type="text"
                        value={verifyName}
                        onChange={(e) => setVerifyName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Link to Fintal UHID (Optional)</label>
                      <input
                        type="text"
                        value={verifyPid}
                        onChange={(e) => setVerifyPid(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono"
                        placeholder="e.g. SAN-2026-0001"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleVerifyExistingAbha}
                    className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Verify ABHA & Sync to Fintal Core
                  </button>
                </div>
              </div>
            </div>

            {/* Verified ABHA Registry Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Verified ABHA Profiles for {currentFacility?.hospitalName} ({abhaList.length})
                </h3>
                <span className="text-[11px] font-mono text-slate-500">HFR: {currentFacility?.hfrFacilityId}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-4 py-2.5">ABHA Number</th>
                      <th className="px-4 py-2.5">ABHA Address</th>
                      <th className="px-4 py-2.5">Patient & Demographics</th>
                      <th className="px-4 py-2.5">Fintal UHID</th>
                      <th className="px-4 py-2.5">Auth Method</th>
                      <th className="px-4 py-2.5">Fintal Sync</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {abhaList.map((a) => (
                      <tr key={a.abhaIdPk} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-mono font-bold text-indigo-800">{a.abhaNumber}</td>
                        <td className="px-4 py-2.5 font-mono text-slate-700">{a.abhaAddress}</td>
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900">{a.fullName}</div>
                          <div className="text-[11px] text-slate-500">{a.gender} • YOB {a.yearOfBirth} • {a.mobileMasked}</div>
                        </td>
                        <td className="px-4 py-2.5 font-mono font-semibold text-teal-700">{a.hospitalPID || '—'}</td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">{a.authMethod}</span>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            a.fintalSyncStatus === 'SYNCED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {a.fintalSyncStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {abhaList.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          No ABHA profiles verified for this facility yet. Enroll or verify an ABHA above to test live Fintal callback!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: M1 SCAN & SHARE RECEPTION COUNTER */}
        {activeTab === 'M1_SCAN_SHARE' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Official Hospital HFR Desk QR Standee */}
            <div className="bg-white rounded-2xl border-2 border-indigo-200 p-5 shadow-xs flex flex-col items-center text-center space-y-3">
              <div className="w-full flex items-center justify-between text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-900 font-extrabold">NHA Scan & Share QR</span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold flex items-center gap-1 print:hidden"
                >
                  <Printer className="w-3 h-3" /> Print Standee
                </button>
              </div>
              <h3 className="text-base font-black text-slate-900">{scanQr?.hospitalName}</h3>
              <p className="text-xs text-slate-500">
                Scan with <b>ABHA App / Aarogya Setu / DRIEFCASE</b> for express paperless OPD token
              </p>

              <div className="p-4 bg-white rounded-2xl border-2 border-slate-900 shadow-md">
                {scanQr && <QRCodeSVG value={scanQr.qrPayloadJson} size={200} level="M" />}
              </div>

              <div className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] font-mono text-left space-y-1">
                <div><b>HFR ID:</b> {scanQr?.hfrFacilityId}</div>
                <div><b>HIP ID:</b> {scanQr?.hipId}</div>
                <div><b>Counter:</b> {scanQr?.counterCode}</div>
                <div className="truncate"><b>Webhook:</b> {scanQr?.bridgeWebhookEndpoint}</div>
              </div>

              <button
                type="button"
                onClick={handleSimulateScan}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm print:hidden"
              >
                <Sparkles className="w-4 h-4" />
                Simulate Patient ABHA App Scan (NHA Demo)
              </button>
            </div>

            {/* Live Token Queue */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden print:hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Live Scan & Share Token Queue ({scanQueue.length})</h3>
                  <p className="text-[11px] text-slate-500">Incoming <code>/v3/hip/patient/share</code> profiles → 1-click express registration into Fintal Core</p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {scanQueue.map((t) => (
                  <div key={t.tokenId} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex flex-col items-center justify-center font-black">
                        <span className="text-[9px] uppercase opacity-80">Token</span>
                        <span className="text-lg leading-none">#{t.tokenNumber}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-slate-900">{t.patientName}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.queueStatus === 'REGISTERED_IN_HMIS' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {t.queueStatus}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-indigo-700 mt-0.5">{t.abhaNumber} • {t.abhaAddress}</div>
                        <div className="text-[11px] text-slate-500">{t.gender} • YOB {t.yearOfBirth} • 📞 {t.mobile} • {t.addressLine}</div>
                      </div>
                    </div>

                    {t.queueStatus === 'WAITING' ? (
                      <button
                        type="button"
                        onClick={() => handleClaimToken(t.tokenId)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Accept & Register in Fintal
                      </button>
                    ) : (
                      <div className="text-right">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">Registered in Fintal</div>
                        <div className="font-mono text-xs font-extrabold text-teal-700">{t.linkedHospitalPID}</div>
                      </div>
                    )}
                  </div>
                ))}
                {scanQueue.length === 0 && (
                  <div className="p-10 text-center text-xs text-slate-400">
                    Queue is empty. Click <b>Simulate Patient ABHA App Scan</b> on the left to test the NHA Scan & Share webhook!
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: M2 HIP CARE CONTEXTS & NRCeS HL7 FHIR R4 */}
        {activeTab === 'M2_HIP_FHIR' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Auto-Sync from Fintal Outbox */}
              <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-2xl p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30 text-[10px] font-bold">
                    Decoupled Outbox Pull
                  </span>
                  <h3 className="text-base font-extrabold">Sync Fintal Visits & Bills → FHIR R4</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Pulls pending <code className="px-1 py-0.5 rounded bg-white/10 font-mono text-teal-200">rt_integration_outbox</code> events from Fintal Core over HTTP and builds NRCeS HL7 FHIR R4 bundles (<code className="px-1 py-0.5 rounded bg-white/10 font-mono text-indigo-200">Invoice</code>, <code className="px-1 py-0.5 rounded bg-white/10 font-mono text-indigo-200">OPConsultation</code>, <code className="px-1 py-0.5 rounded bg-white/10 font-mono text-indigo-200">DiagnosticReport</code>, <code className="px-1 py-0.5 rounded bg-white/10 font-mono text-indigo-200">DischargeSummary</code>) with zero DB coupling.
                  </p>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={handleSyncFintalOutbox}
                    className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-2"
                  >
                    <Database className="w-4 h-4" />
                    Pull Fintal Outbox & Build FHIR Bundles
                  </button>
                  <button
                    type="button"
                    onClick={handleSimulateHipPush}
                    className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Simulate External HIU Consent & Encrypted Push
                  </button>
                </div>
              </div>

              {/* Attach PDF Discharge Summary / Lab Report -> NRCeS FHIR R4 */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <FileUp className="w-4 h-4 text-indigo-600" />
                      Wrap Discharge Summary / Lab PDF into NRCeS HL7 FHIR R4 Bundle
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Allows hospitals to share existing clinical PDFs over ABDM immediately without waiting for full doctor EMR charting.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Fintal UHID</label>
                    <input value={pdfPid} onChange={(e) => setPdfPid(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Patient Name</label>
                    <input value={pdfPatName} onChange={(e) => setPdfPatName(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">ABHA Address (Auto-Link)</label>
                    <input value={pdfAbhaAddr} onChange={(e) => setPdfAbhaAddr(e.target.value)} placeholder="patient@abdm" className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NHA HI Type</label>
                    <select value={pdfHiType} onChange={(e) => setPdfHiType(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white font-semibold">
                      {HI_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Care Context Display Title</label>
                    <input value={pdfTitle} onChange={(e) => setPdfTitle(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Clinical Summary / Notes</label>
                    <input value={pdfNotes} onChange={(e) => setPdfNotes(e.target.value)} className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg" />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 text-xs">
                    <label className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 font-bold text-slate-700 cursor-pointer">
                      Choose PDF File
                      <input type="file" accept="application/pdf" className="hidden" onChange={(e) => handlePdfFilePick(e.target.files?.[0] || null)} />
                    </label>
                    <button type="button" onClick={handleAttachSamplePdf} className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold border border-indigo-200">
                      Use Sample PDF
                    </button>
                    {pdfFileName && <span className="font-mono text-[11px] text-emerald-700 font-bold">📎 {pdfFileName}</span>}
                  </div>
                  <button
                    type="button"
                    onClick={handleCreatePdfFhir}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <FileCode2 className="w-4 h-4" />
                    Generate FHIR R4 Bundle & Link
                  </button>
                </div>
              </div>
            </div>

            {/* Care Contexts & FHIR Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">
                  M2 HIP Care Contexts & NRCeS FHIR R4 Bundles ({careContexts.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-4 py-2.5">Care Context Ref</th>
                      <th className="px-4 py-2.5">Patient / ABHA</th>
                      <th className="px-4 py-2.5">HI Type & Title</th>
                      <th className="px-4 py-2.5">Doctor (HPR)</th>
                      <th className="px-4 py-2.5">Link Status</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {careContexts.map((cc) => (
                      <tr key={cc.careContextPk} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-mono font-bold text-slate-900">{cc.careContextReference}</td>
                        <td className="px-4 py-2.5">
                          <div className="font-bold text-slate-900">{cc.patientName} <span className="font-mono text-[10px] text-slate-400">({cc.hospitalPID})</span></div>
                          <div className="font-mono text-[11px] text-indigo-700">{cc.abhaAddress || 'Not linked to ABHA yet'}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold text-[10px]">{cc.hiType}</span>
                            {cc.hasPdfAttachment && <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-bold text-[10px]">PDF</span>}
                          </div>
                          <div className="text-[11px] text-slate-600 mt-0.5 truncate max-w-[280px]">{cc.displayTitle}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-800">{cc.doctorName || 'Consultant'}</div>
                          <div className="font-mono text-[10px] text-slate-400">{cc.hprDoctorId || '—'}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            cc.linkStatus === 'LINKED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {cc.linkStatus}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {cc.linkStatus !== 'LINKED' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setLinkModalCc(cc);
                                  setLinkAbhaAddr(abhaList[0]?.abhaAddress || 'ramesh.patil@abdm');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                              >
                                Link ABHA
                              </button>
                            )}
                            {cc.documentId && (
                              <button
                                type="button"
                                onClick={async () => setInspectFhir(await abdmApi.getFhirDocument(cc.documentId!))}
                                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] flex items-center gap-1"
                              >
                                <FileCode2 className="w-3 h-3" /> FHIR R4 JSON
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {careContexts.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                          Click <b>Pull Fintal Outbox & Build FHIR Bundles</b> above to ingest hospital receipts & generate NRCeS FHIR R4 records!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: M3 HIU CONSENT MANAGER & EXTERNAL RECORDS */}
        {activeTab === 'M3_HIU_CONSENT' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Raise HIU Consent Request */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-indigo-600" />
                  M3: Raise HIU Patient Consent Request
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Request longitudinal records from other ABDM hospitals/labs with patient PHR approval.
                </p>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Patient ABHA Address</label>
                <input value={hiuAbhaAddr} onChange={(e) => setHiuAbhaAddr(e.target.value)} placeholder="patient@abdm" className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Patient Name</label>
                <input value={hiuPatName} onChange={(e) => setHiuPatName(e.target.value)} placeholder="Patient Name" className="w-full px-3 py-2 border border-slate-300 rounded-xl" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Purpose of Use</label>
                <select value={hiuPurpose} onChange={(e) => setHiuPurpose(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white">
                  <option value="CAREMGT">Care Management (CAREMGT)</option>
                  <option value="PATRQT">Self Requested (PATRQT)</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Requested HI Types</label>
                <div className="flex flex-wrap gap-1.5">
                  {HI_TYPES.slice(0, 6).map((t) => {
                    const active = hiuHiTypes.includes(t);
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setHiuHiTypes((prev) => active ? prev.filter((x) => x !== t) : [...prev, t])}
                        className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${
                          active ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                      >
                        {t}
                      </button>
                    );
                  })}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCreateHiuConsent}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                Send Consent Request to Patient PHR App
              </button>
            </div>

            {/* Consents List & Decrypted External Records Viewer */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 font-extrabold text-sm text-slate-900">
                  Active Consent Artifacts — HIU Outgoing & HIP Incoming ({consents.length})
                </div>
                <div className="divide-y divide-slate-100">
                  {consents.map((c) => (
                    <div key={c.consentPk} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                            c.direction === 'HIU_OUTGOING' ? 'bg-indigo-100 text-indigo-800' : 'bg-teal-100 text-teal-800'
                          }`}>{c.direction}</span>
                          <span className="font-mono font-bold text-slate-900">{c.patientAbhaAddress}</span>
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            c.status === 'GRANTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>{c.status} • {c.dataTransferStatus}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Consent ID: <span className="font-mono">{c.consentId.slice(0, 12)}...</span> • Purpose: {c.purposeText} • Requested by: {c.requestedBy}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {c.direction === 'HIU_OUTGOING' && c.status === 'REQUESTED' && (
                          <button
                            type="button"
                            onClick={() => handleApproveFetchHiu(c.consentId)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                          >
                            Simulate PHR Approval & Decrypt Records
                          </button>
                        )}
                        {c.decryptedTimelineJson && (
                          <button
                            type="button"
                            onClick={() => setSelectedTimelineConsent(c)}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold"
                          >
                            View External Timeline
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {consents.length === 0 && (
                    <div className="p-8 text-center text-xs text-slate-400">
                      No consent artifacts yet. Raise a consent request on the left to demonstrate M3 HIU record retrieval.
                    </div>
                  )}
                </div>
              </div>

              {selectedTimelineConsent && selectedTimelineConsent.decryptedTimelineJson && (
                <div className="bg-white rounded-2xl border-2 border-emerald-300 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-extrabold text-emerald-950 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-emerald-600" />
                        Decrypted External Hospital Health Records — {selectedTimelineConsent.patientAbhaAddress}
                      </h4>
                      <p className="text-[11px] text-emerald-700">
                        Decrypted via Fidelius ECDH + AES-256-GCM • {selectedTimelineConsent.externalSourceHip}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {parseExternalTimeline(selectedTimelineConsent.decryptedTimelineJson).map((r) => (
                      <div key={r.recordId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">{r.hiType}</span>
                            <span className="font-extrabold text-slate-900">{r.sourceHip}</span>
                          </div>
                          <span className="font-mono text-[11px] text-slate-500">{r.date} • {r.doctor}</span>
                        </div>
                        <p className="text-slate-700 font-medium">{r.summary}</p>
                        <div className="font-mono text-[10px] text-slate-400">FHIR Profile: {r.fhirProfile}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: HFR & HPR REGISTRY */}
        {activeTab === 'HFR_HPR' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Single Master Bridge ID → Multi-Tenant HFR Facilities ({facilities.length})
                </h3>
                <p className="text-xs text-slate-500">
                  One NHA-certified Cloud Bridge (<b className="font-mono">{config?.masterBridgeId}</b>) dynamically routes all SaaS hospitals by HFR Facility ID.
                </p>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {facilities.map((f) => (
                  <div key={f.hospitalId} className="p-3.5 flex items-center justify-between gap-2 bg-white">
                    <div>
                      <div className="font-extrabold text-slate-900">{f.hospitalName} ({f.hospitalCode})</div>
                      <div className="font-mono text-[11px] text-indigo-700 font-bold">
                        HFR: {f.hfrFacilityId} • HIP: {f.hipId} • HIU: {f.hiuId}
                      </div>
                      <div className="text-[11px] text-slate-500">{f.city}, {f.stateName} • KPME: {f.kpmeLicenseNo}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                      {f.softwareLinkedStatus}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Linked HPR Practitioners — {currentFacility?.hospitalName} ({practitioners.length})
                </h3>
                <p className="text-xs text-slate-500">Healthcare Professionals Registry (HPR) doctors mapped to HFR {currentFacility?.hfrFacilityId}.</p>
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {practitioners.map((p) => (
                  <div key={p.practitionerPk} className="p-3 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{p.doctorName}</div>
                      <div className="font-mono text-[11px] text-indigo-700">HPR: {p.hprDoctorId} • {p.medicalCouncilRegNo}</div>
                      <div className="text-[11px] text-slate-500">{p.specialization}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">{p.hprStatus}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
                <input placeholder="HPR Doctor ID (e.g. 19-4821-0001-0009)" value={newHprId} onChange={(e) => setNewHprId(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono" />
                <input placeholder="Doctor Full Name" value={newDocName} onChange={(e) => setNewDocName(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 rounded-lg" />
                <input placeholder="KMC / SMC Reg No." value={newDocReg} onChange={(e) => setNewDocReg(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono" />
                <input placeholder="Specialization" value={newDocSpec} onChange={(e) => setNewDocSpec(e.target.value)} className="px-2.5 py-1.5 border border-slate-300 rounded-lg" />
              </div>
              <button type="button" onClick={handleAddPractitioner} className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold">
                + Link HPR Practitioner to {currentFacility?.hfrFacilityId}
              </button>
            </div>
          </div>
        )}

        {/* TAB 6: CERT-IN AUDIT & NHA READINESS SCORECARD */}
        {activeTab === 'CERTIN_AUDIT' && (
          <div className="space-y-4">
            {readiness && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-600" />
                      NHA Certification & CERT-In Safe-to-Host Readiness Scorecard
                    </h3>
                    <p className="text-xs text-slate-500">
                      Bridge: <b className="font-mono">{readiness.masterBridgeId}</b> • Region: <b>{readiness.cloudRegion}</b> • Log Retention: <b>180 Days (India NTP UTC)</b>
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-extrabold">
                    Zero Aadhaar Persisted: VERIFIED
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {readiness.checklist.map((item) => (
                    <div key={item.code} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">{item.milestone} • {item.code}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          item.status === 'PASS' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>{item.status}</span>
                      </div>
                      <div className="font-bold text-slate-900">{item.title}</div>
                      <div className="text-[11px] text-slate-600">{item.evidence}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Immutable 180-Day CERT-In UTC Audit Log Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" />
                  Immutable CERT-In 180-Day UTC Audit Trail ({auditLogs.length} for {currentFacility?.hospitalCode || 'Facility'} • {readiness?.auditLogsRecorded ?? auditLogs.length} Bridge Total)
                </h3>
                <span className="text-[11px] font-mono text-slate-500">RSA Key Fingerprint: {config?.rsaPublicKeyFingerprint}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-3 py-2">UTC Timestamp (ISO)</th>
                      <th className="px-3 py-2">Milestone & Action</th>
                      <th className="px-3 py-2">HFR / Endpoint</th>
                      <th className="px-3 py-2">Crypto</th>
                      <th className="px-3 py-2">SHA-256 Digest</th>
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
                        <td className="px-3 py-2 text-slate-600">{l.hfrFacilityId} • {l.endpoint}</td>
                        <td className="px-3 py-2 text-emerald-700 font-bold">{l.encryptionUsed}</td>
                        <td className="px-3 py-2 text-slate-400">{l.payloadSha256.slice(0, 14)}...</td>
                        <td className="px-3 py-2 font-sans text-slate-700">{l.summary}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Modal: Link Care Context to ABHA */}
      {linkModalCc && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">Link Care Context to Patient ABHA</h3>
              <button type="button" onClick={() => setLinkModalCc(null)}><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <p className="text-xs text-slate-600">
              Care Context: <b className="font-mono">{linkModalCc.careContextReference}</b> ({linkModalCc.hiType})
            </p>
            <input
              value={linkAbhaAddr}
              onChange={(e) => setLinkAbhaAddr(e.target.value)}
              placeholder="patient@abdm"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleLinkCareContext}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
            >
              Confirm Care Context Link (/v3/link/carecontext)
            </button>
          </div>
        </div>
      )}

      {/* Modal: NRCeS HL7 FHIR R4 JSON Inspector */}
      {inspectFhir && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold flex items-center gap-2">
                  <FileCode2 className="w-4 h-4 text-emerald-400" />
                  NRCeS India HL7 FHIR R4 Document Bundle — {inspectFhir.hiType}
                </h3>
                <div className="text-[10px] font-mono text-slate-300 mt-0.5">
                  Profile: {inspectFhir.fhirProfileUrl} • SHA-256: {inspectFhir.sha256Checksum.slice(0, 20)}...
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(inspectFhir.fhirBundleJson);
                    notify('ok', 'Copied NRCeS FHIR R4 JSON bundle to clipboard.');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy JSON
                </button>
                <button type="button" onClick={() => setInspectFhir(null)} className="p-1 hover:bg-slate-800 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <pre className="p-4 bg-slate-950 text-emerald-300 text-[11px] font-mono overflow-auto flex-1">
              {inspectFhir.fhirBundleJson}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
