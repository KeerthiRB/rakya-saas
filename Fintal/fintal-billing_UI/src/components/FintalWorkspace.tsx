'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Building2,
  Search,
  UserPlus,
  Stethoscope,
  FlaskConical,
  Activity,
  Receipt,
  LayoutDashboard,
  Users,
  Settings,
  Banknote,
  QrCode,
  CreditCard,
  Plus,
  Trash2,
  Printer,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Ban,
  ShieldCheck,
  Phone,
  FileText,
  BadgeIndianRupee,
  Clock,
  ChevronRight,
  Edit3,
  HeartPulse,
  Split,
  BedDouble,
  BookOpenCheck,
  Baby,
  BarChart3,
  Crown,
  Lock,
  AlertTriangle,
  ShieldPlus,
  ChevronDown,
  Check,
  UserCheck,
} from 'lucide-react';
import {
  fintalApi,
  setActiveOperatorUser,
  FintalApiError,
  TenantDto,
  TenantLicenseDto,
  UserAccountDto,
  PatientDetailDto,
  PatientGroupDto,
  PatientDueSummaryDto,
  RefDoctorDto,
  DoctorCatalogDto,
  ConsultationEligibilityDto,
  DepartmentCatalogDto,
  ServiceCatalogDto,
  BillLineItemDto,
  PaymentSplitDto,
  BillReceiptResponseDto,
  DashboardSummaryDto,
  InsuranceSubGroupDto,
} from '@/data/fintalApi';
import { formatINR, numberToIndianRupeesWords, buildUpiIntentUri } from '@/data/indianUtils';
import { FUNC, hasAnyFunc, NAV_REQUIRED_FUNCS, getRoleBadgeClasses } from '@/data/rbacUtils';
import ExpressRegistrationModal from './ExpressRegistrationModal';
import PaymentCheckoutModal, { CheckoutTab } from './PaymentCheckoutModal';
import ReceiptPrintModal from './ReceiptPrintModal';
import AdminTariffModal from './AdminTariffModal';
import PackageUpgradeModal from './PackageUpgradeModal';
import IpdWorkspacePanel from './IpdWorkspacePanel';
import FinanceLedgerPanel, { FinanceTab } from './FinanceLedgerPanel';
import VitalsAndTariffsPanel from './VitalsAndTariffsPanel';
import ReportsSuitePanel from './ReportsSuitePanel';
import RbacUsersPanel from './RbacUsersPanel';
import RegistriesAndSplitsPanel from './RegistriesAndSplitsPanel';
import PatientAbdmDrawer from './PatientAbdmDrawer';
import AbdmCompliancePanel from './AbdmCompliancePanel';

type NavSection =
  | 'FRONT_DESK'
  | 'IPD'
  | 'FINANCE'
  | 'REGISTRIES_SPLITS'
  | 'VITALS_TARIFFS'
  | 'REPORTS'
  | 'DASHBOARD'
  | 'PATIENTS'
  | 'RECEIPTS'
  | 'SETTINGS';
type BillingSubTab = 1 | 2 | 3; // 1 = Consultation, 3 = Investigation, 2 = OPD Procedures

interface FintalWorkspaceProps {
  initialSection?: NavSection;
}

