'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Baby,
  HeartOff,
  Tags,
  ShieldPlus,
  Stethoscope,
  Lock,
  Plus,
  Printer,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  fintalApi,
  FintalApiError,
  TenantDto,
  TenantLicenseDto,
  BirthRegisterDto,
  DeathRegisterDto,
  PatientGroupDto,
  PatientSubGroupDto,
  GroupTariffDto,
  InsuranceGroupDto,
  InsuranceSubGroupDto,
  InsuranceBundledServiceDto,
  DiagnosisDto,
  DischargeTypeDto,
  ServiceCatalogDto,
  DoctorCatalogDto,
  UserAccountDto,
} from '@/data/fintalApi';
import { formatINR } from '@/data/indianUtils';
import { FUNC, hasAnyFunc } from '@/data/rbacUtils';

interface VitalsAndTariffsPanelProps {
  hospitalId: number;
  currentTenant: TenantDto | null;
  license: TenantLicenseDto | null;
  activeUser: UserAccountDto | null;
  cashierName: string;
  doctors: DoctorCatalogDto[];
  patientGroups: PatientGroupDto[];
  onRequireUpgrade: (reason: string, requiredTier: string) => void;
  onDataChanged: () => void;
}

type SubView = 'BIRTHS' | 'DEATHS' | 'GROUP_TARIFFS' | 'INSURANCE_TPA' | 'CLINICAL_MASTERS';

