export class FintalApiError extends Error {
  status: number;
  code?: string;
  featureOrQuota?: string;
  currentPackage?: string;
  requiredPackage?: string;
  roleName?: string;
  requiredFunctionalityIds?: number[];

  constructor(
    message: string,
    status: number,
    meta?: {
      code?: string;
      featureOrQuota?: string;
      currentPackage?: string;
      requiredPackage?: string;
      roleName?: string;
      requiredFunctionalityIds?: number[];
    }
  ) {
    super(message);
    this.name = 'FintalApiError';
    this.status = status;
    this.code = meta?.code;
    this.featureOrQuota = meta?.featureOrQuota;
    this.currentPackage = meta?.currentPackage;
    this.requiredPackage = meta?.requiredPackage;
    this.roleName = meta?.roleName;
    this.requiredFunctionalityIds = meta?.requiredFunctionalityIds;
  }
}

export interface TenantDto {
  hospitalId: number;
  hospitalCode: string;
  hospitalDisplayName: string;
  tagline?: string;
  addressLine?: string;
  city?: string;
  stateName?: string;
  pinCode?: string;
  phone?: string;
  email?: string;
  gstNumber?: string;
  clinicalRegNumber?: string;
  upiMerchantVpa: string;
  upiMerchantName: string;
  receiptPrefix: string;
  consultationChargesPolicy?: string;
  defaultStateId: number;
  defaultDistrictId: number;
  defaultTalukId?: number | null;
  themePrimaryColor: string;
  reportTitle?: string;
  consultationReceiptTitle?: string;
  opdReceiptTitle?: string;
  investigationReceiptTitle?: string;
  ipdReceiptTitle?: string;
  autoPrintReceipt?: boolean;
  autoPrintCons?: boolean;
  autoPrintOpd?: boolean;
  autoPrintInv?: boolean;
  autoPrintIpd?: boolean;
  finStartDate?: string;
  finEndDate?: string;
  checkInHour?: number;
  checkOutHour?: number;
  enableCheckInCheckOut?: boolean;
  packageCode?: 'STARTER' | 'PREMIUM' | 'SUPER_PREMIUM' | string;
  packageDisplayName?: string;
  hfrFacilityId?: string;
  abdmEnabled?: boolean;
  abdmBridgeId?: string;
  abdmDeskUrl?: string;
}

export interface StateDto { stateId: number; state: string; }
export interface DistrictDto { districtId: number; stateId: number; district: string; }
export interface TalukDto { talukId: number; districtId: number; talukName: string; }

export interface PatientGroupDto {
  hospitalId: number;
  groupId: number;
  groupName: string;
  schemeType: 'SELF' | 'GOVT_SCHEME' | 'TPA_INSURANCE' | 'CORPORATE' | 'PRIVILEGE' | string;
  schemeCode?: string;
  defaultDiscountPercent: number;
  allowsCreditBilling: boolean;
}

export interface RefDoctorDto {
  hospitalId: number;
  doctorId: number;
  doctorName: string;
  clinicOrHospital?: string;
  city?: string;
  mobileNo?: string;
  specialization?: string;
}

export interface PatientDetailDto {
  hospitalId: number;
  hospitalPID: string;
  patientId: string;
  titlePrefix: string;
  firstName: string;
  lastName: string;
  fullName: string;
  dob?: string;
  ageYears: number;
  ageMonths: number;
  ageDays: number;
  ageHours: number;
  sexAtBirth: number;
  sexLabel: string;
  mobileNo?: string;
  alternatePhone?: string;
  email?: string;
  addressLine1?: string;
  city?: string;
  stateId?: number;
  stateName?: string;
  districtId?: number;
  districtName?: string;
  talukId?: number;
  talukName?: string;
  postalCode?: string;
  abhaNumber?: string;
  abhaAddress?: string;
  abhaVerificationStatus?: string;
  abhaLinkedAt?: string | null;
  abdmShareConsentOptIn?: boolean;
  abdmConsentUpdatedAt?: string | null;
  aadhaarLast4?: string;
  bloodGroup?: string;
  occupation?: string;
  patientGroupId: number;
  patientGroupName: string;
  schemeCardNumber?: string;
  isNewbornBabyOf: boolean;
  guardianOrMotherName?: string;
  guardianRelation?: string;
  heightCm?: number;
  weightKg?: number;
  headCircumferenceCm?: number;
  registeredAt: string;
}

export interface RegisterPatientRequest {
  existingHospitalPID?: string;
  titlePrefix: string;
  firstName: string;
  lastName: string;
  dob?: string | null;
  ageYears: number;
  ageMonths: number;
  ageDays: number;
  ageHours: number;
  sexAtBirth: number;
  mobileNo: string;
  alternatePhone?: string;
  email?: string;
  addressLine1?: string;
  city?: string;
  stateId?: number;
  districtId?: number;
  talukId?: number | null;
  postalCode?: string;
  abhaNumber?: string;
  abhaAddress?: string;
  abhaVerificationStatus?: string;
  abhaLinkedAt?: string | null;
  abdmShareConsentOptIn?: boolean;
  aadhaarLast4?: string;
  bloodGroup?: string;
  occupation?: string;
  patientGroupId: number;
  schemeCardNumber?: string;
  isNewbornBabyOf: boolean;
  guardianOrMotherName?: string;
  guardianRelation?: string;
  heightCm?: number | null;
  weightKg?: number | null;
  headCircumferenceCm?: number | null;
  createdBy?: string;
}

export interface DoctorCatalogDto {
  staffId: string;
  staffName: string;
  specialization: string;
  qualification: string;
  sex?: string;
  status?: string;
  consultationFee1: number;
  consultationFee2: number;
  maxConsultations: number;
  validDays: number;
  departmentId: number;
  firstConstDeptId?: number;
  firstConstDeptName?: string;
  firstConstSerId?: number;
  firstConstSerName?: string;
  nextConstDeptId?: number;
  nextConstDeptName?: string;
  nextConstSerId?: number;
  nextConstSerName?: string;
  todayTokenCount: number;
}

export interface ConsultationEligibilityDto {
  hospitalPID: string;
  staffId: string;
  staffName: string;
  isFollowUpEligible: boolean;
  previousVisitsInWindow: number;
  lastVisitDate?: string | null;
  daysSinceLastVisit?: number | null;
  maxValidationDays: number;
  maxConsultations: number;
  firstVisitFee: number;
  followUpFee: number;
  recommendedFee: number;
  recommendedDeptId?: number;
  recommendedServiceId?: number;
  visitTypeLabel: string;
  consultationChargesPolicy?: string;
  nextTokenNumber: number;
}

export interface DepartmentCatalogDto {
  dcId: number;
  dcName: string;
  departmentId: number;
  departmentName: string;
  departmentDescription?: string;
  status?: string;
  serviceCount: number;
}

export interface ServiceCatalogDto {
  dcId: number;
  dcName: string;
  departmentId: number;
  departmentName: string;
  serviceId: number;
  serviceName: string;
  serviceDescription?: string;
  serviceQuantity?: number;
  serviceUnit?: string;
  serviceAmount: number;
  amountEditable: boolean;
  allowConcession: boolean;
  takeAdvance?: boolean;
  status?: string;
}

export interface SaveDepartmentRequest {
  dcId: number;
  departmentId?: number | null;
  departmentName: string;
  departmentDescription?: string;
  status?: string;
}

export interface SaveServiceRequest {
  dcId: number;
  departmentId: number;
  serviceId?: number | null;
  serviceName: string;
  serviceDescription?: string;
  serviceQuantity: number;
  serviceUnit: string;
  serviceAmount: number;
  amountEditable: boolean;
  allowConcession: boolean;
  takeAdvance?: boolean;
  status: string;
  updatedBy?: string;
}

export interface SaveDoctorConsultationRequest {
  staffId?: string;
  staffName: string;
  qualification: string;
  specialization: string;
  sex: string;
  status: string;
  firstVisitFee: number;
  followUpFee: number;
  maxConsultations: number;
  maxValidationDays: number;
  firstConstDeptId?: number | null;
  firstConstSerId?: number | null;
  nextConstDeptId?: number | null;
  nextConstSerId?: number | null;
  autoCreateDedicatedDept: boolean;
  updatedBy?: string;
}

export interface ServiceAuditLogDto {
  logId: number;
  hospitalId: number;
  serviceId: number;
  oldAmount: number;
  newAmount: number;
  updateDate: string;
  updateUser?: string;
  action?: string;
}

export interface BillLineItemDto {
  slNo: number;
  dcId: number;
  departmentId: number;
  departmentName?: string;
  serviceId: number;
  serviceName: string;
  quantity: number;
  unitAmount: number;
  grossAmount?: number;
  discountAmount: number;
  netAmount?: number;
  doctorStaffId?: string;
  notes?: string;
}

export interface PaymentSplitDto {
  paymentId?: number;
  paymentMode: 'CASH' | 'UPI' | 'CARD' | 'CHEQUE' | 'CREDIT' | string;
  amount: number;
  cashTendered?: number | null;
  changeReturned?: number | null;
  upiVpa?: string;
  upiApp?: string;
  upiTransactionRef?: string;
  cardType?: string;
  cardNetwork?: string;
  cardLast4?: string;
  cardAuthCode?: string;
  cardTerminalId?: string;
  chequeOrBankRef?: string;
  paymentStatus?: string;
  notes?: string;
  collectedAt?: string;
}

export interface CreateBillRequest {
  hospitalPID: string;
  billingCategoryId: number;
  doctorStaffId?: string;
  refDoctorId: number;
  patientGroupId: number;
  isCreditBill: boolean;
  description?: string;
  billLevelDiscount: number;
  cashierUserId: string;
  items: BillLineItemDto[];
  payments: PaymentSplitDto[];
}

export interface ReceiptTitleDto {
  hospitalId: number;
  rrId: number;
  registerName?: string;
  headerTitle: string;
  subTitle?: string;
  addressLine?: string;
  city?: string;
  pinCode?: string;
  phone?: string;
  footerText?: string;
  qualification?: string;
  specialisation?: string;
}