export default function FintalWorkspace({ initialSection = 'FRONT_DESK' }: FintalWorkspaceProps) {
  // SaaS Multi-Tenant, License & RBAC State
  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [hospitalId, setHospitalId] = useState<number>(1);
  const [currentTenant, setCurrentTenant] = useState<TenantDto | null>(null);
  const [tenantLicense, setTenantLicense] = useState<TenantLicenseDto | null>(null);
  const [tenantUsers, setTenantUsers] = useState<UserAccountDto[]>([]);
  const [cashierName, setCashierName] = useState<string>('admin');
  const [isTenantMenuOpen, setIsTenantMenuOpen] = useState<boolean>(false);
  const [isOperatorMenuOpen, setIsOperatorMenuOpen] = useState<boolean>(false);
  const [roleAlertMsg, setRoleAlertMsg] = useState<string | null>(null);

  // Package Upgrade Modal State
  const [upgradeModalState, setUpgradeModalState] = useState<{
    isOpen: boolean;
    reason?: string | null;
    requiredTier?: string | null;
  }>({ isOpen: false });

  // Patient Due Alert (legacy clsBalance) & TPA Packages
  const [patientDueSummary, setPatientDueSummary] = useState<PatientDueSummaryDto | null>(null);
  const [financeJumpTab, setFinanceJumpTab] = useState<FinanceTab>('DUES');
  const [financeDuePid, setFinanceDuePid] = useState<string>('');
  const [insurancePackages, setInsurancePackages] = useState<InsuranceSubGroupDto[]>([]);

  const activeUserObj = tenantUsers.find((u) => u.username === cashierName) || tenantUsers[0] || null;

  // Keep global API header X-Operator-User synchronized with the active operator
  useEffect(() => {
    if (activeUserObj?.username) {
      setActiveOperatorUser(activeUserObj.username);
    } else if (cashierName) {
      setActiveOperatorUser(cashierName);
    }
  }, [activeUserObj?.username, cashierName]);

  // Close custom top-bar menus on Escape key
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsTenantMenuOpen(false);
        setIsOperatorMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  const showRoleDeniedBanner = useCallback((msg: string) => {
    setRoleAlertMsg(msg);
    setTimeout(() => setRoleAlertMsg(null), 6000);
  }, []);

  // Legacy RBAC permission flags for active operator
  const canAdminTariff = hasAnyFunc(activeUserObj, FUNC.STAFF_INFO, FUNC.DEPARTMENT, FUNC.SERVICES);
  const canRegisterPatient = hasAnyFunc(activeUserObj, FUNC.PATIENT_REG);
  const canEditPatient = hasAnyFunc(activeUserObj, FUNC.PATIENT_UPDATE);
  const canConsBilling = hasAnyFunc(activeUserObj, FUNC.CONS_BILLING);
  const canOpdBilling = hasAnyFunc(activeUserObj, FUNC.OPD_BILLING);
  const canInvBilling = hasAnyFunc(activeUserObj, FUNC.INV_BILLING);
  const canCancelReceipt = hasAnyFunc(activeUserObj, FUNC.CANCEL_RECEIPT);
  const canViewRegAmounts = hasAnyFunc(activeUserObj, FUNC.DISPLAY_REG_AMOUNTS);
  const canManageHospitalSettings = hasAnyFunc(activeUserObj, FUNC.HOSPITAL_INFO, FUNC.REPORT_TITLE, FUNC.CHECKIN_CHECKOUT);
  const canManagePlan = hasAnyFunc(activeUserObj, FUNC.HOSPITAL_INFO, FUNC.USER_LEVELS);

  const isNavAllowed = useCallback(
    (section: NavSection) => {
      if (!activeUserObj) return true;
      const req = NAV_REQUIRED_FUNCS[section];
      return !req || hasAnyFunc(activeUserObj, ...req);
    },
    [activeUserObj]
  );

  // Auto-redirect activeSection & billingTab whenever operator switches to a more restricted role
  useEffect(() => {
    if (!activeUserObj) return;
    if (!isNavAllowed(activeSection)) {
      const order: NavSection[] = [
        'FRONT_DESK',
        'IPD',
        'FINANCE',
        'REGISTRIES_SPLITS',
        'VITALS_TARIFFS',
        'REPORTS',
        'DASHBOARD',
        'PATIENTS',
        'RECEIPTS',
        'SETTINGS',
      ];
      const firstAllowed = order.find((s) => isNavAllowed(s));
      if (firstAllowed) setActiveSection(firstAllowed);
    }

    const billingPermMap: Record<BillingSubTab, boolean> = {
      1: canConsBilling,
      3: canInvBilling,
      2: canOpdBilling,
    };
    if (!billingPermMap[billingTab]) {
      const firstBillTab = ([1, 3, 2] as BillingSubTab[]).find((t) => billingPermMap[t]);
      if (firstBillTab) {
        setBillingTab(firstBillTab);
        if (firstBillTab !== 1) setCartItems([]);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeUserObj?.username, activeUserObj?.accessCode, hospitalId]);

  const triggerUpgradePrompt = useCallback((reason: string, requiredTier: string) => {
    setUpgradeModalState({ isOpen: true, reason, requiredTier });
  }, []);

  // Navigation State
  const [activeSection, setActiveSection] = useState<NavSection>(initialSection);
  const [billingTab, setBillingTab] = useState<BillingSubTab>(1);

  // Master Catalogs for Active Tenant
  const [patientGroups, setPatientGroups] = useState<PatientGroupDto[]>([]);
  const [refDoctors, setRefDoctors] = useState<RefDoctorDto[]>([]);
  const [doctors, setDoctors] = useState<DoctorCatalogDto[]>([]);
  const [departments, setDepartments] = useState<DepartmentCatalogDto[]>([]);
  const [services, setServices] = useState<ServiceCatalogDto[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<number | undefined>(undefined);
  const [serviceSearch, setServiceSearch] = useState<string>('');

  // Patient Search & Selection State
  const [patientQuery, setPatientQuery] = useState<string>('');
  const [patientResults, setPatientResults] = useState<PatientDetailDto[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<PatientDetailDto | null>(null);
  const [patientLoading, setPatientLoading] = useState<boolean>(false);

  // Consultation Billing State
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('');
  const [eligibility, setEligibility] = useState<ConsultationEligibilityDto | null>(null);
  const [selectedRefDoctorId, setSelectedRefDoctorId] = useState<number>(1);
  const [selectedGroupId, setSelectedGroupId] = useState<number>(1);

  // Unified Billing Cart State
  const [cartItems, setCartItems] = useState<BillLineItemDto[]>([]);
  const [billDiscount, setBillDiscount] = useState<number>(0);
  const [billNotes, setBillNotes] = useState<string>('');

  // Modals State
  const [isRegModalOpen, setIsRegModalOpen] = useState<boolean>(false);
  const [regModalInitialMode, setRegModalInitialMode] = useState<'STANDARD' | 'VERIFY_ABHA' | 'CREATE_ABHA' | 'SCAN_SHARE'>('STANDARD');
  const [editingPatient, setEditingPatient] = useState<PatientDetailDto | null>(null);
  const [isAbdmDrawerOpen, setIsAbdmDrawerOpen] = useState<boolean>(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState<boolean>(false);
  const [paymentModalTab, setPaymentModalTab] = useState<CheckoutTab>('UPI');
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [activeReceipt, setActiveReceipt] = useState<BillReceiptResponseDto | null>(null);
  const [submittingBill, setSubmittingBill] = useState<boolean>(false);

  // Dashboard & Receipts Register State
  const [dashboard, setDashboard] = useState<DashboardSummaryDto | null>(null);
  const [billsList, setBillsList] = useState<BillReceiptResponseDto[]>([]);
  const [receiptFilterMode, setReceiptFilterMode] = useState<string>('');
  const [receiptFilterDcId, setReceiptFilterDcId] = useState<number | undefined>(undefined);
  const [receiptSearch, setReceiptSearch] = useState<string>('');

  // Settings Form State
  const [settingsForm, setSettingsForm] = useState<TenantDto | null>(null);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  // Load all tenants once
  useEffect(() => {
    fintalApi
      .getTenants()
      .then((list) => {
        setTenants(list);
      })
      .catch(console.error);
  }, []);

  // Load Tenant Data when hospitalId changes
  const loadTenantWorkspace = useCallback(async (hId: number) => {
    try {
      const [tenant, license, users, groups, refs, docs, recentPats, dash, insPkgs] = await Promise.all([
        fintalApi.getCurrentTenant(hId),
        fintalApi.getTenantLicense(hId),
        fintalApi.getUsers(hId),
        fintalApi.getPatientGroups(hId),
        fintalApi.getRefDoctors(hId),
        fintalApi.getDoctors(hId),
        fintalApi.searchPatients(hId, '', 20),
        fintalApi.getDashboard(hId),
        fintalApi.getInsuranceSubGroups(hId).catch(() => []),
      ]);

      setCurrentTenant(tenant);
      setTenantLicense(license);
      setTenantUsers(users);
      if (users.length > 0 && !users.some((u) => u.username === cashierName)) {
        const defaultUser = users.find((u) => u.status === 'Active') || users[0];
        setActiveOperatorUser(defaultUser.username);
        setCashierName(defaultUser.username);
      }
      setSettingsForm(tenant);
      setPatientGroups(groups);
      setRefDoctors(refs);
      setDoctors(docs);
      setPatientResults(recentPats);
      setDashboard(dash);
      setInsurancePackages(insPkgs);

      // Default select first patient and first doctor for smooth counter flow
      if (recentPats.length > 0) {
        setSelectedPatient(recentPats[0]);
        setSelectedGroupId(recentPats[0].patientGroupId || 1);
      } else {
        setSelectedPatient(null);
      }

      // Keep consulting doctor unselected until receptionist explicitly chooses one (prevents accidental double-billing)
      setSelectedDoctorId('');
      setEligibility(null);
      setCartItems([]);
      setBillDiscount(0);
      setBillNotes('');
    } catch (err) {
      console.error('Failed to load tenant workspace:', err);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadTenantWorkspace(hospitalId);
  }, [hospitalId, loadTenantWorkspace]);

  // Load Departments & Services when billingTab or filters change
  useEffect(() => {
    fintalApi
      .getDepartments(hospitalId, billingTab)
      .then((depts) => {
        setDepartments(depts);
        setSelectedDeptId(undefined);
      })
      .catch(console.error);
  }, [hospitalId, billingTab]);

  useEffect(() => {
    fintalApi
      .getServices(hospitalId, {
        dcId: billingTab,
        departmentId: selectedDeptId,
        search: serviceSearch,
      })
      .then(setServices)
      .catch(console.error);
  }, [hospitalId, billingTab, selectedDeptId, serviceSearch]);

  // Check Consultation Eligibility & auto-populate Consultation Cart item when in Tab 1
  useEffect(() => {
    if (billingTab !== 1 || !selectedPatient || !selectedDoctorId) {
      setEligibility(null);
      return;
    }

    let cancelled = false;
    const doc = doctors.find((d) => d.staffId === selectedDoctorId);
    fintalApi
      .checkConsultationEligibility(hospitalId, selectedPatient.hospitalPID, selectedDoctorId)
      .then((elig) => {
        if (cancelled) return;
        setEligibility(elig);
        // Set cart item for Consultation using mapped FirstConstDeptID/FirstConstSerID or NextConstDeptID/NextConstSerID
        setCartItems([
          {
            slNo: 1,
            dcId: 1,
            departmentId: elig.recommendedDeptId || doc?.departmentId || 1,
            departmentName: doc?.firstConstDeptName || doc?.specialization || 'OPD Consultation',
            serviceId: elig.recommendedServiceId || (elig.isFollowUpEligible ? 2 : 1),
            serviceName: `${elig.visitTypeLabel} - ${elig.staffName}`,
            quantity: 1,
            unitAmount: elig.recommendedFee,
            discountAmount: 0,
            doctorStaffId: elig.staffId,
            notes: elig.visitTypeLabel,
          },
        ]);
      })
      .catch(console.error);

    return () => {
      cancelled = true;
    };
  }, [hospitalId, billingTab, selectedPatient, selectedDoctorId, doctors]);

  // Clear or switch cart when switching between Consultation (1) and Investigation/OPD (3/2)
  const handleSwitchBillingTab = (tab: BillingSubTab) => {
    setBillingTab(tab);
    setBillDiscount(0);
    setBillNotes('');
    setCartItems([]);
    if (tab !== 1) {
      setSelectedDoctorId('');
      setEligibility(null);
    }
  };

  // Search Patients handler
  const handlePatientSearch = async (query: string) => {
    setPatientQuery(query);
    setPatientLoading(true);
    try {
      const list = await fintalApi.searchPatients(hospitalId, query, 20);
      setPatientResults(list);
    } catch (err) {
      console.error(err);
    } finally {
      setPatientLoading(false);
    }
  };

  const handleSelectPatient = (p: PatientDetailDto) => {
    setSelectedPatient(p);
    setSelectedGroupId(p.patientGroupId || 1);
    setSelectedDoctorId('');
    setEligibility(null);
    setCartItems([]);
    setBillDiscount(0);
    setBillNotes('');
  };

  // Check Patient Outstanding Due Alert (legacy clsBalance.chkBalance)
  useEffect(() => {
    if (!selectedPatient) {
      setPatientDueSummary(null);
      return;
    }
    fintalApi
      .getPatientDueSummary(hospitalId, selectedPatient.hospitalPID)
      .then(setPatientDueSummary)
      .catch(() => setPatientDueSummary(null));
  }, [hospitalId, selectedPatient]);

  // Add Service to Cart (Investigation / OPD) with Patient Group Tariff Override Lookup
  const handleAddServiceToCart = async (svc: ServiceCatalogDto) => {
    let effectiveAmount = svc.serviceAmount;
    if (selectedGroupId > 1 && tenantLicense?.features?.patient_group_tariffs) {
      try {
        const resolved = await fintalApi.resolveTariff(
          hospitalId,
          svc.dcId,
          svc.departmentId,
          svc.serviceId,
          selectedGroupId,
          0
        );
        if (resolved.amount > 0) effectiveAmount = resolved.amount;
      } catch {
        // Fallback to catalog serviceAmount
      }
    }
    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (i) => i.dcId === svc.dcId && i.departmentId === svc.departmentId && i.serviceId === svc.serviceId
      );
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          slNo: prev.length + 1,
          dcId: svc.dcId,
          departmentId: svc.departmentId,
          departmentName: svc.departmentName,
          serviceId: svc.serviceId,
          serviceName: svc.serviceName,
          quantity: 1,
          unitAmount: effectiveAmount,
          discountAmount: 0,
          doctorStaffId: selectedDoctorId || '1',
        },
      ];
    });
  };

  // Load Bundled Insurance / TPA Fixed Package Services into Cart (SuperPremium)
  const handleLoadInsurancePackage = async (pkg: InsuranceSubGroupDto) => {
    try {
      const bundled = await fintalApi.getInsuranceServices(hospitalId, pkg.insuranceGrpId, pkg.insuranceSubGrpId);
      if (bundled.length === 0) {
        alert('This package has no bundled services configured yet. Add services in Vitals & Tariffs -> Insurance/TPA.');
        return;
      }
      setCartItems(
        bundled.map((b, idx) => ({
          slNo: idx + 1,
          dcId: b.dcId,
          departmentId: b.departmentId,
          departmentName: b.departmentName || pkg.insuranceSubGrpName,
          serviceId: b.serviceId,
          serviceName: `${b.serviceName} [Pkg: ${pkg.insuranceSubGrpName}]`,
          quantity: 1,
          unitAmount: b.insuranceServiceAmount,
          discountAmount: 0,
          doctorStaffId: selectedDoctorId || '1',
        }))
      );
    } catch (e) {
      if (e instanceof FintalApiError && e.status === 403) {
        triggerUpgradePrompt(e.message, e.requiredPackage || 'SUPER_PREMIUM');
      }
    }
  };

  const handleUpdateCartItem = (idx: number, patch: Partial<BillLineItemDto>) => {
    setCartItems((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const handleRemoveCartItem = (idx: number) => {
    setCartItems((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (billingTab === 1 && next.length === 0) {
        setSelectedDoctorId('');
        setEligibility(null);
      }
      return next;
    });
  };

  // Cart Totals
  const grossAmount = cartItems.reduce((sum, item) => sum + item.quantity * item.unitAmount, 0);
  const itemDiscounts = cartItems.reduce((sum, item) => sum + (item.discountAmount || 0), 0);
  const totalDiscount = itemDiscounts + Number(billDiscount || 0);
  const netPayable = Math.max(0, grossAmount - totalDiscount);

  // Confirm & Post Bill
  const handleConfirmPayment = async (payments: PaymentSplitDto[], isCreditBill: boolean) => {
    if (!selectedPatient || cartItems.length === 0) return;
    setSubmittingBill(true);
    try {
      const receipt = await fintalApi.createBill(hospitalId, {
        hospitalPID: selectedPatient.hospitalPID,
        billingCategoryId: billingTab,
        doctorStaffId: selectedDoctorId || '1',
        refDoctorId: selectedRefDoctorId,
        patientGroupId: selectedGroupId,
        isCreditBill,
        description:
          billNotes ||
          (billingTab === 1
            ? 'OPD Consultation'
            : billingTab === 3
            ? 'Diagnostic Investigation'
            : 'OPD Procedure'),
        billLevelDiscount: Number(billDiscount || 0),
        cashierUserId: cashierName,
        items: cartItems,
        payments,
      });

      setIsPaymentModalOpen(false);
      // Immediately clear doctor selection & billing cart so refreshing doctors does NOT auto-populate a Follow-Up bill
      setSelectedDoctorId('');
      setEligibility(null);
      setCartItems([]);
      setBillDiscount(0);
      setBillNotes('');
      setActiveReceipt(receipt);

      // Refresh dashboard, license quota meter & doctors token counts
      const [dash, docs, lic] = await Promise.all([
        fintalApi.getDashboard(hospitalId),
        fintalApi.getDoctors(hospitalId),
        fintalApi.getTenantLicense(hospitalId),
      ]);
      setDashboard(dash);
      setDoctors(docs);
      setTenantLicense(lic);
    } catch (err: unknown) {
      if (err instanceof FintalApiError && err.status === 403) {
        setIsPaymentModalOpen(false);
        triggerUpgradePrompt(err.message, err.requiredPackage || 'PREMIUM');
      } else {
        alert(err instanceof Error ? err.message : 'Failed to create bill');
      }
    } finally {
      setSubmittingBill(false);
    }
  };

  // Load Bills Register when entering RECEIPTS section
  const loadBillsRegister = useCallback(async () => {
    try {
      const list = await fintalApi.getBillsList(hospitalId, {
        dcId: receiptFilterDcId,
        paymentMode: receiptFilterMode || undefined,
        search: receiptSearch || undefined,
        limit: 100,
      });
      setBillsList(list);
    } catch (err) {
      console.error(err);
    }
  }, [hospitalId, receiptFilterDcId, receiptFilterMode, receiptSearch]);

  useEffect(() => {
    if (activeSection === 'RECEIPTS') {
      loadBillsRegister();
    }
  }, [activeSection, loadBillsRegister]);

  // Cancel Receipt Handler (Enforces Legacy FuncID=79, Starter Package Gate & Account Closure Lock)
  const handleCancelReceipt = async (intRecptNo: number, formattedNo: string) => {
    if (!canCancelReceipt) {
      showRoleDeniedBanner(
        `Access Denied: Role '${activeUserObj?.roleName}' lacks legacy permission #79 (Receipts : Cancellation).`
      );
      return;
    }
    if (!tenantLicense?.features?.receipt_cancellation) {
      triggerUpgradePrompt(
        'Receipt cancellation is unavailable in Fintal Starter. Upgrade to Fintal Premium to cancel receipts with audit trails.',
        'PREMIUM'
      );
      return;
    }

    const reason = window.prompt(
      `Enter mandatory cancellation / refund reason for Receipt ${formattedNo}:`,
      'Doctor unavailable / Patient requested refund'
    );
    if (!reason || !reason.trim()) return;

    try {
      await fintalApi.cancelBill(hospitalId, intRecptNo, reason.trim(), cashierName);
      await loadBillsRegister();
      const dash = await fintalApi.getDashboard(hospitalId);
      setDashboard(dash);
    } catch (err: unknown) {
      if (err instanceof FintalApiError && err.status === 403 && err.code !== 'ROLE_ACCESS_DENIED') {
        triggerUpgradePrompt(err.message, err.requiredPackage || 'PREMIUM');
      } else {
        showRoleDeniedBanner(err instanceof Error ? err.message : 'Failed to cancel receipt');
      }
    }
  };

  // Save Tenant Settings Handler
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    try {
      const updated = await fintalApi.updateCurrentTenant(hospitalId, settingsForm);
      setCurrentTenant(updated);
      setSettingsForm(updated);
      setTenants((prev) => prev.map((t) => (t.hospitalId === hospitalId ? updated : t)));
      setSettingsSavedMsg('Hospital SaaS Settings & UPI QR Configuration saved successfully!');
      setTimeout(() => setSettingsSavedMsg(null), 4000);
    } catch (err) {
      alert('Failed to update hospital settings');
    }
  };

  // Global Function Keys (F1, F2, F5, F6, F7, F8, F10)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5') {
        e.preventDefault();
        setEditingPatient(null);
        setIsRegModalOpen(true);
      } else if (e.key === 'F6') {
        e.preventDefault();
        setActiveSection('FRONT_DESK');
        handleSwitchBillingTab(1);
      } else if (e.key === 'F7') {
        e.preventDefault();
        setActiveSection('FRONT_DESK');
        handleSwitchBillingTab(3);
      } else if (e.key === 'F10') {
        if (activeSection === 'FRONT_DESK' && selectedPatient && cartItems.length > 0) {
          e.preventDefault();
          setIsPaymentModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSection, selectedPatient, cartItems]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* ==================== TOP SAAS COMMAND BAR ==================== */}
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-800 shadow-md print:hidden">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-4 min-h-16 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 sm:gap-3">
          {/* Left: Brand + Active Hospital SaaS Tenant Switcher */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center text-slate-950 font-black text-lg shadow-md shadow-teal-500/20">
                F+
              </div>
              <div className="hidden sm:block">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-sm tracking-tight text-white">FINTAL</span>
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                    Cloud SaaS
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  Hospital Billing Suite
                </div>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-800 hidden lg:block shrink-0" />

            {/* Multi-Tenant Hospital Switcher (High-Contrast Custom Popover Dropdown) */}
            <div className="relative">
              <button
                type="button"
                aria-label="Active SaaS Hospital Tenant"
                aria-expanded={isTenantMenuOpen}
                onClick={() => {
                  setIsTenantMenuOpen((o) => !o);
                  setIsOperatorMenuOpen(false);
                }}
                className="flex items-center gap-2 bg-slate-800/95 hover:bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-left transition min-w-0"
              >
                <Building2 className="w-4 h-4 text-teal-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                    SaaS Hospital Tenant
                  </div>
                  <div className="text-xs font-bold text-white truncate max-w-[165px] sm:max-w-[215px]">
                    {currentTenant ? `${currentTenant.hospitalDisplayName} (${currentTenant.hospitalCode})` : 'Loading...'}
                  </div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${isTenantMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isTenantMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsTenantMenuOpen(false)} />
                  <div className="absolute left-0 mt-2 w-[360px] max-w-[92vw] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 py-2 z-50">
                    <div className="px-3.5 py-1.5 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-500 whitespace-nowrap">
                      Switch Cloud SaaS Hospital Tenant
                    </div>
                    <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
                      {tenants.map((t) => {
                        const isSel = t.hospitalId === hospitalId;
                        return (
                          <button
                            key={t.hospitalId}
                            type="button"
                            onClick={() => {
                              setHospitalId(t.hospitalId);
                              setIsTenantMenuOpen(false);
                            }}
                            className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-2 transition ${
                              isSel ? 'bg-teal-50/90' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-slate-900 truncate">{t.hospitalDisplayName}</div>
                              <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                                <span className="font-mono font-bold text-teal-700">{t.hospitalCode}</span>
                                <span>•</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                                  {t.packageDisplayName || t.packageCode || 'SaaS'}
                                </span>
                              </div>
                            </div>
                            {isSel && <Check className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Active SaaS Package & Receipt Quota Pill (Visible on ALL screen sizes!) */}
            {tenantLicense && (
              <button
                type="button"
                onClick={() => {
                  if (canManagePlan) {
                    setUpgradeModalState({ isOpen: true, reason: null, requiredTier: null });
                  } else {
                    showRoleDeniedBanner(
                      `Subscription management requires Owner / Hospital Administrator access (Func #57/#67). Current role: ${activeUserObj?.roleName}.`
                    );
                  }
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-teal-500/20 hover:from-amber-500/30 hover:to-teal-500/30 border border-amber-400/40 text-left transition shrink-0"
                title={canManagePlan ? 'Manage Hospital SaaS Package & Receipt Quota' : 'Active Hospital SaaS Plan (Read-Only for this role)'}
              >
                <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 leading-tight whitespace-nowrap">
                    {tenantLicense.packageDisplayName}
                  </div>
                  <div className="text-[9px] text-teal-100 font-mono leading-tight whitespace-nowrap hidden sm:block">
                    {tenantLicense.quotas.receiptsRemaining.toLocaleString('en-IN')} rcpts left
                  </div>
                </div>
              </button>
            )}
          </div>

          {/* Right: Role-Gated Quick Actions & Active Operator Role Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            {canAdminTariff && (
              <button
                type="button"
                onClick={() => setIsAdminModalOpen(true)}
                className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/40 font-bold text-xs flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-teal-400" />
                <span className="hidden md:inline">Admin & Tariff</span>
              </button>
            )}

            {canRegisterPatient && (
              <button
                type="button"
                onClick={() => {
                  setEditingPatient(null);
                  setRegModalInitialMode('STANDARD');
                  setIsRegModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-teal-500/20 transition whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Patient (F5)</span>
              </button>
            )}

            {/* High-Contrast Custom Logged-In Operator / Role Switcher Dropdown */}
            <div className="relative">
              <button
                type="button"
                aria-label="Active Operator"
                aria-expanded={isOperatorMenuOpen}
                onClick={() => {
                  setIsOperatorMenuOpen((o) => !o);
                  setIsTenantMenuOpen(false);
                }}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700/90 border border-slate-600 rounded-xl px-2.5 py-1.5 text-left transition"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-white leading-tight truncate max-w-[125px] sm:max-w-[165px]">
                    {activeUserObj?.username || cashierName}
                  </div>
                  <div className="text-[9px] font-semibold text-teal-300 leading-tight truncate max-w-[125px] sm:max-w-[165px]">
                    {activeUserObj ? `${activeUserObj.roleName} • ${activeUserObj.functionalityIds.length}/79` : 'Operator'}
                  </div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-300 shrink-0 transition-transform ${isOperatorMenuOpen ? 'rotate-180' : ''}`} />
              </button>

              {isOperatorMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsOperatorMenuOpen(false)} />
                  <div className="absolute right-0 mt-2 w-[390px] max-w-[92vw] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 py-2 z-50">
                    <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between gap-2 whitespace-nowrap">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        Switch Logged-In Operator & Role
                      </span>
                      <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">Legacy 79-Func RBAC</span>
                    </div>
                    <div className="max-h-[480px] overflow-y-auto divide-y divide-slate-100">
                      {tenantUsers
                        .filter((u) => u.status === 'Active')
                        .map((u) => {
                          const isCurrent = u.username === (activeUserObj?.username || cashierName);
                          return (
                            <button
                              key={u.userId}
                              type="button"
                              onClick={() => {
                                setActiveOperatorUser(u.username);
                                setCashierName(u.username);
                                setIsOperatorMenuOpen(false);
                              }}
                              className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between gap-2 transition ${
                                isCurrent ? 'bg-teal-50' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-slate-900 truncate">{u.fullName}</span>
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 mt-0.5">@{u.username}</div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getRoleBadgeClasses(u.accessCode)}`}>
                                    L{u.accessCode}: {u.roleName}
                                  </span>
                                  <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                                    {u.functionalityIds.length}/79 perms
                                  </span>
                                </div>
                              </div>
                              {isCurrent && <Check className="w-4 h-4 text-teal-600 shrink-0 mt-1" />}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Secondary Navigation Bar (Single-Row Compact Nav + Cross-Zone Links at 1280px+) */}
        <div className="bg-slate-950/90 border-t border-slate-800/80 px-2.5">
          <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-1.5 py-1.5 overflow-x-auto">
            <nav className="flex items-center gap-0.5 shrink-0">
              {[
                { id: 'FRONT_DESK' as NavSection, label: 'OPD & Billing', icon: Stethoscope, locked: false },
                { id: 'IPD' as NavSection, label: 'IPD & Beds', icon: BedDouble, locked: false },
                {
                  id: 'FINANCE' as NavSection,
                  label: 'Dues & Ledger',
                  icon: BookOpenCheck,
                  locked: !tenantLicense?.features?.due_collection,
                },
                {
                  id: 'REGISTRIES_SPLITS' as NavSection,
                  label: 'Registries & Splits',
                  icon: Split,
                  locked: false,
                },
                {
                  id: 'VITALS_TARIFFS' as NavSection,
                  label: 'Vitals & TPA',
                  icon: Baby,
                  locked: !tenantLicense?.features?.birth_death_register,
                },
                { id: 'REPORTS' as NavSection, label: 'MIS Reports', icon: BarChart3, locked: false },
                { id: 'DASHBOARD' as NavSection, label: 'Dashboard', icon: LayoutDashboard, locked: false },
                { id: 'PATIENTS' as NavSection, label: 'Patients', icon: Users, locked: false },
                { id: 'RECEIPTS' as NavSection, label: 'Receipts', icon: Receipt, locked: false },
                { id: 'SETTINGS' as NavSection, label: 'Settings & RBAC', icon: Settings, locked: false },
              ]
                .filter((item) => isNavAllowed(item.id))
                .map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`px-1.5 2xl:px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="w-3 h-3 2xl:w-3.5 2xl:h-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {item.locked && <Lock className="w-3 h-3 text-amber-400" />}
                  </button>
                );
              })}
            </nav>

            {currentTenant && (
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-800 shrink-0">
                <a
                  href={`http://localhost:5000/finance?hospitalId=${hospitalId}&operator=${encodeURIComponent(activeUserObj?.username || cashierName)}`}
                  title="Open Dedicated Finance, Revenue Splits, MIS Reports & Microservices Mesh Portal (/finance)"
                  className="px-2.5 py-1 rounded-lg bg-emerald-950/90 hover:bg-emerald-900 text-emerald-200 border border-emerald-500/50 font-bold text-[11px] flex items-center gap-1 transition whitespace-nowrap"
                >
                  <BarChart3 className="w-3 h-3 text-emerald-400" />
                  <span>Finance Portal</span>
                </a>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ==================== MAIN WORKSPACE CONTENT ==================== */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 py-5 print:hidden">
        {/* Role Access Denied Toast Banner */}
        {roleAlertMsg && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs font-bold flex items-center justify-between gap-2 shadow-xs">
            <span className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-rose-600 shrink-0" />
              {roleAlertMsg}
            </span>
            <button type="button" onClick={() => setRoleAlertMsg(null)} className="text-rose-500 hover:text-rose-800">
              Dismiss
            </button>
          </div>
        )}

        {/* Active Non-Admin Role Scope Strip (Makes legacy role enforcement immediately visible!) */}
        {activeUserObj && activeUserObj.accessCode >= 2 && (
          <div className="mb-4 px-4 py-2 rounded-xl bg-indigo-50/90 border border-indigo-200 text-indigo-950 text-xs flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getRoleBadgeClasses(activeUserObj.accessCode)}`}>
                Level {activeUserObj.accessCode}: {activeUserObj.roleName}
              </span>
              <span className="font-semibold">
                Signed in as <code className="font-mono font-bold">@{activeUserObj.username}</code> ({activeUserObj.fullName})
              </span>
              <span className="text-indigo-700">
                • <b>{activeUserObj.functionalityIds.length} / 79</b> legacy permissions active
              </span>
            </div>
            <span className="text-[11px] text-indigo-700">
              Only screens, actions & MIS reports permitted for your role are shown.
            </span>
          </div>
        )}
        {/* =====================================================================
            SECTION 1: FRONT DESK (UNIFIED PATIENT REGISTRATION & BILLING)
           ===================================================================== */}
        {activeSection === 'FRONT_DESK' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT 7 COLUMNS: PATIENT SELECTION + CLINICAL SERVICE / DOCTOR PICKER */}
            <div className="lg:col-span-7 space-y-5">
              {/* Step 1 Card: Patient Lookup & Active Patient Banner */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-black flex items-center justify-center">
                      1
                    </span>
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                      Patient Lookup (Search by UHID / 10-Digit Mobile / Name / ABHA)
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPatient(null);
                        setRegModalInitialMode('SCAN_SHARE');
                        setIsRegModalOpen(true);
                      }}
                      className="text-xs font-bold text-indigo-700 hover:text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      Scan &amp; Share QR
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPatient(null);
                        setRegModalInitialMode('STANDARD');
                        setIsRegModalOpen(true);
                      }}
                      className="text-xs font-bold text-teal-700 hover:text-teal-600 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-3 py-1.5 rounded-lg flex items-center gap-1 transition"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      + Express Registration / ABHA
                    </button>
                  </div>
                </div>

                {/* Search Input + Quick Patient Chips */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    value={patientQuery}
                    onChange={(e) => handlePatientSearch(e.target.value)}
                    placeholder="Type Hospital PID (e.g. 1112-1, 1112-100), Mobile Number, or Patient Name..."
                    className="w-full pl-10 pr-24 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  {patientQuery && (
                    <button
                      type="button"
                      onClick={() => handlePatientSearch('')}
                      className="absolute right-3 top-2.5 text-xs text-slate-500 hover:text-slate-800 font-semibold"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Quick Select Patient Strip */}
                <div>
                  <div className="text-[11px] font-semibold text-slate-400 mb-1.5 flex items-center justify-between">
                    <span>
                      {patientLoading
                        ? 'Searching patients...'
                        : `Matching / Recent Patients (${patientResults.length}) — Click to load:`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {patientResults.slice(0, 6).map((p) => {
                      const isSel = selectedPatient?.hospitalPID === p.hospitalPID;
                      return (
                        <button
                          key={p.hospitalPID}
                          type="button"
                          onClick={() => handleSelectPatient(p)}
                          className={`px-3 py-1.5 rounded-xl text-xs border text-left shrink-0 transition flex items-center gap-2 ${
                            isSel
                              ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                              : 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                          }`}
                        >
                          <span
                            className={`font-mono font-bold text-[11px] px-1.5 py-0.5 rounded ${
                              isSel ? 'bg-teal-800 text-teal-100' : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {p.hospitalPID}
                          </span>
                          <span className="font-semibold">{p.fullName}</span>
                          <span className={`text-[10px] ${isSel ? 'text-teal-100' : 'text-slate-500'}`}>
                            {p.ageYears}Y/{p.sexAtBirth === 1 ? 'F' : 'M'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Patient Banner */}
                {selectedPatient ? (
                  <div className="bg-gradient-to-r from-teal-950 via-slate-900 to-slate-900 text-white rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-xl bg-teal-500/20 border border-teal-400/30 flex flex-col items-center justify-center text-teal-300 font-bold">
                        <span className="text-sm">{selectedPatient.ageYears}Y</span>
                        <span className="text-[10px] uppercase">{selectedPatient.sexLabel}</span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-teal-500 text-slate-950">
                            UHID: {selectedPatient.hospitalPID}
                          </span>
                          <h3 className="text-base font-bold text-white">{selectedPatient.fullName}</h3>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-teal-300 border border-slate-700">
                            {selectedPatient.patientGroupName}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 mt-1 flex flex-wrap items-center gap-3">
                          <span>📞 {selectedPatient.mobileNo || 'No Mobile Recorded'}</span>
                          {selectedPatient.city && <span>📍 {selectedPatient.city}</span>}
                          {selectedPatient.abhaNumber ? (
                            <span className="font-mono text-emerald-300 flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                              ABHA: {selectedPatient.abhaNumber}
                              {selectedPatient.abhaAddress ? ` (${selectedPatient.abhaAddress})` : ''}
                              {selectedPatient.abhaVerificationStatus === 'VERIFIED' && (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">VERIFIED</span>
                              )}
                            </span>
                          ) : (
                            <span className="text-amber-300/90 text-[11px]">ABHA Not Linked</span>
                          )}
                          {selectedPatient.bloodGroup && (
                            <span className="px-1.5 py-0.2 rounded bg-rose-500/20 text-rose-300 font-bold">
                              Blood: {selectedPatient.bloodGroup}
                            </span>
                          )}
                          <span
                            className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                              selectedPatient.abdmShareConsentOptIn !== false
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {selectedPatient.abdmShareConsentOptIn !== false ? 'M2 Consent: OPT-IN' : 'M2 Consent: PRIVATE'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsAbdmDrawerOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                        {selectedPatient.abhaVerificationStatus === 'VERIFIED' ? 'ABDM & Consent' : 'ABHA / Consent'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPatient(selectedPatient);
                          setRegModalInitialMode('STANDARD');
                          setIsRegModalOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Edit Demographics
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-900">
                    Please select a patient above or click <strong>+ Express Registration</strong> to register a walk-in patient.
                  </div>
                )}

                {/* Legacy clsBalance.chkBalance: Outstanding Patient Due Alert Banner */}
                {selectedPatient && patientDueSummary && patientDueSummary.totalDueAmount > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-xs">
                    <div className="flex items-center gap-2 font-semibold">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>
                        Outstanding Hospital Balance: <strong>{formatINR(patientDueSummary.totalDueAmount)}</strong> across{' '}
                        {patientDueSummary.pendingBillsCount} pending bill(s) for {selectedPatient.hospitalPID}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFinanceJumpTab('DUES');
                        setFinanceDuePid(selectedPatient.hospitalPID);
                        setActiveSection('FINANCE');
                      }}
                      className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px]"
                    >
                      Collect Due Now →
                    </button>
                  </div>
                )}

                {/* One-Click Insurance / TPA Fixed Package Strip (SuperPremium Investigation Billing) */}
                {billingTab === 3 && tenantLicense?.features?.insurance_tpa && insurancePackages.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] font-bold text-indigo-700 flex items-center gap-1">
                      <ShieldPlus className="w-3.5 h-3.5" /> Quick Health / TPA Packages:
                    </span>
                    {insurancePackages.map((pkg) => (
                      <button
                        key={pkg.insuranceSubGrpId}
                        type="button"
                        onClick={() => handleLoadInsurancePackage(pkg)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 text-[11px] font-semibold"
                      >
                        {pkg.insuranceSubGrpName} ({formatINR(pkg.packageAmount)})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Step 2 Card: Clinical Billing Category & Service Selection */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                {/* Category Tabs: Consultation (1) | Investigation (3) | OPD Procedures (2) — Role Gated! */}
                <div className="bg-slate-100 p-2 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    {
                      id: 1 as BillingSubTab,
                      title: '1. OPD Consultation',
                      subtitle: 'Specialist Doctor Visit & Token',
                      icon: Stethoscope,
                      allowed: canConsBilling,
                      reqFunc: 'Func #6',
                    },
                    {
                      id: 3 as BillingSubTab,
                      title: '2. Investigation & Lab',
                      subtitle: 'Pathology, CT, 1.5T MRI, USG',
                      icon: FlaskConical,
                      allowed: canInvBilling,
                      reqFunc: 'Func #9',
                    },
                    {
                      id: 2 as BillingSubTab,
                      title: '3. OPD Procedures',
                      subtitle: 'ECG, Dressing, Nebulisation, Day-Care',
                      icon: Activity,
                      allowed: canOpdBilling,
                      reqFunc: 'Func #7',
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = billingTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        disabled={!tab.allowed}
                        onClick={() => tab.allowed && handleSwitchBillingTab(tab.id)}
                        title={!tab.allowed ? `Restricted for role '${activeUserObj?.roleName}' (Requires ${tab.reqFunc})` : tab.title}
                        className={`p-3 rounded-xl text-left transition flex items-start gap-3 border ${
                          !tab.allowed
                            ? 'bg-slate-200/60 border-slate-200 text-slate-400 cursor-not-allowed opacity-60'
                            : active
                            ? 'bg-white border-teal-600 shadow-sm ring-2 ring-teal-500/15'
                            : 'bg-transparent border-transparent hover:bg-white/60 text-slate-600'
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            !tab.allowed
                              ? 'bg-slate-300 text-slate-500'
                              : active
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {tab.allowed ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0">
                          <div className={`text-xs font-bold truncate ${active ? 'text-teal-950' : 'text-slate-800'}`}>
                            {tab.title}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {tab.allowed ? tab.subtitle : `Locked (${tab.reqFunc})`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* TAB 1 CONTENT: DOCTOR CONSULTATION */}
                {billingTab === 1 && (
                  <div className="p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Select Consulting Specialist ({doctors.length} Active Doctors)
                      </h3>
                      <span className="text-xs text-teal-700 font-medium">
                        Auto-checks follow-up validity window & queue token
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                      {doctors.map((doc) => {
                        const isSelected = selectedDoctorId === doc.staffId;
                        return (
                          <button
                            key={doc.staffId}
                            type="button"
                            onClick={() => setSelectedDoctorId(doc.staffId)}
                            className={`p-3.5 rounded-xl border text-left transition flex items-start justify-between gap-3 ${
                              isSelected
                                ? 'bg-teal-50/70 border-teal-600 ring-2 ring-teal-500/20'
                                : 'bg-white hover:bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div>
                              <div className="font-bold text-sm text-slate-900">{doc.staffName}</div>
                              <div className="text-xs text-teal-700 font-semibold">
                                {doc.qualification} • {doc.specialization}
                              </div>
                              <div className="flex items-center gap-3 mt-2 text-xs">
                                <span className="font-mono font-bold text-slate-900">
                                  1st Visit: {formatINR(doc.consultationFee1, false)}
                                </span>
                                <span className="font-mono text-slate-600">
                                  Follow-up: {formatINR(doc.consultationFee2, false)}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-mono font-bold text-[11px]">
                                Queue: #{doc.todayTokenCount + 1}
                              </span>
                              <div className="text-[10px] text-slate-400 mt-1">
                                Valid {doc.validDays}d ({doc.maxConsultations}x)
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Follow-up Eligibility Status Banner */}
                    {eligibility && (
                      <div
                        className={`rounded-xl p-4 border flex flex-wrap items-center justify-between gap-4 ${
                          eligibility.isFollowUpEligible
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                            : 'bg-slate-50 border-slate-200 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm ${
                              eligibility.isFollowUpEligible
                                ? 'bg-emerald-600 text-white'
                                : 'bg-teal-600 text-white'
                            }`}
                          >
                            #{eligibility.nextTokenNumber}
                          </div>
                          <div>
                            <div className="text-xs font-bold uppercase tracking-wider text-teal-700">
                              {eligibility.visitTypeLabel} • Next OPD Token #{eligibility.nextTokenNumber}
                            </div>
                            <div className="text-xs text-slate-600 mt-0.5">
                              {eligibility.isFollowUpEligible
                                ? `Previous visit ${eligibility.daysSinceLastVisit} day(s) ago. Follow-up tariff (${formatINR(
                                    eligibility.followUpFee
                                  )}) applied automatically.`
                                : `Standard first consultation tariff (${formatINR(
                                    eligibility.firstVisitFee
                                  )}) applied. Valid for ${eligibility.maxValidationDays} days.`}
                            </div>
                          </div>
                        </div>

                        {/* Quick Fee Override Buttons */}
                        <div className="flex items-center gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCartItem(0, {
                                unitAmount: eligibility.firstVisitFee,
                                serviceName: `First Consultation - ${eligibility.staffName}`,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 font-semibold"
                          >
                            1st Visit ({formatINR(eligibility.firstVisitFee, false)})
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateCartItem(0, {
                                unitAmount: eligibility.followUpFee,
                                serviceName: `Follow-Up Consultation - ${eligibility.staffName}`,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-teal-300 bg-teal-50 hover:bg-teal-100 text-teal-900 font-semibold"
                          >
                            Follow-up ({formatINR(eligibility.followUpFee, false)})
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 2 & 3 CONTENT: INVESTIGATION & OPD SERVICES CATALOG */}
                {(billingTab === 2 || billingTab === 3) && (
                  <div className="p-5 space-y-4">
                    {/* Department Filter Pills + Search */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedDeptId(undefined)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                            selectedDeptId === undefined
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          All Departments
                        </button>
                        {departments.map((dept) => (
                          <button
                            key={`${dept.dcId}-${dept.departmentId}`}
                            type="button"
                            onClick={() => setSelectedDeptId(dept.departmentId)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              selectedDeptId === dept.departmentId
                                ? 'bg-teal-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {dept.departmentName} ({dept.serviceCount})
                          </button>
                        ))}
                      </div>

                      <div className="relative w-full sm:w-64">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          value={serviceSearch}
                          onChange={(e) => setServiceSearch(e.target.value)}
                          placeholder="Filter test / procedure name..."
                          className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
                        />
                      </div>
                    </div>

                    {/* Services Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                      {services.map((svc) => {
                        const inCart = cartItems.some(
                          (c) =>
                            c.dcId === svc.dcId &&
                            c.departmentId === svc.departmentId &&
                            c.serviceId === svc.serviceId
                        );
                        return (
                          <button
                            key={`${svc.dcId}-${svc.departmentId}-${svc.serviceId}`}
                            type="button"
                            onClick={() => handleAddServiceToCart(svc)}
                            className={`p-3 rounded-xl border text-left transition flex flex-col justify-between ${
                              inCart
                                ? 'bg-teal-50 border-teal-600 ring-1 ring-teal-500'
                                : 'bg-white hover:bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div>
                              <div className="text-[10px] font-bold uppercase text-teal-700">
                                {svc.departmentName}
                              </div>
                              <div className="font-bold text-xs text-slate-900 mt-0.5 line-clamp-2">
                                {svc.serviceName}
                              </div>
                            </div>
                            <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between">
                              <span className="font-mono font-bold text-xs text-slate-900">
                                {formatINR(svc.serviceAmount, false)}
                              </span>
                              <span className="text-[11px] font-bold text-teal-700 flex items-center gap-0.5">
                                <Plus className="w-3.5 h-3.5" /> {inCart ? 'Add More' : 'Add'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT 5 COLUMNS: LIVE BILLING CART & EXPRESS PAYMENT CHECKOUT */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden sticky top-24">
              <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-teal-400 text-slate-950 text-xs font-black flex items-center justify-center">
                    2
                  </span>
                  <div>
                    <h2 className="text-sm font-bold uppercase tracking-wider">
                      Billing Summary & Payment
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Supports Cash, Dynamic UPI QR, Card POS & Split Payment
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-slate-800 text-teal-300">
                  {cartItems.length} Item(s)
                </span>
              </div>

              <div className="p-5 space-y-4">
                {/* Referring Doctor & Scheme Selector */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Referring Doctor
                    </label>
                    <select
                      value={selectedRefDoctorId}
                      onChange={(e) => setSelectedRefDoctorId(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                    >
                      {refDoctors.map((rd) => (
                        <option key={rd.doctorId} value={rd.doctorId}>
                          {rd.doctorName} {rd.city ? `(${rd.city})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Patient Scheme / Tariff
                    </label>
                    <select
                      value={selectedGroupId}
                      onChange={(e) => {
                        const gid = Number(e.target.value);
                        setSelectedGroupId(gid);
                        const grp = patientGroups.find((g) => g.groupId === gid);
                        if (grp && grp.defaultDiscountPercent > 0) {
                          setBillDiscount(Math.round((grossAmount * grp.defaultDiscountPercent) / 100));
                        } else {
                          setBillDiscount(0);
                        }
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold"
                    >
                      {patientGroups.map((pg) => (
                        <option key={pg.groupId} value={pg.groupId}>
                          {pg.groupName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Line Items List */}
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-100 px-3 py-2 text-[11px] font-bold uppercase text-slate-600 grid grid-cols-12 gap-2">
                    <div className="col-span-5">Service / Particulars</div>
                    <div className="col-span-2 text-center">Qty</div>
                    <div className="col-span-2 text-right">Rate (₹)</div>
                    <div className="col-span-2 text-right">Net</div>
                    <div className="col-span-1"></div>
                  </div>

                  {cartItems.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400">
                      No services in cart yet. Click a Doctor or Diagnostic Test on the left to add it.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200 max-h-64 overflow-y-auto">
                      {cartItems.map((item, idx) => {
                        const itemNet = Math.max(
                          0,
                          item.quantity * item.unitAmount - (item.discountAmount || 0)
                        );
                        return (
                          <div key={idx} className="p-3 grid grid-cols-12 gap-2 items-center text-xs">
                            <div className="col-span-5">
                              <div className="font-bold text-slate-900 leading-snug">
                                {item.serviceName}
                              </div>
                              <div className="text-[10px] text-slate-500">{item.departmentName}</div>
                            </div>
                            <div className="col-span-2">
                              <input
                                type="number"
                                min={1}
                                value={item.quantity}
                                onChange={(e) =>
                                  handleUpdateCartItem(idx, {
                                    quantity: Math.max(1, Number(e.target.value)),
                                  })
                                }
                                className="w-full px-1.5 py-1 border border-slate-300 rounded text-center font-mono font-bold"
                              />
                            </div>
                            <div className="col-span-2">
                              <input
                                type="number"
                                min={0}
                                value={item.unitAmount}
                                onChange={(e) =>
                                  handleUpdateCartItem(idx, {
                                    unitAmount: Math.max(0, Number(e.target.value)),
                                  })
                                }
                                className="w-full px-1.5 py-1 border border-slate-300 rounded text-right font-mono font-bold"
                              />
                            </div>
                            <div className="col-span-2 text-right font-mono font-bold text-slate-900">
                              {formatINR(itemNet, false)}
                            </div>
                            <div className="col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() => handleRemoveCartItem(idx)}
                                className="text-slate-400 hover:text-rose-600 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Concession & Remarks Row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Concession / Discount (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={grossAmount}
                      value={billDiscount}
                      onChange={(e) =>
                        setBillDiscount(
                          Math.min(grossAmount, Math.max(0, Number(e.target.value) || 0))
                        )
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs font-bold text-amber-800"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Clinical / Billing Notes
                    </label>
                    <input
                      type="text"
                      value={billNotes}
                      onChange={(e) => setBillNotes(e.target.value)}
                      placeholder="Optional remarks..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                    />
                  </div>
                </div>

                {/* Totals Block */}
                <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>Gross Bill Amount:</span>
                    <span className="font-mono font-semibold text-slate-200">
                      {formatINR(grossAmount)}
                    </span>
                  </div>
                  {totalDiscount > 0 && (
                    <div className="flex justify-between text-xs text-amber-300">
                      <span>Concession / Scheme Discount:</span>
                      <span className="font-mono font-semibold">-{formatINR(totalDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-800">
                    <span className="text-sm font-bold uppercase tracking-wider text-teal-300">
                      Net Payable
                    </span>
                    <span className="text-2xl font-black font-mono text-emerald-400">
                      {formatINR(netPayable)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 italic">
                    {numberToIndianRupeesWords(netPayable)}
                  </div>
                </div>

                {/* Primary Checkout Button + Express Mode Shortcuts */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={!selectedPatient || cartItems.length === 0}
                    onClick={() => {
                      setPaymentModalTab('UPI');
                      setIsPaymentModalOpen(true);
                    }}
                    className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-teal-600/25 disabled:opacity-50 transition"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>Proceed to Payment (UPI QR / Cash / Card / Split) [F10]</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  {/* 1-Click Express Counter Buttons */}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!selectedPatient || cartItems.length === 0 || submittingBill}
                      onClick={() =>
                        handleConfirmPayment(
                          [
                            {
                              paymentMode: 'CASH',
                              amount: netPayable,
                              cashTendered: netPayable,
                              changeReturned: 0,
                              paymentStatus: 'SUCCESS',
                            },
                          ],
                          false
                        )
                      }
                      className="py-2 px-3 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
                    >
                      <Banknote className="w-3.5 h-3.5 text-emerald-600" />
                      Express Exact Cash Bill
                    </button>

                    <button
                      type="button"
                      disabled={!selectedPatient || cartItems.length === 0}
                      onClick={() => {
                        setPaymentModalTab('SPLIT');
                        setIsPaymentModalOpen(true);
                      }}
                      className="py-2 px-3 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-900 font-bold text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 transition"
                    >
                      <Split className="w-3.5 h-3.5 text-teal-600" />
                      Split / Card / UPI QR
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            SECTION 2: EXECUTIVE & CASHIER COLLECTION DASHBOARD
           ===================================================================== */}
        {activeSection === 'DASHBOARD' && dashboard && (
          <div className="space-y-6">
            {/* Top KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gradient-to-br from-slate-900 to-teal-950 text-white rounded-2xl p-5 shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-teal-300">
                    Today&apos;s Net Collection
                  </span>
                  <BadgeIndianRupee className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-3xl font-black font-mono mt-2 text-white">
                  {formatINR(dashboard.todayTotalCollection)}
                </div>
                <div className="text-xs text-slate-300 mt-2 flex items-center justify-between">
                  <span>{dashboard.todayBillsCount} Receipts Generated Today</span>
                  <span className="text-amber-300">
                    Disc: {formatINR(dashboard.todayDiscountAmount, false)}
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Cash in Drawer
                  </span>
                  <Banknote className="w-5 h-5 text-emerald-600" />
                </div>
                <div className="text-2xl font-black font-mono mt-2 text-slate-900">
                  {formatINR(dashboard.todayCashCollection)}
                </div>
                <div className="text-xs text-slate-500 mt-2">
                  Physical currency for shift handover
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    UPI QR & Digital Settlement
                  </span>
                  <QrCode className="w-5 h-5 text-teal-600" />
                </div>
                <div className="text-2xl font-black font-mono mt-2 text-teal-700">
                  {formatINR(dashboard.todayUpiCollection)}
                </div>
                <div className="text-xs text-slate-500 mt-2">
                  Direct to {currentTenant?.upiMerchantVpa}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Card POS & Credit Schemes
                  </span>
                  <CreditCard className="w-5 h-5 text-indigo-600" />
                </div>
                <div className="text-2xl font-black font-mono mt-2 text-indigo-700">
                  {formatINR(dashboard.todayCardCollection)}
                </div>
                <div className="text-xs text-slate-500 mt-2">
                  Scheme/Credit Receivable: {formatINR(dashboard.todayCreditAmount, false)}
                </div>
              </div>
            </div>

            {/* Doctor Queue & Recent Receipts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left 5 Cols: Doctor-Wise OPD Collection */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                    Doctor-Wise OPD & Billing Summary
                  </h3>
                  <span className="text-xs text-slate-500">
                    Total Patients: {dashboard.totalRegisteredPatients.toLocaleString('en-IN')}
                  </span>
                </div>

                {dashboard.doctorBreakdown.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No doctor bills posted today yet. Generate a bill in Front Desk to see live breakdown.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {dashboard.doctorBreakdown.map((doc) => (
                      <div
                        key={doc.staffId}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div>
                          <div className="font-bold text-slate-900">{doc.doctorName}</div>
                          <div className="text-[11px] text-slate-500">{doc.specialization}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-sm text-teal-800">
                            {formatINR(doc.collectionAmount)}
                          </div>
                          <div className="text-[11px] text-slate-500">{doc.patientCount} Visit(s)</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right 7 Cols: Recent Receipts */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                    Recent Hospital Receipts
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveSection('RECEIPTS')}
                    className="text-xs font-bold text-teal-700 hover:underline"
                  >
                    View Full Register →
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase text-left">
                        <th className="py-2 px-2">Receipt No</th>
                        <th className="py-2 px-2">Patient (UHID)</th>
                        <th className="py-2 px-2">Category</th>
                        <th className="py-2 px-2">Mode</th>
                        <th className="py-2 px-2 text-right">Amount</th>
                        <th className="py-2 px-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dashboard.recentReceipts.map((r) => (
                        <tr key={r.intRecptNo} className="hover:bg-slate-50">
                          <td className="py-2.5 px-2 font-mono font-bold text-teal-800">
                            {r.formattedReceiptNo}
                          </td>
                          <td className="py-2.5 px-2">
                            <div className="font-bold text-slate-900">{r.patientName}</div>
                            <div className="text-[10px] font-mono text-slate-500">{r.hospitalPID}</div>
                          </td>
                          <td className="py-2.5 px-2">{r.billingCategoryName}</td>
                          <td className="py-2.5 px-2">
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 font-mono font-bold text-[10px]">
                              {r.transactionModeSummary}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono font-bold text-slate-900">
                            {formatINR(r.netPayable)}
                          </td>
                          <td className="py-2.5 px-2 text-right">
                            <button
                              type="button"
                              onClick={async () => {
                                const full = await fintalApi.getReceipt(hospitalId, r.intRecptNo);
                                setActiveReceipt(full);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold"
                            >
                              Print / View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            SECTION 3: PATIENT UHID MASTER DIRECTORY
           ===================================================================== */}
        {activeSection === 'PATIENTS' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Patient UHID Directory ({currentTenant?.hospitalDisplayName})
                </h2>
                <p className="text-xs text-slate-500">
                  Centralized patient demographics mapped to {currentTenant?.hospitalCode}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                  <input
                    type="text"
                    value={patientQuery}
                    onChange={(e) => handlePatientSearch(e.target.value)}
                    placeholder="Search UHID, Mobile, Name, ABHA..."
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPatient(null);
                    setIsRegModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  + Register New Patient
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-100 border-y border-slate-200 text-slate-600 uppercase text-left">
                    <th className="py-3 px-3">UHID / PID</th>
                    <th className="py-3 px-3">Patient Full Name</th>
                    <th className="py-3 px-3">Age / Sex</th>
                    <th className="py-3 px-3">Mobile No</th>
                    <th className="py-3 px-3">City / Address</th>
                    <th className="py-3 px-3">Scheme / Category</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {patientResults.map((p) => (
                    <tr key={p.hospitalPID} className="hover:bg-slate-50">
                      <td className="py-3 px-3 font-mono font-bold text-teal-800">{p.hospitalPID}</td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {p.fullName}
                        {p.abhaNumber && (
                          <div className="text-[10px] font-mono text-emerald-700 font-normal">
                            ABHA: {p.abhaNumber}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {p.ageYears}Y / {p.sexLabel}
                      </td>
                      <td className="py-3 px-3 font-mono">{p.mobileNo || '—'}</td>
                      <td className="py-3 px-3">{p.city || p.addressLine1 || 'Karnataka'}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-semibold">
                          {p.patientGroupName}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right space-x-2">
                        {canEditPatient && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPatient(p);
                              setIsRegModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold"
                          >
                            Edit
                          </button>
                        )}
                        {(canConsBilling || canInvBilling || canOpdBilling) && (
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectPatient(p);
                              setActiveSection('FRONT_DESK');
                            }}
                            className="px-3 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold"
                          >
                            Bill Patient →
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =====================================================================
            SECTION 4: RECEIPTS REGISTER & SHIFT HANDOVER
           ===================================================================== */}
        {activeSection === 'RECEIPTS' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Receipts Register, Reprints & Cancellations
                </h2>
                <p className="text-xs text-slate-500">
                  Filter by Payment Mode (Cash, UPI, Card, Split) or Billing Category
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={receiptFilterDcId || ''}
                  onChange={(e) =>
                    setReceiptFilterDcId(e.target.value ? Number(e.target.value) : undefined)
                  }
                  className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  <option value="">All Categories</option>
                  <option value="1">OPD Consultation</option>
                  <option value="3">Investigation / Lab</option>
                  <option value="2">OPD Procedures</option>
                </select>

                <select
                  value={receiptFilterMode}
                  onChange={(e) => setReceiptFilterMode(e.target.value)}
                  className="px-3 py-2 border border-slate-300 rounded-xl text-xs font-semibold"
                >
                  <option value="">All Payment Modes</option>
                  <option value="CASH">CASH</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">CARD</option>
                  <option value="SPLIT">SPLIT</option>
                  <option value="CREDIT">CREDIT</option>
                </select>

                <input
                  type="text"
                  value={receiptSearch}
                  onChange={(e) => setReceiptSearch(e.target.value)}
                  placeholder="Search Receipt No / UHID / Name..."
                  className="px-3 py-2 border border-slate-300 rounded-xl text-xs w-60"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-100 border-y border-slate-200 text-slate-600 uppercase text-left">
                    <th className="py-3 px-3">Receipt No</th>
                    <th className="py-3 px-3">Date & Time</th>
                    <th className="py-3 px-3">Patient (UHID)</th>
                    <th className="py-3 px-3">Category / Consultant</th>
                    <th className="py-3 px-3">Payment Mode</th>
                    <th className="py-3 px-3 text-right">Net Amount</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {billsList.map((b) => {
                    const isCanceled = b.status === 'c';
                    return (
                      <tr key={b.intRecptNo} className={isCanceled ? 'bg-rose-50/40 opacity-75' : 'hover:bg-slate-50'}>
                        <td className="py-3 px-3 font-mono font-bold text-teal-800">
                          <div>{b.formattedReceiptNo}</div>
                          {b.opdCaseNo && (
                            <div className="text-[10px] text-indigo-700 font-semibold">
                              Case: {b.opdCaseNo}{b.isFollowUpCaseReused ? ' (Reused)' : ''}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-600">
                          {new Date(b.billingDate).toLocaleDateString('en-IN')} • {b.billingTime}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{b.patientName}</div>
                          <div className="text-[10px] font-mono text-slate-500">{b.hospitalPID}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-slate-800">{b.billingCategoryName}</div>
                          <div className="text-[10px] text-slate-500">{b.doctorName}</div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 font-mono font-bold text-[10px]">
                            {b.transactionModeSummary}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {canViewRegAmounts ? formatINR(b.netPayable) : '••••'}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {isCanceled ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px]">
                              CANCELLED
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                              ACTIVE
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const full = await fintalApi.getReceipt(hospitalId, b.intRecptNo);
                              setActiveReceipt(full);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold"
                          >
                            Reprint
                          </button>
                          {!isCanceled && canCancelReceipt && (
                            <button
                              type="button"
                              onClick={() => handleCancelReceipt(b.intRecptNo, b.formattedReceiptNo)}
                              className="px-2.5 py-1 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50 font-semibold"
                            >
                              Cancel
                            </button>
                          )}
                          {!isCanceled && !canCancelReceipt && (
                            <span
                              title="Role lacks legacy permission #79 (Receipts : Cancellation)"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 text-slate-400 text-[10px] font-semibold"
                            >
                              <Lock className="w-3 h-3" /> Cancel Locked
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =====================================================================
            SECTION 5: SAAS HOSPITAL TENANT, RECEIPT TITLES, CUTOFF & RBAC SETTINGS
           ===================================================================== */}
        {activeSection === 'IPD' && (
          <IpdWorkspacePanel
            hospitalId={hospitalId}
            currentTenant={currentTenant}
            license={tenantLicense}
            activeUser={activeUserObj}
            cashierName={cashierName}
            doctors={doctors}
            refDoctors={refDoctors}
            onReceiptGenerated={(r) => setActiveReceipt(r)}
            onRequireUpgrade={triggerUpgradePrompt}
            onDataChanged={() => loadTenantWorkspace(hospitalId)}
          />
        )}

        {activeSection === 'FINANCE' && (
          <FinanceLedgerPanel
            hospitalId={hospitalId}
            license={tenantLicense}
            activeUser={activeUserObj}
            cashierName={cashierName}
            initialSubTab={financeJumpTab}
            initialDuePidFilter={financeDuePid}
            onRequireUpgrade={triggerUpgradePrompt}
            onDataChanged={() => loadTenantWorkspace(hospitalId)}
          />
        )}

        {activeSection === 'REGISTRIES_SPLITS' && (
          <RegistriesAndSplitsPanel
            hospitalId={hospitalId}
            currentTenant={currentTenant}
            license={tenantLicense}
            activeUser={activeUserObj}
            cashierName={cashierName}
            doctors={doctors}
            onRequireUpgrade={triggerUpgradePrompt}
            onDataChanged={() => loadTenantWorkspace(hospitalId)}
          />
        )}

        {activeSection === 'VITALS_TARIFFS' && (
          <VitalsAndTariffsPanel
            hospitalId={hospitalId}
            currentTenant={currentTenant}
            license={tenantLicense}
            activeUser={activeUserObj}
            cashierName={cashierName}
            doctors={doctors}
            patientGroups={patientGroups}
            onRequireUpgrade={triggerUpgradePrompt}
            onDataChanged={() => loadTenantWorkspace(hospitalId)}
          />
        )}

        {activeSection === 'REPORTS' && (
          <ReportsSuitePanel
            hospitalId={hospitalId}
            currentTenant={currentTenant}
            license={tenantLicense}
            activeUser={activeUserObj}
            tenantUsers={tenantUsers}
            onRequireUpgrade={triggerUpgradePrompt}
          />
        )}

        {activeSection === 'SETTINGS' && settingsForm && (
          <div className="space-y-6">
          {canManageHospitalSettings && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveSettings}
              className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  SaaS Hospital Branding, GSTIN & UPI Merchant Configuration
                </h2>
                <p className="text-xs text-slate-500">
                  Changes apply immediately to receipts and dynamic UPI QR codes for Tenant #{hospitalId}
                </p>
              </div>

              {settingsSavedMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-xl text-xs font-bold">
                  ✓ {settingsSavedMsg}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Display Name
                  </label>
                  <input
                    type="text"
                    value={settingsForm.hospitalDisplayName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, hospitalDisplayName: e.target.value })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specialty Tagline (Receipt Subheader)
                  </label>
                  <input
                    type="text"
                    value={settingsForm.tagline || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital UPI Merchant VPA *
                  </label>
                  <input
                    type="text"
                    value={settingsForm.upiMerchantVpa}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, upiMerchantVpa: e.target.value })
                    }
                    className="w-full px-3.5 py-2 border-2 border-teal-500 rounded-xl text-sm font-mono font-bold text-teal-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    GSTIN Number
                  </label>
                  <input
                    type="text"
                    value={settingsForm.gstNumber || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, gstNumber: e.target.value })}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    KPME / Clinical Reg No.
                  </label>
                  <input
                    type="text"
                    value={settingsForm.clinicalRegNumber || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, clinicalRegNumber: e.target.value })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-indigo-50/70 border border-indigo-200 rounded-xl p-3.5">
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">
                    NHA HFR Facility ID (ABDM Cloud Link)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. IN2910004821"
                    value={settingsForm.hfrFacilityId || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, hfrFacilityId: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-indigo-300 bg-white rounded-xl text-sm font-mono font-bold text-indigo-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">
                    Master Cloud Bridge ID
                  </label>
                  <input
                    type="text"
                    value={settingsForm.abdmBridgeId || 'FINTAL-CLOUD-BRIDGE-01'}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, abdmBridgeId: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-indigo-200 bg-white rounded-xl text-sm font-mono text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-indigo-900 mb-1">
                    Standalone ABDM Desk URL
                  </label>
                  <input
                    type="text"
                    value={settingsForm.abdmDeskUrl || 'http://localhost:5000/abdm'}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, abdmDeskUrl: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-indigo-200 bg-white rounded-xl text-sm font-mono text-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Street Address
                  </label>
                  <input
                    type="text"
                    value={settingsForm.addressLine || ''}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, addressLine: e.target.value })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Receipt & UHID Prefix
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={settingsForm.receiptPrefix}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        receiptPrefix: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-slate-100">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    MIS Report Print Header Title
                  </label>
                  <input
                    type="text"
                    value={settingsForm.reportTitle || ''}
                    onChange={(e) => setSettingsForm({ ...settingsForm, reportTitle: e.target.value })}
                    placeholder="e.g. Sanjeevini Superspeciality Hospital — MIS Report"
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    IPD Check-In Cutoff (Hr)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={settingsForm.checkInHour ?? 12}
                    onChange={(e) => setSettingsForm({ ...settingsForm, checkInHour: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    IPD Check-Out Cutoff (Hr)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={settingsForm.checkOutHour ?? 12}
                    onChange={(e) => setSettingsForm({ ...settingsForm, checkOutHour: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm shadow-md transition"
                >
                  Save Tenant Configuration
                </button>
              </div>
            </form>

            {/* Live UPI QR Preview Card */}
            <div className="lg:col-span-4 bg-slate-900 text-white rounded-2xl p-6 text-center space-y-4">
              <div className="text-xs font-bold uppercase tracking-widest text-teal-300">
                Live Hospital UPI QR Preview
              </div>
              <div className="text-sm font-bold">{settingsForm.hospitalDisplayName}</div>
              <div className="bg-white p-4 rounded-2xl inline-block">
                <QRCodeSVG
                  value={buildUpiIntentUri({
                    vpa: settingsForm.upiMerchantVpa,
                    merchantName: settingsForm.hospitalDisplayName,
                    amount: 250,
                    note: 'Sample Consultation Verification',
                  })}
                  size={170}
                  level="M"
                />
              </div>
              <div className="text-xs font-mono text-emerald-400">
                VPA: {settingsForm.upiMerchantVpa}
              </div>
              <p className="text-xs text-slate-400">
                Every bill dynamically embeds the exact Net Payable amount and Receipt Reference into this QR code at checkout.
              </p>
            </div>
          </div>
          )}

          <RbacUsersPanel
            hospitalId={hospitalId}
            license={tenantLicense}
            activeUser={activeUserObj}
            onOpenPackageModal={() => setUpgradeModalState({ isOpen: true, reason: null, requiredTier: null })}
            onRequireUpgrade={triggerUpgradePrompt}
            onUsersUpdated={() => loadTenantWorkspace(hospitalId)}
            onAuthenticatedUser={(user) => {
              setActiveOperatorUser(user.username);
              setCashierName(user.username);
            }}
          />

          {canManageHospitalSettings && <AbdmCompliancePanel hospitalId={hospitalId} />}
          </div>
        )}
      </main>

      {/* ==================== MODALS ==================== */}
      <ExpressRegistrationModal
        isOpen={isRegModalOpen}
        hospitalId={hospitalId}
        tenant={currentTenant}
        patientGroups={patientGroups}
        editingPatient={editingPatient}
        initialMobileOrName={patientQuery}
        initialRegMode={regModalInitialMode}
        cashierName={activeUserObj?.username || cashierName}
        onClose={() => setIsRegModalOpen(false)}
        onLoadExistingPatient={async (existingPid) => {
          setIsRegModalOpen(false);
          try {
            const p = await fintalApi.getPatientByPid(hospitalId, existingPid);
            handleSelectPatient(p);
          } catch (e) {
            console.error(e);
          }
        }}
        onRegistered={(savedPatient, proceedToBilling) => {
          const wasNewPatient = !editingPatient;
          setIsRegModalOpen(false);
          setSelectedPatient(savedPatient);
          setSelectedGroupId(savedPatient.patientGroupId || 1);
          if (wasNewPatient) {
            setSelectedDoctorId('');
            setEligibility(null);
            setCartItems([]);
            setBillDiscount(0);
            setBillNotes('');
          }
          handlePatientSearch('');
          if (proceedToBilling) {
            setActiveSection('FRONT_DESK');
          }
        }}
      />

      <PatientAbdmDrawer
        isOpen={isAbdmDrawerOpen}
        hospitalId={hospitalId}
        tenant={currentTenant}
        patient={selectedPatient}
        cashierName={activeUserObj?.username || cashierName}
        onClose={() => setIsAbdmDrawerOpen(false)}
        onPatientUpdated={(updated) => {
          setSelectedPatient(updated);
          setPatientResults((prev) =>
            prev.map((x) => (x.hospitalPID === updated.hospitalPID ? updated : x))
          );
        }}
        onOpenRegistrationToLinkAbha={() => {
          setIsAbdmDrawerOpen(false);
          setEditingPatient(selectedPatient);
          setRegModalInitialMode('VERIFY_ABHA');
          setIsRegModalOpen(true);
        }}
      />

      {selectedPatient && (
        <PaymentCheckoutModal
          isOpen={isPaymentModalOpen}
          initialTab={paymentModalTab}
          netPayable={netPayable}
          grossAmount={grossAmount}
          totalDiscount={totalDiscount}
          patient={selectedPatient}
          tenant={currentTenant}
          billingCategoryName={
            billingTab === 1
              ? 'OPD Consultation'
              : billingTab === 3
              ? 'Diagnostic Investigation'
              : 'OPD Procedure'
          }
          submitting={submittingBill}
          onClose={() => setIsPaymentModalOpen(false)}
          onConfirmPayment={handleConfirmPayment}
        />
      )}

      <ReceiptPrintModal
        receipt={activeReceipt}
        onClose={() => {
          setActiveReceipt(null);
          setSelectedDoctorId('');
          setEligibility(null);
          setCartItems([]);
          setBillDiscount(0);
          setBillNotes('');
        }}
        onNewBill={() => {
          setActiveReceipt(null);
          setSelectedDoctorId('');
          setEligibility(null);
          setCartItems([]);
          setBillDiscount(0);
          setBillNotes('');
          setSelectedPatient(null);
          setPatientQuery('');
        }}
      />

      <PackageUpgradeModal
        isOpen={upgradeModalState.isOpen}
        hospitalId={hospitalId}
        hospitalName={currentTenant?.hospitalDisplayName || `Hospital #${hospitalId}`}
        license={tenantLicense}
        blockedReason={upgradeModalState.reason}
        requiredPackage={upgradeModalState.requiredTier}
        onClose={() => setUpgradeModalState({ isOpen: false })}
        onLicenseUpdated={(updated) => {
          setTenantLicense(updated);
          fintalApi.getTenants().then(setTenants).catch(console.error);
          loadTenantWorkspace(hospitalId);
        }}
      />

      <AdminTariffModal
        isOpen={isAdminModalOpen}
        hospitalId={hospitalId}
        currentTenant={currentTenant}
        cashierName={cashierName}
        onClose={() => setIsAdminModalOpen(false)}
        onCatalogUpdated={() => {
          loadTenantWorkspace(hospitalId);
          fintalApi
            .getDepartments(hospitalId, billingTab)
            .then(setDepartments)
            .catch(console.error);
          fintalApi
            .getServices(hospitalId, {
              dcId: billingTab,
              departmentId: selectedDeptId,
              search: serviceSearch,
            })
            .then(setServices)
            .catch(console.error);
        }}
      />
    </div>
  );
}
