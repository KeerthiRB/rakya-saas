'use client';

import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  UserPlus,
  X,
  Phone,
  MapPin,
  ShieldCheck,
  Baby,
  HeartPulse,
  ArrowRight,
  CheckCircle2,
  Sparkles,
  QrCode,
  Fingerprint,
  KeyRound,
  AlertTriangle,
  Lock,
  RefreshCw,
} from 'lucide-react';
import {
  fintalApi,
  abdmGatewayApi,
  PatientDetailDto,
  PatientGroupDto,
  RegisterPatientRequest,
  StateDto,
  DistrictDto,
  TalukDto,
  TenantDto,
  AbdmAadhaarOtpResponse,
  AbdmDedupResultDto,
  AbdmScanShareQrDto,
  AbdmScanShareTokenDto,
} from '@/data/fintalApi';

type RegMode = 'STANDARD' | 'VERIFY_ABHA' | 'CREATE_ABHA' | 'SCAN_SHARE';

const NHA_AADHAAR_CONSENT_DECLARATION =
  'I hereby declare that I am voluntarily sharing my Aadhaar number and demographic information issued by UIDAI with the National Health Authority (NHA) for creating/verifying my ABHA number. My Aadhaar is encrypted in-memory (RSA-2048 OAEP) and will NOT be stored in the hospital database.';
const NHA_VERIFY_CONSENT_DECLARATION =
  'I voluntarily agree to share my ABHA Number / ABHA Address and verified KYC profile with this hospital for single-counter patient registration, UHID de-duplication, and care delivery under ABDM.';

interface ExpressRegistrationModalProps {
  isOpen: boolean;
  hospitalId: number;
  tenant: TenantDto | null;
  patientGroups: PatientGroupDto[];
  editingPatient?: PatientDetailDto | null;
  initialMobileOrName?: string;
  initialRegMode?: RegMode;
  cashierName?: string;
  onClose: () => void;
  onRegistered: (patient: PatientDetailDto, proceedToBilling: boolean) => void;
  onLoadExistingPatient?: (existingHospitalPid: string) => void;
}

const TITLES = ['Mr.', 'Mrs.', 'Miss', 'Mast.', 'B/O', 'Dr.'];
const BLOOD_GROUPS = ['', 'O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-', 'AB-'];
const OCCUPATIONS = [
  'Agriculture / Farmer',
  'Homemaker / Housewife',
  'Private Service',
  'Govt Employee',
  'Business / Trader',
  'Student',
  'Senior Citizen / Retired',
  'Daily Wage Worker',
  'Professional (Doctor/Engineer/Advocate)',
  'Infant / Child',
];