export interface ReceiptAccountSplitDto {
  accountId: number;
  accountName: string;
  accountType: string;
  percentage: number;
  amount: number;
}

export interface BillReceiptResponseDto {
  hospitalId: number;
  intRecptNo: number;
  receiptNumber: number;
  receiptRegisterId?: number;
  receiptRegisterName?: string;
  receiptRegisterPrefix?: string;
  opdCaseNo?: string;
  isFollowUpCaseReused?: boolean;
  formattedReceiptNo: string;
  tokenNumber?: number;
  billingDate: string;
  billingTime: string;
  billingCategoryId: number;
  billingCategoryName: string;
  hospitalPID: string;
  patientName: string;
  ageGenderLabel: string;
  mobileNo?: string;
  abhaNumber?: string;
  patientGroupName: string;
  doctorStaffId?: string;
  doctorName?: string;
  doctorQualification?: string;
  refDoctorName?: string;
  grossAmount: number;
  totalDiscount: number;
  advanceAdjusted?: number;
  netPayable: number;
  totalPaid: number;
  balanceDue: number;
  transactionModeSummary: string;
  status: string;
  cancelNote?: string;
  cashierUserId: string;
  tenant?: TenantDto;
  receiptTitle?: ReceiptTitleDto | null;
  accountSplits?: ReceiptAccountSplitDto[];
  items: BillLineItemDto[];
  payments: PaymentSplitDto[];
}

export interface DashboardSummaryDto {
  hospitalId: number;
  todayTotalCollection: number;
  todayCashCollection: number;
  todayUpiCollection: number;
  todayCardCollection: number;
  todayCreditAmount: number;
  todayDiscountAmount: number;
  todayBillsCount: number;
  todayConsultationsCount: number;
  todayInvestigationsCount: number;
  todayOpdProceduresCount: number;
  todayRegistrationsCount: number;
  totalRegisteredPatients: number;
  paymentModeBreakdown: { paymentMode: string; transactionCount: number; totalAmount: number }[];
  categoryBreakdown: { dcId: number; categoryName: string; billCount: number; totalAmount: number }[];
  doctorBreakdown: { staffId: string; doctorName: string; specialization: string; patientCount: number; collectionAmount: number }[];
  recentReceipts: BillReceiptResponseDto[];
}

// ============================================================================
// NEW SAAS PACKAGES, LICENSING & RBAC TYPES
// ============================================================================
export interface SaasPackageDto {
  packageCode: 'STARTER' | 'PREMIUM' | 'SUPER_PREMIUM' | string;
  displayName: string;
  tagline: string;
  monthlyPriceInr: number;
  maxUsers: number;
  maxDeptsPerCategory: number;
  maxBuildings: number;
  maxFloors: number;
  maxWards: number;
  defaultReceiptQuota: number;
  allowCustomPidFormat: boolean;
  allowFollowUpFeeDiff: boolean;
  features: Record<string, boolean>;
  sortOrder: number;
}

export interface QuotaUsageDto {
  activeUsers: number;
  maxUsers: number;
  activeBuildings: number;
  maxBuildings: number;
  activeFloors: number;
  maxFloors: number;
  activeWards: number;
  maxWards: number;
  maxDeptsPerCategory: number;
  activeDeptsByCategory: Record<number, number>;
  receiptsUsed: number;
  maxReceiptsAllowed: number;
  receiptsRemaining: number;
  receiptHealthStatus: 'HEALTHY' | 'LOW' | 'CRITICAL' | 'EXHAUSTED' | string;
}

export interface TenantLicenseDto {
  hospitalId: number;
  packageCode: 'STARTER' | 'PREMIUM' | 'SUPER_PREMIUM' | string;
  packageDisplayName: string;
  packageTagline: string;
  monthlyPriceInr: number;
  licenseStatus: string;
  licenseKey?: string;
  activatedAt: string;
  expiresAt: string;
  allowCustomPidFormat: boolean;
  allowFollowUpFeeDiff: boolean;
  features: Record<string, boolean>;
  quotas: QuotaUsageDto;
}

export interface LicenseAuditDto {
  auditId: number;
  hospitalId: number;
  oldPackageCode?: string;
  newPackageCode: string;
  oldQuota: number;
  newQuota: number;
  licenseKeyUsed?: string;
  notes?: string;
  changedBy: string;
  changedAt: string;
}

export interface FunctionalityDto {
  functionalityId: number;
  functionalityName: string;
  moduleGroup: string;
}

export interface RoleAccessDto {
  hospitalId: number;
  accessCode: number;
  description: string;
  functionalityIds: number[];
  isSystemRole: boolean;
}

export interface UserAccountDto {
  hospitalId: number;
  userId: number;
  username: string;
  fullName: string;
  accessCode: number;
  roleName: string;
  email?: string;
  phone?: string;
  status: string;
  lastLoginAt?: string;
  functionalityIds: number[];
}

// ============================================================================
// IPD LIFECYCLE TYPES
// ============================================================================
export interface BuildingDto {
  buildingId: number;
  buildingName: string;
  buildingDescription?: string;
  buildingAddress?: string;
  status: string;
}

export interface FloorDto {
  floorId: number;
  buildingId: number;
  buildingName?: string;
  floorName: string;
  floorDescription?: string;
  status: string;
}

export interface WardDto {
  wardId: number;
  wardName: string;
  wardDescription?: string;
  wardType: string;
  registrationDepartmentId: number;
  registrationServiceId: number;
  roomRentDeptId: number;
  roomRentServiceId: number;
  status: string;
}

export interface RoomBedDto {
  roomId: number;
  roomNo: string;
  roomName: string;
  roomDescription?: string;
  buildingId: number;
  buildingName?: string;
  floorId: number;
  floorName?: string;
  wardId: number;
  wardName?: string;
  wardType?: string;
  maxBeds: number;
  admittedPatients: number;
  roomRent: number;
  roomStatus: 'e' | 'a' | string;
  status: string;
  currentIpdRegNo?: number | null;
  currentPatientPid?: string | null;
  currentPatientName?: string | null;
  currentDoctorName?: string | null;
  currentDoa?: string | null;
}

export interface FacilityHierarchyDto {
  buildings: BuildingDto[];
  floors: FloorDto[];
  wards: WardDto[];
  rooms: RoomBedDto[];
}

export interface IpdAdmissionDto {
  hospitalId: number;
  ipdRegistrationNo: number;
  ipdPatientNo: number;
  hospitalPID: string;
  patientName: string;
  ageGenderLabel: string;
  mobileNo?: string;
  doa: string;
  toa: string;
  dod?: string | null;
  tod?: string | null;
  roomId: number;
  roomNo: string;
  roomName: string;
  roomRent: number;
  wardId: number;
  wardName: string;
  buildingId: number;
  buildingName: string;
  staffId?: string;
  doctorName?: string;
  referringDocId: number;
  refDoctorName?: string;
  primDiagId?: number | null;
  primDiagText?: string;
  secDiagId?: number | null;
  secDiagText?: string;
  ipdStatus: 'a' | 'd' | string;
  admissionIntRecptNo?: number | null;
  finalIntRecptNo?: number | null;
  dischargeId?: number | null;
  dischargeTypeName?: string;
  dischargeNotes?: string;
  totalAdvancesPaid: number;
  pendingCreditInvestigations: number;
  stayDays: number;
  estimatedRoomRent: number;
  createdBy?: string;
}

export interface IpdAdvanceRowDto {
  intRecptNo: number;
  formattedReceiptNo: string;
  billingDate: string;
  billingTime: string;
  amount: number;
  transactionMode: string;
  notes?: string;
  cashierUserId: string;
  status: string;
}

export interface IpdCreditBillRowDto {
  intRecptNo: number;
  billingDate: string;
  billingTime: string;
  description?: string;
  totalAmount: number;
  status: string;
  recptAddStatus: string;
  convertedIntRecptNo: number;
  items: BillLineItemDto[];
}

export interface RoomRentSegmentDto {
  detailId: number;
  roomId: number;
  roomNo: string;
  roomName: string;
  wardName: string;
  roomRentDeptId: number;
  roomRentServiceId: number;
  fromDate: string;
  fromTime: string;
  toDate: string;
  toTime: string;
  billableDays: number;
  dailyRate: number;
  segmentRent: number;
  segmentStatus: string;
}

export interface IpdDischargePreviewDto {
  admission: IpdAdmissionDto;
  checkInHour: number;
  checkOutHour: number;
  checkInCheckOutEnabled: boolean;
  roomRentSegments: RoomRentSegmentDto[];
  totalRoomRent: number;
  advances: IpdAdvanceRowDto[];
  totalAdvances: number;
  pendingCreditBills: IpdCreditBillRowDto[];
  totalPendingCredit: number;
  pendingPatientBalance: number;
  autoSuggestedItems: BillLineItemDto[];
}

// ============================================================================
// FINANCE, EXPENDITURE, LEDGER, TARIFFS & VITALS TYPES
// ============================================================================
export interface PendingDueBillDto {
  intRecptNo: number;
  formattedReceiptNo: string;
  billingDate: string;
  dcId: number;
  categoryName: string;
  hospitalPID: string;
  patientName: string;
  mobileNo?: string;
  netBillAmount: number;
  paidSoFar: number;
  balanceDue: number;
  payStatus: string;
  transactionMode: string;
}

export interface PatientDueSummaryDto {
  hospitalPID: string;
  pendingBillsCount: number;
  totalDueAmount: number;
}

export interface BankDto {
  bankId: number;
  bankName: string;
  branchName?: string;
  ifscPrefix?: string;
  status: string;
}

