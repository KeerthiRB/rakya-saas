'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  Stethoscope,
  FlaskConical,
  Building2,
  ShieldCheck,
  Plus,
  Save,
  Search,
  History,
  CheckCircle2,
  X,
  Edit3,
  Layers,
  IndianRupee,
  CalendarClock,
  RefreshCw,
} from 'lucide-react';
import {
  fintalApi,
  TenantDto,
  DoctorCatalogDto,
  DepartmentCatalogDto,
  ServiceCatalogDto,
  ServiceAuditLogDto,
} from '@/data/fintalApi';
import { formatINR } from '@/data/indianUtils';

interface AdminTariffModalProps {
  isOpen: boolean;
  hospitalId: number;
  currentTenant: TenantDto | null;
  cashierName: string;
  onClose: () => void;
  onCatalogUpdated: () => void;
}

type AdminTab = 'DOCTORS' | 'SERVICES' | 'DEPARTMENTS' | 'TENANT_POLICY';

const CATEGORIES = [
  { dcId: 1, label: '1 • Consultation (First / Follow-Up)' },
  { dcId: 2, label: '2 • OPD (Procedures & Emergency)' },
  { dcId: 3, label: '3 • Investigation (Lab / Radiology)' },
  { dcId: 4, label: '4 • IPD Services' },
  { dcId: 5, label: '5 • IPD Advance' },
];

