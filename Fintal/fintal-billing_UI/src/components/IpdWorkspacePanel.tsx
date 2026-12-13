'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  BedDouble,
  Building2,
  ArrowRightLeft,
  Wallet,
  FlaskConical,
  FileCheck2,
  Plus,
  Search,
  Lock,
  Printer,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  UserPlus,
  Clock,
  Receipt,
  Sparkles,
} from 'lucide-react';
import {
  fintalApi,
  FintalApiError,
  TenantDto,
  TenantLicenseDto,
  FacilityHierarchyDto,
  IpdAdmissionDto,
  IpdDischargePreviewDto,
  DoctorCatalogDto,
  RefDoctorDto,
  DiagnosisDto,
  DischargeTypeDto,
  ServiceCatalogDto,
  PatientDetailDto,
  BillLineItemDto,
  BillReceiptResponseDto,
  RoomBedDto,
  UserAccountDto,
} from '@/data/fintalApi';
import { formatINR } from '@/data/indianUtils';
import { FUNC, hasAnyFunc } from '@/data/rbacUtils';

interface IpdWorkspacePanelProps {
  hospitalId: number;
  currentTenant: TenantDto | null;
  license: TenantLicenseDto | null;
  activeUser: UserAccountDto | null;
  cashierName: string;
  doctors: DoctorCatalogDto[];
  refDoctors: RefDoctorDto[];
  onReceiptGenerated: (receipt: BillReceiptResponseDto) => void;
  onRequireUpgrade: (reason: string, requiredTier: string) => void;
  onDataChanged: () => void;
}

type IpdSubTab = 'BED_BOARD' | 'ADMITTED' | 'DISCHARGED' | 'FACILITY';

