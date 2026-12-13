const GATEWAY_API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

let currentOperator = 'admin';
export function setPortalOperator(username: string) {
  currentOperator = username;
}

export interface ApiResultWithMeta<T> {
  data: T;
  servedBy: string;
  gateway: string;
  requestId: string;
  latencyMs: number;
}

export async function gwFetchMeta<T>(path: string, hospitalId: number): Promise<ApiResultWithMeta<T>> {
  const start = performance.now();
  const res = await fetch(`${GATEWAY_API}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      'X-Hospital-Id': String(hospitalId),
      'X-Operator-User': currentOperator,
    },
    cache: 'no-store',
  });
  const latencyMs = Math.round(performance.now() - start);
  const servedBy = res.headers.get('X-Served-By') || 'unknown';
  const gateway = res.headers.get('X-Gateway') || 'direct';
  const requestId = res.headers.get('X-Request-Id') || '';

  if (!res.ok) {
    let msg = `API Error (${res.status})`;
    try {
      const err = await res.json();
      if (err?.message) msg = err.message;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  const data = (await res.json()) as T;
  return { data, servedBy, gateway, requestId, latencyMs };
}

export interface TenantDto {
  hospitalId: number;
  hospitalCode: string;
  hospitalDisplayName: string;
  packageCode: string;
  packageDisplayName: string;
  hfrFacilityId?: string;
}

export interface UserAccountDto {
  userId: number;
  username: string;
  fullName: string;
  accessCode: number;
  roleName: string;
  status: string;
  functionalityIds: number[];
}

export interface RoleAccessDto {
  accessCode: number;
  description: string;
  functionalityIds: number[];
  isSystemRole: boolean;
}

export interface TenantLicenseDto {
  packageCode: string;
  packageDisplayName: string;
  monthlyPriceInr: number;
  licenseStatus: string;
  quotas: {
    activeUsers: number;
    maxUsers: number;
    receiptsUsed: number;
    maxReceiptsAllowed: number;
    receiptsRemaining: number;
  };
}

export interface AccountShareRowDto {
  accountId: number;
  accountNumber: string;
  accountName: string;
  accountType: string;
  receiptCount: number;
  consultationShare: number;
  opdProcedureShare: number;
  investigationShare: number;
  ipdShare: number;
  grossEarnedShare: number;
  expenditureDeducted: number;
  netPayableShare: number;
}

export interface AccountShareStatementDto {
  totalRevenueBilled: number;
  totalHospitalAccountShare: number;
  totalDoctorAccountsShare: number;
  totalOtherAccountsShare: number;
  totalExpenditures: number;
  accountSummaries: AccountShareRowDto[];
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

export interface DailySummaryReportDto {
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
  }[];
}

export interface OperatorCollectionReportDto {
  operatorSummaries: {
    cashierUserId: string;
    activeBillCount: number;
    cancelledBillCount: number;
    cashCollected: number;
    upiCollected: number;
    cardCollected: number;
    netCollection: number;
  }[];
}

export interface ServiceWiseRowDto {
  categoryName: string;
  departmentName: string;
  serviceName: string;
  billCount: number;
  totalQuantity: number;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
}

export interface GatewayHealthResponse {
  gateway: string;
  port: number;
  utcTimestamp: string;
  services: {
    name: string;
    port: number;
    database: string;
    domain: string;
    routePrefix: string;
    healthy: boolean;
    httpStatus: number;
    latencyMs: number;
  }[];
  uiZones: {
    name: string;
    port: number;
    path: string;
    purpose: string;
    healthy: boolean;
    httpStatus: number;
    latencyMs: number;
  }[];
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(amount || 0);
}