export default function VitalsAndTariffsPanel({
  hospitalId,
  currentTenant,
  license,
  activeUser,
  cashierName,
  doctors,
  patientGroups,
  onRequireUpgrade,
  onDataChanged,
}: VitalsAndTariffsPanelProps) {
  const [view, setView] = useState<SubView>('BIRTHS');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Vitals
  const [births, setBirths] = useState<BirthRegisterDto[]>([]);
  const [deaths, setDeaths] = useState<DeathRegisterDto[]>([]);
  const [printBirth, setPrintBirth] = useState<BirthRegisterDto | null>(null);
  const [birthForm, setBirthForm] = useState({
    motherName: '',
    fatherName: '',
    babyName: '',
    birthDate: new Date().toISOString().slice(0, 10),
    birthTime: '09:30 AM',
    babySex: 'Female',
    babyWeightKg: 3.1,
    deliveryType: 'Normal Vaginal Delivery',
    doctorName: doctors[0]?.staffName || '',
    address: '',
    mobileNo: '',
  });
  const [deathForm, setDeathForm] = useState({
    hospitalPID: '',
    patientName: '',
    deathDate: new Date().toISOString().slice(0, 10),
    deathTime: '10:15 AM',
    sex: 'Male',
    ageYears: 65,
    stayHours: 24,
    causeOfDeath: '',
    certifyingDoctor: doctors[0]?.staffName || '',
    address: '',
  });

  // Group Tariffs
  const [subGroups, setSubGroups] = useState<PatientSubGroupDto[]>([]);
  const [groupTariffs, setGroupTariffs] = useState<GroupTariffDto[]>([]);
  const [services, setServices] = useState<ServiceCatalogDto[]>([]);
  const [newSubGrpGroupId, setNewSubGrpGroupId] = useState(1);
  const [newSubGrpName, setNewSubGrpName] = useState('');
  const [tariffServiceKey, setTariffServiceKey] = useState('');
  const [tariffGroupId, setTariffGroupId] = useState(2);
  const [tariffSubGroupId, setTariffSubGroupId] = useState(-1); // -1 = All
  const [tariffAmount, setTariffAmount] = useState(100);

  // Insurance / TPA
  const [insGroups, setInsGroups] = useState<InsuranceGroupDto[]>([]);
  const [insSubGroups, setInsSubGroups] = useState<InsuranceSubGroupDto[]>([]);
  const [selectedInsPkg, setSelectedInsPkg] = useState<InsuranceSubGroupDto | null>(null);
  const [bundledServices, setBundledServices] = useState<InsuranceBundledServiceDto[]>([]);
  const [newInsCoName, setNewInsCoName] = useState('');
  const [newInsPkgGroupId, setNewInsPkgGroupId] = useState(1);
  const [newInsPkgName, setNewInsPkgName] = useState('');
  const [newInsPkgAmt, setNewInsPkgAmt] = useState(1500);
  const [addInsServiceKey, setAddInsServiceKey] = useState('');

  // Clinical Masters
  const [diagnoses, setDiagnoses] = useState<DiagnosisDto[]>([]);
  const [dischargeTypes, setDischargeTypes] = useState<DischargeTypeDto[]>([]);
  const [newDiagCode, setNewDiagCode] = useState('');
  const [newDiagName, setNewDiagName] = useState('');
  const [newDischType, setNewDischType] = useState('');

  const licenseSynced = license?.hospitalId === hospitalId;
  const canVitals = licenseSynced && !!license?.features?.birth_death_register;
  const canGroupTariffs = licenseSynced && !!license?.features?.patient_group_tariffs;
  const canInsurance = licenseSynced && !!license?.features?.insurance_tpa;
  const canDiagnosis = licenseSynced && !!license?.features?.diagnosis_master;

  const roleBirth = hasAnyFunc(activeUser, FUNC.BIRTH_REGISTER);
  const roleDeath = hasAnyFunc(activeUser, FUNC.DEATH_REGISTER);
  const roleGroupTariff = hasAnyFunc(activeUser, FUNC.PATIENT_GROUP, FUNC.SERVICES);
  const roleClinical = hasAnyFunc(activeUser, FUNC.DIAGNOSIS_MASTER, FUNC.DISCHARGE_TYPE);

  useEffect(() => {
    const map: Record<SubView, boolean> = {
      BIRTHS: roleBirth,
      DEATHS: roleDeath,
      GROUP_TARIFFS: roleGroupTariff,
      INSURANCE_TPA: roleGroupTariff,
      CLINICAL_MASTERS: roleClinical,
    };
    if (!map[view]) {
      const first = (['BIRTHS', 'DEATHS', 'GROUP_TARIFFS', 'INSURANCE_TPA', 'CLINICAL_MASTERS'] as SubView[]).find((k) => map[k]);
      if (first) setView(first);
    }
  }, [view, roleBirth, roleDeath, roleGroupTariff, roleClinical]);

  const notify = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  const handleApiError = (err: unknown) => {
    if (err instanceof FintalApiError && err.status === 403 && err.code !== 'ROLE_ACCESS_DENIED') {
      onRequireUpgrade(err.message, err.requiredPackage || 'PREMIUM');
      return;
    }
    notify('err', err instanceof Error ? err.message : 'Operation failed.');
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [b, d, sg, gt, srvs, ig, isg, diags, dts] = await Promise.all([
        fintalApi.getBirths(hospitalId),
        fintalApi.getDeaths(hospitalId),
        fintalApi.getPatientSubGroups(hospitalId),
        fintalApi.getGroupTariffs(hospitalId),
        fintalApi.getServices(hospitalId),
        fintalApi.getInsuranceGroups(hospitalId),
        fintalApi.getInsuranceSubGroups(hospitalId),
        fintalApi.getDiagnoses(hospitalId),
        fintalApi.getDischargeTypes(hospitalId),
      ]);
      setBirths(b);
      setDeaths(d);
      setSubGroups(sg);
      setGroupTariffs(gt);
      setServices(srvs);
      setInsGroups(ig);
      setInsSubGroups(isg);
      setDiagnoses(diags);
      setDischargeTypes(dts);
      if (ig.length > 0) setNewInsPkgGroupId(ig[0].insuranceGrpId);
      if (isg.length > 0 && !selectedInsPkg) {
        setSelectedInsPkg(isg[0]);
        const bs = await fintalApi.getInsuranceServices(hospitalId, isg[0].insuranceGrpId, isg[0].insuranceSubGrpId);
        setBundledServices(bs);
      }
    } catch (e) {
      handleApiError(e);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectInsurancePackage = async (pkg: InsuranceSubGroupDto) => {
    setSelectedInsPkg(pkg);
    try {
      const bs = await fintalApi.getInsuranceServices(hospitalId, pkg.insuranceGrpId, pkg.insuranceSubGrpId);
      setBundledServices(bs);
    } catch (e) {
      handleApiError(e);
    }
  };

  const renderLocked = (title: string, tier: 'PREMIUM' | 'SUPER_PREMIUM', desc: string) => (
    <div className="bg-white rounded-2xl border border-amber-200 p-8 text-center max-w-xl mx-auto my-6">
      <Lock className="w-8 h-8 text-amber-600 mx-auto mb-2" />
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-600 mt-1">{desc}</p>
      <button
        onClick={() => onRequireUpgrade(desc, tier)}
        className="mt-4 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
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

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Vital Registers, Tiered Tariffs & Insurance / TPA Packages</h2>
          <p className="text-xs text-slate-500">
            Statutory Birth & Death Registers, Patient Group/Sub-Group Pricing, Auto-Prorated TPA Health Packages & Clinical Masters
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {(
            [
              { id: 'BIRTHS', label: `Birth Register (${births.length})`, icon: Baby, locked: !canVitals, roleOk: roleBirth },
              { id: 'DEATHS', label: `Death Register (${deaths.length})`, icon: HeartOff, locked: !canVitals, roleOk: roleDeath },
              { id: 'GROUP_TARIFFS', label: 'Group Tariffs', icon: Tags, locked: !canGroupTariffs, roleOk: roleGroupTariff },
              { id: 'INSURANCE_TPA', label: 'Insurance / TPA', icon: ShieldPlus, locked: !canInsurance, roleOk: roleGroupTariff },
              { id: 'CLINICAL_MASTERS', label: 'Diagnosis & Discharge', icon: Stethoscope, locked: !canDiagnosis, roleOk: roleClinical },
            ] as const
          )
            .filter((t) => t.roleOk)
            .map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
                  view === t.id ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
                {t.locked && <Lock className="w-3 h-3 text-amber-500" />}
              </button>
            );
          })}
          <button onClick={loadData} className="p-1.5 rounded-lg text-slate-500 hover:bg-white">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* BIRTH REGISTER */}
      {view === 'BIRTHS' &&
        (!canVitals ? (
          renderLocked('Statutory Birth Register (Premium)', 'PREMIUM', 'Record live births with mother/father details, baby weight, delivery type & printable certificate extract.')
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 text-xs h-fit">
              <h3 className="text-sm font-bold text-slate-900">Register New Birth</h3>
              <input placeholder="Mother Full Name *" value={birthForm.motherName} onChange={(e) => setBirthForm({ ...birthForm, motherName: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              <input placeholder="Father Full Name" value={birthForm.fatherName} onChange={(e) => setBirthForm({ ...birthForm, fatherName: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              <input placeholder="Baby Name (defaults to B/O Mother)" value={birthForm.babyName} onChange={(e) => setBirthForm({ ...birthForm, babyName: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={birthForm.birthDate} onChange={(e) => setBirthForm({ ...birthForm, birthDate: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
                <input placeholder="Time (e.g. 09:30 AM)" value={birthForm.birthTime} onChange={(e) => setBirthForm({ ...birthForm, birthTime: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={birthForm.babySex} onChange={(e) => setBirthForm({ ...birthForm, babySex: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
                <input type="number" step="0.05" placeholder="Weight (kg)" value={birthForm.babyWeightKg} onChange={(e) => setBirthForm({ ...birthForm, babyWeightKg: Number(e.target.value) })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
              </div>
              <select value={birthForm.deliveryType} onChange={(e) => setBirthForm({ ...birthForm, deliveryType: e.target.value })} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
                <option value="Normal Vaginal Delivery">Normal Vaginal Delivery</option>
                <option value="LSCS (Caesarean)">LSCS (Caesarean)</option>
                <option value="Assisted / Forceps">Assisted / Forceps</option>
              </select>
              <input placeholder="Attending OBG / Paediatric Doctor" value={birthForm.doctorName} onChange={(e) => setBirthForm({ ...birthForm, doctorName: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              <input placeholder="Address & Mobile" value={birthForm.address} onChange={(e) => setBirthForm({ ...birthForm, address: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              <button
                onClick={async () => {
                  try {
                    await fintalApi.saveBirth(hospitalId, { ...birthForm, createdBy: cashierName });
                    setBirthForm({ ...birthForm, motherName: '', fatherName: '', babyName: '' });
                    notify('ok', 'Birth Register entry saved.');
                    loadData();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold"
              >
                Save Birth Record
              </button>
            </div>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-200 font-bold text-sm text-slate-900">Hospital Birth Register</div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Sl #</th>
                      <th className="px-3 py-2.5 text-left">Baby & Parents</th>
                      <th className="px-3 py-2.5 text-left">Date & Time</th>
                      <th className="px-3 py-2.5 text-left">Sex / Weight / Mode</th>
                      <th className="px-3 py-2.5 text-left">Doctor</th>
                      <th className="px-3 py-2.5 text-right">Extract</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {births.map((b) => (
                      <tr key={b.slNo} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-mono font-bold">#{b.slNo}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">{b.babyName}</div>
                          <div className="text-[11px] text-slate-500">M: {b.motherName} {b.fatherName ? `• F: ${b.fatherName}` : ''}</div>
                        </td>
                        <td className="px-3 py-2.5">{new Date(b.birthDate).toLocaleDateString('en-IN')} • {b.birthTime}</td>
                        <td className="px-3 py-2.5">
                          <span className="font-semibold">{b.babySex}</span> • {b.babyWeightKg} kg
                          <div className="text-[10px] text-slate-500">{b.deliveryType}</div>
                        </td>
                        <td className="px-3 py-2.5">{b.doctorName}</td>
                        <td className="px-3 py-2.5 text-right">
                          <button
                            onClick={() => setPrintBirth(b)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold inline-flex items-center gap-1"
                          >
                            <Printer className="w-3 h-3" /> Print
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}

      {/* DEATH REGISTER */}
      {view === 'DEATHS' &&
        (!canVitals ? (
          renderLocked('Statutory Death Register (Premium)', 'PREMIUM', 'Record hospital death events linked to Patient UHID/IPD with mandatory Cause of Death and certifying physician.')
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5 text-xs h-fit">
              <h3 className="text-sm font-bold text-slate-900">Record Death Entry</h3>
              <input placeholder="Patient Full Name *" value={deathForm.patientName} onChange={(e) => setDeathForm({ ...deathForm, patientName: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Hospital PID (optional)" value={deathForm.hospitalPID} onChange={(e) => setDeathForm({ ...deathForm, hospitalPID: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
                <select value={deathForm.sex} onChange={(e) => setDeathForm({ ...deathForm, sex: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="date" value={deathForm.deathDate} onChange={(e) => setDeathForm({ ...deathForm, deathDate: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
                <input placeholder="Time" value={deathForm.deathTime} onChange={(e) => setDeathForm({ ...deathForm, deathTime: e.target.value })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="Age Years" value={deathForm.ageYears} onChange={(e) => setDeathForm({ ...deathForm, ageYears: Number(e.target.value) })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
                <input type="number" placeholder="Stay Hours" value={deathForm.stayHours} onChange={(e) => setDeathForm({ ...deathForm, stayHours: Number(e.target.value) })} className="border border-slate-300 rounded-lg px-2.5 py-2" />
              </div>
              <textarea rows={2} placeholder="Cause of Death (Mandatory) *" value={deathForm.causeOfDeath} onChange={(e) => setDeathForm({ ...deathForm, causeOfDeath: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              <input placeholder="Certifying Doctor" value={deathForm.certifyingDoctor} onChange={(e) => setDeathForm({ ...deathForm, certifyingDoctor: e.target.value })} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
              <button
                onClick={async () => {
                  try {
                    await fintalApi.saveDeath(hospitalId, { ...deathForm, createdBy: cashierName });
                    setDeathForm({ ...deathForm, patientName: '', causeOfDeath: '', hospitalPID: '' });
                    notify('ok', 'Death Register entry saved.');
                    loadData();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold"
              >
                Save Death Record
              </button>
            </div>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-200 font-bold text-sm text-slate-900">Hospital Death Register</div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Sl #</th>
                      <th className="px-3 py-2.5 text-left">Deceased Patient</th>
                      <th className="px-3 py-2.5 text-left">Date & Time</th>
                      <th className="px-3 py-2.5 text-left">Cause of Death</th>
                      <th className="px-3 py-2.5 text-left">Certifying Physician</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {deaths.map((d) => (
                      <tr key={d.slNo} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-mono font-bold">#{d.slNo}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">{d.patientName}</div>
                          <div className="text-[11px] text-slate-500">{d.ageYears}Y / {d.sex} {d.hospitalPID ? `• ${d.hospitalPID}` : ''}</div>
                        </td>
                        <td className="px-3 py-2.5">{new Date(d.deathDate).toLocaleDateString('en-IN')} • {d.deathTime}</td>
                        <td className="px-3 py-2.5 text-slate-700 max-w-xs">{d.causeOfDeath}</td>
                        <td className="px-3 py-2.5">{d.certifyingDoctor}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}

      {/* GROUP / SUB-GROUP TARIFF MATRIX (SUPER_PREMIUM) */}
      {view === 'GROUP_TARIFFS' &&
        (!canGroupTariffs ? (
          renderLocked('Patient Group & Sub-Group Tariff Overrides (Super Premium)', 'SUPER_PREMIUM', 'Configure custom service pricing per Patient Group & Sub-Group (Govt Schemes, Corporate, Staff, Senior Citizen) with bulk Apply-to-All support.')
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 text-xs h-fit">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900">Set Group / Sub-Group Service Tariff</h3>
                <select value={tariffServiceKey} onChange={(e) => setTariffServiceKey(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
                  <option value="">-- Select Service --</option>
                  {services.slice(0, 100).map((s) => (
                    <option key={`${s.dcId}_${s.departmentId}_${s.serviceId}`} value={`${s.dcId}_${s.departmentId}_${s.serviceId}`}>
                      [{s.dcName}] {s.serviceName} (Base {formatINR(s.serviceAmount)})
                    </option>
                  ))}
                </select>
                <select value={tariffGroupId} onChange={(e) => setTariffGroupId(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
                  {patientGroups.map((g) => (
                    <option key={g.groupId} value={g.groupId}>
                      {g.groupName}
                    </option>
                  ))}
                </select>
                <select value={tariffSubGroupId} onChange={(e) => setTariffSubGroupId(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
                  <option value={-1}>Apply to ALL Sub-Groups in Group</option>
                  {subGroups
                    .filter((sg) => sg.groupId === tariffGroupId)
                    .map((sg) => (
                      <option key={sg.subGroupId} value={sg.subGroupId}>
                        {sg.subGroupName}
                      </option>
                    ))}
                </select>
                <input type="number" min={0} value={tariffAmount} onChange={(e) => setTariffAmount(Number(e.target.value))} placeholder="Override Tariff ₹" className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold" />
                <button
                  onClick={async () => {
                    if (!tariffServiceKey) return;
                    const [dcId, departmentId, serviceId] = tariffServiceKey.split('_').map(Number);
                    try {
                      const res = await fintalApi.saveGroupTariff(hospitalId, {
                        dcId,
                        departmentId,
                        serviceId,
                        patientGroupId: tariffGroupId,
                        patientSubGroupId: tariffSubGroupId,
                        serviceAmount: tariffAmount,
                        updatedBy: cashierName,
                      });
                      notify('ok', `Group tariff updated across ${res.affected} sub-group rule(s).`);
                      loadData();
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  disabled={!tariffServiceKey}
                  className="w-full py-2 rounded-xl bg-teal-600 text-white font-bold disabled:opacity-40"
                >
                  Save Group Tariff Override
                </button>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2">
                <h4 className="font-bold text-slate-800">Add Patient Sub-Group</h4>
                <select value={newSubGrpGroupId} onChange={(e) => setNewSubGrpGroupId(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white">
                  {patientGroups.map((g) => (
                    <option key={g.groupId} value={g.groupId}>
                      {g.groupName}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input placeholder="Sub-Group Name" value={newSubGrpName} onChange={(e) => setNewSubGrpName(e.target.value)} className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5" />
                  <button
                    onClick={async () => {
                      if (!newSubGrpName.trim()) return;
                      try {
                        await fintalApi.savePatientSubGroup(hospitalId, { groupId: newSubGrpGroupId, subGroupName: newSubGrpName.trim() });
                        setNewSubGrpName('');
                        notify('ok', 'Patient Sub-Group added.');
                        loadData();
                        onDataChanged();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold"
                  >
                    + Add
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-200 font-bold text-sm text-slate-900">
                Active Patient Group Tariff Overrides ({groupTariffs.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Patient Group / Sub-Group</th>
                      <th className="px-3 py-2.5 text-left">Service</th>
                      <th className="px-3 py-2.5 text-right">Base Rate</th>
                      <th className="px-3 py-2.5 text-right">Group Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {groupTariffs.map((gt, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-slate-900">{gt.patientGroupName}</div>
                          <div className="text-[10px] text-slate-500">{gt.patientSubGroupName}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold">{gt.serviceName}</div>
                          <div className="text-[10px] text-slate-500">{gt.departmentName}</div>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-500 line-through">{formatINR(gt.baseServiceAmount)}</td>
                        <td className="px-3 py-2.5 text-right font-black text-teal-700">{formatINR(gt.serviceAmount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ))}

      {/* INSURANCE / TPA PACKAGES WITH AUTO-PRORATION (SUPER_PREMIUM) */}
      {view === 'INSURANCE_TPA' &&
        (!canInsurance ? (
          renderLocked('Insurance / TPA Companies & Fixed Packages (Super Premium)', 'SUPER_PREMIUM', 'Create TPA plans & fixed-price health checkup/maternity packages with automatic proportional proration across bundled services.')
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 text-xs h-fit">
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900">1. TPA Companies / Package Groups</h3>
                <div className="flex gap-2">
                  <input placeholder="New TPA / Insurance Co." value={newInsCoName} onChange={(e) => setNewInsCoName(e.target.value)} className="flex-1 border border-slate-300 rounded-lg px-2.5 py-1.5" />
                  <button
                    onClick={async () => {
                      if (!newInsCoName.trim()) return;
                      try {
                        await fintalApi.saveInsuranceGroup(hospitalId, { insuranceGrpName: newInsCoName.trim() });
                        setNewInsCoName('');
                        notify('ok', 'Insurance/TPA company added.');
                        loadData();
                      } catch (e) {
                        handleApiError(e);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold"
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2">
                <h3 className="text-sm font-bold text-slate-900">2. Create Fixed Package / Plan</h3>
                <select value={newInsPkgGroupId} onChange={(e) => setNewInsPkgGroupId(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white">
                  {insGroups.map((g) => (
                    <option key={g.insuranceGrpId} value={g.insuranceGrpId}>
                      {g.insuranceGrpName}
                    </option>
                  ))}
                </select>
                <input placeholder="Plan / Package Name" value={newInsPkgName} onChange={(e) => setNewInsPkgName(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5" />
                <input type="number" placeholder="Fixed Lump-Sum Package ₹" value={newInsPkgAmt} onChange={(e) => setNewInsPkgAmt(Number(e.target.value))} className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-bold" />
                <button
                  onClick={async () => {
                    if (!newInsPkgName.trim()) return;
                    try {
                      await fintalApi.saveInsuranceSubGroup(hospitalId, {
                        insuranceGrpId: newInsPkgGroupId,
                        insuranceSubGrpName: newInsPkgName.trim(),
                        packageAmount: newInsPkgAmt,
                      });
                      setNewInsPkgName('');
                      notify('ok', 'TPA / Fixed Package created.');
                      loadData();
                    } catch (e) {
                      handleApiError(e);
                    }
                  }}
                  className="w-full py-2 rounded-xl bg-teal-600 text-white font-bold"
                >
                  Create Fixed Package
                </button>
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-1.5">
                <div className="font-bold text-slate-700">Select Package to Configure Bundled Services:</div>
                {insSubGroups.map((pkg) => (
                  <button
                    key={pkg.insuranceSubGrpId}
                    onClick={() => selectInsurancePackage(pkg)}
                    className={`w-full text-left p-2.5 rounded-xl border ${
                      selectedInsPkg?.insuranceSubGrpId === pkg.insuranceSubGrpId
                        ? 'bg-teal-50 border-teal-400 text-teal-950'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-bold">{pkg.insuranceSubGrpName}</div>
                    <div className="text-[11px] text-slate-500 flex justify-between mt-0.5">
                      <span>{pkg.insuranceGrpName}</span>
                      <b className="text-teal-700">{formatINR(pkg.packageAmount)} ({pkg.serviceCount} svcs)</b>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
              {selectedInsPkg ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{selectedInsPkg.insuranceSubGrpName}</h3>
                      <p className="text-xs text-slate-500">
                        {selectedInsPkg.insuranceGrpName} • Fixed Package Total:{' '}
                        <b className="text-teal-700">{formatINR(selectedInsPkg.packageAmount)}</b> (Auto-prorated proportionally across bundled services)
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <select value={addInsServiceKey} onChange={(e) => setAddInsServiceKey(e.target.value)} className="flex-1 border border-slate-300 rounded-lg px-2.5 py-2 bg-white">
                      <option value="">+ Bundle a Hospital Service into this Package...</option>
                      {services.slice(0, 100).map((s) => (
                        <option key={`${s.dcId}_${s.departmentId}_${s.serviceId}`} value={`${s.dcId}_${s.departmentId}_${s.serviceId}`}>
                          [{s.dcName}] {s.serviceName} (Catalog {formatINR(s.serviceAmount)})
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={async () => {
                        if (!addInsServiceKey) return;
                        const [dcId, departmentId, serviceId] = addInsServiceKey.split('_').map(Number);
                        try {
                          const updated = await fintalApi.saveInsuranceService(hospitalId, {
                            insuranceGrpId: selectedInsPkg.insuranceGrpId,
                            insuranceSubGrpId: selectedInsPkg.insuranceSubGrpId,
                            dcId,
                            departmentId,
                            serviceId,
                            status: 'a',
                          });
                          setBundledServices(updated);
                          setAddInsServiceKey('');
                          notify('ok', 'Service bundled and package prices auto-prorated!');
                          loadData();
                        } catch (e) {
                          handleApiError(e);
                        }
                      }}
                      disabled={!addInsServiceKey}
                      className="px-4 py-2 rounded-lg bg-teal-600 text-white font-bold disabled:opacity-40 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Bundle & Prorate
                    </button>
                  </div>

                  <table className="w-full text-xs border border-slate-200 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2 text-left">Bundled Service</th>
                        <th className="px-3 py-2 text-right">Catalog Rate</th>
                        <th className="px-3 py-2 text-right">Prorated Package Share</th>
                        <th className="px-2 py-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bundledServices.map((bs, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-semibold">{bs.serviceName} <span className="text-[10px] text-slate-400">({bs.departmentName})</span></td>
                          <td className="px-3 py-2 text-right text-slate-500">{formatINR(bs.catalogAmount)}</td>
                          <td className="px-3 py-2 text-right font-black text-teal-700">{formatINR(bs.insuranceServiceAmount)}</td>
                          <td className="px-2 py-2 text-center">
                            <button
                              onClick={async () => {
                                const updated = await fintalApi.saveInsuranceService(hospitalId, {
                                  insuranceGrpId: bs.insuranceGrpId,
                                  insuranceSubGrpId: bs.insuranceSubGrpId,
                                  dcId: bs.dcId,
                                  departmentId: bs.departmentId,
                                  serviceId: bs.serviceId,
                                  status: 'r',
                                });
                                setBundledServices(updated);
                                notify('ok', 'Service removed and remaining shares re-prorated.');
                              }}
                              className="text-rose-500 hover:text-rose-700"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {bundledServices.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                            No services bundled in this package yet. Add services above to calculate prorated package amounts automatically.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </>
              ) : (
                <p className="text-xs text-slate-400 py-10 text-center">Select a package on the left.</p>
              )}
            </div>
          </div>
        ))}

      {/* CLINICAL MASTERS: DIAGNOSES & DISCHARGE TYPES */}
      {view === 'CLINICAL_MASTERS' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Clinical Diagnoses Master ({diagnoses.length})</h3>
            <div className="flex gap-2 text-xs">
              <input placeholder="ICD Code" value={newDiagCode} onChange={(e) => setNewDiagCode(e.target.value)} className="w-24 border border-slate-300 rounded-lg px-2.5 py-2" />
              <input placeholder="Diagnosis Description" value={newDiagName} onChange={(e) => setNewDiagName(e.target.value)} className="flex-1 border border-slate-300 rounded-lg px-3 py-2" />
              <button
                onClick={async () => {
                  if (!newDiagName.trim()) return;
                  try {
                    await fintalApi.saveDiagnosis(hospitalId, { diagnosisCode: newDiagCode.trim(), diagnosisName: newDiagName.trim() });
                    setNewDiagCode('');
                    setNewDiagName('');
                    notify('ok', 'Diagnosis added.');
                    loadData();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="px-3 py-2 rounded-lg bg-teal-600 text-white font-bold"
              >
                + Add
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 text-xs">
              {diagnoses.map((d) => (
                <div key={d.diagnosisId} className="py-2 flex items-center justify-between">
                  <div>
                    {d.diagnosisCode && <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 mr-2 font-bold">{d.diagnosisCode}</span>}
                    <span className="font-medium text-slate-800">{d.diagnosisName}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">{d.category}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">IPD Discharge Types Master ({dischargeTypes.length})</h3>
            <div className="flex gap-2 text-xs">
              <input placeholder="New Discharge Type (e.g. Absconded)" value={newDischType} onChange={(e) => setNewDischType(e.target.value)} className="flex-1 border border-slate-300 rounded-lg px-3 py-2" />
              <button
                onClick={async () => {
                  if (!newDischType.trim()) return;
                  try {
                    await fintalApi.saveDischargeType(hospitalId, { dischargeType: newDischType.trim() });
                    setNewDischType('');
                    notify('ok', 'Discharge Type added.');
                    loadData();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="px-3 py-2 rounded-lg bg-slate-900 text-white font-bold"
              >
                + Add
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {dischargeTypes.map((dt) => (
                <div key={dt.dischargeId} className="py-2.5 flex items-center justify-between">
                  <span className="font-semibold text-slate-800">{dt.dischargeType}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">Active</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Printable Birth Extract Modal */}
      {printBirth && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4">
            <div className="text-center border-b-2 border-teal-700 pb-3">
              <h2 className="text-lg font-black text-slate-900 uppercase">{currentTenant?.hospitalDisplayName}</h2>
              <p className="text-xs text-slate-600">{currentTenant?.addressLine}</p>
              <div className="mt-2 inline-block px-3 py-1 rounded bg-teal-50 text-teal-800 text-xs font-bold">
                HOSPITAL BIRTH REGISTRATION EXTRACT • SL #{printBirth.slNo}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><span className="text-slate-500">Baby Name:</span> <b>{printBirth.babyName}</b></div>
              <div><span className="text-slate-500">Sex / Weight:</span> <b>{printBirth.babySex} / {printBirth.babyWeightKg} kg</b></div>
              <div><span className="text-slate-500">Mother:</span> <b>{printBirth.motherName}</b></div>
              <div><span className="text-slate-500">Father:</span> <b>{printBirth.fatherName || '—'}</b></div>
              <div><span className="text-slate-500">Date & Time:</span> <b>{new Date(printBirth.birthDate).toLocaleDateString('en-IN')} {printBirth.birthTime}</b></div>
              <div><span className="text-slate-500">Delivery Mode:</span> <b>{printBirth.deliveryType}</b></div>
              <div className="col-span-2"><span className="text-slate-500">Attending Physician:</span> <b>{printBirth.doctorName}</b></div>
            </div>
            <div className="flex justify-end gap-2 print:hidden">
              <button onClick={() => setPrintBirth(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">
                Close
              </button>
              <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5">
                <Printer className="w-4 h-4" /> Print Certificate Extract
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