export default function IpdWorkspacePanel({
  hospitalId,
  currentTenant,
  license,
  activeUser,
  cashierName,
  doctors,
  refDoctors,
  onReceiptGenerated,
  onRequireUpgrade,
  onDataChanged,
}: IpdWorkspacePanelProps) {
  const [subTab, setSubTab] = useState<IpdSubTab>('BED_BOARD');
  const [facility, setFacility] = useState<FacilityHierarchyDto | null>(null);
  const [admissions, setAdmissions] = useState<IpdAdmissionDto[]>([]);
  const [discharged, setDischarged] = useState<IpdAdmissionDto[]>([]);
  const [diagnoses, setDiagnoses] = useState<DiagnosisDto[]>([]);
  const [dischargeTypes, setDischargeTypes] = useState<DischargeTypeDto[]>([]);
  const [ipdServices, setIpdServices] = useState<ServiceCatalogDto[]>([]);
  const [labServices, setLabServices] = useState<ServiceCatalogDto[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // Filters
  const [wardFilter, setWardFilter] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [admitModalRoom, setAdmitModalRoom] = useState<RoomBedDto | null>(null);
  const [transferAdm, setTransferAdm] = useState<IpdAdmissionDto | null>(null);
  const [advanceAdm, setAdvanceAdm] = useState<IpdAdmissionDto | null>(null);
  const [creditInvAdm, setCreditInvAdm] = useState<IpdAdmissionDto | null>(null);
  const [dischargePreview, setDischargePreview] = useState<IpdDischargePreviewDto | null>(null);
  const [admissionSheetAdm, setAdmissionSheetAdm] = useState<IpdAdmissionDto | null>(null);

  // Admit Form
  const [patSearch, setPatSearch] = useState('');
  const [patResults, setPatResults] = useState<PatientDetailDto[]>([]);
  const [selectedPid, setSelectedPid] = useState('');
  const [admitStaffId, setAdmitStaffId] = useState('');
  const [admitRefDocId, setAdmitRefDocId] = useState(1);
  const [admitDiagId, setAdmitDiagId] = useState<number>(0);
  const [admitDiagText, setAdmitDiagText] = useState('');
  const [collectAdmFee, setCollectAdmFee] = useState(true);
  const [initAdvance, setInitAdvance] = useState(2000);
  const [admitPayMode, setAdmitPayMode] = useState<'CASH' | 'UPI' | 'CARD'>('CASH');
  const [admitPayRef, setAdmitPayRef] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Transfer Form
  const [transferTargetRoomId, setTransferTargetRoomId] = useState<number>(0);
  const [transferReason, setTransferReason] = useState('');

  // Advance Form
  const [advAmount, setAdvAmount] = useState<number>(3000);
  const [advMode, setAdvMode] = useState<'CASH' | 'UPI' | 'CARD'>('CASH');
  const [advRef, setAdvRef] = useState('');
  const [advNotes, setAdvNotes] = useState('');

  // Credit Investigation Form
  const [creditCart, setCreditCart] = useState<BillLineItemDto[]>([]);
  const [labSearch, setLabSearch] = useState('');

  // Discharge Form
  const [dischItems, setDischItems] = useState<BillLineItemDto[]>([]);
  const [dischTypeId, setDischTypeId] = useState<number>(1);
  const [dischSecDiag, setDischSecDiag] = useState('');
  const [dischNotes, setDischNotes] = useState('');
  const [dischDiscount, setDischDiscount] = useState<number>(0);
  const [dischPayMode, setDischPayMode] = useState<'CASH' | 'UPI' | 'CARD' | 'CREDIT'>('CASH');
  const [dischPayRef, setDischPayRef] = useState('');
  const [addSrvId, setAddSrvId] = useState<string>('');

  // Facility Creation Forms
  const [newBldgName, setNewBldgName] = useState('');
  const [newFloorName, setNewFloorName] = useState('');
  const [newFloorBldgId, setNewFloorBldgId] = useState(1);
  const [newWardName, setNewWardName] = useState('');
  const [newWardType, setNewWardType] = useState('GENERAL');
  const [newRoomNo, setNewRoomNo] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomWardId, setNewRoomWardId] = useState(1);
  const [newRoomRent, setNewRoomRent] = useState(1500);

  const licenseSynced = license?.hospitalId === hospitalId;
  const canTransfer = licenseSynced && !!license?.features?.ipd_ward_transfer;
  const canCreditInv = licenseSynced && !!license?.features?.ipd_credit_investigation;
  const roleCanAdmit = hasAnyFunc(activeUser, FUNC.IPD_REG);
  const roleCanTransfer = hasAnyFunc(activeUser, FUNC.IPD_CHANGE_WARD);
  const roleCanAdvance = hasAnyFunc(activeUser, FUNC.IPD_ADVANCE);
  const roleCanCreditLab = hasAnyFunc(activeUser, FUNC.CREDIT_INV_BILLING);
  const roleCanDischarge = hasAnyFunc(activeUser, FUNC.IPD_BILLING);
  const roleCanSheet = hasAnyFunc(activeUser, FUNC.ADMISSION_SHEET_REGEN, FUNC.IPD_REG);
  const roleFacilitySetup = hasAnyFunc(activeUser, FUNC.ROOM_SERVICE);

  useEffect(() => {
    if (subTab === 'FACILITY' && !roleFacilitySetup) setSubTab('BED_BOARD');
  }, [subTab, roleFacilitySetup]);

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
      const [fac, admList, dischList, diags, dTypes, ipdSrvs, labSrvs] = await Promise.all([
        fintalApi.getFacility(hospitalId),
        fintalApi.getAdmissions(hospitalId, 'a', searchTerm),
        fintalApi.getAdmissions(hospitalId, 'd', searchTerm),
        fintalApi.getDiagnoses(hospitalId),
        fintalApi.getDischargeTypes(hospitalId),
        fintalApi.getServices(hospitalId, { dcId: 4 }),
        fintalApi.getServices(hospitalId, { dcId: 3 }),
      ]);
      setFacility(fac);
      setAdmissions(admList);
      setDischarged(dischList);
      setDiagnoses(diags);
      setDischargeTypes(dTypes);
      setIpdServices(ipdSrvs);
      setLabServices(labSrvs);
      if (fac.buildings.length > 0) setNewFloorBldgId(fac.buildings[0].buildingId);
      if (fac.wards.length > 0) setNewRoomWardId(fac.wards[0].wardId);
      if (doctors.length > 0 && !admitStaffId) setAdmitStaffId(doctors[0].staffId);
      if (dTypes.length > 0) setDischTypeId(dTypes[0].dischargeId);
    } catch (e) {
      handleApiError(e);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId, searchTerm, doctors]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAdmitModal = async (room: RoomBedDto) => {
    setAdmitModalRoom(room);
    setSelectedPid('');
    setPatSearch('');
    setAdmitDiagText('');
    setInitAdvance(2000);
    setAdmitPayMode('CASH');
    setAdmitPayRef('');
    if (doctors.length > 0) setAdmitStaffId(doctors[0].staffId);
    try {
      const pats = await fintalApi.searchPatients(hospitalId, '', 12);
      setPatResults(pats);
    } catch (e) {
      console.error(e);
    }
  };

  const searchAdmitPatients = async (q: string) => {
    setPatSearch(q);
    try {
      const pats = await fintalApi.searchPatients(hospitalId, q, 12);
      setPatResults(pats);
    } catch (e) {
      console.error(e);
    }
  };

  const handleConfirmAdmit = async () => {
    if (!admitModalRoom || !selectedPid) {
      notify('err', 'Please select a registered patient to admit.');
      return;
    }
    setSubmitting(true);
    try {
      const diagObj = diagnoses.find((d) => d.diagnosisId === admitDiagId);
      const res = await fintalApi.admitPatient(hospitalId, {
        hospitalPID: selectedPid,
        roomId: admitModalRoom.roomId,
        staffId: admitStaffId || doctors[0]?.staffId || '1',
        referringDocId: admitRefDocId,
        primDiagId: admitDiagId > 0 ? admitDiagId : null,
        primDiagText: admitDiagText.trim() || diagObj?.diagnosisName || 'Under Clinical Evaluation',
        collectAdmissionCharge: collectAdmFee,
        initialAdvanceAmount: initAdvance,
        paymentMode: admitPayMode,
        paymentRef: admitPayRef || null,
        cashierUserId: cashierName,
      });
      setAdmitModalRoom(null);
      notify('ok', `Admitted IPD #${res.admission.ipdRegistrationNo} to Bed ${res.admission.roomNo}!`);
      await loadData();
      onDataChanged();
      if (res.advanceReceipt) onReceiptGenerated(res.advanceReceipt);
      else if (res.admissionReceipt) onReceiptGenerated(res.admissionReceipt);
    } catch (e) {
      handleApiError(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenTransfer = (adm: IpdAdmissionDto) => {
    if (!canTransfer) {
      onRequireUpgrade(
        'Ward / Bed Transfer (Change Ward) is available in Fintal Premium and Super Premium.',
        'PREMIUM'
      );
      return;
    }
    setTransferAdm(adm);
    const firstVacant = facility?.rooms.find((r) => r.status === 'a' && r.roomStatus === 'e' && r.roomId !== adm.roomId);
    setTransferTargetRoomId(firstVacant?.roomId || 0);
    setTransferReason('');
  };

  const handleConfirmTransfer = async () => {
    if (!transferAdm || !transferTargetRoomId) return;
    setSubmitting(true);
    try {
      const updated = await fintalApi.transferWard(hospitalId, {
        ipdRegistrationNo: transferAdm.ipdRegistrationNo,
        newRoomId: transferTargetRoomId,
        reason: transferReason || 'Ward Upgrade / Clinical Transfer',
        updatedBy: cashierName,
      });
      setTransferAdm(null);
      notify('ok', `Transferred IPD #${updated.ipdRegistrationNo} to ${updated.roomNo} (${updated.wardName}).`);
      await loadData();
      onDataChanged();
    } catch (e) {
      handleApiError(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmAdvance = async () => {
    if (!advanceAdm || advAmount <= 0) return;
    setSubmitting(true);
    try {
      const receipt = await fintalApi.collectIpdAdvance(hospitalId, {
        ipdRegistrationNo: advanceAdm.ipdRegistrationNo,
        amount: advAmount,
        notes: advNotes || `IPD Interim Advance (Bed ${advanceAdm.roomNo})`,
        cashierUserId: cashierName,
        payments: [
          {
            paymentMode: advMode,
            amount: advAmount,
            cashTendered: advMode === 'CASH' ? advAmount : null,
            changeReturned: advMode === 'CASH' ? 0 : null,
            upiTransactionRef: advMode === 'UPI' ? advRef : undefined,
            cardAuthCode: advMode === 'CARD' ? advRef : undefined,
          },
        ],
      });
      setAdvanceAdm(null);
      notify('ok', `Advance of ${formatINR(advAmount)} collected (Receipt ${receipt.formattedReceiptNo}).`);
      await loadData();
      onDataChanged();
      onReceiptGenerated(receipt);
    } catch (e) {
      handleApiError(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenCreditInv = (adm: IpdAdmissionDto) => {
    if (!canCreditInv) {
      onRequireUpgrade(
        'IPD Credit Investigation billing (DC_ID = 7) is a Fintal Super Premium feature.',
        'SUPER_PREMIUM'
      );
      return;
    }
    setCreditInvAdm(adm);
    setCreditCart([]);
    setLabSearch('');
  };

  const handleSaveCreditInv = async () => {
    if (!creditInvAdm || creditCart.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fintalApi.createIpdCreditInvestigation(hospitalId, {
        ipdRegistrationNo: creditInvAdm.ipdRegistrationNo,
        description: `IPD Credit Lab Order — Bed ${creditInvAdm.roomNo}`,
        cashierUserId: cashierName,
        items: creditCart,
      });
      setCreditInvAdm(null);
      notify('ok', `IPD Credit Lab #${res.intRecptNo} (${formatINR(res.totalAmount)}) linked to IPD #${creditInvAdm.ipdRegistrationNo}.`);
      await loadData();
    } catch (e) {
      handleApiError(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenDischarge = async (adm: IpdAdmissionDto) => {
    setSubmitting(true);
    try {
      const prev = await fintalApi.getDischargePreview(hospitalId, adm.ipdRegistrationNo);
      setDischargePreview(prev);
      setDischItems(prev.autoSuggestedItems);
      setDischDiscount(0);
      setDischSecDiag(adm.primDiagText || '');
      setDischNotes('');
      setDischPayMode('CASH');
      setDischPayRef('');
    } catch (e) {
      handleApiError(e);
    } finally {
      setSubmitting(false);
    }
  };

  const addIpdServiceToDischarge = () => {
    const found = ipdServices.find((s) => `${s.departmentId}_${s.serviceId}` === addSrvId);
    if (!found) return;
    setDischItems((prev) => [
      ...prev,
      {
        slNo: prev.length + 1,
        dcId: 4,
        departmentId: found.departmentId,
        departmentName: found.departmentName,
        serviceId: found.serviceId,
        serviceName: found.serviceName,
        quantity: 1,
        unitAmount: found.serviceAmount > 0 ? found.serviceAmount : 500,
        discountAmount: 0,
      },
    ]);
    setAddSrvId('');
  };

  const handleFinalizeDischarge = async () => {
    if (!dischargePreview) return;
    const gross = dischItems.reduce((s, i) => s + i.quantity * i.unitAmount, 0);
    const netAfterAdv = Math.max(0, gross - dischDiscount + dischargePreview.pendingPatientBalance - dischargePreview.totalAdvances);

    setSubmitting(true);
    try {
      const res = await fintalApi.finalizeDischarge(hospitalId, {
        ipdRegistrationNo: dischargePreview.admission.ipdRegistrationNo,
        dischargeId: dischTypeId,
        secDiagText: dischSecDiag,
        dischargeNotes: dischNotes || 'Discharged in stable condition',
        billLevelDiscount: dischDiscount,
        isCreditBill: dischPayMode === 'CREDIT' && netAfterAdv > 0,
        cashierUserId: cashierName,
        items: dischItems.map((it, idx) => ({ ...it, slNo: idx + 1 })),
        payments:
          netAfterAdv > 0
            ? [
                {
                  paymentMode: dischPayMode,
                  amount: netAfterAdv,
                  cashTendered: dischPayMode === 'CASH' ? netAfterAdv : null,
                  changeReturned: dischPayMode === 'CASH' ? 0 : null,
                  upiTransactionRef: dischPayMode === 'UPI' ? dischPayRef : undefined,
                  cardAuthCode: dischPayMode === 'CARD' ? dischPayRef : undefined,
                },
              ]
            : [],
      });
      setDischargePreview(null);
      notify(
        'ok',
        `IPD #${res.admission.ipdRegistrationNo} Discharged! Bed freed.${
          res.refundDueToPatient > 0 ? ` Refund due to patient: ${formatINR(res.refundDueToPatient)}` : ''
        }`
      );
      await loadData();
      onDataChanged();
      onReceiptGenerated(res.finalReceipt);
    } catch (e) {
      handleApiError(e);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRooms = (facility?.rooms || []).filter(
    (r) => r.status === 'a' && (wardFilter === 0 || r.wardId === wardFilter)
  );
  const occupiedCount = filteredRooms.filter((r) => r.admittedPatients > 0).length;
  const vacantCount = filteredRooms.filter((r) => r.admittedPatients < r.maxBeds).length;

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border ${
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertCircle className="w-4 h-4 text-rose-600" />}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Header & Sub-Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BedDouble className="w-5 h-5 text-teal-600" />
            In-Patient Department (IPD) & Bed Occupancy Command
          </h2>
          <p className="text-xs text-slate-500">
            Visual Bed Map, Admissions, Ward Transfers, IPD Advances, Credit Investigations & Automated Room-Rent Discharge
          </p>
          {!roleCanAdmit && roleCanCreditLab && (
            <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 border border-cyan-200 text-[11px] font-bold text-cyan-800">
              <FlaskConical className="w-3.5 h-3.5" />
              Lab Operator Mode — Scoped to IPD Credit Lab Orders Only (Func #10)
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {(
            [
              { id: 'BED_BOARD', label: `Bed Map (${occupiedCount}/${filteredRooms.length})`, show: true },
              { id: 'ADMITTED', label: `Admitted (${admissions.length})`, show: true },
              { id: 'DISCHARGED', label: `Discharged (${discharged.length})`, show: true },
              { id: 'FACILITY', label: 'Wards & Beds Setup', show: roleFacilitySetup },
            ] as { id: IpdSubTab; label: string; show: boolean }[]
          )
            .filter((t) => t.show)
            .map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                subTab === t.id ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
          <button
            onClick={loadData}
            className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-white transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* TAB 1: VISUAL BED OCCUPANCY BOARD */}
      {subTab === 'BED_BOARD' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setWardFilter(0)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  wardFilter === 0 ? 'bg-teal-600 text-white border-teal-600' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                All Wards ({facility?.rooms.filter((r) => r.status === 'a').length || 0})
              </button>
              {facility?.wards
                .filter((w) => w.status === 'a')
                .map((w) => (
                  <button
                    key={w.wardId}
                    onClick={() => setWardFilter(w.wardId)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                      wardFilter === w.wardId
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {w.wardName}
                  </button>
                ))}
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-emerald-700">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Vacant: {vacantCount}
              </span>
              <span className="flex items-center gap-1.5 text-rose-700">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Occupied: {occupiedCount}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredRooms.map((room) => {
              const isOccupied = room.admittedPatients >= room.maxBeds || !!room.currentIpdRegNo;
              const admObj = admissions.find((a) => a.ipdRegistrationNo === room.currentIpdRegNo);
              return (
                <div
                  key={room.roomId}
                  className={`rounded-2xl border p-4 flex flex-col justify-between transition-all shadow-sm ${
                    isOccupied
                      ? 'bg-gradient-to-br from-rose-50/80 to-white border-rose-200'
                      : 'bg-gradient-to-br from-emerald-50/70 to-white border-emerald-200 hover:border-emerald-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white">
                        {room.roomNo}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          isOccupied ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {isOccupied ? 'Occupied' : 'Available'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{room.roomName}</h4>
                    <p className="text-[11px] text-slate-500">
                      {room.wardName} • {room.floorName} • <span className="font-semibold text-slate-700">{formatINR(room.roomRent)}/day</span>
                    </p>

                    {isOccupied && room.currentIpdRegNo ? (
                      <div className="mt-3 pt-3 border-t border-rose-200/70 space-y-1 text-xs">
                        <p className="font-bold text-slate-900 truncate">{room.currentPatientName}</p>
                        <p className="text-[11px] text-slate-600">
                          IPD <b>#{room.currentIpdRegNo}</b> • PID: <b>{room.currentPatientPid}</b>
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">Dr. {room.currentDoctorName || 'Consultant'}</p>
                        {admObj && (
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <span className="text-emerald-700 font-semibold">Adv: {formatINR(admObj.totalAdvancesPaid)}</span>
                            <span className="text-amber-700 font-semibold">{admObj.stayDays}d stay</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 pt-3 border-t border-emerald-200/60 text-[11px] text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Ready for immediate IPD admission
                      </div>
                    )}
                  </div>

                  <div className="mt-4">
                    {isOccupied && admObj ? (
                      <div className="grid grid-cols-2 gap-1.5">
                        {roleCanAdvance && (
                          <button
                            onClick={() => {
                              setAdvanceAdm(admObj);
                              setAdvAmount(3000);
                              setAdvMode('CASH');
                              setAdvRef('');
                              setAdvNotes('');
                            }}
                            className="px-2 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <Wallet className="w-3 h-3" /> Advance
                          </button>
                        )}
                        {roleCanTransfer && (
                          <button
                            onClick={() => handleOpenTransfer(admObj)}
                            className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            {!canTransfer && <Lock className="w-3 h-3 text-amber-600" />}
                            <ArrowRightLeft className="w-3 h-3" /> Transfer
                          </button>
                        )}
                        {roleCanCreditLab && (
                          <button
                            onClick={() => handleOpenCreditInv(admObj)}
                            className={`px-2 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-bold flex items-center justify-center gap-1 ${
                              !roleCanAdvance && !roleCanTransfer && !roleCanDischarge ? 'col-span-2' : ''
                            }`}
                          >
                            {!canCreditInv && <Lock className="w-3 h-3 text-amber-600" />}
                            <FlaskConical className="w-3 h-3" /> Credit Lab
                          </button>
                        )}
                        {roleCanDischarge && (
                          <button
                            onClick={() => handleOpenDischarge(admObj)}
                            className="px-2 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <FileCheck2 className="w-3 h-3" /> Discharge
                          </button>
                        )}
                      </div>
                    ) : roleCanAdmit ? (
                      <button
                        onClick={() => openAdmitModal(room)}
                        className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <UserPlus className="w-3.5 h-3.5" /> Admit Patient Here
                      </button>
                    ) : (
                      <div className="w-full py-2 rounded-xl bg-slate-100 text-slate-500 text-[11px] font-semibold flex items-center justify-center gap-1.5">
                        <Lock className="w-3 h-3" /> Admission Restricted (Func #1)
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2 & 3: ADMITTED / DISCHARGED REGISTER */}
      {(subTab === 'ADMITTED' || subTab === 'DISCHARGED') && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search IPD#, Patient PID, Name, or Bed No..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Showing {(subTab === 'ADMITTED' ? admissions : discharged).length} record(s)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">IPD #</th>
                  <th className="px-4 py-3">Patient & PID</th>
                  <th className="px-4 py-3">Ward / Bed</th>
                  <th className="px-4 py-3">Consultant & Diagnosis</th>
                  <th className="px-4 py-3">Admission / Stay</th>
                  <th className="px-4 py-3 text-right">Advances / Credit</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {(subTab === 'ADMITTED' ? admissions : discharged).map((a) => (
                  <tr key={a.ipdRegistrationNo} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      #{a.ipdRegistrationNo}
                      <div className="text-[10px] text-slate-400">PatNo {a.ipdPatientNo}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{a.patientName}</div>
                      <div className="text-[11px] text-slate-500">
                        {a.hospitalPID} • {a.ageGenderLabel} {a.mobileNo ? `• ${a.mobileNo}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-800">{a.roomNo}</span> ({a.wardName})
                      <div className="text-[11px] text-slate-500">{formatINR(a.roomRent)}/day</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{a.doctorName || 'Consultant'}</div>
                      <div className="text-[11px] text-slate-500 max-w-[200px] truncate">{a.primDiagText || '—'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div>DOA: {new Date(a.doa).toLocaleDateString('en-IN')} {a.toa}</div>
                      {a.dod ? (
                        <div className="text-[11px] text-emerald-700 font-semibold">
                          DOD: {new Date(a.dod).toLocaleDateString('en-IN')} ({a.dischargeTypeName || 'Discharged'})
                        </div>
                      ) : (
                        <div className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {a.stayDays} day(s) admitted
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-bold text-emerald-700">Adv: {formatINR(a.totalAdvancesPaid)}</div>
                      {a.pendingCreditInvestigations > 0 && (
                        <div className="text-[11px] text-indigo-700 font-semibold">
                          Credit Lab: {formatINR(a.pendingCreditInvestigations)}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {roleCanSheet && (
                          <button
                            onClick={() => setAdmissionSheetAdm(a)}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold flex items-center gap-1"
                          >
                            <Printer className="w-3 h-3" /> Sheet
                          </button>
                        )}
                        {a.ipdStatus === 'a' ? (
                          <>
                            {roleCanAdvance && (
                              <button
                                onClick={() => {
                                  setAdvanceAdm(a);
                                  setAdvAmount(3000);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-semibold"
                              >
                                + Advance
                              </button>
                            )}
                            {roleCanTransfer && (
                              <button
                                onClick={() => handleOpenTransfer(a)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold"
                              >
                                Transfer
                              </button>
                            )}
                            {roleCanCreditLab && (
                              <button
                                onClick={() => handleOpenCreditInv(a)}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-semibold"
                              >
                                Credit Lab
                              </button>
                            )}
                            {roleCanDischarge && (
                              <button
                                onClick={() => handleOpenDischarge(a)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold"
                              >
                                Discharge Bill
                              </button>
                            )}
                          </>
                        ) : (
                          a.finalIntRecptNo && (
                            <button
                              onClick={async () => {
                                const r = await fintalApi.getReceipt(hospitalId, a.finalIntRecptNo!);
                                onReceiptGenerated(r);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold flex items-center gap-1"
                            >
                              <Receipt className="w-3 h-3" /> Final Bill
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {(subTab === 'ADMITTED' ? admissions : discharged).length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                      No IPD records found. Use the Bed Map tab to admit a patient into an available bed.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: FACILITY INFRASTRUCTURE SETUP (QUOTA ENFORCED) */}
      {subTab === 'FACILITY' && facility && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Buildings & Floors */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-teal-600" />
                Buildings ({facility.buildings.length}/{license?.quotas.maxBuildings ?? 1}) & Floors ({facility.floors.length}/{license?.quotas.maxFloors ?? 1})
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {license?.packageCode}
              </span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="New Building Name (e.g. Surgical Tower)"
                value={newBldgName}
                onChange={(e) => setNewBldgName(e.target.value)}
                className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2"
              />
              <button
                onClick={async () => {
                  if (!newBldgName.trim()) return;
                  try {
                    await fintalApi.saveBuilding(hospitalId, { buildingName: newBldgName.trim() });
                    setNewBldgName('');
                    notify('ok', 'Building added.');
                    loadData();
                    onDataChanged();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add Building
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {facility.buildings.map((b) => (
                <span key={b.buildingId} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-semibold">
                  {b.buildingName}
                </span>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 flex gap-2">
              <select
                value={newFloorBldgId}
                onChange={(e) => setNewFloorBldgId(Number(e.target.value))}
                className="text-xs border border-slate-300 rounded-lg px-2 py-2 bg-white"
              >
                {facility.buildings.map((b) => (
                  <option key={b.buildingId} value={b.buildingId}>
                    {b.buildingName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="New Floor Name (e.g. Third Floor)"
                value={newFloorName}
                onChange={(e) => setNewFloorName(e.target.value)}
                className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-2"
              />
              <button
                onClick={async () => {
                  if (!newFloorName.trim()) return;
                  try {
                    await fintalApi.saveFloor(hospitalId, { buildingId: newFloorBldgId, floorName: newFloorName.trim() });
                    setNewFloorName('');
                    notify('ok', 'Floor added.');
                    loadData();
                    onDataChanged();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                + Floor
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {facility.floors.map((f) => (
                <span key={f.floorId} className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 text-xs font-medium">
                  {f.floorName} ({f.buildingName})
                </span>
              ))}
            </div>
          </div>

          {/* Wards & Rooms/Beds */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BedDouble className="w-4 h-4 text-teal-600" />
              Wards ({facility.wards.length}/{license?.quotas.maxWards ?? 1}) & Beds ({facility.rooms.length})
            </h3>

            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="New Ward Name (e.g. Cardiac ICU)"
                value={newWardName}
                onChange={(e) => setNewWardName(e.target.value)}
                className="flex-1 min-w-[160px] text-xs border border-slate-300 rounded-lg px-3 py-2"
              />
              <select
                value={newWardType}
                onChange={(e) => setNewWardType(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2 py-2 bg-white"
              >
                <option value="GENERAL">GENERAL</option>
                <option value="SEMI_PRIVATE">SEMI PRIVATE</option>
                <option value="PRIVATE">PRIVATE AC</option>
                <option value="ICU">ICU</option>
                <option value="NICU">NICU / PICU</option>
              </select>
              <button
                onClick={async () => {
                  if (!newWardName.trim()) return;
                  try {
                    await fintalApi.saveWard(hospitalId, { wardName: newWardName.trim(), wardType: newWardType });
                    setNewWardName('');
                    notify('ok', 'Ward created.');
                    loadData();
                    onDataChanged();
                  } catch (e) {
                    handleApiError(e);
                  }
                }}
                className="px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
              >
                + Ward
              </button>
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input
                type="text"
                placeholder="Room/Bed No (e.g. ICU-04)"
                value={newRoomNo}
                onChange={(e) => setNewRoomNo(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-2"
              />
              <input
                type="text"
                placeholder="Bed Label"
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-2"
              />
              <select
                value={newRoomWardId}
                onChange={(e) => setNewRoomWardId(Number(e.target.value))}
                className="text-xs border border-slate-300 rounded-lg px-2 py-2 bg-white"
              >
                {facility.wards.map((w) => (
                  <option key={w.wardId} value={w.wardId}>
                    {w.wardName}
                  </option>
                ))}
              </select>
              <input
                type="number"
                placeholder="Rent ₹/day"
                value={newRoomRent}
                onChange={(e) => setNewRoomRent(Number(e.target.value))}
                className="text-xs border border-slate-300 rounded-lg px-2.5 py-2"
              />
            </div>
            <button
              onClick={async () => {
                if (!newRoomNo.trim() || !newRoomName.trim()) return;
                try {
                  await fintalApi.saveRoom(hospitalId, {
                    roomNo: newRoomNo.trim(),
                    roomName: newRoomName.trim(),
                    buildingId: facility.buildings[0]?.buildingId || 1,
                    floorId: facility.floors[0]?.floorId || 1,
                    wardId: newRoomWardId,
                    maxBeds: 1,
                    roomRent: newRoomRent,
                  });
                  setNewRoomNo('');
                  setNewRoomName('');
                  notify('ok', 'Room / Bed added to occupancy board.');
                  loadData();
                } catch (e) {
                  handleApiError(e);
                }
              }}
              className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
            >
              + Add Room / Bed to Ward
            </button>
          </div>
        </div>
      )}

      {/* MODAL 1: ADMIT PATIENT */}
      {admitModalRoom && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  IPD Admission — {admitModalRoom.roomNo} ({admitModalRoom.roomName})
                </h3>
                <p className="text-xs text-slate-500">
                  {admitModalRoom.wardName} • Daily Rent: {formatINR(admitModalRoom.roomRent)}/day
                </p>
              </div>
              <button onClick={() => setAdmitModalRoom(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">1. Search & Select Registered Patient</label>
                <input
                  type="text"
                  value={patSearch}
                  onChange={(e) => searchAdmitPatients(e.target.value)}
                  placeholder="Type Patient Name, PID, or Mobile..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 mb-2"
                />
                <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                  {patResults.map((p) => (
                    <button
                      key={p.hospitalPID}
                      type="button"
                      onClick={() => setSelectedPid(p.hospitalPID)}
                      className={`w-full text-left px-3 py-2 flex items-center justify-between ${
                        selectedPid === p.hospitalPID ? 'bg-teal-50 text-teal-900 font-bold' : 'hover:bg-slate-50'
                      }`}
                    >
                      <span>
                        {p.fullName} ({p.ageYears}Y/{p.sexLabel[0]})
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">{p.hospitalPID}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Admitting Consultant</label>
                  <select
                    value={admitStaffId}
                    onChange={(e) => setAdmitStaffId(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    {doctors.map((d) => (
                      <option key={d.staffId} value={d.staffId}>
                        {d.staffName} ({d.specialization})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Referring Doctor</label>
                  <select
                    value={admitRefDocId}
                    onChange={(e) => setAdmitRefDocId(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    {refDoctors.map((r) => (
                      <option key={r.doctorId} value={r.doctorId}>
                        {r.doctorName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Primary Diagnosis (Master)</label>
                  <select
                    value={admitDiagId}
                    onChange={(e) => setAdmitDiagId(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value={0}>-- Select Clinical Diagnosis --</option>
                    {diagnoses.map((d) => (
                      <option key={d.diagnosisId} value={d.diagnosisId}>
                        {d.diagnosisCode ? `[${d.diagnosisCode}] ` : ''}
                        {d.diagnosisName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Custom Diagnosis / Notes</label>
                  <input
                    type="text"
                    value={admitDiagText}
                    onChange={(e) => setAdmitDiagText(e.target.value)}
                    placeholder="e.g. Acute Dengue Fever"
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2 font-semibold text-slate-700">
                  <input type="checkbox" checked={collectAdmFee} onChange={(e) => setCollectAdmFee(e.target.checked)} />
                  Bill Admission Fee
                </label>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Initial Advance (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={initAdvance}
                    onChange={(e) => setInitAdvance(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-0.5">Payment Mode</label>
                  <select
                    value={admitPayMode}
                    onChange={(e) => setAdmitPayMode(e.target.value as 'CASH' | 'UPI' | 'CARD')}
                    className="w-full border border-slate-300 rounded-lg px-2 py-1.5 bg-white"
                  >
                    <option value="CASH">CASH</option>
                    <option value="UPI">UPI</option>
                    <option value="CARD">CARD</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button onClick={() => setAdmitModalRoom(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">
                Cancel
              </button>
              <button
                onClick={handleConfirmAdmit}
                disabled={submitting || !selectedPid}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Admitting...' : 'Confirm IPD Admission'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: WARD TRANSFER */}
      {transferAdm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Change Ward / Transfer Bed</h3>
              <button onClick={() => setTransferAdm(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs space-y-3">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <b>{transferAdm.patientName}</b> (IPD #{transferAdm.ipdRegistrationNo})
                <div className="text-slate-500 mt-0.5">
                  Current Bed: <b>{transferAdm.roomNo}</b> ({transferAdm.wardName} • {formatINR(transferAdm.roomRent)}/day)
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Select Target Available Bed</label>
                <select
                  value={transferTargetRoomId}
                  onChange={(e) => setTransferTargetRoomId(Number(e.target.value))}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                >
                  <option value={0}>-- Choose Vacant Bed --</option>
                  {facility?.rooms
                    .filter((r) => r.status === 'a' && r.admittedPatients < r.maxBeds && r.roomId !== transferAdm.roomId)
                    .map((r) => (
                      <option key={r.roomId} value={r.roomId}>
                        {r.roomNo} — {r.roomName} ({r.wardName} • {formatINR(r.roomRent)}/day)
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Transfer Reason</label>
                <input
                  type="text"
                  value={transferReason}
                  onChange={(e) => setTransferReason(e.target.value)}
                  placeholder="e.g. Shifted from ICU to Special AC Ward"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setTransferAdm(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">
                Cancel
              </button>
              <button
                onClick={handleConfirmTransfer}
                disabled={submitting || !transferTargetRoomId}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Transferring...' : 'Confirm Transfer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: COLLECT IPD ADVANCE */}
      {advanceAdm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Collect IPD Advance Deposit</h3>
              <button onClick={() => setAdvanceAdm(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs space-y-3">
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-teal-950">
                <b>{advanceAdm.patientName}</b> • IPD #{advanceAdm.ipdRegistrationNo} • Bed {advanceAdm.roomNo}
                <div className="mt-0.5 text-teal-700">Advances Paid So Far: <b>{formatINR(advanceAdm.totalAdvancesPaid)}</b></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Advance Amount (₹)</label>
                  <input
                    type="number"
                    min={1}
                    value={advAmount}
                    onChange={(e) => setAdvAmount(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Payment Mode</label>
                  <select
                    value={advMode}
                    onChange={(e) => setAdvMode(e.target.value as 'CASH' | 'UPI' | 'CARD')}
                    className="w-full border border-slate-300 rounded-lg px-2.5 py-2 bg-white"
                  >
                    <option value="CASH">CASH</option>
                    <option value="UPI">UPI</option>
                    <option value="CARD">CARD</option>
                  </select>
                </div>
              </div>
              {advMode !== 'CASH' && (
                <input
                  type="text"
                  value={advRef}
                  onChange={(e) => setAdvRef(e.target.value)}
                  placeholder={advMode === 'UPI' ? '12-digit UPI UTR Reference' : 'Card Auth Code / Last 4'}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
              )}
              <input
                type="text"
                value={advNotes}
                onChange={(e) => setAdvNotes(e.target.value)}
                placeholder="Remarks (e.g. Pre-OT Deposit)"
                className="w-full border border-slate-300 rounded-lg px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setAdvanceAdm(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">
                Cancel
              </button>
              <button
                onClick={handleConfirmAdvance}
                disabled={submitting || advAmount <= 0}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
              >
                {submitting ? 'Saving...' : `Collect ${formatINR(advAmount)}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: IPD CREDIT INVESTIGATION (SUPER_PREMIUM) */}
      {creditInvAdm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-indigo-600" />
                  IPD Credit Investigation Order (DC_ID = 7)
                </h3>
                <p className="text-xs text-slate-500">
                  {creditInvAdm.patientName} • IPD #{creditInvAdm.ipdRegistrationNo} • Automatically rolled into Final Discharge Bill
                </p>
              </div>
              <button onClick={() => setCreditInvAdm(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <input
                  type="text"
                  value={labSearch}
                  onChange={(e) => setLabSearch(e.target.value)}
                  placeholder="Search Lab / Radiology tests..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2"
                />
                <div className="max-h-56 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                  {labServices
                    .filter((s) => !labSearch || s.serviceName.toLowerCase().includes(labSearch.toLowerCase()))
                    .slice(0, 40)
                    .map((s) => (
                      <button
                        key={`${s.departmentId}_${s.serviceId}`}
                        type="button"
                        onClick={() =>
                          setCreditCart((prev) => [
                            ...prev,
                            {
                              slNo: prev.length + 1,
                              dcId: 3,
                              departmentId: s.departmentId,
                              departmentName: s.departmentName,
                              serviceId: s.serviceId,
                              serviceName: s.serviceName,
                              quantity: 1,
                              unitAmount: s.serviceAmount > 0 ? s.serviceAmount : 250,
                              discountAmount: 0,
                            },
                          ])
                        }
                        className="w-full text-left px-3 py-2 hover:bg-indigo-50 flex items-center justify-between"
                      >
                        <span className="font-medium text-slate-800">{s.serviceName}</span>
                        <span className="font-bold text-indigo-700">{formatINR(s.serviceAmount)}</span>
                      </button>
                    ))}
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 flex flex-col justify-between">
                <div>
                  <div className="font-bold text-slate-800 mb-2">Selected Credit Tests ({creditCart.length})</div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {creditCart.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                        <span className="truncate">{item.serviceName}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-bold">{formatINR(item.unitAmount)}</span>
                          <button
                            onClick={() => setCreditCart((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-rose-500 hover:text-rose-700"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {creditCart.length === 0 && <p className="text-slate-400 text-center py-8">Click tests on left to add.</p>}
                  </div>
                </div>
                <div className="pt-3 mt-3 border-t border-slate-200 flex items-center justify-between font-bold text-sm">
                  <span>Credit Total</span>
                  <span className="text-indigo-700">{formatINR(creditCart.reduce((s, i) => s + i.unitAmount * i.quantity, 0))}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button onClick={() => setCreditInvAdm(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">
                Cancel
              </button>
              <button
                onClick={handleSaveCreditInv}
                disabled={submitting || creditCart.length === 0}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
              >
                {submitting ? 'Booking...' : 'Book IPD Credit Investigation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: IPD DISCHARGE & ROOM RENT CALCULATOR */}
      {dischargePreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] overflow-y-auto p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileCheck2 className="w-5 h-5 text-rose-600" />
                  IPD Final Discharge Billing & Automated Room Rent
                </h3>
                <p className="text-xs text-slate-500">
                  {dischargePreview.admission.patientName} ({dischargePreview.admission.hospitalPID}) • IPD #
                  {dischargePreview.admission.ipdRegistrationNo} • Check-In/Out Cutoff:{' '}
                  <b>
                    {dischargePreview.checkInCheckOutEnabled
                      ? `${dischargePreview.checkInHour}:00 / ${dischargePreview.checkOutHour}:00`
                      : 'Standard 24h'}
                  </b>
                </p>
              </div>
              <button onClick={() => setDischargePreview(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Room Rent Segments */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-2">
              <div className="text-xs font-bold text-slate-700 flex items-center justify-between">
                <span>Multi-Segment Bed Stay & Rent Breakdown</span>
                <span className="text-teal-700">Total Room Rent: {formatINR(dischargePreview.totalRoomRent)}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-200">
                      <th className="py-1 text-left">Ward & Bed</th>
                      <th className="py-1 text-left">From</th>
                      <th className="py-1 text-left">To</th>
                      <th className="py-1 text-right">Days</th>
                      <th className="py-1 text-right">Rate/Day</th>
                      <th className="py-1 text-right">Rent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dischargePreview.roomRentSegments.map((seg) => (
                      <tr key={seg.detailId} className="border-b border-slate-100">
                        <td className="py-1.5 font-semibold">
                          {seg.wardName} ({seg.roomNo})
                        </td>
                        <td>
                          {new Date(seg.fromDate).toLocaleDateString('en-IN')} {seg.fromTime}
                        </td>
                        <td>
                          {new Date(seg.toDate).toLocaleDateString('en-IN')} {seg.toTime}
                        </td>
                        <td className="text-right font-bold">{seg.billableDays}</td>
                        <td className="text-right">{formatINR(seg.dailyRate)}</td>
                        <td className="text-right font-bold text-slate-900">{formatINR(seg.segmentRent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Add Additional IPD Services (OT, Surgeon, Nursing, Doctor Visits) */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={addSrvId}
                onChange={(e) => setAddSrvId(e.target.value)}
                className="flex-1 min-w-[220px] text-xs border border-slate-300 rounded-lg px-3 py-2 bg-white"
              >
                <option value="">+ Add IPD Service (Surgery, OT, Nursing, Doctor Visits)...</option>
                {ipdServices.map((s) => (
                  <option key={`${s.departmentId}_${s.serviceId}`} value={`${s.departmentId}_${s.serviceId}`}>
                    [{s.departmentName}] {s.serviceName} — {formatINR(s.serviceAmount)}
                  </option>
                ))}
              </select>
              <button
                onClick={addIpdServiceToDischarge}
                disabled={!addSrvId}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold disabled:opacity-40"
              >
                Add Line
              </button>
            </div>

            {/* Editable Discharge Line Items */}
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[11px] text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-2 text-left">Service / Particulars</th>
                    <th className="px-3 py-2 text-center w-20">Qty</th>
                    <th className="px-3 py-2 text-right w-28">Rate (₹)</th>
                    <th className="px-3 py-2 text-right w-28">Total</th>
                    <th className="px-2 py-2 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dischItems.map((it, idx) => (
                    <tr key={idx}>
                      <td className="px-3 py-2 font-medium text-slate-800">{it.serviceName}</td>
                      <td className="px-3 py-2">
                        <input
                          type="number"
                          min={1}
                          value={it.quantity}
                          onChange={(e) =>
                            setDischItems((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, quantity: Math.max(1, Number(e.target.value)) } : x))
                            )
                          }
                          className="w-16 text-center border border-slate-300 rounded px-1.5 py-1"
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <input
                          type="number"
                          min={0}
                          value={it.unitAmount}
                          onChange={(e) =>
                            setDischItems((prev) =>
                              prev.map((x, i) => (i === idx ? { ...x, unitAmount: Math.max(0, Number(e.target.value)) } : x))
                            )
                          }
                          className="w-24 text-right border border-slate-300 rounded px-1.5 py-1"
                        />
                      </td>
                      <td className="px-3 py-2 text-right font-bold">{formatINR(it.quantity * it.unitAmount)}</td>
                      <td className="px-2 py-2 text-center">
                        <button
                          onClick={() => setDischItems((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-500 hover:text-rose-700"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Discharge Clinical Details & Financial Settlement Math */}
            {(() => {
              const gross = dischItems.reduce((s, i) => s + i.quantity * i.unitAmount, 0);
              const netBeforeAdv = Math.max(0, gross - dischDiscount + dischargePreview.pendingPatientBalance);
              const netAfterAdv = netBeforeAdv - dischargePreview.totalAdvances;
              const refundDue = netAfterAdv < 0 ? Math.abs(netAfterAdv) : 0;
              const payableNow = Math.max(0, netAfterAdv);
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Discharge Type</label>
                      <select
                        value={dischTypeId}
                        onChange={(e) => setDischTypeId(Number(e.target.value))}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white"
                      >
                        {dischargeTypes.map((dt) => (
                          <option key={dt.dischargeId} value={dt.dischargeId}>
                            {dt.dischargeType}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Final / Secondary Diagnosis</label>
                      <input
                        type="text"
                        value={dischSecDiag}
                        onChange={(e) => setDischSecDiag(e.target.value)}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-700 block mb-1">Discharge Summary Notes</label>
                      <textarea
                        rows={2}
                        value={dischNotes}
                        onChange={(e) => setDischNotes(e.target.value)}
                        placeholder="Condition at discharge, follow-up advice..."
                        className="w-full border border-slate-300 rounded-lg px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-slate-300">
                      <span>Gross IPD Charges</span>
                      <span className="font-semibold text-white">{formatINR(gross)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-300">
                      <span>Concession / Discount (₹)</span>
                      <input
                        type="number"
                        min={0}
                        value={dischDiscount}
                        onChange={(e) => setDischDiscount(Math.max(0, Number(e.target.value)))}
                        className="w-24 text-right bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white"
                      />
                    </div>
                    <div className="flex justify-between text-emerald-300">
                      <span>Less: IPD Advances Adjusted ({dischargePreview.advances.length} receipts)</span>
                      <span className="font-bold">- {formatINR(dischargePreview.totalAdvances)}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-700 flex justify-between text-base font-black">
                      <span>{refundDue > 0 ? 'Refund Due to Patient' : 'Final Balance Payable'}</span>
                      <span className={refundDue > 0 ? 'text-amber-300' : 'text-teal-300'}>
                        {formatINR(refundDue > 0 ? refundDue : payableNow)}
                      </span>
                    </div>

                    {payableNow > 0 && (
                      <div className="pt-2 grid grid-cols-2 gap-2">
                        <select
                          value={dischPayMode}
                          onChange={(e) => setDischPayMode(e.target.value as 'CASH' | 'UPI' | 'CARD' | 'CREDIT')}
                          className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-white font-semibold"
                        >
                          <option value="CASH">CASH Settlement</option>
                          <option value="UPI">UPI Settlement</option>
                          <option value="CARD">CARD POS</option>
                          <option value="CREDIT">CREDIT / TPA Due</option>
                        </select>
                        <input
                          type="text"
                          value={dischPayRef}
                          onChange={(e) => setDischPayRef(e.target.value)}
                          placeholder="UTR / Auth / TPA Ref"
                          className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-2 text-white"
                        />
                      </div>
                    )}

                    <div className="pt-3 flex gap-2">
                      <button
                        onClick={() => window.print()}
                        className="flex-1 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 font-bold flex items-center justify-center gap-1.5"
                      >
                        <Printer className="w-4 h-4" /> Provisional Bill
                      </button>
                      <button
                        onClick={handleFinalizeDischarge}
                        disabled={submitting}
                        className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-black flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-4 h-4" /> {submitting ? 'Discharging...' : 'Finalize & Discharge'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL 6: ADMISSION SHEET PRINT (IPDAdmissionSheetReGen.vb) */}
      {admissionSheetAdm && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
              <div>
                <h2 className="text-lg font-black text-slate-900 uppercase">{currentTenant?.hospitalDisplayName}</h2>
                <p className="text-xs text-slate-600">{currentTenant?.addressLine} • {currentTenant?.phone}</p>
              </div>
              <div className="text-right">
                <span className="px-3 py-1 rounded bg-slate-900 text-white text-xs font-bold">IPD ADMISSION SHEET</span>
                <p className="text-xs font-mono font-bold mt-1">IPD #{admissionSheetAdm.ipdRegistrationNo}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs border border-slate-200 rounded-xl p-4">
              <div><span className="text-slate-500">Patient Name:</span> <b>{admissionSheetAdm.patientName}</b></div>
              <div><span className="text-slate-500">Hospital UHID / PID:</span> <b className="font-mono">{admissionSheetAdm.hospitalPID}</b></div>
              <div><span className="text-slate-500">Age / Gender:</span> <b>{admissionSheetAdm.ageGenderLabel}</b></div>
              <div><span className="text-slate-500">Mobile:</span> <b>{admissionSheetAdm.mobileNo || 'N/A'}</b></div>
              <div><span className="text-slate-500">Date & Time of Admission:</span> <b>{new Date(admissionSheetAdm.doa).toLocaleDateString('en-IN')} {admissionSheetAdm.toa}</b></div>
              <div><span className="text-slate-500">Ward / Bed:</span> <b>{admissionSheetAdm.wardName} — {admissionSheetAdm.roomNo}</b></div>
              <div><span className="text-slate-500">Admitting Consultant:</span> <b>{admissionSheetAdm.doctorName}</b></div>
              <div><span className="text-slate-500">Referring Doctor:</span> <b>{admissionSheetAdm.refDoctorName || 'Self'}</b></div>
              <div className="col-span-2"><span className="text-slate-500">Provisional / Primary Diagnosis:</span> <b>{admissionSheetAdm.primDiagText || 'Under Evaluation'}</b></div>
              <div><span className="text-slate-500">Advances Deposited:</span> <b className="text-emerald-700">{formatINR(admissionSheetAdm.totalAdvancesPaid)}</b></div>
              <div><span className="text-slate-500">Status:</span> <b>{admissionSheetAdm.ipdStatus === 'a' ? 'ADMITTED' : `DISCHARGED (${admissionSheetAdm.dischargeTypeName})`}</b></div>
            </div>
            <div className="flex justify-end gap-2 print:hidden">
              <button onClick={() => setAdmissionSheetAdm(null)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold">
                Close
              </button>
              <button onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold flex items-center gap-1.5">
                <Printer className="w-4 h-4" /> Print Admission Sheet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