export default function AdminTariffModal({
  isOpen,
  hospitalId,
  currentTenant,
  cashierName,
  onClose,
  onCatalogUpdated,
}: AdminTariffModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('DOCTORS');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Catalog data
  const [doctors, setDoctors] = useState<DoctorCatalogDto[]>([]);
  const [departments, setDepartments] = useState<DepartmentCatalogDto[]>([]);
  const [services, setServices] = useState<ServiceCatalogDto[]>([]);
  const [auditLogs, setAuditLogs] = useState<ServiceAuditLogDto[]>([]);

  // 1. Doctor & First/Follow-Up Consultation Form State (matches legacy Staff_Details.vb)
  const [selectedStaffId, setSelectedStaffId] = useState<string>('');
  const [docName, setDocName] = useState<string>('');
  const [docQual, setDocQual] = useState<string>('MBBS, MD');
  const [docSpec, setDocSpec] = useState<string>('General Medicine');
  const [docSex, setDocSex] = useState<string>('Male');
  const [docStatus, setDocStatus] = useState<string>('Active');
  const [firstVisitFee, setFirstVisitFee] = useState<number>(300);
  const [followUpFee, setFollowUpFee] = useState<number>(150);
  const [maxConsultations, setMaxConsultations] = useState<number>(2);
  const [maxValidationDays, setMaxValidationDays] = useState<number>(7);
  const [autoCreateDept, setAutoCreateDept] = useState<boolean>(true);
  const [firstConstDeptId, setFirstConstDeptId] = useState<number>(1);
  const [firstConstSerId, setFirstConstSerId] = useState<number>(1);
  const [nextConstDeptId, setNextConstDeptId] = useState<number>(1);
  const [nextConstSerId, setNextConstSerId] = useState<number>(2);

  // 2. Service & Price Form State (matches legacy Service.vb)
  const [filterDcId, setFilterDcId] = useState<number>(3);
  const [filterDeptId, setFilterDeptId] = useState<number>(0);
  const [serviceSearch, setServiceSearch] = useState<string>('');
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);
  const [srvDcId, setSrvDcId] = useState<number>(3);
  const [srvDeptId, setSrvDeptId] = useState<number>(0);
  const [srvName, setSrvName] = useState<string>('');
  const [srvDesc, setSrvDesc] = useState<string>('');
  const [srvQty, setSrvQty] = useState<number>(1);
  const [srvUnit, setSrvUnit] = useState<string>('Test');
  const [srvAmount, setSrvAmount] = useState<number>(0);
  const [srvEditable, setSrvEditable] = useState<boolean>(true);
  const [srvConcession, setSrvConcession] = useState<boolean>(true);
  const [srvTakeAdvance, setSrvTakeAdvance] = useState<boolean>(false);
  const [srvStatus, setSrvStatus] = useState<string>('a');

  // 3. Department Form State (matches legacy Department.vb)
  const [deptFilterDcId, setDeptFilterDcId] = useState<number>(3);
  const [editingDeptId, setEditingDeptId] = useState<number | null>(null);
  const [deptDcId, setDeptDcId] = useState<number>(3);
  const [deptName, setDeptName] = useState<string>('');
  const [deptDesc, setDeptDesc] = useState<string>('');
  const [deptStatus, setDeptStatus] = useState<string>('a');

  // 4. Tenant & Consultation Policy Form State
  const [tenantForm, setTenantForm] = useState<TenantDto | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const loadAllAdminData = useCallback(async () => {
    if (!isOpen) return;
    setLoading(true);
    try {
      const [docs, depts, srvs, logs, tenantData] = await Promise.all([
        fintalApi.getDoctors(hospitalId, true),
        fintalApi.getDepartments(hospitalId, undefined, true),
        fintalApi.getServices(hospitalId, { includeInactive: true }),
        fintalApi.getServiceAuditLogs(hospitalId, 30),
        fintalApi.getCurrentTenant(hospitalId),
      ]);
      setDoctors(docs);
      setDepartments(depts);
      setServices(srvs);
      setAuditLogs(logs);
      setTenantForm(tenantData);

      if (docs.length > 0 && !selectedStaffId) {
        selectDoctorForEdit(docs[0]);
      }
      const firstInvDept = depts.find((d) => d.dcId === 3);
      if (firstInvDept && srvDeptId === 0) {
        setSrvDeptId(firstInvDept.departmentId);
      }
    } catch (err) {
      console.error('Failed to load admin master data:', err);
    } finally {
      setLoading(false);
    }
  }, [isOpen, hospitalId]);

  useEffect(() => {
    if (isOpen) {
      loadAllAdminData();
    }
  }, [isOpen, loadAllAdminData]);

  if (!isOpen) return null;

  const selectDoctorForEdit = (doc: DoctorCatalogDto) => {
    setSelectedStaffId(doc.staffId);
    setDocName(doc.staffName);
    setDocQual(doc.qualification || 'MBBS, MD');
    setDocSpec(doc.specialization || 'Consultant Specialist');
    setDocSex(doc.sex || 'Male');
    setDocStatus(doc.status || 'Active');
    setFirstVisitFee(doc.consultationFee1);
    setFollowUpFee(doc.consultationFee2);
    setMaxConsultations(doc.maxConsultations || 2);
    setMaxValidationDays(doc.validDays || 7);
    setFirstConstDeptId(doc.firstConstDeptId || doc.departmentId || 1);
    setFirstConstSerId(doc.firstConstSerId || 1);
    setNextConstDeptId(doc.nextConstDeptId || doc.firstConstDeptId || 1);
    setNextConstSerId(doc.nextConstSerId || 2);
    setAutoCreateDept(true);
  };

  const handleNewDoctorForm = () => {
    setSelectedStaffId('');
    setDocName('');
    setDocQual('MBBS, MD');
    setDocSpec('General Medicine');
    setDocSex('Male');
    setDocStatus('Active');
    setFirstVisitFee(350);
    setFollowUpFee(150);
    setMaxConsultations(2);
    setMaxValidationDays(7);
    setAutoCreateDept(true);
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docName.trim()) return;
    setSaving(true);
    try {
      const saved = await fintalApi.saveDoctorConsultation(hospitalId, {
        staffId: selectedStaffId || undefined,
        staffName: docName.trim(),
        qualification: docQual.trim(),
        specialization: docSpec.trim(),
        sex: docSex,
        status: docStatus,
        firstVisitFee: Number(firstVisitFee),
        followUpFee: Number(followUpFee),
        maxConsultations: Number(maxConsultations),
        maxValidationDays: Number(maxValidationDays),
        firstConstDeptId,
        firstConstSerId,
        nextConstDeptId,
        nextConstSerId,
        autoCreateDedicatedDept: autoCreateDept,
        updatedBy: cashierName,
      });
      showToast(
        `Saved ${saved.staffName}: First Visit ${formatINR(saved.consultationFee1)} • Follow-Up ${formatINR(
          saved.consultationFee2
        )} (${saved.validDays} Days)`
      );
      await loadAllAdminData();
      selectDoctorForEdit(saved);
      onCatalogUpdated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save doctor consultation fees');
    } finally {
      setSaving(false);
    }
  };

  const selectServiceForEdit = (srv: ServiceCatalogDto) => {
    setEditingServiceId(srv.serviceId);
    setSrvDcId(srv.dcId);
    setSrvDeptId(srv.departmentId);
    setSrvName(srv.serviceName);
    setSrvDesc(srv.serviceDescription || '');
    setSrvQty(srv.serviceQuantity || 1);
    setSrvUnit(srv.serviceUnit || 'Test');
    setSrvAmount(srv.serviceAmount);
    setSrvEditable(srv.amountEditable);
    setSrvConcession(srv.allowConcession);
    setSrvTakeAdvance(Boolean(srv.takeAdvance));
    setSrvStatus(srv.status || 'a');
  };

  const handleNewServiceForm = () => {
    setEditingServiceId(null);
    const targetDc = filterDcId || 3;
    setSrvDcId(targetDc);
    const matchingDepts = departments.filter((d) => d.dcId === targetDc);
    setSrvDeptId(filterDeptId > 0 ? filterDeptId : matchingDepts[0]?.departmentId || 1);
    setSrvName('');
    setSrvDesc('');
    setSrvQty(1);
    setSrvUnit(targetDc === 1 ? 'Visit' : targetDc === 3 ? 'Test' : 'Procedure');
    setSrvAmount(250);
    setSrvEditable(true);
    setSrvConcession(true);
    setSrvTakeAdvance(false);
    setSrvStatus('a');
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!srvName.trim() || srvDeptId <= 0) return;
    setSaving(true);
    try {
      const saved = await fintalApi.saveService(hospitalId, {
        dcId: srvDcId,
        departmentId: srvDeptId,
        serviceId: editingServiceId,
        serviceName: srvName.trim(),
        serviceDescription: srvDesc.trim(),
        serviceQuantity: Number(srvQty) || 1,
        serviceUnit: srvUnit.trim() || 'Unit',
        serviceAmount: Number(srvAmount) || 0,
        amountEditable: srvEditable,
        allowConcession: srvConcession,
        takeAdvance: srvTakeAdvance,
        status: srvStatus,
        updatedBy: cashierName,
      });
      showToast(
        `${editingServiceId ? 'Updated' : 'Added'} Service "${saved.serviceName}" @ ${formatINR(
          saved.serviceAmount
        )}`
      );
      await loadAllAdminData();
      selectServiceForEdit(saved);
      onCatalogUpdated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  const selectDeptForEdit = (d: DepartmentCatalogDto) => {
    setEditingDeptId(d.departmentId);
    setDeptDcId(d.dcId);
    setDeptName(d.departmentName);
    setDeptDesc(d.departmentDescription || '');
    setDeptStatus(d.status || 'a');
  };

  const handleNewDeptForm = () => {
    setEditingDeptId(null);
    setDeptDcId(deptFilterDcId || 3);
    setDeptName('');
    setDeptDesc('');
    setDeptStatus('a');
  };

  const handleSaveDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) return;
    setSaving(true);
    try {
      const saved = await fintalApi.saveDepartment(hospitalId, {
        dcId: deptDcId,
        departmentId: editingDeptId,
        departmentName: deptName.trim(),
        departmentDescription: deptDesc.trim(),
        status: deptStatus,
      });
      showToast(`${editingDeptId ? 'Updated' : 'Created'} Department "${saved.departmentName}"`);
      await loadAllAdminData();
      selectDeptForEdit(saved);
      onCatalogUpdated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save department');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTenantPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantForm) return;
    setSaving(true);
    try {
      const updated = await fintalApi.updateCurrentTenant(hospitalId, tenantForm);
      setTenantForm(updated);
      showToast('Hospital Tenant Settings & Consultation Policy saved!');
      onCatalogUpdated();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update tenant settings');
    } finally {
      setSaving(false);
    }
  };

  const filteredServices = services.filter((s) => {
    if (filterDcId > 0 && s.dcId !== filterDcId) return false;
    if (filterDeptId > 0 && s.departmentId !== filterDeptId) return false;
    if (
      serviceSearch.trim() &&
      !s.serviceName.toLowerCase().includes(serviceSearch.toLowerCase()) &&
      !s.departmentName.toLowerCase().includes(serviceSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const consultationDepts = departments.filter((d) => d.dcId === 1);
  const firstDeptServices = services.filter((s) => s.dcId === 1 && s.departmentId === firstConstDeptId);
  const nextDeptServices = services.filter((s) => s.dcId === 1 && s.departmentId === nextConstDeptId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white px-6 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-300">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">Hospital Admin & Tariff Master</h2>
                <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  {currentTenant?.hospitalCode || `HOSP-${hospitalId}`}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Manage First & Follow-Up Consultation Fees (rt_consultation_fees + rt_service DC_ID=1), Lab/OPD Tariffs, Departments & Policies
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {toastMsg && (
              <div className="bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                {toastMsg}
              </div>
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

        {/* Navigation Tabs */}
        <div className="bg-slate-100 px-6 pt-2.5 border-b border-slate-200 flex flex-wrap gap-1.5 shrink-0">
          {[
            {
              id: 'DOCTORS' as AdminTab,
              label: 'Doctors & First/Follow-Up Fees',
              icon: Stethoscope,
              badge: `${doctors.length}`,
            },
            {
              id: 'SERVICES' as AdminTab,
              label: 'Services & Prices (rt_service)',
              icon: FlaskConical,
              badge: `${services.length}`,
            },
            {
              id: 'DEPARTMENTS' as AdminTab,
              label: 'Departments (rt_department)',
              icon: Layers,
              badge: `${departments.length}`,
            },
            {
              id: 'TENANT_POLICY' as AdminTab,
              label: 'UPI & Consultation Policy',
              icon: Building2,
            },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-2 rounded-t-xl font-bold text-xs flex items-center gap-1.5 border-t border-x transition ${
                  active
                    ? 'bg-white text-teal-900 border-slate-200 shadow-xs -mb-px pb-2.5'
                    : 'bg-slate-200/70 text-slate-600 border-transparent hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-teal-600' : 'text-slate-500'}`} />
                {t.label}
                {t.badge && (
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                      active ? 'bg-teal-100 text-teal-800' : 'bg-slate-300 text-slate-700'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Scrollable Content */}
        <div className="p-6 overflow-y-auto flex-1 bg-slate-50/50">
          {/* =====================================================================
              TAB 1: DOCTORS & FIRST / FOLLOW-UP CONSULTATION MASTER (Staff_Details.vb)
             ===================================================================== */}
          {activeTab === 'DOCTORS' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Doctor List */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Consultants & OPD Tariff Rules
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Click any doctor to edit First & Follow-Up charges
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleNewDoctorForm}
                    className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1 shadow-xs transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Doctor
                  </button>
                </div>

                <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
                  {doctors.map((doc) => {
                    const isSelected = selectedStaffId === doc.staffId;
                    return (
                      <button
                        key={doc.staffId}
                        type="button"
                        onClick={() => selectDoctorForEdit(doc)}
                        className={`w-full text-left p-3.5 transition flex items-start justify-between gap-3 ${
                          isSelected
                            ? 'bg-teal-50/90 border-l-4 border-teal-600'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900 truncate">
                              {doc.staffName}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              #{doc.staffId}
                            </span>
                            {doc.status === 'Inactive' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-bold">
                                Inactive
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 truncate mt-0.5">
                            {doc.qualification} • {doc.specialization}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                            <span>
                              Dept: <strong className="text-slate-600">{doc.firstConstDeptName}</strong>
                            </span>
                            <span>•</span>
                            <span>
                              Max <strong>{doc.maxConsultations}</strong> visits within{' '}
                              <strong>{doc.validDays} days</strong>
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono font-bold text-teal-700 bg-teal-100/70 px-2 py-0.5 rounded-md">
                            1st: {formatINR(doc.consultationFee1, false)}
                          </div>
                          <div className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md mt-1">
                            F/U: {formatINR(doc.consultationFee2, false)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right Doctor & Consultation Fee Editor */}
              <form
                onSubmit={handleSaveDoctor}
                className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-5"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-teal-600">
                      {selectedStaffId ? `Editing Doctor #${selectedStaffId}` : 'New Consultant Entry'}
                    </span>
                    <h3 className="text-base font-bold text-slate-900">
                      {selectedStaffId ? docName : 'Add New Consultant & Consultation Tariff'}
                    </h3>
                  </div>
                  <span className="text-xs text-slate-400 font-mono">
                    Legacy: Staff_Details.vb + rt_consultation_fees
                  </span>
                </div>

                {/* Basic Doctor Info */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                  <div className="md:col-span-6">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Doctor Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder="e.g. Dr. Rajeshwar Rao"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                    <select
                      value={docSex}
                      onChange={(e) => setDocSex(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>
                  <div className="md:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                    <select
                      value={docStatus}
                      onChange={(e) => setDocStatus(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="md:col-span-6">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Qualification (Degrees)
                    </label>
                    <input
                      type="text"
                      value={docQual}
                      onChange={(e) => setDocQual(e.target.value)}
                      placeholder="e.g. MBBS, MD (Internal Medicine)"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    />
                  </div>
                  <div className="md:col-span-6">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Department / Specialization
                    </label>
                    <input
                      type="text"
                      value={docSpec}
                      onChange={(e) => setDocSpec(e.target.value)}
                      placeholder="e.g. Cardiology / Paediatrics / Orthopaedics"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                    />
                  </div>
                </div>

                {/* First & Follow-Up Consultation Charges Box */}
                <div className="bg-teal-50/60 border border-teal-200 rounded-2xl p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <IndianRupee className="w-4 h-4 text-teal-700" />
                      <h4 className="text-xs font-bold uppercase tracking-wider text-teal-950">
                        First & Follow-Up Consultation Charges & Validity Rules
                      </h4>
                    </div>
                    <span className="text-[11px] text-teal-800 bg-teal-100 px-2.5 py-0.5 rounded-full font-semibold">
                      Syncs rt_service (DC_ID=1) & rt_consultation_fees
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="bg-white p-3 rounded-xl border border-teal-200">
                      <label className="block text-[11px] font-bold uppercase text-teal-800">
                        First Visit Fee (₹) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="10"
                        required
                        value={firstVisitFee}
                        onChange={(e) => setFirstVisitFee(Number(e.target.value))}
                        className="w-full mt-1 text-xl font-black font-mono text-slate-900 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-400">FirstConstSerID=1</span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-indigo-200">
                      <label className="block text-[11px] font-bold uppercase text-indigo-800">
                        Follow-Up Fee (₹) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="10"
                        required
                        value={followUpFee}
                        onChange={(e) => setFollowUpFee(Number(e.target.value))}
                        className="w-full mt-1 text-xl font-black font-mono text-slate-900 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-400">NextConstSerID=2</span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <label className="block text-[11px] font-bold uppercase text-slate-600">
                        Max Consultations
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        required
                        value={maxConsultations}
                        onChange={(e) => setMaxConsultations(Number(e.target.value))}
                        className="w-full mt-1 text-xl font-black font-mono text-slate-900 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-400">Visits per cycle</span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200">
                      <label className="block text-[11px] font-bold uppercase text-slate-600">
                        Validity Window (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        required
                        value={maxValidationDays}
                        onChange={(e) => setMaxValidationDays(Number(e.target.value))}
                        className="w-full mt-1 text-xl font-black font-mono text-slate-900 focus:outline-none"
                      />
                      <span className="text-[10px] text-slate-400">Max_Validation_Days</span>
                    </div>
                  </div>

                  {/* Legacy Department & Service Mapping (FirstConstDeptID / FirstConstSerID & NextConstDeptID / NextConstSerID) */}
                  <div className="pt-2 border-t border-teal-200/70">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoCreateDept}
                        onChange={(e) => setAutoCreateDept(e.target.checked)}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>
                        Auto-manage dedicated Consultation Department &{' '}
                        <code className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded border">
                          First Cons / Follow-up Cons
                        </code>{' '}
                        services in <code className="font-mono text-[11px]">rt_service (DC_ID=1)</code>
                      </span>
                    </label>

                    {!autoCreateDept && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 bg-white p-3 rounded-xl border border-slate-200">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            First Consultation Dept (FirstConstDeptID)
                          </label>
                          <select
                            value={firstConstDeptId}
                            onChange={(e) => setFirstConstDeptId(Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                          >
                            {consultationDepts.map((d) => (
                              <option key={d.departmentId} value={d.departmentId}>
                                #{d.departmentId} - {d.departmentName}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            First Consultation Service (FirstConstSerID)
                          </label>
                          <select
                            value={firstConstSerId}
                            onChange={(e) => setFirstConstSerId(Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                          >
                            {firstDeptServices.map((s) => (
                              <option key={s.serviceId} value={s.serviceId}>
                                #{s.serviceId} - {s.serviceName} ({formatINR(s.serviceAmount)})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Follow-Up Dept (NextConstDeptID)
                          </label>
                          <select
                            value={nextConstDeptId}
                            onChange={(e) => setNextConstDeptId(Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                          >
                            {consultationDepts.map((d) => (
                              <option key={d.departmentId} value={d.departmentId}>
                                #{d.departmentId} - {d.departmentName}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Follow-Up Service (NextConstSerID)
                          </label>
                          <select
                            value={nextConstSerId}
                            onChange={(e) => setNextConstSerId(Number(e.target.value))}
                            className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                          >
                            {nextDeptServices.map((s) => (
                              <option key={s.serviceId} value={s.serviceId}>
                                #{s.serviceId} - {s.serviceName} ({formatINR(s.serviceAmount)})
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleNewDoctorForm}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
                  >
                    Clear / New Doctor
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-teal-600/20 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {saving
                      ? 'Saving...'
                      : selectedStaffId
                      ? 'Update Doctor & Consultation Fees'
                      : 'Insert Doctor & Consultation Fees'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* =====================================================================
              TAB 2: SERVICES & INVESTIGATION TARIFF MASTER (Legacy Service.vb)
             ===================================================================== */}
          {activeTab === 'SERVICES' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left Service Filter & List */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
                  <div className="p-4 border-b border-slate-100 bg-slate-50 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Hospital Service & Tariff Catalog (rt_service)
                      </h3>
                      <button
                        type="button"
                        onClick={handleNewServiceForm}
                        className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1 shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add New Service
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <select
                        value={filterDcId}
                        onChange={(e) => {
                          setFilterDcId(Number(e.target.value));
                          setFilterDeptId(0);
                        }}
                        className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
                      >
                        <option value={0}>All Categories (DC_ID 1–5)</option>
                        {CATEGORIES.map((c) => (
                          <option key={c.dcId} value={c.dcId}>
                            {c.label}
                          </option>
                        ))}
                      </select>

                      <select
                        value={filterDeptId}
                        onChange={(e) => setFilterDeptId(Number(e.target.value))}
                        className="px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                      >
                        <option value={0}>All Departments</option>
                        {departments
                          .filter((d) => filterDcId === 0 || d.dcId === filterDcId)
                          .map((d) => (
                            <option key={`${d.dcId}-${d.departmentId}`} value={d.departmentId}>
                              {d.departmentName}
                            </option>
                          ))}
                      </select>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={serviceSearch}
                          onChange={(e) => setServiceSearch(e.target.value)}
                          placeholder="Search service or test..."
                          className="w-full pl-8 pr-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
                    {filteredServices.map((srv) => {
                      const isSel =
                        editingServiceId === srv.serviceId &&
                        srvDcId === srv.dcId &&
                        srvDeptId === srv.departmentId;
                      return (
                        <button
                          key={`${srv.dcId}-${srv.departmentId}-${srv.serviceId}`}
                          type="button"
                          onClick={() => selectServiceForEdit(srv)}
                          className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition ${
                            isSel ? 'bg-teal-50 border-l-4 border-teal-600' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-slate-900 truncate">
                                {srv.serviceName}
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                ID: {srv.serviceId}
                              </span>
                              {srv.status === 'd' && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 font-bold">
                                  Inactive
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {srv.dcName} • <strong>{srv.departmentName}</strong> • Unit:{' '}
                              {srv.serviceUnit || 'Unit'}
                            </div>
                          </div>

                          <div className="text-right shrink-0 flex items-center gap-3">
                            <div>
                              <div className="text-sm font-black font-mono text-slate-900">
                                {formatINR(srv.serviceAmount)}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                {srv.amountEditable ? 'Rate Editable' : 'Fixed Rate'} •{' '}
                                {srv.allowConcession ? 'Disc Allowed' : 'No Disc'}
                              </div>
                            </div>
                            <Edit3 className="w-4 h-4 text-slate-400" />
                          </div>
                        </button>
                      );
                    })}
                    {filteredServices.length === 0 && (
                      <div className="p-8 text-center text-xs text-slate-400">
                        No services match the current filter. Click <strong>+ Add New Service</strong> to
                        create one.
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Service Add/Update Form (matches Legacy Service.vb) */}
                <form
                  onSubmit={handleSaveService}
                  className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-teal-600">
                        {editingServiceId ? `Update Service #${editingServiceId}` : 'Add New Service'}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">
                        {editingServiceId ? srvName : 'Create New Hospital Service / Tariff'}
                      </h3>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">Legacy: Service.vb</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Category (DC_ID) *
                      </label>
                      <select
                        value={srvDcId}
                        disabled={editingServiceId !== null}
                        onChange={(e) => {
                          const newDc = Number(e.target.value);
                          setSrvDcId(newDc);
                          const firstDept = departments.find((d) => d.dcId === newDc);
                          setSrvDeptId(firstDept?.departmentId || 0);
                        }}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold disabled:bg-slate-100"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.dcId} value={c.dcId}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Department *
                      </label>
                      <select
                        value={srvDeptId}
                        disabled={editingServiceId !== null}
                        onChange={(e) => setSrvDeptId(Number(e.target.value))}
                        className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold disabled:bg-slate-100"
                      >
                        <option value={0}>-- Select Department --</option>
                        {departments
                          .filter((d) => d.dcId === srvDcId)
                          .map((d) => (
                            <option key={d.departmentId} value={d.departmentId}>
                              #{d.departmentId} - {d.departmentName}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Service / Investigation Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={srvName}
                      onChange={(e) => setSrvName(e.target.value)}
                      placeholder="e.g. Complete Blood Count (CBC) / Lipid Profile / ECG"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Description / Clinical Notes
                    </label>
                    <input
                      type="text"
                      value={srvDesc}
                      onChange={(e) => setSrvDesc(e.target.value)}
                      placeholder="Optional description or reporting group"
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-2.5">
                      <label className="block text-[10px] font-bold uppercase text-teal-900">
                        Price / Amount (₹) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        required
                        value={srvAmount}
                        onChange={(e) => setSrvAmount(Number(e.target.value))}
                        className="w-full mt-1 text-lg font-black font-mono text-slate-900 bg-transparent focus:outline-none"
                      />
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                      <label className="block text-[10px] font-bold uppercase text-slate-600">
                        Measurement Unit *
                      </label>
                      <input
                        type="text"
                        required
                        value={srvUnit}
                        onChange={(e) => setSrvUnit(e.target.value)}
                        placeholder="Test / Visit / Day"
                        className="w-full mt-1 text-sm font-bold text-slate-900 bg-transparent focus:outline-none"
                      />
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                      <label className="block text-[10px] font-bold uppercase text-slate-600">
                        Default Qty *
                      </label>
                      <input
                        type="number"
                        min={1}
                        required
                        value={srvQty}
                        onChange={(e) => setSrvQty(Number(e.target.value))}
                        className="w-full mt-1 text-sm font-bold font-mono text-slate-900 bg-transparent focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={srvEditable}
                        onChange={(e) => setSrvEditable(e.target.checked)}
                        className="rounded text-teal-600"
                      />
                      Amount Editable at Counter
                    </label>

                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={srvConcession}
                        onChange={(e) => setSrvConcession(e.target.checked)}
                        className="rounded text-teal-600"
                      />
                      Allow Concession / Discount
                    </label>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                      <label className="text-xs font-semibold text-slate-600">Status:</label>
                      <select
                        value={srvStatus}
                        onChange={(e) => setSrvStatus(e.target.value)}
                        className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold"
                      >
                        <option value="a">Active (&apos;a&apos;)</option>
                        <option value="d">Inactive (&apos;d&apos;)</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleNewServiceForm}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                      >
                        Clear
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-teal-600/20 disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        {editingServiceId ? 'Update Service' : 'Add Service'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Tariff Audit Log Table (rt_service_audit_log) */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <History className="w-4 h-4 text-teal-600" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Recent Tariff & Price Change Audit Log (rt_service_audit_log)
                  </h4>
                </div>
                <div className="overflow-x-auto max-h-40">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                        <th className="py-1.5 px-2">Log ID</th>
                        <th className="py-1.5 px-2">Service ID</th>
                        <th className="py-1.5 px-2">Action</th>
                        <th className="py-1.5 px-2">Old Price</th>
                        <th className="py-1.5 px-2">New Price</th>
                        <th className="py-1.5 px-2">Updated By</th>
                        <th className="py-1.5 px-2">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogs.map((log) => (
                        <tr key={log.logId} className="hover:bg-slate-50">
                          <td className="py-1.5 px-2 font-mono text-slate-500">#{log.logId}</td>
                          <td className="py-1.5 px-2 font-mono font-bold">Service #{log.serviceId}</td>
                          <td className="py-1.5 px-2">
                            <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-800 font-mono text-[10px] font-semibold">
                              {log.action}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 font-mono text-slate-500">
                            {formatINR(log.oldAmount)}
                          </td>
                          <td className="py-1.5 px-2 font-mono font-bold text-emerald-700">
                            {formatINR(log.newAmount)}
                          </td>
                          <td className="py-1.5 px-2 text-slate-600">{log.updateUser}</td>
                          <td className="py-1.5 px-2 text-slate-400 font-mono text-[11px]">
                            {new Date(log.updateDate).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                      {auditLogs.length === 0 && (
                        <tr>
                          <td colSpan={7} className="py-4 text-center text-slate-400">
                            No tariff changes logged yet for this hospital.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* =====================================================================
              TAB 3: DEPARTMENTS MASTER (Legacy Department.vb — rt_department)
             ===================================================================== */}
          {activeTab === 'DEPARTMENTS' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <select
                      value={deptFilterDcId}
                      onChange={(e) => setDeptFilterDcId(Number(e.target.value))}
                      className="px-3 py-1.5 border border-slate-300 rounded-xl text-xs font-semibold bg-white"
                    >
                      <option value={0}>All Categories</option>
                      {CATEGORIES.map((c) => (
                        <option key={c.dcId} value={c.dcId}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleNewDeptForm}
                    className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Department
                  </button>
                </div>

                <div className="divide-y divide-slate-100 max-h-[450px] overflow-y-auto">
                  {departments
                    .filter((d) => deptFilterDcId === 0 || d.dcId === deptFilterDcId)
                    .map((d) => (
                      <button
                        key={`${d.dcId}-${d.departmentId}`}
                        type="button"
                        onClick={() => selectDeptForEdit(d)}
                        className={`w-full text-left px-4 py-3 flex items-center justify-between hover:bg-slate-50 transition ${
                          editingDeptId === d.departmentId && deptDcId === d.dcId
                            ? 'bg-teal-50 border-l-4 border-teal-600'
                            : ''
                        }`}
                      >
                        <div>
                          <div className="font-bold text-sm text-slate-900">
                            {d.departmentName}{' '}
                            <span className="text-xs font-mono text-slate-400">#{d.departmentId}</span>
                          </div>
                          <div className="text-xs text-slate-500">
                            Category: {d.dcName} • {d.serviceCount} Active Services
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            d.status === 'd'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {d.status === 'd' ? 'Inactive' : 'Active'}
                        </span>
                      </button>
                    ))}
                </div>
              </div>

              <form
                onSubmit={handleSaveDepartment}
                className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4 h-fit"
              >
                <div className="border-b border-slate-100 pb-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-teal-600">
                    {editingDeptId ? `Edit Department #${editingDeptId}` : 'New Department'}
                  </span>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingDeptId ? deptName : 'Create Hospital Department'}
                  </h3>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department Category (DC_ID) *
                  </label>
                  <select
                    value={deptDcId}
                    disabled={editingDeptId !== null}
                    onChange={(e) => setDeptDcId(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold disabled:bg-slate-100"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.dcId} value={c.dcId}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Department Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={deptName}
                    onChange={(e) => setDeptName(e.target.value)}
                    placeholder="e.g. Biochemistry / Histopathology / Physiotherapy"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    value={deptDesc}
                    onChange={(e) => setDeptDesc(e.target.value)}
                    placeholder="Department description"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={deptStatus}
                    onChange={(e) => setDeptStatus(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-bold"
                  >
                    <option value="a">Active (&apos;a&apos;)</option>
                    <option value="d">Inactive (&apos;d&apos;)</option>
                  </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleNewDeptForm}
                    className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                  >
                    Clear
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {editingDeptId ? 'Update Department' : 'Create Department'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* =====================================================================
              TAB 4: HOSPITAL TENANT & CONSULTATION POLICY (ConsultationBilling.vb)
             ===================================================================== */}
          {activeTab === 'TENANT_POLICY' && tenantForm && (
            <form
              onSubmit={handleSaveTenantPolicy}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 max-w-4xl mx-auto space-y-6"
            >
              <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Hospital SaaS Configuration & Consultation Charges Policy
                  </h3>
                  <p className="text-xs text-slate-500">
                    Configure Follow-Up Consultation Scope, NPCI BHIM UPI Merchant VPA, and Receipt Branding
                  </p>
                </div>
                <ShieldCheck className="w-6 h-6 text-teal-600" />
              </div>

              {/* Consultation Charges Policy (from Legacy ConsultationBilling.vb) */}
              <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-teal-700" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-teal-950">
                    Follow-Up Consultation Charges Policy (Legacy ConsultationChargesPolicy)
                  </h4>
                </div>
                <p className="text-xs text-slate-600">
                  Determines whether a patient&apos;s follow-up consultation validity window (
                  <code className="font-mono">Max_Validation_Days</code> &{' '}
                  <code className="font-mono">Max_Consultations</code>) is tracked per specific doctor or
                  across any doctor in the hospital.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'SpecificDoctor',
                      title: 'Doctor-Specific Follow-Up Policy (Recommended)',
                      desc: 'Follow-up fee applies only when the patient visits the SAME Consultant Doctor within their validity window.',
                    },
                    {
                      id: 'HospitalWide',
                      title: 'Hospital-Wide Follow-Up Policy',
                      desc: 'Follow-up fee applies if the patient has an active OPD consultation bill with ANY doctor in the hospital within the validity window.',
                    },
                  ].map((pol) => {
                    const active =
                      (tenantForm.consultationChargesPolicy || 'SpecificDoctor') === pol.id;
                    return (
                      <button
                        key={pol.id}
                        type="button"
                        onClick={() =>
                          setTenantForm({ ...tenantForm, consultationChargesPolicy: pol.id })
                        }
                        className={`p-3.5 rounded-xl border text-left transition ${
                          active
                            ? 'bg-white border-teal-600 ring-2 ring-teal-500/20'
                            : 'bg-white/60 border-slate-200 hover:bg-white'
                        }`}
                      >
                        <div className="font-bold text-xs text-slate-900">{pol.title}</div>
                        <div className="text-[11px] text-slate-500 mt-1">{pol.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hospital UPI & Branding Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Display Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={tenantForm.hospitalDisplayName}
                    onChange={(e) =>
                      setTenantForm({ ...tenantForm, hospitalDisplayName: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Tagline / Subtitle
                  </label>
                  <input
                    type="text"
                    value={tenantForm.tagline || ''}
                    onChange={(e) => setTenantForm({ ...tenantForm, tagline: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-teal-800 mb-1">
                    Hospital Merchant UPI VPA ID (for Dynamic QR) *
                  </label>
                  <input
                    type="text"
                    required
                    value={tenantForm.upiMerchantVpa}
                    onChange={(e) =>
                      setTenantForm({ ...tenantForm, upiMerchantVpa: e.target.value })
                    }
                    placeholder="e.g. sanjeevinihospital@sbi"
                    className="w-full px-3 py-2 border-2 border-teal-500 rounded-xl text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Receipt Number Prefix *
                  </label>
                  <input
                    type="text"
                    required
                    value={tenantForm.receiptPrefix}
                    onChange={(e) =>
                      setTenantForm({ ...tenantForm, receiptPrefix: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital GSTIN
                  </label>
                  <input
                    type="text"
                    value={tenantForm.gstNumber || ''}
                    onChange={(e) => setTenantForm({ ...tenantForm, gstNumber: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    KPME / Clinical Establishment Reg. No.
                  </label>
                  <input
                    type="text"
                    value={tenantForm.clinicalRegNumber || ''}
                    onChange={(e) =>
                      setTenantForm({ ...tenantForm, clinicalRegNumber: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-teal-600/20"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving Settings...' : 'Save Hospital Settings & Policy'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