export interface ChequeDetailDto {
  serialNo: number;
  nonCashReceiptNo: number;
  intRecptNo: number;
  recptBillDate: string;
  paymentMode: string;
  chequeNumber?: string;
  chequeAmount: number;
  roundOff: number;
  chequeDate?: string;
  payableName?: string;
  narration?: string;
  bankId?: number;
  bankName?: string;
  accountId: number;
  accountName?: string;
  hospitalPID?: string;
  patientName?: string;
  encashStatus: 'p' | 'e' | string;
  encashDate?: string;
  encashEntryUser?: string;
  encashIntRecptNo: number;
}

export interface ExpenditureMastersDto {
  groups: { groupId: number; groupName: string; groupDescription?: string; status: string }[];
  agencies: { agencyId: number; name: string; phone?: string; gstNo?: string; description?: string; status: string }[];
  heads: { serviceId: number; groupId: number; groupName?: string; serviceName: string; serviceDescription?: string; defaultAmount: number; serviceUnit: string; status: string }[];
}

export interface ExpenditureVoucherDto {
  intRecptNo: number;
  voucherNo: string;
  billingDate: string;
  accountId: number;
  accountName: string;
  agencyId: number;
  agencyName: string;
  paymentMode: string;
  chequeOrRefNo?: string;
  totalAmount: number;
  expDetails?: string;
  insertUserId: string;
  items: { groupId: number; expServiceId: number; serviceName: string; quantity: number; unitAmount: number; lineAmount?: number; notes?: string }[];
}

export interface FinancialAccountDto {
  accountId: number;
  accountNumber?: string;
  accountName: string;
  accountType?: string;
  accountDescription?: string;
  status: string;
}

export interface ServiceAccountSplitDto {
  splitId: number;
  dcId: number;
  departmentId: number;
  departmentName?: string;
  serviceId: number;
  serviceName?: string;
  staffId: string;
  staffName?: string;
  accountId: number;
  accountName?: string;
  accountType?: string;
  percentage: number;
}

export interface GeneralLedgerResponseDto {
  totalInflows: number;
  totalOutflows: number;
  netCashBalance: number;
  accountSummaries: { accountId: number; accountName: string; totalCredits: number; totalEncashed: number; totalExpenditures: number; netBalance: number }[];
  entries: { entryDate: string; entryType: string; referenceNo: string; accountId: number; accountName: string; description: string; creditAmount: number; debitAmount: number; runningBalance: number }[];
}

export interface AccountClosureDto {
  closureId: number;
  closedBy: string;
  closureDate: string;
  closureTime: string;
  intRecptNoPrevious: number;
  intRecptNoFinal: number;
  creditIntRecptNoPrevious: number;
  creditIntRecptNoFinal: number;
  encashIntRecptNoPrevious: number;
  encashIntRecptNoFinal: number;
  expIntRecptNoPrevious: number;
  expIntRecptNoFinal: number;
  totalCashInflow: number;
  totalDigitalInflow: number;
  totalEncashedInflow: number;
  totalExpenditure: number;
  netClosingBalance: number;
  notes?: string;
}

export interface AccountClosureOverviewDto {
  lastClosedReceiptNo: number;
  currentMaxReceiptNo: number;
  unclosedReceiptCount: number;
  unclosedCashInflow: number;
  unclosedDigitalInflow: number;
  unclosedEncashedInflow: number;
  unclosedExpenditure: number;
  unclosedNetBalance: number;
  history: AccountClosureDto[];
}

export interface PatientSubGroupDto {
  subGroupId: number;
  groupId: number;
  groupName?: string;
  subGroupName: string;
  description?: string;
  status: string;
}

export interface GroupTariffDto {
  dcId: number;
  departmentId: number;
  departmentName?: string;
  serviceId: number;
  serviceName?: string;
  baseServiceAmount: number;
  patientGroupId: number;
  patientGroupName?: string;
  patientSubGroupId: number;
  patientSubGroupName?: string;
  serviceAmount: number;
}

export interface InsuranceGroupDto {
  insuranceGrpId: number;
  insuranceGrpName: string;
  tpaCode?: string;
  description?: string;
  status: string;
}

export interface InsuranceSubGroupDto {
  insuranceSubGrpId: number;
  insuranceGrpId: number;
  insuranceGrpName?: string;
  insuranceSubGrpName: string;
  description?: string;
  packageAmount: number;
  status: string;
  serviceCount: number;
}

export interface InsuranceBundledServiceDto {
  insuranceGrpId: number;
  insuranceSubGrpId: number;
  dcId: number;
  departmentId: number;
  departmentName?: string;
  serviceId: number;
  serviceName: string;
  catalogAmount: number;
  insuranceServiceAmount: number;
  status: string;
}

export interface BirthRegisterDto {
  slNo: number;
  motherHospitalPID?: string;
  motherName: string;
  fatherName?: string;
  babyName?: string;
  birthDate: string;
  birthTime: string;
  babySex: string;
  babyWeightKg: number;
  deliveryType: string;
  doctorName?: string;
  address?: string;
  mobileNo?: string;
  createdBy?: string;
}

export interface DeathRegisterDto {
  slNo: number;
  hospitalPID?: string;
  ipdRegistrationNo?: number | null;
  patientName: string;
  deathDate: string;
  deathTime: string;
  sex: string;
  ageYears: number;
  ageMonths: number;
  ageDays: number;
  ageHours: number;
  stayHours: number;
  causeOfDeath: string;
  certifyingDoctor?: string;
  address?: string;
  createdBy?: string;
}

export interface DiagnosisDto {
  diagnosisId: number;
  diagnosisCode?: string;
  diagnosisName: string;
  category?: string;
  status: string;
}

export interface DischargeTypeDto {
  dischargeId: number;
  dischargeType: string;
  status: string;
}

// ============================================================================
// REPORTS TYPES
// ============================================================================
export interface DailySummaryReportDto {
  fromDate: string;
  toDate: string;
  totalBills: number;
  totalGross: number;
  totalDiscount: number;
  totalNet: number;
  totalCash: number;
  totalUpi: number;
  totalCard: number;
  totalCreditOther: number;
  dailyRows: {
    billingDate: string;
    billCount: number;
    grossAmount: number;
    discountAmount: number;
    netAmount: number;
    cashAmount: number;
    upiAmount: number;
    cardAmount: number;
    creditOrOtherAmount: number;
  }[];
  categoryTotals: { dcId: number; categoryName: string; billCount: number; totalAmount: number }[];
}

export interface OperatorCollectionReportDto {
  fromDate: string;
  toDate: string;
  operatorSummaries: {
    cashierUserId: string;
    activeBillCount: number;
    cancelledBillCount: number;
    cashCollected: number;
    upiCollected: number;
    cardCollected: number;
    otherCollected: number;
    cancelledAmount: number;
    netCollection: number;
  }[];
  detailedReceipts: BillReceiptResponseDto[];
}

export interface ServiceWiseReportRowDto {
  dcId: number;
  categoryName: string;
  departmentId: number;
  departmentName: string;
  serviceId: number;
  serviceName: string;
  billCount: number;
  totalQuantity: number;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
}

export interface ConcessionReportRowDto {
  intRecptNo: number;
  formattedReceiptNo: string;
  billingDate: string;
  categoryName: string;
  hospitalPID: string;
  patientName: string;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  reducedPercentage: number;
  cashierUserId: string;
  notes?: string;
}

export interface IpdAnalyticsReportDto {
  totalBeds: number;
  occupiedBeds: number;
  vacantBeds: number;
  overallOccupancyPercent: number;
  totalActiveAdvances: number;
  wardOccupancy: {
    wardId: number;
    wardName: string;
    wardType: string;
    totalBeds: number;
    occupiedBeds: number;
    vacantBeds: number;
    occupancyPercent: number;
    dailyRevenuePotential: number;
  }[];
  currentlyAdmitted: IpdAdmissionDto[];
  recentAdvances: IpdAdvanceRowDto[];
}

export interface DoctorReferenceReportDto {
  hospitalDoctors: {
    doctorKey: string;
    doctorName: string;
    clinicOrSpecialization: string;
    mobileNo?: string;
    patientCount: number;
    consultationCount: number;
    investigationCount: number;
    opdIpdCount: number;
    totalCollection: number;
  }[];
  referringDoctors: {
    doctorKey: string;
    doctorName: string;
    clinicOrSpecialization: string;
    mobileNo?: string;
    patientCount: number;
    consultationCount: number;
    investigationCount: number;
    opdIpdCount: number;
    totalCollection: number;
  }[];
}

export interface CensusReportDto {
  fromDate: string;
  toDate: string;
  byCategoryDepartment: {
    groupLabel: string;
    subLabel: string;
    totalVisits: number;
    maleCount: number;
    femaleCount: number;
    paediatricCount: number;
    totalRevenue: number;
  }[];
  byDoctor: {
    groupLabel: string;
    subLabel: string;
    totalVisits: number;
    maleCount: number;
    femaleCount: number;
    paediatricCount: number;
    totalRevenue: number;
  }[];
}

export interface AuditSpyReportDto {
  patientEdits: {
    auditId: number;
    hospitalPID: string;
    fieldChanged: string;
    oldValue?: string;
    newValue?: string;
    updatedBy: string;
    updatedAt: string;
  }[];
  serviceEdits: ServiceAuditLogDto[];
  licenseChanges: LicenseAuditDto[];
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

let currentOperatorUser = '';

export function setActiveOperatorUser(username: string) {
  currentOperatorUser = username || '';
}

async function apiFetch<T>(path: string, hospitalId: number, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Hospital-Id': hospitalId.toString(),
      ...(currentOperatorUser ? { 'X-Operator-User': currentOperatorUser } : {}),
      ...(options?.headers || {}),
    },
  });

  if (!res.ok) {
    const raw = await res.text().catch(() => '');
    try {
      const parsed = JSON.parse(raw);
      throw new FintalApiError(parsed.message || `API Error ${res.status}`, res.status, {
        code: parsed.code,
        featureOrQuota: parsed.featureOrQuota,
        currentPackage: parsed.currentPackage,
        requiredPackage: parsed.requiredPackage,
        roleName: parsed.roleName,
        requiredFunctionalityIds: parsed.requiredFunctionalityIds,
      });
    } catch (e) {
      if (e instanceof FintalApiError) throw e;
      throw new FintalApiError(raw || `API Error ${res.status}`, res.status);
    }
  }
  return res.json();
}