export default function ExpressRegistrationModal({
  isOpen,
  hospitalId,
  tenant,
  patientGroups,
  editingPatient,
  initialMobileOrName,
  initialRegMode = 'STANDARD',
  cashierName = 'FrontDesk-01',
  onClose,
  onRegistered,
  onLoadExistingPatient,
}: ExpressRegistrationModalProps) {
  const [states, setStates] = useState<StateDto[]>([]);
  const [districts, setDistricts] = useState<DistrictDto[]>([]);
  const [taluks, setTaluks] = useState<TalukDto[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Unified 4-in-1 Registration Mode (Standard / Verify ABHA / Create ABHA via Aadhaar OTP / Scan & Share)
  const [regMode, setRegMode] = useState<RegMode>(initialRegMode);
  const [abdmBusy, setAbdmBusy] = useState(false);
  const [abdmMsg, setAbdmMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [dedupWarning, setDedupWarning] = useState<AbdmDedupResultDto | null>(null);

  // Mode 2: Verify Existing ABHA
  const [verifyAbhaInput, setVerifyAbhaInput] = useState('');
  const [verifyConsentChecked, setVerifyConsentChecked] = useState(false);

  // Mode 3: Create New ABHA (Aadhaar OTP + Mandatory NHA Consent)
  const [aadhaarInput, setAadhaarInput] = useState('');
  const [aadhaarConsentChecked, setAadhaarConsentChecked] = useState(false);
  const [otpChallenge, setOtpChallenge] = useState<AbdmAadhaarOtpResponse | null>(null);
  const [otpInput, setOtpInput] = useState('123456');

  // Mode 4: Scan & Share Queue
  const [scanQr, setScanQr] = useState<AbdmScanShareQrDto | null>(null);
  const [scanQueue, setScanQueue] = useState<AbdmScanShareTokenDto[]>([]);
  const [claimedTokenId, setClaimedTokenId] = useState<number | null>(null);

  const [form, setForm] = useState<RegisterPatientRequest>({
    titlePrefix: 'Mr.',
    firstName: '',
    lastName: '',
    dob: '',
    ageYears: 30,
    ageMonths: 0,
    ageDays: 0,
    ageHours: 0,
    sexAtBirth: 2,
    mobileNo: '',
    alternatePhone: '',
    email: '',
    addressLine1: '',
    city: tenant?.city || 'Vijayapur',
    stateId: tenant?.defaultStateId || 11,
    districtId: tenant?.defaultDistrictId || 1,
    talukId: null,
    postalCode: tenant?.pinCode || '586101',
    abhaNumber: '',
    abhaAddress: '',
    abhaVerificationStatus: 'NONE',
    abdmShareConsentOptIn: true,
    aadhaarLast4: '',
    bloodGroup: 'O+',
    occupation: 'Private Service',
    patientGroupId: 1,
    schemeCardNumber: '',
    isNewbornBabyOf: false,
    guardianOrMotherName: '',
    guardianRelation: 'Spouse',
    heightCm: null,
    weightKg: null,
    headCircumferenceCm: null,
    createdBy: 'FrontDesk-01',
  });

  // Load States once
  useEffect(() => {
    if (!isOpen) return;
    fintalApi.getStates().then(setStates).catch(() => {});
  }, [isOpen]);

  // Populate form on open
  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setAbdmMsg(null);
    setDedupWarning(null);
    setOtpChallenge(null);
    setOtpInput('123456');
    setAadhaarInput('');
    setAadhaarConsentChecked(false);
    setVerifyAbhaInput('');
    setVerifyConsentChecked(false);
    setClaimedTokenId(null);
    setRegMode(editingPatient ? 'STANDARD' : initialRegMode);

    if (editingPatient) {
      setForm({
        existingHospitalPID: editingPatient.hospitalPID,
        titlePrefix: editingPatient.titlePrefix || 'Mr.',
        firstName: editingPatient.firstName || '',
        lastName: editingPatient.lastName || '',
        dob: editingPatient.dob ? editingPatient.dob.slice(0, 10) : '',
        ageYears: editingPatient.ageYears || 0,
        ageMonths: editingPatient.ageMonths || 0,
        ageDays: editingPatient.ageDays || 0,
        ageHours: editingPatient.ageHours || 0,
        sexAtBirth: editingPatient.sexAtBirth || 2,
        mobileNo: editingPatient.mobileNo || '',
        alternatePhone: editingPatient.alternatePhone || '',
        email: editingPatient.email || '',
        addressLine1: editingPatient.addressLine1 || '',
        city: editingPatient.city || tenant?.city || 'Vijayapur',
        stateId: editingPatient.stateId || tenant?.defaultStateId || 11,
        districtId: editingPatient.districtId || tenant?.defaultDistrictId || 1,
        talukId: editingPatient.talukId || null,
        postalCode: editingPatient.postalCode || tenant?.pinCode || '586101',
        abhaNumber: editingPatient.abhaNumber || '',
        abhaAddress: editingPatient.abhaAddress || '',
        abhaVerificationStatus: editingPatient.abhaVerificationStatus || 'NONE',
        abdmShareConsentOptIn: editingPatient.abdmShareConsentOptIn !== false,
        aadhaarLast4: editingPatient.aadhaarLast4 || '',
        bloodGroup: editingPatient.bloodGroup || 'O+',
        occupation: editingPatient.occupation || 'Private Service',
        patientGroupId: editingPatient.patientGroupId || 1,
        schemeCardNumber: editingPatient.schemeCardNumber || '',
        isNewbornBabyOf: editingPatient.isNewbornBabyOf || false,
        guardianOrMotherName: editingPatient.guardianOrMotherName || '',
        guardianRelation: editingPatient.guardianRelation || 'Father',
        heightCm: editingPatient.heightCm || null,
        weightKg: editingPatient.weightKg || null,
        headCircumferenceCm: editingPatient.headCircumferenceCm || null,
        createdBy: cashierName || 'FrontDesk-01',
      });
    } else {
      const isDigits = initialMobileOrName && /^\d{6,10}$/.test(initialMobileOrName.trim());
      setForm({
        existingHospitalPID: undefined,
        titlePrefix: 'Mr.',
        firstName: !isDigits && initialMobileOrName ? initialMobileOrName.trim() : '',
        lastName: '',
        dob: new Date(new Date().getFullYear() - 32, 0, 1).toISOString().slice(0, 10),
        ageYears: 32,
        ageMonths: 0,
        ageDays: 0,
        ageHours: 0,
        sexAtBirth: 2,
        mobileNo: isDigits && initialMobileOrName ? initialMobileOrName.trim() : '',
        alternatePhone: '',
        email: '',
        addressLine1: '',
        city: tenant?.city || 'Vijayapur',
        stateId: tenant?.defaultStateId || 11,
        districtId: tenant?.defaultDistrictId || 1,
        talukId: null,
        postalCode: tenant?.pinCode || '586101',
        abhaNumber: '',
        abhaAddress: '',
        abhaVerificationStatus: 'NONE',
        abdmShareConsentOptIn: true,
        aadhaarLast4: '',
        bloodGroup: 'O+',
        occupation: 'Private Service',
        patientGroupId: 1,
        schemeCardNumber: '',
        isNewbornBabyOf: false,
        guardianOrMotherName: '',
        guardianRelation: 'Spouse',
        heightCm: null,
        weightKg: null,
        headCircumferenceCm: null,
        createdBy: cashierName || 'FrontDesk-01',
      });
    }
  }, [isOpen, editingPatient, initialMobileOrName, initialRegMode, tenant, cashierName]);

  // Load live Scan & Share QR + Waiting Queue whenever Scan & Share tab is opened
  useEffect(() => {
    if (!isOpen || regMode !== 'SCAN_SHARE') return;
    let active = true;
    Promise.all([abdmGatewayApi.getScanShareQr(hospitalId), abdmGatewayApi.getScanShareQueue(hospitalId)])
      .then(([qr, q]) => {
        if (!active) return;
        setScanQr(qr);
        setScanQueue(q);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isOpen, regMode, hospitalId]);

  // Cascade Districts when State changes
  useEffect(() => {
    if (!isOpen || !form.stateId) return;
    fintalApi
      .getDistricts(form.stateId)
      .then((list) => {
        setDistricts(list);
        if (list.length > 0 && !list.some((d) => d.districtId === form.districtId)) {
          setForm((prev) => ({ ...prev, districtId: list[0].districtId }));
        }
      })
      .catch(() => {});
  }, [isOpen, form.stateId]);

  // Cascade Taluks when District changes
  useEffect(() => {
    if (!isOpen || !form.districtId) return;
    fintalApi
      .getTaluks(form.districtId)
      .then((list) => {
        setTaluks(list);
        if (list.length > 0 && !form.talukId) {
          setForm((prev) => ({ ...prev, talukId: list[0].talukId }));
        }
      })
      .catch(() => {});
  }, [isOpen, form.districtId]);

  if (!isOpen) return null;

  const handleTitleChange = (title: string) => {
    const isBaby = title === 'B/O';
    const autoSex = title === 'Mrs.' || title === 'Miss' ? 1 : title === 'Mr.' || title === 'Mast.' ? 2 : form.sexAtBirth;
    setForm((prev) => ({
      ...prev,
      titlePrefix: title,
      isNewbornBabyOf: isBaby,
      sexAtBirth: autoSex,
      ageYears: isBaby ? 0 : prev.ageYears || 28,
      ageDays: isBaby ? 2 : prev.ageDays,
      guardianRelation: isBaby ? 'Mother' : prev.guardianRelation,
      occupation: isBaby || title === 'Mast.' ? 'Infant / Child' : prev.occupation,
    }));
  };

  const handleAgeYearsChange = (years: number) => {
    const clamped = Math.max(0, Math.min(125, years));
    const approxYear = new Date().getFullYear() - clamped;
    const approxDob = `${approxYear}-01-01`;
    setForm((prev) => ({
      ...prev,
      ageYears: clamped,
      dob: approxDob,
    }));
  };

  const handleDobChange = (dobStr: string) => {
    if (!dobStr) {
      setForm((prev) => ({ ...prev, dob: '' }));
      return;
    }
    const birth = new Date(dobStr);
    const now = new Date();
    let years = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
      years--;
    }
    setForm((prev) => ({
      ...prev,
      dob: dobStr,
      ageYears: Math.max(0, years),
    }));
  };

  const handleQuickFillDemo = () => {
    const sampleNames = [
      { first: 'Siddharth', last: 'Kulkarni', sex: 2, title: 'Mr.', age: 38, mobile: '9448123987', abha: '91-4821-7392-1048' },
      { first: 'Aishwarya', last: 'Desai', sex: 1, title: 'Mrs.', age: 29, mobile: '9880456123', abha: '91-6729-1840-5521' },
      { first: 'Mallikarjun', last: 'Biradar', sex: 2, title: 'Mr.', age: 54, mobile: '9900234567', abha: '91-3310-8941-2290' },
    ];
    const pick = sampleNames[Math.floor(Math.random() * sampleNames.length)];
    setForm((prev) => ({
      ...prev,
      titlePrefix: pick.title,
      firstName: pick.first,
      lastName: pick.last,
      sexAtBirth: pick.sex,
      ageYears: pick.age,
      dob: `${new Date().getFullYear() - pick.age}-05-15`,
      mobileNo: pick.mobile,
      abhaNumber: pick.abha,
      aadhaarLast4: '8421',
      addressLine1: 'Ward No 4, Ashram Road',
    }));
  };

  const splitFullName = (full: string) => {
    const clean = full.replace(/^(Mr\.|Mrs\.|Miss|Dr\.|Mast\.|B\/O)\s+/i, '').trim();
    const parts = clean.split(/\s+/);
    return {
      first: parts[0] || clean,
      last: parts.slice(1).join(' '),
    };
  };

  // Mode 2 Handler: Verify Existing ABHA (Consent-Gated + UHID Deduplication)
  const handleVerifyExistingAbha = async () => {
    setAbdmMsg(null);
    setDedupWarning(null);
    setAbdmBusy(true);
    try {
      const dedup = await abdmGatewayApi.checkAbhaDedup(hospitalId, verifyAbhaInput);
      if (dedup.duplicateFound && !editingPatient) {
        setDedupWarning(dedup);
      }
      const res = await abdmGatewayApi.verifyExistingAbha(hospitalId, {
        abhaInput: verifyAbhaInput,
        hospitalPID: editingPatient?.hospitalPID,
        patientName: `${form.firstName} ${form.lastName}`.trim() || undefined,
        operatorUser: cashierName,
        patientConsentAccepted: verifyConsentChecked,
        consentDeclaration: NHA_VERIFY_CONSENT_DECLARATION,
      });
      const nm = splitFullName(res.fullName);
      const calcAge = Math.max(0, new Date().getFullYear() - (res.yearOfBirth || 1990));
      setForm((prev) => ({
        ...prev,
        firstName: nm.first || prev.firstName,
        lastName: nm.last || prev.lastName,
        sexAtBirth: res.gender === 'F' ? 1 : res.gender === 'M' ? 2 : 3,
        titlePrefix: res.gender === 'F' ? 'Mrs.' : 'Mr.',
        ageYears: calcAge,
        dob: res.dateOfBirth || `${res.yearOfBirth || 1990}-01-01`,
        mobileNo: (res.mobileNumber || '').replace(/\D/g, '').slice(-10) || prev.mobileNo,
        city: res.city || prev.city,
        addressLine1: res.addressLine || prev.addressLine1,
        postalCode: res.pinCode || prev.postalCode,
        abhaNumber: res.abhaNumber,
        abhaAddress: res.abhaAddress,
        abhaVerificationStatus: 'VERIFIED',
      }));
      setAbdmMsg({
        type: 'ok',
        text: `ABHA Verified via ${res.issuedBy || 'NHA Proxy'} (${res.abhaNumber} • ${res.abhaAddress}). Patient consent recorded & UIDAI KYC auto-filled.`,
      });
    } catch (e) {
      setAbdmMsg({ type: 'err', text: e instanceof Error ? e.message : 'ABHA verification failed.' });
    } finally {
      setAbdmBusy(false);
    }
  };

  // Mode 3 Handlers: Create New ABHA via Aadhaar OTP (RSA-2048 OAEP + Hard Consent Gate)
  const handleRequestAadhaarOtp = async () => {
    setAbdmMsg(null);
    setAbdmBusy(true);
    try {
      const res = await abdmGatewayApi.requestAadhaarOtp(hospitalId, {
        aadhaarNumber: aadhaarInput,
        hospitalPID: editingPatient?.hospitalPID,
        patientName: `${form.firstName} ${form.lastName}`.trim() || undefined,
        operatorUser: cashierName,
        patientConsentAccepted: aadhaarConsentChecked,
        consentDeclaration: NHA_AADHAAR_CONSENT_DECLARATION,
      });
      setOtpChallenge(res);
      setAbdmMsg({ type: 'ok', text: res.message });
    } catch (e) {
      setAbdmMsg({ type: 'err', text: e instanceof Error ? e.message : 'Failed to request Aadhaar OTP.' });
    } finally {
      setAbdmBusy(false);
    }
  };

  const handleVerifyAadhaarOtp = async () => {
    if (!otpChallenge) return;
    setAbdmMsg(null);
    setAbdmBusy(true);
    try {
      const cleanName = `${form.firstName} ${form.lastName}`.trim() || 'ABHA Citizen';
      const created = await abdmGatewayApi.verifyAadhaarOtp(hospitalId, {
        txnId: otpChallenge.txnId,
        otp: otpInput,
        mobileNumber: form.mobileNo || '9845001234',
        patientName: cleanName,
        gender: form.sexAtBirth === 1 ? 'F' : form.sexAtBirth === 2 ? 'M' : 'O',
        yearOfBirth: new Date().getFullYear() - (form.ageYears || 30),
        hospitalPID: editingPatient?.hospitalPID,
        schemeCardNumber: form.schemeCardNumber,
        operatorUser: cashierName,
      });
      const digits = aadhaarInput.replace(/\D/g, '');
      const kycName = splitFullName(created.fullName);
      const kycAge = Math.max(0, new Date().getFullYear() - (created.yearOfBirth || 1990));
      setOtpChallenge(null);
      setAadhaarInput('');
      setForm((prev) => ({
        ...prev,
        titlePrefix: created.gender === 'F' ? 'Mrs.' : 'Mr.',
        firstName: kycName.first || prev.firstName,
        lastName: kycName.last || prev.lastName,
        sexAtBirth: created.gender === 'F' ? 1 : created.gender === 'M' ? 2 : 3,
        ageYears: kycAge,
        dob: created.dateOfBirth || `${created.yearOfBirth || 1990}-05-15`,
        mobileNo: (created.mobileNumber || '').replace(/\D/g, '').slice(-10) || prev.mobileNo,
        city: created.city || prev.city,
        addressLine1: created.addressLine || prev.addressLine1,
        postalCode: created.pinCode || prev.postalCode,
        abhaNumber: created.abhaNumber,
        abhaAddress: created.abhaAddress,
        abhaVerificationStatus: 'VERIFIED',
        aadhaarLast4: digits.length >= 4 ? digits.slice(-4) : prev.aadhaarLast4,
      }));
      setAbdmMsg({
        type: 'ok',
        text: `Official ABHA Issued by ${created.issuedBy || 'NHA Proxy'}: ${created.abhaNumber} (${created.abhaAddress}). UIDAI KYC demographics auto-filled; zero Aadhaar stored in hospital DB!`,
      });
    } catch (e) {
      setAbdmMsg({ type: 'err', text: e instanceof Error ? e.message : 'OTP verification failed.' });
    } finally {
      setAbdmBusy(false);
    }
  };

  // Mode 4 Handlers: Scan & Share Queue -> Load directly into single registration form
  const handleSimulateScanShare = async () => {
    setAbdmBusy(true);
    setAbdmMsg(null);
    try {
      await abdmGatewayApi.simulateScanShare(hospitalId);
      const q = await abdmGatewayApi.getScanShareQueue(hospitalId);
      setScanQueue(q);
      setAbdmMsg({ type: 'ok', text: 'Incoming patient PHR Scan & Share profile received in counter queue!' });
    } catch (e) {
      setAbdmMsg({ type: 'err', text: e instanceof Error ? e.message : 'Failed to simulate Scan & Share.' });
    } finally {
      setAbdmBusy(false);
    }
  };

  const handleLoadScanTokenIntoForm = async (tok: AbdmScanShareTokenDto) => {
    setAbdmMsg(null);
    setDedupWarning(null);
    const dedup = await abdmGatewayApi.checkAbhaDedup(hospitalId, tok.abhaNumber).catch(() => null);
    if (dedup?.duplicateFound) {
      setDedupWarning(dedup);
    }
    const nm = splitFullName(tok.patientName);
    const age = Math.max(0, new Date().getFullYear() - (tok.yearOfBirth || 1990));
    setClaimedTokenId(tok.tokenId);
    setForm((prev) => ({
      ...prev,
      titlePrefix: tok.gender === 'F' ? 'Mrs.' : 'Mr.',
      firstName: nm.first,
      lastName: nm.last,
      sexAtBirth: tok.gender === 'F' ? 1 : tok.gender === 'M' ? 2 : 3,
      ageYears: age,
      dob: `${tok.yearOfBirth || 1990}-01-01`,
      mobileNo: (tok.mobile || '').replace(/\D/g, '').slice(-10) || prev.mobileNo,
      addressLine1: tok.addressLine || prev.addressLine1,
      abhaNumber: tok.abhaNumber,
      abhaAddress: tok.abhaAddress,
      abhaVerificationStatus: 'VERIFIED',
      abdmShareConsentOptIn: true,
    }));
    setAbdmMsg({
      type: 'ok',
      text: `Scan & Share Token #${tok.tokenNumber} loaded (${tok.patientName} • ${tok.abhaAddress}). Review fields below and click Save to register single UHID.`,
    });
  };

  const handleSubmit = async (proceedToBilling: boolean) => {
    if (!form.firstName.trim()) {
      setError('Please enter the patient First Name.');
      return;
    }
    if (!form.mobileNo.trim()) {
      setError('Please enter a 10-digit Mobile Number for SMS/WhatsApp receipt & family lookup.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const saved = await fintalApi.registerOrUpdatePatient(hospitalId, {
        ...form,
        dob: form.dob || null,
      });

      // Record explicit M2 Health Record Sharing Consent preference in immutable ABDM Consent Ledger
      await abdmGatewayApi
        .recordConsent(hospitalId, {
          hospitalPID: saved.hospitalPID,
          patientName: saved.fullName,
          abhaNumber: saved.abhaNumber,
          abhaAddress: saved.abhaAddress,
          consentCategory: 'M2_CARE_CONTEXT_LINK',
          patientAgreed: form.abdmShareConsentOptIn !== false,
          operatorUser: cashierName,
        })
        .catch(() => {});

      // If loaded from Scan & Share Queue, link token to the newly created UHID
      if (claimedTokenId) {
        await abdmGatewayApi
          .claimScanShareToken(hospitalId, claimedTokenId, saved.hospitalPID, cashierName)
          .catch(() => {});
      }

      onRegistered(saved, proceedToBilling);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save patient registration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">
                {editingPatient
                  ? `Update Patient Profile (${editingPatient.hospitalPID})`
                  : 'Express Patient Registration (UHID)'}
              </h2>
              <p className="text-xs text-slate-300">
                {tenant?.hospitalDisplayName || 'Fintal Cloud Hospital'} • Auto-generates UHID & links to central patient master
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!editingPatient && (
              <button
                type="button"
                onClick={handleQuickFillDemo}
                className="px-3 py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/30 text-teal-200 text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-Fill Sample Patient
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 max-h-[78vh] overflow-y-auto space-y-5">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Unified 4-in-1 Registration Mode Selector (ABDM M1 Confluent Single Registration) */}
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] font-black uppercase tracking-wider text-indigo-950 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                Registration Method (Single UHID • ABDM M1 Consent-First)
              </div>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full">
                RSA-2048 OAEP • Zero Aadhaar Stored in Hospital DB
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {(
                [
                  { id: 'STANDARD', label: '1. Standard Manual', sub: 'No ABHA mandatory', icon: UserPlus },
                  { id: 'VERIFY_ABHA', label: '2. Verify Existing ABHA', sub: 'Auto-fill & Deduplicate', icon: ShieldCheck },
                  { id: 'CREATE_ABHA', label: '3. Create ABHA (Aadhaar)', sub: 'NHA Consent + OTP', icon: Fingerprint },
                  { id: 'SCAN_SHARE', label: '4. Scan & Share Queue', sub: 'OPD QR Instant Token', icon: QrCode },
                ] as { id: RegMode; label: string; sub: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((m) => {
                const Icon = m.icon;
                const active = regMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setRegMode(m.id);
                      setAbdmMsg(null);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      active
                        ? 'bg-indigo-700 text-white border-indigo-700 shadow-sm'
                        : 'bg-white text-slate-800 border-indigo-200/80 hover:bg-indigo-50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-emerald-300' : 'text-indigo-600'}`} />
                      <span className="truncate">{m.label}</span>
                    </div>
                    <div className={`text-[10px] mt-0.5 ${active ? 'text-indigo-200' : 'text-slate-500'}`}>{m.sub}</div>
                  </button>
                );
              })}
            </div>

            {abdmMsg && (
              <div
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold border flex items-center gap-2 ${
                  abdmMsg.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-rose-50 border-rose-300 text-rose-900'
                }`}
              >
                {abdmMsg.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{abdmMsg.text}</span>
              </div>
            )}

            {dedupWarning?.duplicateFound && (
              <div className="bg-amber-50 border-2 border-amber-400 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>Duplicate UHID Prevention:</strong> {dedupWarning.message}
                  </span>
                </div>
                {onLoadExistingPatient && dedupWarning.existingHospitalPID && (
                  <button
                    type="button"
                    onClick={() => onLoadExistingPatient(dedupWarning.existingHospitalPID!)}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
                  >
                    Load Existing UHID ({dedupWarning.existingHospitalPID})
                  </button>
                )}
              </div>
            )}

            {/* MODE 2 PANEL: VERIFY EXISTING ABHA */}
            {regMode === 'VERIFY_ABHA' && (
              <div className="bg-white border border-indigo-200 rounded-xl p-3.5 space-y-3">
                <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-2.5 text-[11px] text-amber-950">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={verifyConsentChecked}
                      onChange={(e) => setVerifyConsentChecked(e.target.checked)}
                      className="mt-0.5 rounded border-amber-400"
                    />
                    <span>
                      <strong>Mandatory NHA Patient Consent:</strong> {NHA_VERIFY_CONSENT_DECLARATION}
                    </span>
                  </label>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={verifyAbhaInput}
                    onChange={(e) => setVerifyAbhaInput(e.target.value)}
                    placeholder="Enter 14-digit ABHA (91-XXXX-XXXX-XXXX) or ABHA Address (name@abdm)"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
                  />
                  <button
                    type="button"
                    disabled={abdmBusy || !verifyAbhaInput.trim()}
                    onClick={handleVerifyExistingAbha}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {abdmBusy ? 'Verifying...' : 'Verify ABHA & Auto-Fill'}
                  </button>
                </div>
              </div>
            )}

            {/* MODE 3 PANEL: CREATE NEW ABHA VIA AADHAAR OTP (HARD CONSENT GATE) */}
            {regMode === 'CREATE_ABHA' && (
              <div className="bg-white border border-indigo-200 rounded-xl p-3.5 space-y-3">
                <div className="bg-amber-50/90 border border-amber-300 rounded-xl p-3 text-[11px] text-amber-950 space-y-1.5">
                  <div className="font-extrabold uppercase tracking-wider text-amber-900 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-700" />
                    UIDAI / NHA Mandatory Aadhaar Consent Declaration
                  </div>
                  <label className="flex items-start gap-2 cursor-pointer leading-relaxed">
                    <input
                      type="checkbox"
                      checked={aadhaarConsentChecked}
                      onChange={(e) => setAadhaarConsentChecked(e.target.checked)}
                      className="mt-0.5 rounded border-amber-500"
                    />
                    <span>{NHA_AADHAAR_CONSENT_DECLARATION}</span>
                  </label>
                </div>

                {!otpChallenge ? (
                  <div className="space-y-2">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        maxLength={14}
                        value={aadhaarInput}
                        onChange={(e) => setAadhaarInput(e.target.value.replace(/[^\d\s-]/g, ''))}
                        placeholder="12-Digit Patient Aadhaar (e.g. 421984751001 for NHA Proxy UIDAI KYC)"
                        className="flex-1 px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
                      />
                      <button
                        type="button"
                        disabled={abdmBusy || aadhaarInput.replace(/\D/g, '').length !== 12}
                        onClick={handleRequestAadhaarOtp}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap"
                      >
                        <KeyRound className="w-3.5 h-3.5" />
                        {abdmBusy ? 'Encrypting...' : 'Send Aadhaar OTP (V3)'}
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
                      <span className="font-bold text-indigo-700">NHA Proxy UIDAI Test Citizens:</span>
                      {[
                        { num: '421984751001', label: 'Raghavendra Deshpande (M/42)' },
                        { num: '421984751002', label: 'Shilpa Kulkarni (F/35)' },
                        { num: '421984751003', label: 'Prashant Patil (M/48)' },
                      ].map((c) => (
                        <button
                          key={c.num}
                          type="button"
                          onClick={() => setAadhaarInput(c.num)}
                          className="px-2 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-mono"
                        >
                          {c.num} · {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-900 text-white rounded-xl p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-emerald-300 font-bold">
                        ✓ RSA-2048 OAEP Dispatched • Aadhaar Stored in DB: FALSE
                      </span>
                      <span className="font-mono text-slate-400 truncate max-w-[260px]">
                        Cipher: {otpChallenge.ciphertextPreview}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="6-digit Aadhaar OTP (Demo: 123456)"
                        className="flex-1 px-3 py-2 bg-slate-800 border border-slate-600 text-white rounded-xl text-xs font-mono font-bold"
                      />
                      <button
                        type="button"
                        disabled={abdmBusy || otpInput.length !== 6}
                        onClick={handleVerifyAadhaarOtp}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black whitespace-nowrap"
                      >
                        {abdmBusy ? 'Creating ABHA...' : 'Verify OTP & Generate ABHA'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE 4 PANEL: SCAN & SHARE OPD COUNTER QR + QUEUE */}
            {regMode === 'SCAN_SHARE' && (
              <div className="bg-white border border-indigo-200 rounded-xl p-3.5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-4 bg-slate-900 text-white rounded-xl p-3 text-center space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Counter QR • {scanQr?.counterCode || 'OPD-01'}
                  </div>
                  <div className="bg-white p-2 rounded-lg inline-block">
                    <QRCodeSVG value={scanQr?.qrPayloadJson || '{"hfrId":"IN2910004821"}'} size={108} level="M" />
                  </div>
                  <div className="text-[10px] font-mono text-slate-300">HFR: {scanQr?.hfrFacilityId || tenant?.hfrFacilityId}</div>
                  <button
                    type="button"
                    disabled={abdmBusy}
                    onClick={handleSimulateScanShare}
                    className="w-full py-1.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-bold"
                  >
                    Simulate Patient PHR Scan
                  </button>
                </div>
                <div className="md:col-span-8 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Live Scan & Share Queue (Patient Already Consented on PHR App)
                    </span>
                    <button
                      type="button"
                      onClick={() => abdmGatewayApi.getScanShareQueue(hospitalId).then(setScanQueue).catch(() => {})}
                      className="text-[11px] text-indigo-700 font-semibold flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Refresh
                    </button>
                  </div>
                  <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {scanQueue.filter((t) => t.queueStatus === 'WAITING').slice(0, 5).map((tok) => (
                      <div key={tok.tokenId} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-slate-900">
                            <span className="font-mono text-indigo-700 mr-1.5">#{tok.tokenNumber}</span>
                            {tok.patientName} ({tok.gender}/{new Date().getFullYear() - tok.yearOfBirth}Y)
                          </div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {tok.abhaNumber} • {tok.abhaAddress} • {tok.mobile}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLoadScanTokenIntoForm(tok)}
                          className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold whitespace-nowrap"
                        >
                          Load into Form
                        </button>
                      </div>
                    ))}
                    {scanQueue.filter((t) => t.queueStatus === 'WAITING').length === 0 && (
                      <div className="p-4 text-center text-xs text-slate-400">
                        No waiting Scan & Share tokens. Ask patient to scan QR or click &quot;Simulate Patient PHR Scan&quot;.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Verified ABHA Confirmation Pill (Visible across all tabs once verified) */}
            {form.abhaVerificationStatus === 'VERIFIED' && form.abhaNumber && (
              <div className="bg-emerald-950 text-white rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-bold">ABHA KYC Verified:</span>
                  <span className="font-mono text-emerald-300">{form.abhaNumber}</span>
                  {form.abhaAddress && <span className="font-mono text-teal-200">({form.abhaAddress})</span>}
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  M1 VERIFIED & CONSENT LOGGED
                </span>
              </div>
            )}
          </div>

          {/* Section 1: Name, Title, Sex & Age/DOB */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4" />
                1. Patient Demographics & Age / DOB
              </h3>
              <span className="text-[11px] text-slate-500">
                Select <strong>B/O</strong> for Newborn / Neonatal registration
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              {/* Title Prefix */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                <select
                  value={form.titlePrefix}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {TITLES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              {/* First Name */}
              <div className="md:col-span-4">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {form.isNewbornBabyOf ? "Mother's / Baby First Name *" : 'First Name *'}
                </label>
                <input
                  type="text"
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                  placeholder={form.isNewbornBabyOf ? 'e.g. B/O Laxmi' : 'Enter first name'}
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Last Name / Surname */}
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Surname / Last Name
                </label>
                <input
                  type="text"
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                  placeholder="e.g. Patil / Kulkarni"
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Gender */}
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { code: 2, label: 'Male' },
                    { code: 1, label: 'Female' },
                    { code: 3, label: 'Other' },
                  ].map((g) => (
                    <button
                      key={g.code}
                      type="button"
                      onClick={() => setForm({ ...form, sexAtBirth: g.code })}
                      className={`py-2 rounded-xl text-xs font-bold border transition ${
                        form.sexAtBirth === g.code
                          ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Age & DOB Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Age (Years)</label>
                <input
                  type="number"
                  min={0}
                  max={125}
                  value={form.ageYears}
                  onChange={(e) => handleAgeYearsChange(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-mono font-bold"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Months</label>
                <input
                  type="number"
                  min={0}
                  max={11}
                  value={form.ageMonths}
                  onChange={(e) => setForm({ ...form, ageMonths: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-mono"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Days</label>
                <input
                  type="number"
                  min={0}
                  max={31}
                  value={form.ageDays}
                  onChange={(e) => setForm({ ...form, ageDays: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-mono"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Date of Birth (Auto-Synced)
                </label>
                <input
                  type="date"
                  value={form.dob || ''}
                  onChange={(e) => handleDobChange(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-mono"
                />
              </div>
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group</label>
                <select
                  value={form.bloodGroup || ''}
                  onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-semibold"
                >
                  <option value="">Not Known</option>
                  {BLOOD_GROUPS.filter(Boolean).map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Newborn / B/O Banner if active */}
            {form.isNewbornBabyOf && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-bold text-amber-900 mb-1 flex items-center gap-1">
                    <Baby className="w-3.5 h-3.5" /> Mother / Guardian Full Name
                  </label>
                  <input
                    type="text"
                    value={form.guardianOrMotherName || ''}
                    onChange={(e) => setForm({ ...form, guardianOrMotherName: e.target.value })}
                    placeholder="Mother's Name or UHID"
                    className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-amber-900 mb-1">
                    Birth Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.weightKg ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, weightKg: e.target.value ? Number(e.target.value) : null })
                    }
                    placeholder="e.g. 2.8"
                    className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-amber-900 mb-1">
                    Head Circumf. (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.headCircumferenceCm ?? ''}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        headCircumferenceCm: e.target.value ? Number(e.target.value) : null,
                      })
                    }
                    placeholder="e.g. 34.5"
                    className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 2: Contact, ABHA ID & Government / TPA Scheme */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Contact & Identity */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
                <Phone className="w-4 h-4" />
                2. Mobile & Ayushman Bharat (ABHA) Identity
              </h3>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number (+91) *
                  </label>
                  <input
                    type="tel"
                    maxLength={10}
                    value={form.mobileNo}
                    onChange={(e) => setForm({ ...form, mobileNo: e.target.value.replace(/\D/g, '') })}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    ABHA Health ID (14-Digit)
                  </label>
                  <input
                    type="text"
                    value={form.abhaNumber || ''}
                    onChange={(e) => setForm({ ...form, abhaNumber: e.target.value })}
                    placeholder="91-XXXX-XXXX-XXXX"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Occupation
                  </label>
                  <select
                    value={form.occupation || ''}
                    onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                  >
                    {OCCUPATIONS.map((occ) => (
                      <option key={occ} value={occ}>
                        {occ}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Aadhaar Last 4 Digits
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={form.aadhaarLast4 || ''}
                    onChange={(e) =>
                      setForm({ ...form, aadhaarLast4: e.target.value.replace(/\D/g, '') })
                    }
                    placeholder="XXXX"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Scheme & Vitals */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                3. Patient Category / Govt Scheme / TPA
              </h3>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Billing Category / Scheme
                </label>
                <select
                  value={form.patientGroupId}
                  onChange={(e) => setForm({ ...form, patientGroupId: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-semibold"
                >
                  {patientGroups.map((pg) => (
                    <option key={pg.groupId} value={pg.groupId}>
                      {pg.groupName}
                      {pg.defaultDiscountPercent > 0 ? ` (${pg.defaultDiscountPercent}% Concession)` : ''}
                      {pg.allowsCreditBilling ? ' [Cashless/Credit]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Scheme / BPL / Policy Card No.
                  </label>
                  <input
                    type="text"
                    value={form.schemeCardNumber || ''}
                    onChange={(e) => setForm({ ...form, schemeCardNumber: e.target.value })}
                    placeholder="PMJAY / Yashashwini / TPA ID"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                    <HeartPulse className="w-3 h-3 text-rose-500" /> Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={form.weightKg ?? ''}
                    onChange={(e) =>
                      setForm({ ...form, weightKg: e.target.value ? Number(e.target.value) : null })
                    }
                    placeholder="kg"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              {/* Mandatory M2 Health Record Sharing Consent Toggle (DPDP & NHA ABDM M2) */}
              <div
                className={`rounded-xl p-2.5 border text-[11px] transition ${
                  form.abdmShareConsentOptIn !== false
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.abdmShareConsentOptIn !== false}
                    onChange={(e) => setForm({ ...form, abdmShareConsentOptIn: e.target.checked })}
                    className="mt-0.5 rounded"
                  />
                  <div>
                    <div className="font-bold flex items-center gap-1.5">
                      <span>ABDM M2 Health Record Sharing Consent</span>
                      <span
                        className={`text-[9px] uppercase px-1.5 py-0.5 rounded-full font-extrabold ${
                          form.abdmShareConsentOptIn !== false
                            ? 'bg-emerald-200 text-emerald-900'
                            : 'bg-amber-200 text-amber-900'
                        }`}
                      >
                        {form.abdmShareConsentOptIn !== false ? 'CONSENTED' : 'OPTED OUT'}
                      </span>
                    </div>
                    <p className="text-[10px] opacity-85 mt-0.5">
                      {form.abdmShareConsentOptIn !== false
                        ? 'Patient agrees to link OPD/Lab/IPD bills & clinical records as ABDM Care Contexts (revocable anytime).'
                        : 'Patient declined ABDM sharing. Bills stay private inside hospital only (zero external ABDM sync).'}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Section 3: Cascading Indian Address */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              4. Indian Regional Address (State → District → Taluk → City / At-Post)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                <select
                  value={form.stateId || 11}
                  onChange={(e) => setForm({ ...form, stateId: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  {states.map((s) => (
                    <option key={s.stateId} value={s.stateId}>
                      {s.state}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
                <select
                  value={form.districtId || 1}
                  onChange={(e) => setForm({ ...form, districtId: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  {districts.map((d) => (
                    <option key={d.districtId} value={d.districtId}>
                      {d.district}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Taluk / Tehsil</label>
                <select
                  value={form.talukId || ''}
                  onChange={(e) =>
                    setForm({ ...form, talukId: e.target.value ? Number(e.target.value) : null })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                >
                  <option value="">Select Taluk</option>
                  {taluks.map((t) => (
                    <option key={t.talukId} value={t.talukId}>
                      {t.talukName}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  At-Post / City / Town
                </label>
                <input
                  type="text"
                  value={form.city || ''}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="Vijayapur / Bagalkot"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-3">
                <input
                  type="text"
                  value={form.addressLine1 || ''}
                  onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                  placeholder="House No, Street, Area / Landmark"
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <input
                  type="text"
                  maxLength={6}
                  value={form.postalCode || ''}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value.replace(/\D/g, '') })}
                  placeholder="PIN Code (e.g. 586101)"
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition"
          >
            Cancel
          </button>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              <CheckCircle2 className="w-4 h-4 text-teal-400" />
              {saving ? 'Saving...' : 'Save Registration Only'}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSubmit(true)}
              className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold flex items-center gap-2 shadow-lg shadow-teal-600/25 transition"
            >
              <span>{saving ? 'Registering...' : 'Save & Proceed to Billing'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