export const fintalApi = {
  // Tenants & Geo Lookups
  getTenants: () => apiFetch<TenantDto[]>('/tenants', 1),
  getCurrentTenant: (hospitalId: number) => apiFetch<TenantDto>('/tenants/current', hospitalId),
  updateCurrentTenant: (hospitalId: number, data: TenantDto) =>
    apiFetch<TenantDto>('/tenants/current', hospitalId, { method: 'PUT', body: JSON.stringify(data) }),
  getStates: () => apiFetch<StateDto[]>('/tenants/geo/states', 1),
  getDistricts: (stateId: number) => apiFetch<DistrictDto[]>(`/tenants/geo/districts/${stateId}`, 1),
  getTaluks: (districtId: number) => apiFetch<TalukDto[]>(`/tenants/geo/taluks/${districtId}`, 1),
  getPatientGroups: (hospitalId: number) => apiFetch<PatientGroupDto[]>('/tenants/patient-groups', hospitalId),
  getRefDoctors: (hospitalId: number) => apiFetch<RefDoctorDto[]>('/tenants/ref-doctors', hospitalId),
  createRefDoctor: (hospitalId: number, doc: Partial<RefDoctorDto>) =>
    apiFetch<RefDoctorDto>('/tenants/ref-doctors', hospitalId, { method: 'POST', body: JSON.stringify(doc) }),
  getDoctors: (hospitalId: number, includeInactive = false) =>
    apiFetch<DoctorCatalogDto[]>(`/tenants/doctors${includeInactive ? '?includeInactive=true' : ''}`, hospitalId),
  saveDoctorConsultation: (hospitalId: number, req: SaveDoctorConsultationRequest) =>
    apiFetch<DoctorCatalogDto>('/tenants/doctors', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getDepartments: (hospitalId: number, dcId?: number, includeAll = false) => {
    const q = new URLSearchParams();
    if (dcId) q.set('dcId', dcId.toString());
    if (includeAll) q.set('includeAll', 'true');
    const qs = q.toString();
    return apiFetch<DepartmentCatalogDto[]>(`/tenants/departments${qs ? `?${qs}` : ''}`, hospitalId);
  },
  saveDepartment: (hospitalId: number, req: SaveDepartmentRequest) =>
    apiFetch<DepartmentCatalogDto>('/tenants/departments', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getServices: (
    hospitalId: number,
    params?: { dcId?: number; departmentId?: number; search?: string; includeInactive?: boolean }
  ) => {
    const q = new URLSearchParams();
    if (params?.dcId) q.set('dcId', params.dcId.toString());
    if (params?.departmentId) q.set('departmentId', params.departmentId.toString());
    if (params?.search) q.set('search', params.search);
    if (params?.includeInactive) q.set('includeInactive', 'true');
    const qs = q.toString();
    return apiFetch<ServiceCatalogDto[]>(`/tenants/services${qs ? `?${qs}` : ''}`, hospitalId);
  },
  saveService: (hospitalId: number, req: SaveServiceRequest) =>
    apiFetch<ServiceCatalogDto>('/tenants/services', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getServiceAuditLogs: (hospitalId: number, limit = 50) =>
    apiFetch<ServiceAuditLogDto[]>(`/tenants/services/audit-logs?limit=${limit}`, hospitalId),

  // Patient Registration & Search
  searchPatients: (hospitalId: number, q?: string, limit = 25) =>
    apiFetch<PatientDetailDto[]>(`/patients/search?q=${encodeURIComponent(q || '')}&limit=${limit}`, hospitalId),
  getPatientByPid: (hospitalId: number, hospitalPid: string) =>
    apiFetch<PatientDetailDto>(`/patients/${encodeURIComponent(hospitalPid)}`, hospitalId),
  registerOrUpdatePatient: (hospitalId: number, req: RegisterPatientRequest) =>
    apiFetch<PatientDetailDto>('/patients/register', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  updatePatientAbdmConsent: (hospitalId: number, hospitalPid: string, abdmShareConsentOptIn: boolean, updatedBy?: string) =>
    apiFetch<PatientDetailDto>(`/patients/${encodeURIComponent(hospitalPid)}/abdm-consent`, hospitalId, {
      method: 'PUT',
      body: JSON.stringify({ abdmShareConsentOptIn, updatedBy }),
    }),

  // Billing & Receipts
  checkConsultationEligibility: (hospitalId: number, hospitalPid: string, staffId: string) =>
    apiFetch<ConsultationEligibilityDto>(
      `/billing/consultation-eligibility?hospitalPid=${encodeURIComponent(hospitalPid)}&staffId=${encodeURIComponent(staffId)}`,
      hospitalId
    ),
  createBill: (hospitalId: number, req: CreateBillRequest) =>
    apiFetch<BillReceiptResponseDto>('/billing/create', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getReceipt: (hospitalId: number, intRecptNo: number) =>
    apiFetch<BillReceiptResponseDto>(`/billing/receipt/${intRecptNo}`, hospitalId),
  getBillsList: (
    hospitalId: number,
    params?: { fromDate?: string; toDate?: string; dcId?: number; paymentMode?: string; search?: string; limit?: number }
  ) => {
    const q = new URLSearchParams();
    if (params?.fromDate) q.set('fromDate', params.fromDate);
    if (params?.toDate) q.set('toDate', params.toDate);
    if (params?.dcId) q.set('dcId', params.dcId.toString());
    if (params?.paymentMode) q.set('paymentMode', params.paymentMode);
    if (params?.search) q.set('search', params.search);
    if (params?.limit) q.set('limit', params.limit.toString());
    const qs = q.toString();
    return apiFetch<BillReceiptResponseDto[]>(`/billing/list${qs ? `?${qs}` : ''}`, hospitalId);
  },
  cancelBill: (hospitalId: number, intRecptNo: number, cancelNote: string, canceledBy: string) =>
    apiFetch<{ success: boolean }>(`/billing/cancel/${intRecptNo}`, hospitalId, {
      method: 'POST',
      body: JSON.stringify({ cancelNote, canceledBy }),
    }),
  getDashboard: (hospitalId: number, date?: string) =>
    apiFetch<DashboardSummaryDto>(`/billing/dashboard${date ? `?date=${date}` : ''}`, hospitalId),

  // SaaS Packages, Licensing & RBAC
  getPackages: () => apiFetch<SaasPackageDto[]>('/saas/packages', 1),
  getTenantLicense: (hospitalId: number) => apiFetch<TenantLicenseDto>('/saas/license', hospitalId),
  updateTenantPackage: (
    hospitalId: number,
    req: { packageCode: string; additionalReceiptPack?: number | null; licenseKey?: string; notes?: string; changedBy?: string }
  ) => apiFetch<TenantLicenseDto>('/saas/license/package', hospitalId, { method: 'PUT', body: JSON.stringify(req) }),
  getLicenseAudit: (hospitalId: number) => apiFetch<LicenseAuditDto[]>('/saas/license/audit', hospitalId),
  getFunctionalities: (hospitalId: number) => apiFetch<FunctionalityDto[]>('/rbac/functionalities', hospitalId),
  getRoles: (hospitalId: number) => apiFetch<RoleAccessDto[]>('/rbac/roles', hospitalId),
  saveRole: (hospitalId: number, req: { accessCode?: number | null; description: string; functionalityIds: number[] }) =>
    apiFetch<RoleAccessDto>('/rbac/roles', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getUsers: (hospitalId: number) => apiFetch<UserAccountDto[]>('/rbac/users', hospitalId),
  saveUser: (
    hospitalId: number,
    req: { userId?: number | null; username: string; fullName: string; password?: string; accessCode: number; email?: string; phone?: string; status: string }
  ) => apiFetch<UserAccountDto>('/rbac/users', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  changePassword: (hospitalId: number, req: { username: string; currentPassword: string; newPassword: string }) =>
    apiFetch<{ success: boolean; message: string }>('/rbac/change-password', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  login: (hospitalId: number, username: string, password: string) =>
    apiFetch<{ success: boolean; message: string; user?: UserAccountDto; license?: TenantLicenseDto }>('/rbac/login', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  // IPD Lifecycle
  getFacility: (hospitalId: number) => apiFetch<FacilityHierarchyDto>('/ipd/facility', hospitalId),
  saveBuilding: (hospitalId: number, req: Partial<BuildingDto>) =>
    apiFetch<BuildingDto>('/ipd/buildings', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  saveFloor: (hospitalId: number, req: Partial<FloorDto>) =>
    apiFetch<FloorDto>('/ipd/floors', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  saveWard: (hospitalId: number, req: Partial<WardDto>) =>
    apiFetch<WardDto>('/ipd/wards', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  saveRoom: (hospitalId: number, req: Partial<RoomBedDto>) =>
    apiFetch<RoomBedDto>('/ipd/rooms', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getAdmissions: (hospitalId: number, status = 'a', search = '') =>
    apiFetch<IpdAdmissionDto[]>(`/ipd/admissions?status=${status}&search=${encodeURIComponent(search)}`, hospitalId),
  admitPatient: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<{ admission: IpdAdmissionDto; admissionReceipt?: BillReceiptResponseDto; advanceReceipt?: BillReceiptResponseDto }>(
      '/ipd/admit',
      hospitalId,
      { method: 'POST', body: JSON.stringify(req) }
    ),
  transferWard: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<IpdAdmissionDto>('/ipd/transfer', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  collectIpdAdvance: (hospitalId: number, req: { ipdRegistrationNo: number; amount: number; notes?: string; cashierUserId: string; payments: PaymentSplitDto[] }) =>
    apiFetch<BillReceiptResponseDto>('/ipd/advance', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getIpdAdvances: (hospitalId: number, ipdRegNo: number) =>
    apiFetch<IpdAdvanceRowDto[]>(`/ipd/admissions/${ipdRegNo}/advances`, hospitalId),
  createIpdCreditInvestigation: (hospitalId: number, req: { ipdRegistrationNo: number; description?: string; cashierUserId: string; items: BillLineItemDto[] }) =>
    apiFetch<IpdCreditBillRowDto>('/ipd/credit-investigation', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getIpdCreditInvestigations: (hospitalId: number, ipdRegNo: number) =>
    apiFetch<IpdCreditBillRowDto[]>(`/ipd/admissions/${ipdRegNo}/credit-investigations`, hospitalId),
  getDischargePreview: (hospitalId: number, ipdRegNo: number, proposedDod?: string) =>
    apiFetch<IpdDischargePreviewDto>(
      `/ipd/admissions/${ipdRegNo}/discharge-preview${proposedDod ? `?proposedDod=${proposedDod}` : ''}`,
      hospitalId
    ),
  finalizeDischarge: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<{ admission: IpdAdmissionDto; finalReceipt: BillReceiptResponseDto; totalAdvancesOffset: number; refundDueToPatient: number; convertedCreditBillsCount: number }>(
      '/ipd/discharge',
      hospitalId,
      { method: 'POST', body: JSON.stringify(req) }
    ),

  // Finance: Dues, Cheques, Banks, Expenditure, Accounts, Ledger, Closures
  getPendingDues: (hospitalId: number, hospitalPid?: string, search?: string) => {
    const q = new URLSearchParams();
    if (hospitalPid) q.set('hospitalPid', hospitalPid);
    if (search) q.set('search', search);
    const qs = q.toString();
    return apiFetch<PendingDueBillDto[]>(`/finance/dues${qs ? `?${qs}` : ''}`, hospitalId);
  },
  getPatientDueSummary: (hospitalId: number, hospitalPid: string) =>
    apiFetch<PatientDueSummaryDto>(`/finance/patient-due-summary/${encodeURIComponent(hospitalPid)}`, hospitalId),
  collectDues: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<{ nonCashReceiptNo: number; totalCollected: number; allocations: { intRecptNo: number; allocatedAmount: number; remainingDue: number; newPayStatus: string }[] }>(
      '/finance/dues/collect',
      hospitalId,
      { method: 'POST', body: JSON.stringify(req) }
    ),
  getBanks: (hospitalId: number) => apiFetch<BankDto[]>('/finance/banks', hospitalId),
  saveBank: (hospitalId: number, req: Partial<BankDto>) =>
    apiFetch<BankDto>('/finance/banks', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getCheques: (hospitalId: number, status = 'p', search = '') =>
    apiFetch<ChequeDetailDto[]>(`/finance/cheques?status=${status}&search=${encodeURIComponent(search)}`, hospitalId),
  encashCheques: (hospitalId: number, serialNos: number[], encashDate: string, encashedBy: string) =>
    apiFetch<{ encashedCount: number }>('/finance/cheques/encash', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ serialNos, encashDate, encashedBy }),
    }),
  getExpenditureMasters: (hospitalId: number) => apiFetch<ExpenditureMastersDto>('/finance/expenditure/masters', hospitalId),
  saveExpenditureGroup: (hospitalId: number, req: { groupId?: number; groupName: string; groupDescription?: string }) =>
    apiFetch('/finance/expenditure/groups', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  saveExpenditureAgency: (hospitalId: number, req: { agencyId?: number; name: string; phone?: string; gstNo?: string; description?: string }) =>
    apiFetch('/finance/expenditure/agencies', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  saveExpenditureHead: (hospitalId: number, req: { serviceId?: number; groupId: number; serviceName: string; defaultAmount: number; serviceUnit: string }) =>
    apiFetch('/finance/expenditure/heads', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getExpenditureVouchers: (hospitalId: number, fromDate?: string, toDate?: string, accountId?: number) => {
    const q = new URLSearchParams();
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    if (accountId) q.set('accountId', accountId.toString());
    const qs = q.toString();
    return apiFetch<ExpenditureVoucherDto[]>(`/finance/expenditure/vouchers${qs ? `?${qs}` : ''}`, hospitalId);
  },
  createExpenditureVoucher: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<ExpenditureVoucherDto>('/finance/expenditure/vouchers', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getAccounts: (hospitalId: number) => apiFetch<FinancialAccountDto[]>('/finance/accounts', hospitalId),
  saveAccount: (hospitalId: number, req: Partial<FinancialAccountDto>) =>
    apiFetch<FinancialAccountDto>('/finance/accounts', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getAccountSplits: (hospitalId: number, dcId?: number) =>
    apiFetch<ServiceAccountSplitDto[]>(`/finance/accounts/splits${dcId ? `?dcId=${dcId}` : ''}`, hospitalId),
  saveAccountSplits: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<{ success: boolean }>('/finance/accounts/splits', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getGeneralLedger: (hospitalId: number, accountId?: number, fromDate?: string, toDate?: string) => {
    const q = new URLSearchParams();
    if (accountId) q.set('accountId', accountId.toString());
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    const qs = q.toString();
    return apiFetch<GeneralLedgerResponseDto>(`/finance/accounts/ledger${qs ? `?${qs}` : ''}`, hospitalId);
  },
  getAccountClosures: (hospitalId: number) => apiFetch<AccountClosureOverviewDto>('/finance/accounts/closures', hospitalId),
  executeAccountClosure: (hospitalId: number, closedBy: string, notes: string) =>
    apiFetch<AccountClosureDto>('/finance/accounts/close', hospitalId, { method: 'POST', body: JSON.stringify({ closedBy, notes }) }),

  // Masters: Groups, SubGroups, Group Tariffs, Insurance/TPA, Vitals, Diagnoses, Discharge Types
  savePatientGroup: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<PatientGroupDto>('/masters/patient-groups', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getPatientSubGroups: (hospitalId: number, groupId?: number) =>
    apiFetch<PatientSubGroupDto[]>(`/masters/patient-subgroups${groupId ? `?groupId=${groupId}` : ''}`, hospitalId),
  savePatientSubGroup: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<PatientSubGroupDto>('/masters/patient-subgroups', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getGroupTariffs: (hospitalId: number, groupId?: number, dcId?: number) => {
    const q = new URLSearchParams();
    if (groupId) q.set('groupId', groupId.toString());
    if (dcId) q.set('dcId', dcId.toString());
    const qs = q.toString();
    return apiFetch<GroupTariffDto[]>(`/masters/group-tariffs${qs ? `?${qs}` : ''}`, hospitalId);
  },
  saveGroupTariff: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<{ affected: number }>('/masters/group-tariffs', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  resolveTariff: (hospitalId: number, dcId: number, deptId: number, serviceId: number, groupId: number, subGroupId = 0) =>
    apiFetch<{ amount: number }>(
      `/masters/resolve-tariff?dcId=${dcId}&deptId=${deptId}&serviceId=${serviceId}&groupId=${groupId}&subGroupId=${subGroupId}`,
      hospitalId
    ),
  getInsuranceGroups: (hospitalId: number) => apiFetch<InsuranceGroupDto[]>('/masters/insurance/groups', hospitalId),
  saveInsuranceGroup: (hospitalId: number, req: Partial<InsuranceGroupDto>) =>
    apiFetch<InsuranceGroupDto>('/masters/insurance/groups', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getInsuranceSubGroups: (hospitalId: number, insGroupId?: number) =>
    apiFetch<InsuranceSubGroupDto[]>(`/masters/insurance/subgroups${insGroupId ? `?insGroupId=${insGroupId}` : ''}`, hospitalId),
  saveInsuranceSubGroup: (hospitalId: number, req: Partial<InsuranceSubGroupDto>) =>
    apiFetch<InsuranceSubGroupDto>('/masters/insurance/subgroups', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getInsuranceServices: (hospitalId: number, insGroupId: number, insSubGroupId: number) =>
    apiFetch<InsuranceBundledServiceDto[]>(`/masters/insurance/services?insGroupId=${insGroupId}&insSubGroupId=${insSubGroupId}`, hospitalId),
  saveInsuranceService: (hospitalId: number, req: Record<string, unknown>) =>
    apiFetch<InsuranceBundledServiceDto[]>('/masters/insurance/services', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getBirths: (hospitalId: number, search = '') =>
    apiFetch<BirthRegisterDto[]>(`/vitals/births?search=${encodeURIComponent(search)}`, hospitalId),
  saveBirth: (hospitalId: number, req: Partial<BirthRegisterDto>) =>
    apiFetch<BirthRegisterDto>('/vitals/births', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getDeaths: (hospitalId: number, search = '') =>
    apiFetch<DeathRegisterDto[]>(`/vitals/deaths?search=${encodeURIComponent(search)}`, hospitalId),
  saveDeath: (hospitalId: number, req: Partial<DeathRegisterDto>) =>
    apiFetch<DeathRegisterDto>('/vitals/deaths', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getDiagnoses: (hospitalId: number) => apiFetch<DiagnosisDto[]>('/masters/diagnoses', hospitalId),
  saveDiagnosis: (hospitalId: number, req: Partial<DiagnosisDto>) =>
    apiFetch<DiagnosisDto>('/masters/diagnoses', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getDischargeTypes: (hospitalId: number) => apiFetch<DischargeTypeDto[]>('/masters/discharge-types', hospitalId),
  saveDischargeType: (hospitalId: number, req: Partial<DischargeTypeDto>) =>
    apiFetch<DischargeTypeDto>('/masters/discharge-types', hospitalId, { method: 'POST', body: JSON.stringify(req) }),

  // Comprehensive MIS Reports
  getDailySummaryReport: (hospitalId: number, fromDate?: string, toDate?: string) => {
    const q = new URLSearchParams();
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    return apiFetch<DailySummaryReportDto>(`/reports/daily-summary?${q.toString()}`, hospitalId);
  },
  getOperatorCollectionReport: (hospitalId: number, fromDate?: string, toDate?: string, cashier?: string) => {
    const q = new URLSearchParams();
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    if (cashier) q.set('cashier', cashier);
    return apiFetch<OperatorCollectionReportDto>(`/reports/operator-collection?${q.toString()}`, hospitalId);
  },
  getServiceWiseReport: (hospitalId: number, fromDate?: string, toDate?: string, dcId?: number) => {
    const q = new URLSearchParams();
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    if (dcId) q.set('dcId', dcId.toString());
    return apiFetch<ServiceWiseReportRowDto[]>(`/reports/service-wise?${q.toString()}`, hospitalId);
  },
  getConcessionReport: (hospitalId: number, fromDate?: string, toDate?: string) => {
    const q = new URLSearchParams();
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    return apiFetch<ConcessionReportRowDto[]>(`/reports/concessions?${q.toString()}`, hospitalId);
  },
  getIpdAnalyticsReport: (hospitalId: number) => apiFetch<IpdAnalyticsReportDto>('/reports/ipd-analytics', hospitalId),
  getDoctorReferenceReport: (hospitalId: number, fromDate?: string, toDate?: string) => {
    const q = new URLSearchParams();
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    return apiFetch<DoctorReferenceReportDto>(`/reports/doctor-reference?${q.toString()}`, hospitalId);
  },
  getCensusReport: (hospitalId: number, fromDate?: string, toDate?: string) => {
    const q = new URLSearchParams();
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    return apiFetch<CensusReportDto>(`/reports/census?${q.toString()}`, hospitalId);
  },
  getAuditSpyReport: (hospitalId: number) => apiFetch<AuditSpyReportDto>('/reports/audit-spy', hospitalId),
  getSchemeSummaryReport: (hospitalId: number, fromDate?: string, toDate?: string) => {
    const q = new URLSearchParams();
    if (fromDate) q.set('fromDate', fromDate);
    if (toDate) q.set('toDate', toDate);
    return apiFetch<SchemeBillingSummaryDto[]>(`/abdm-hooks/scheme-summary?${q.toString()}`, hospitalId);
  },

  // Registries, OPD Registers, Hospital vs. Doctor Account Splits & Minor Masters
  getReceiptRegisters: (hospitalId: number) =>
    apiFetch<ReceiptRegisterDto[]>('/registries/receipt-registers', hospitalId),
  saveReceiptRegister: (hospitalId: number, req: Partial<ReceiptRegisterDto>) =>
    apiFetch<ReceiptRegisterDto>('/registries/receipt-registers', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getRegisterDepartments: (hospitalId: number, rrId?: number) =>
    apiFetch<RegisterDepartmentMapDto[]>(`/registries/register-departments${rrId ? `?rrId=${rrId}` : ''}`, hospitalId),
  saveRegisterDepartment: (hospitalId: number, req: { dcId: number; departmentId: number; staffId?: string; rrId: number }) =>
    apiFetch<RegisterDepartmentMapDto>('/registries/register-departments', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  deleteRegisterDepartment: (hospitalId: number, dcId: number, departmentId: number, staffId = '%') =>
    apiFetch<{ deleted: boolean }>(
      `/registries/register-departments?dcId=${dcId}&departmentId=${departmentId}&staffId=${encodeURIComponent(staffId)}`,
      hospitalId,
      { method: 'DELETE' }
    ),
  getReceiptTitles: (hospitalId: number) =>
    apiFetch<ReceiptTitleDto[]>('/registries/receipt-titles', hospitalId),
  saveReceiptTitle: (hospitalId: number, req: Partial<ReceiptTitleDto>) =>
    apiFetch<ReceiptTitleDto>('/registries/receipt-titles', hospitalId, { method: 'POST', body: JSON.stringify(req) }),

  getOpdRegisters: (hospitalId: number) =>
    apiFetch<OpdRegisterDto[]>('/registries/opd-registers', hospitalId),
  saveOpdRegister: (hospitalId: number, req: Partial<OpdRegisterDto>) =>
    apiFetch<OpdRegisterDto>('/registries/opd-registers', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getOpdRegisterDepartments: (hospitalId: number) =>
    apiFetch<OpdRegisterDeptMapDto[]>('/registries/opd-register-departments', hospitalId),
  saveOpdRegisterDepartment: (hospitalId: number, req: { dcId?: number; departmentId: number; prId: number }) =>
    apiFetch<OpdRegisterDeptMapDto>('/registries/opd-register-departments', hospitalId, { method: 'POST', body: JSON.stringify(req) }),

  getAccountDepartments: (hospitalId: number) =>
    apiFetch<AccountDepartmentMapDto[]>('/accounts-share/account-departments', hospitalId),
  saveAccountDepartment: (hospitalId: number, req: { dcId: number; departmentId: number; accountId: number }) =>
    apiFetch<AccountDepartmentMapDto>('/accounts-share/account-departments', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getStaffDefaultSplits: (hospitalId: number) =>
    apiFetch<StaffDefaultSplitDto[]>('/accounts-share/staff-default-splits', hospitalId),
  saveStaffDefaultSplit: (hospitalId: number, req: {
    staffId: string;
    hospitalAccountId: number;
    doctorAccountId: number;
    hospitalPercentage: number;
    doctorPercentage: number;
    autoCreateDoctorAccountIfMissing?: boolean;
    updatedBy?: string;
  }) =>
    apiFetch<StaffDefaultSplitDto>('/accounts-share/staff-default-splits', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getAccountWiseReportHeaders: (hospitalId: number) =>
    apiFetch<AccountWiseReportHeaderDto[]>('/accounts-share/report-headers', hospitalId),
  saveAccountWiseReportHeader: (hospitalId: number, req: Partial<AccountWiseReportHeaderDto>) =>
    apiFetch<AccountWiseReportHeaderDto>('/accounts-share/report-headers', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getAccountShareReport: (
    hospitalId: number,
    params?: { fromDate?: string; toDate?: string; accountId?: number; staffId?: string; dcId?: number }
  ) => {
    const q = new URLSearchParams();
    if (params?.fromDate) q.set('fromDate', params.fromDate);
    if (params?.toDate) q.set('toDate', params.toDate);
    if (params?.accountId) q.set('accountId', params.accountId.toString());
    if (params?.staffId) q.set('staffId', params.staffId);
    if (params?.dcId) q.set('dcId', params.dcId.toString());
    const qs = q.toString();
    return apiFetch<AccountShareReportDto>(`/accounts-share/report${qs ? `?${qs}` : ''}`, hospitalId);
  },

  getCancellableReceiptPolicies: (hospitalId: number) =>
    apiFetch<CancellableReceiptPolicyDto[]>('/minor-masters/cancellable-receipts', hospitalId),
  saveCancellableReceiptPolicy: (hospitalId: number, req: { dcId: number; isCancellable: boolean; updatedBy?: string }) =>
    apiFetch<CancellableReceiptPolicyDto>('/minor-masters/cancellable-receipts', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  saveFinancialYearSettings: (hospitalId: number, req: {
    finStartDate: string;
    finEndDate: string;
    autoPrintCons: boolean;
    autoPrintOpd: boolean;
    autoPrintInv: boolean;
    autoPrintIpd: boolean;
  }) =>
    apiFetch<TenantDto>('/minor-masters/financial-year', hospitalId, { method: 'PUT', body: JSON.stringify(req) }),
  resetIpdPatientNo: (hospitalId: number, req: { buildingId?: number | null; confirmationText: string; resetBy?: string }) =>
    apiFetch<{ buildingsResetCount: number; preservedGlobalIpdRegNo: number; message: string }>(
      '/minor-masters/reset-ipd-patient-no',
      hospitalId,
      { method: 'POST', body: JSON.stringify(req) }
    ),
  getJobCategories: (hospitalId: number) =>
    apiFetch<JobCategoryDto[]>('/minor-masters/job-categories', hospitalId),
  saveJobCategory: (hospitalId: number, req: Partial<JobCategoryDto>) =>
    apiFetch<JobCategoryDto>('/minor-masters/job-categories', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getStaffQualifications: (hospitalId: number) =>
    apiFetch<StaffQualificationDto[]>('/minor-masters/staff-qualifications', hospitalId),
  saveStaffQualification: (hospitalId: number, req: Partial<StaffQualificationDto>) =>
    apiFetch<StaffQualificationDto>('/minor-masters/staff-qualifications', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getPatientOccupations: (hospitalId: number) =>
    apiFetch<PatientOccupationDto[]>('/minor-masters/patient-occupations', hospitalId),
  savePatientOccupation: (hospitalId: number, req: Partial<PatientOccupationDto>) =>
    apiFetch<PatientOccupationDto>('/minor-masters/patient-occupations', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getPatientBalances: (hospitalId: number, status = 'all', search = '') =>
    apiFetch<PatientBalanceDto[]>(`/minor-masters/patient-balances?status=${status}&search=${encodeURIComponent(search)}`, hospitalId),
  savePatientBalance: (hospitalId: number, req: { hospitalPID: string; amount: number; notes?: string; createdBy?: string }) =>
    apiFetch<PatientBalanceDto>('/minor-masters/patient-balances', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  getStaffVisits: (hospitalId: number, ipdRegistrationNo?: number) =>
    apiFetch<StaffVisitDto[]>(`/minor-masters/staff-visits${ipdRegistrationNo ? `?ipdRegistrationNo=${ipdRegistrationNo}` : ''}`, hospitalId),
  saveStaffVisit: (hospitalId: number, req: { ipdRegistrationNo: number; staffId: string; visitDate?: string; visitAmount: number; notes?: string; createdBy?: string }) =>
    apiFetch<StaffVisitDto>('/minor-masters/staff-visits', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
  addGeoLocation: (hospitalId: number, req: { level: 'STATE' | 'DISTRICT' | 'TALUK'; parentId?: number | null; name: string }) =>
    apiFetch<unknown>('/minor-masters/geo', hospitalId, { method: 'POST', body: JSON.stringify(req) }),
};

export interface ReceiptRegisterDto {
  hospitalId: number;
  rrId: number;
  name: string;
  prefixCode: string;
  description?: string;
  startingNumber: number;
  lastReceiptNumber: number;
  status: string;
  mappedDeptCount: number;
  title?: ReceiptTitleDto | null;
}

export interface RegisterDepartmentMapDto {
  hospitalId: number;
  dcId: number;
  dcName: string;
  departmentId: number;
  departmentName: string;
  staffId: string;
  staffName: string;
  rrId: number;
  registerName: string;
  prefixCode: string;
}

export interface OpdRegisterDto {
  hospitalId: number;
  prId: number;
  name: string;
  prefixCode: string;
  description?: string;
  resetPolicy: 'NEVER' | 'MONTHLY' | 'YEARLY' | string;
  lastCaseNumber: number;
  lastResetDate?: string;
  status: string;
  mappedDeptCount: number;
}

export interface OpdRegisterDeptMapDto {
  hospitalId: number;
  dcId: number;
  departmentId: number;
  departmentName: string;
  prId: number;
  opdRegisterName: string;
  prefixCode: string;
}

export interface AccountDepartmentMapDto {
  hospitalId: number;
  dcId: number;
  dcName: string;
  departmentId: number;
  departmentName: string;
  accountId: number;
  accountName: string;
  accountType: string;
}

export interface StaffDefaultSplitDto {
  staffId: string;
  staffName: string;
  specialization: string;
  doctorAccountId?: number | null;
  doctorAccountName?: string | null;
  hospitalAccountId: number;
  hospitalAccountName: string;
  hospitalPercentage: number;
  doctorPercentage: number;
  hasCustomSplit: boolean;
}

export interface AccountWiseReportHeaderDto {
  hospitalId: number;
  accountId: number;
  accountName: string;
  reportHeader: string;
  addressLine?: string;
  city?: string;
  pinCode?: string;
  phone?: string;
  reportFooter?: string;
}

export interface AccountShareSummaryRowDto {
  accountId: number;
  accountNumber: string;
  accountName: string;
  accountType: string;
  receiptCount: number;
  consultationShare: number;
  opdProcedureShare: number;
  investigationShare: number;
  ipdShare: number;
  advanceNetShare: number;
  grossEarnedShare: number;
  expenditureDeducted: number;
  netPayableShare: number;
}

export interface AccountShareReceiptLineDto {
  intRecptNo: number;
  formattedReceiptNo: string;
  billingDate: string;
  hospitalPID: string;
  patientName: string;
  dcId: number;
  categoryName: string;
  serviceName: string;
  staffId: string;
  staffName: string;
  accountId: number;
  accountName: string;
  accountType: string;
  grossAmount: number;
  percentage: number;
  netSplitAmount: number;
}

export interface AccountShareReportDto {
  fromDate: string;
  toDate: string;
  customReportHeader?: AccountWiseReportHeaderDto | null;
  totalRevenueBilled: number;
  totalHospitalAccountShare: number;
  totalDoctorAccountsShare: number;
  totalOtherAccountsShare: number;
  totalExpenditures: number;
  accountSummaries: AccountShareSummaryRowDto[];
  splitDetails: AccountShareReceiptLineDto[];
}

export interface CancellableReceiptPolicyDto {
  hospitalId: number;
  dcId: number;
  dcName: string;
  isCancellable: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface JobCategoryDto {
  hospitalId: number;
  categoryId: number;
  categoryName: string;
  categoryDescription?: string;
}

export interface StaffQualificationDto {
  hospitalId: number;
  staffQualId: number;
  staffQualName: string;
  staffQualDescription?: string;
}

export interface PatientOccupationDto {
  hospitalId: number;
  occupationId: number;
  occupationName: string;
  description?: string;
  status: string;
}

export interface PatientBalanceDto {
  balanceId: number;
  hospitalId: number;
  hospitalPID: string;
  patientName?: string;
  balanceDate: string;
  amount: number;
  notes?: string;
  status: string;
  settledIntRecptNo?: number | null;
  createdBy?: string;
}

export interface StaffVisitDto {
  visitId: number;
  hospitalId: number;
  ipdRegistrationNo: number;
  hospitalPID?: string;
  patientName?: string;
  staffId: string;
  staffName?: string;
  visitDate: string;
  visitTime: string;
  visitAmount: number;
  notes?: string;
  createdBy?: string;
}

export interface SchemeBillingSummaryDto {
  groupId: number;
  groupName: string;
  schemeType: string;
  schemeCode: string;
  registeredPatients: number;
  abhaVerifiedPatients: number;
  activeBillCount: number;
  totalBilledAmount: number;
  creditOrSchemeAmount: number;
}

// ============================================================================
// EMBEDDED ABDM V3 MICROSERVICE CLIENT (ROUTED VIA YARP GATEWAY /api/v1/*)
// ============================================================================
export interface AbdmBridgeConfigDto {
  configId: number;
  masterBridgeId: string;
  abdmMode: 'SIMULATOR' | 'SANDBOX' | 'PRODUCTION' | string;
  cmId: string;
  bridgeWebhookBaseUrl: string;
  nhaGatewayBaseUrl: string;
  nhaAbhaBaseUrl: string;
  fintalApiBaseUrl: string;
  cloudRegion: string;
  certInLogRetentionDays: number;
  ntpServer: string;
  rsaPublicKeyFingerprint: string;
  updatedAt: string;
}

export interface AbdmHfrFacilityDto {
  hospitalId: number;
  hfrFacilityId: string;
  hipId: string;
  hiuId: string;
  hospitalCode: string;
  hospitalName: string;
  city?: string;
  stateName?: string;
  kpmeLicenseNo?: string;
  softwareLinkedStatus: string;
  scanShareCounterCode: string;
  updatedAt: string;
}

export interface AbdmHprPractitionerDto {
  practitionerPk: number;
  hospitalId: number;
  hfrFacilityId: string;
  hprDoctorId: string;
  doctorName: string;
  medicalCouncilRegNo?: string;
  specialization?: string;
  hprStatus: string;
  linkedAt: string;
}

export interface AbdmAadhaarOtpResponse {
  txnId: string;
  maskedMobile: string;
  encryptionAlgorithm: string;
  ciphertextPreview: string;
  aadhaarStoredInDb: boolean;
  demoOtpHint: string;
  message: string;
}

export interface AbdmRegistryProfileDto {
  abhaIdPk: number;
  hospitalId: number;
  hfrFacilityId: string;
  hospitalPID?: string | null;
  abhaNumber: string;
  abhaAddress: string;
  fullName: string;
  gender: string;
  yearOfBirth: number;
  mobileMasked?: string;
  authMethod: string;
  kycStatus: string;
  fintalSyncStatus: string;
  verifiedAt: string;
  fintalCallbackMessage?: string | null;
  mobileNumber?: string | null;
  dateOfBirth?: string | null;
  stateName?: string | null;
  districtName?: string | null;
  city?: string | null;
  addressLine?: string | null;
  pinCode?: string | null;
  issuedBy?: string | null;
}

export interface AbdmDedupResultDto {
  duplicateFound: boolean;
  existingHospitalPID?: string | null;
  existingPatientName?: string | null;
  abhaNumber?: string | null;
  abhaAddress?: string | null;
  message: string;
}

export interface AbdmScanShareQrDto {
  hospitalId: number;
  hfrFacilityId: string;
  hipId: string;
  hospitalName: string;
  counterCode: string;
  qrPayloadJson: string;
  bridgeWebhookEndpoint: string;
}

export interface AbdmScanShareTokenDto {
  tokenId: number;
  hospitalId: number;
  hfrFacilityId: string;
  tokenDate: string;
  tokenNumber: number;
  requestId: string;
  abhaNumber: string;
  abhaAddress: string;
  patientName: string;
  gender: string;
  yearOfBirth: number;
  mobile?: string;
  addressLine?: string;
  queueStatus: string;
  linkedHospitalPID?: string | null;
  scannedAt: string;
  claimedAt?: string | null;
}

export interface AbdmCareContextDto {
  careContextPk: number;
  hospitalId: number;
  hfrFacilityId: string;
  hospitalPID: string;
  patientName: string;
  abhaNumber?: string | null;
  abhaAddress?: string | null;
  careContextReference: string;
  displayTitle: string;
  hiType: string;
  visitDate: string;
  doctorName?: string;
  hprDoctorId?: string;
  linkStatus: string;
  linkMode?: string | null;
  linkedAt?: string | null;
  documentId?: number | null;
  hasPdfAttachment: boolean;
  pdfFileName?: string | null;
}

export interface AbdmFhirDocumentDto {
  documentId: number;
  careContextPk: number;
  hospitalId: number;
  hfrFacilityId: string;
  hiType: string;
  fhirProfileUrl: string;
  fhirBundleJson: string;
  hasPdfAttachment: boolean;
  pdfFileName?: string | null;
  sha256Checksum: string;
  createdAt: string;
}

export interface AbdmConsentArtifactDto {
  consentPk: number;
  consentId: string;
  direction: string;
  hospitalId: number;
  hfrFacilityId: string;
  patientAbhaAddress: string;
  patientName?: string;
  purposeCode: string;
  purposeText: string;
  hiTypesJson: string;
  dateRangeFrom: string;
  dateRangeTo: string;
  expiryAt: string;
  status: string;
  dataTransferStatus: string;
  externalSourceHip?: string | null;
  decryptedTimelineJson?: string | null;
  requestedBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AbdmPatientConsentLedgerDto {
  consentLedgerId: number;
  hospitalId: number;
  hfrFacilityId: string;
  hospitalPID?: string | null;
  patientName?: string | null;
  abhaNumber?: string | null;
  abhaAddress?: string | null;
  consentCategory: string;
  consentVersion: string;
  consentTextSha256: string;
  consentDeclaration: string;
  patientAgreed: boolean;
  channel: string;
  operatorUser: string;
  capturedAtUtc: string;
  revokedAtUtc?: string | null;
}

export interface AbdmCertInAuditLogDto {
  auditId: number;
  utcTimestampIso: string;
  requestId: string;
  hospitalId: number;
  hfrFacilityId?: string;
  milestone: string;
  action: string;
  endpoint: string;
  httpMethod: string;
  httpStatus: number;
  actor: string;
  encryptionUsed: string;
  piiRedacted: boolean;
  payloadSha256: string;
  summary?: string;
}

export interface AbdmReadinessScorecardDto {
  masterBridgeId: string;
  abdmMode: string;
  cloudRegion: string;
  linkedHfrFacilities: number;
  linkedHprDoctors: number;
  verifiedAbhaCount: number;
  scanShareTokensIssued: number;
  linkedCareContexts: number;
  fhirBundlesGenerated: number;
  consentsProcessed: number;
  patientConsentsLogged: number;
  revocationsEnforced: number;
  auditLogsRecorded: number;
  zeroAadhaarPersisted: boolean;
  checklist: { code: string; milestone: string; title: string; status: string; evidence: string }[];
}

export const abdmGatewayApi = {
  getConfig: (hospitalId: number) => apiFetch<AbdmBridgeConfigDto>('/v1/abdm/config', hospitalId),
  updateMode: (hospitalId: number, abdmMode: string) =>
    apiFetch<AbdmBridgeConfigDto>('/v1/abdm/config/mode', hospitalId, {
      method: 'PUT',
      body: JSON.stringify({ abdmMode }),
    }),
  getFacilities: (hospitalId: number) => apiFetch<AbdmHfrFacilityDto[]>('/v1/abdm/facilities', hospitalId),
  getPractitioners: (hospitalId: number) =>
    apiFetch<AbdmHprPractitionerDto[]>(`/v1/abdm/practitioners/${hospitalId}`, hospitalId),
  getReadiness: (hospitalId: number) => apiFetch<AbdmReadinessScorecardDto>('/v1/abdm/readiness', hospitalId),
  getAuditLogs: (hospitalId: number, limit = 60) =>
    apiFetch<AbdmCertInAuditLogDto[]>(`/v1/abdm/audit-logs?hospitalId=${hospitalId}&limit=${limit}`, hospitalId),
  getConsentLedger: (hospitalId: number, pid?: string, abha?: string) => {
    const q = new URLSearchParams();
    if (pid) q.set('pid', pid);
    if (abha) q.set('abha', abha);
    const qs = q.toString();
    return apiFetch<AbdmPatientConsentLedgerDto[]>(`/v1/abdm/consent-ledger/${hospitalId}${qs ? `?${qs}` : ''}`, hospitalId);
  },
  recordConsent: (
    hospitalId: number,
    req: {
      hospitalPID?: string;
      patientName?: string;
      abhaNumber?: string;
      abhaAddress?: string;
      consentCategory: string;
      patientAgreed: boolean;
      consentDeclaration?: string;
      operatorUser?: string;
    }
  ) =>
    apiFetch<AbdmPatientConsentLedgerDto>('/v1/abdm/consent-ledger/record', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ hospitalId, ...req }),
    }),

  // M1: ABHA Creation, Verification, Dedup & Scan-Share (All Consent-Gated)
  requestAadhaarOtp: (
    hospitalId: number,
    req: {
      aadhaarNumber: string;
      hospitalPID?: string;
      patientName?: string;
      operatorUser?: string;
      patientConsentAccepted: boolean;
      consentVersion?: string;
      consentDeclaration?: string;
    }
  ) =>
    apiFetch<AbdmAadhaarOtpResponse>('/v1/m1/abha/enrol/aadhaar/request-otp', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ hospitalId, ...req }),
    }),
  verifyAadhaarOtp: (
    hospitalId: number,
    req: {
      txnId: string;
      otp: string;
      mobileNumber: string;
      patientName?: string;
      gender?: string;
      yearOfBirth?: number;
      hospitalPID?: string;
      schemeCardNumber?: string;
      operatorUser?: string;
    }
  ) =>
    apiFetch<AbdmRegistryProfileDto>('/v1/m1/abha/enrol/aadhaar/verify-otp', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ hospitalId, ...req }),
    }),
  verifyExistingAbha: (
    hospitalId: number,
    req: {
      abhaInput: string;
      hospitalPID?: string;
      patientName?: string;
      operatorUser?: string;
      patientConsentAccepted: boolean;
      consentVersion?: string;
      consentDeclaration?: string;
    }
  ) =>
    apiFetch<AbdmRegistryProfileDto>('/v1/m1/abha/verify', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ hospitalId, ...req }),
    }),
  checkAbhaDedup: (hospitalId: number, abha: string) =>
    apiFetch<AbdmDedupResultDto>(
      `/v1/m1/abha/dedup-check?hospitalId=${hospitalId}&abha=${encodeURIComponent(abha)}`,
      hospitalId
    ),
  getScanShareQr: (hospitalId: number) =>
    apiFetch<AbdmScanShareQrDto>(`/v1/m1/scan-share/qr/${hospitalId}`, hospitalId),
  getScanShareQueue: (hospitalId: number) =>
    apiFetch<AbdmScanShareTokenDto[]>(`/v1/m1/scan-share/queue/${hospitalId}`, hospitalId),
  simulateScanShare: (hospitalId: number) =>
    apiFetch<AbdmScanShareTokenDto>('/v1/m1/scan-share/simulate-patient-scan', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ hospitalId }),
    }),
  claimScanShareToken: (hospitalId: number, tokenId: number, existingHospitalPID?: string, operatorUser?: string) =>
    apiFetch<AbdmScanShareTokenDto>(`/v1/m1/scan-share/${tokenId}/claim`, hospitalId, {
      method: 'POST',
      body: JSON.stringify({ existingHospitalPID, operatorUser }),
    }),

  // M2: HIP Care Contexts & FHIR R4
  syncFintalOutbox: (hospitalId: number) =>
    apiFetch<{ pulled: number; fhirBundlesCreated: number; hfrFacilityId: string }>(
      `/v1/m2/care-contexts/sync-from-fintal/${hospitalId}`,
      hospitalId,
      { method: 'POST' }
    ),
  getCareContexts: (hospitalId: number, pid?: string) =>
    apiFetch<AbdmCareContextDto[]>(
      `/v1/m2/care-contexts/${hospitalId}${pid ? `?pid=${encodeURIComponent(pid)}` : ''}`,
      hospitalId
    ),
  createCareContextWithPdf: (
    hospitalId: number,
    req: {
      hospitalPID: string;
      patientName: string;
      abhaNumber?: string;
      abhaAddress?: string;
      hiType: string;
      displayTitle: string;
      clinicalNotes?: string;
      doctorName?: string;
      pdfFileName?: string;
      pdfBase64?: string;
      autoLinkToAbha?: boolean;
      patientConsentAccepted: boolean;
      operatorUser?: string;
    }
  ) =>
    apiFetch<AbdmCareContextDto>('/v1/m2/care-contexts/create-with-pdf', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ hospitalId, ...req }),
    }),
  linkCareContext: (
    hospitalId: number,
    careContextPk: number,
    req: { abhaNumber?: string; abhaAddress: string; patientConsentAccepted: boolean; operatorUser?: string }
  ) =>
    apiFetch<AbdmCareContextDto>(`/v1/m2/care-contexts/${careContextPk}/link`, hospitalId, {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  getFhirDocument: (hospitalId: number, documentId: number) =>
    apiFetch<AbdmFhirDocumentDto>(`/v1/m2/fhir/${documentId}`, hospitalId),
  simulateHipPush: (hospitalId: number, patientAbhaAddress: string, patientName?: string) =>
    apiFetch<{ consentId: string; status: string; encryptedBundlesPushed: number; encryption: string }>(
      '/v1/m2/hip/simulate-consent-push',
      hospitalId,
      { method: 'POST', body: JSON.stringify({ hospitalId, patientAbhaAddress, patientName }) }
    ),

  // M3: HIU Consent Lifecycle (Request / Approve+Decrypt / Deny / Revoke+Purge / Expire+Purge)
  createHiuConsent: (
    hospitalId: number,
    req: {
      patientAbhaAddress: string;
      patientName?: string;
      purposeCode: string;
      hiTypes: string[];
      requestedBy?: string;
    }
  ) =>
    apiFetch<AbdmConsentArtifactDto>('/v1/m3/hiu/consent-requests', hospitalId, {
      method: 'POST',
      body: JSON.stringify({ hospitalId, ...req }),
    }),
  getHiuConsents: (hospitalId: number, abha?: string) =>
    apiFetch<AbdmConsentArtifactDto[]>(
      `/v1/m3/hiu/consents/${hospitalId}?direction=HIU_OUTGOING${abha ? `&abha=${encodeURIComponent(abha)}` : ''}`,
      hospitalId
    ),
  approveHiuConsent: (hospitalId: number, consentId: string) =>
    apiFetch<AbdmConsentArtifactDto>(`/v1/m3/hiu/consents/${encodeURIComponent(consentId)}/approve-and-fetch`, hospitalId, {
      method: 'POST',
    }),
  denyHiuConsent: (hospitalId: number, consentId: string, reason?: string) =>
    apiFetch<AbdmConsentArtifactDto>(`/v1/m3/hiu/consents/${encodeURIComponent(consentId)}/deny`, hospitalId, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Patient declined consent on PHR app' }),
    }),
  revokeHiuConsent: (hospitalId: number, consentId: string, reason?: string) =>
    apiFetch<AbdmConsentArtifactDto>(`/v1/m3/hiu/consents/${encodeURIComponent(consentId)}/revoke`, hospitalId, {
      method: 'POST',
      body: JSON.stringify({ reason: reason || 'Patient revoked health data access on PHR app' }),
    }),
  expireHiuConsent: (hospitalId: number, consentId: string) =>
    apiFetch<AbdmConsentArtifactDto>(`/v1/m3/hiu/consents/${encodeURIComponent(consentId)}/expire`, hospitalId, {
      method: 'POST',
      body: JSON.stringify({ reason: 'Consent artifact validity expired' }),
    }),
};
