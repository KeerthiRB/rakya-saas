const ABDM_API_BASE = process.env.NEXT_PUBLIC_ABDM_API_URL || 'http://localhost:5000/api';

async function abdmFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${ABDM_API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    let msg = `ABDM API error (${res.status})`;
    try {
      const data = await res.json();
      if (data?.message) msg = data.message;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return res.json();
}

export interface BridgeConfigDto {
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

export interface HfrFacilityDto {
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

export interface HprPractitionerDto {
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

export interface AadhaarOtpResponse {
  txnId: string;
  maskedMobile: string;
  encryptionAlgorithm: string;
  ciphertextPreview: string;
  aadhaarStoredInDb: boolean;
  demoOtpHint: string;
  message: string;
}

export interface AbhaRegistryDto {
  abhaIdPk: number;
  hospitalId: number;
  hfrFacilityId: string;
  hospitalPID?: string;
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
  fintalCallbackMessage?: string;
}

export interface ScanShareQrDto {
  hospitalId: number;
  hfrFacilityId: string;
  hipId: string;
  hospitalName: string;
  counterCode: string;
  qrPayloadJson: string;
  bridgeWebhookEndpoint: string;
}

export interface ScanShareTokenDto {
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
  linkedHospitalPID?: string;
  scannedAt: string;
  claimedAt?: string;
}

export interface CareContextDto {
  careContextPk: number;
  hospitalId: number;
  hfrFacilityId: string;
  hospitalPID: string;
  patientName: string;
  abhaNumber?: string;
  abhaAddress?: string;
  careContextReference: string;
  displayTitle: string;
  hiType: string;
  visitDate: string;
  doctorName?: string;
  hprDoctorId?: string;
  fintalOutboxId?: number;
  linkStatus: string;
  linkMode?: string;
  linkedAt?: string;
  documentId?: number;
  hasPdfAttachment: boolean;
  pdfFileName?: string;
}

export interface FhirDocumentDto {
  documentId: number;
  careContextPk: number;
  hospitalId: number;
  hfrFacilityId: string;
  hiType: string;
  fhirProfileUrl: string;
  fhirBundleJson: string;
  hasPdfAttachment: boolean;
  pdfFileName?: string;
  sha256Checksum: string;
  createdAt: string;
}

export interface ConsentArtifactDto {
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
  externalSourceHip?: string;
  decryptedTimelineJson?: string;
  requestedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CertInAuditLogDto {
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

export interface NhaChecklistItemDto {
  code: string;
  milestone: string;
  title: string;
  status: string;
  evidence: string;
}

export interface NhaReadinessScorecardDto {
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
  auditLogsRecorded: number;
  zeroAadhaarPersisted: boolean;
  checklist: NhaChecklistItemDto[];
}

export const abdmApi = {
  getConfig: () => abdmFetch<BridgeConfigDto>('/v1/abdm/config'),
  updateMode: (abdmMode: string) =>
    abdmFetch<BridgeConfigDto>('/v1/abdm/config/mode', {
      method: 'PUT',
      body: JSON.stringify({ abdmMode }),
    }),
  getFacilities: () => abdmFetch<HfrFacilityDto[]>('/v1/abdm/facilities'),
  saveFacility: (req: Partial<HfrFacilityDto>) =>
    abdmFetch<HfrFacilityDto>('/v1/abdm/facilities', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  getPractitioners: (hospitalId: number) =>
    abdmFetch<HprPractitionerDto[]>(`/v1/abdm/practitioners/${hospitalId}`),
  savePractitioner: (req: Partial<HprPractitionerDto>) =>
    abdmFetch<HprPractitionerDto>('/v1/abdm/practitioners', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  getAuditLogs: (hospitalId?: number) =>
    abdmFetch<CertInAuditLogDto[]>(`/v1/abdm/audit-logs${hospitalId ? `?hospitalId=${hospitalId}` : ''}`),
  getReadiness: () => abdmFetch<NhaReadinessScorecardDto>('/v1/abdm/readiness'),

  // M1
  requestAadhaarOtp: (req: { hospitalId: number; aadhaarNumber: string; hospitalPID?: string; operatorUser?: string; patientConsentAccepted?: boolean }) =>
    abdmFetch<AadhaarOtpResponse>('/v1/m1/abha/enrol/aadhaar/request-otp', {
      method: 'POST',
      body: JSON.stringify({ patientConsentAccepted: true, ...req }),
    }),
  verifyAadhaarOtp: (req: {
    hospitalId: number;
    txnId: string;
    otp: string;
    mobileNumber: string;
    patientName?: string;
    gender?: string;
    yearOfBirth?: number;
    hospitalPID?: string;
    schemeCardNumber?: string;
    operatorUser?: string;
  }) =>
    abdmFetch<AbhaRegistryDto>('/v1/m1/abha/enrol/aadhaar/verify-otp', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  verifyExistingAbha: (req: { hospitalId: number; abhaInput: string; hospitalPID?: string; patientName?: string; patientConsentAccepted?: boolean }) =>
    abdmFetch<AbhaRegistryDto>('/v1/m1/abha/verify', {
      method: 'POST',
      body: JSON.stringify({ patientConsentAccepted: true, ...req }),
    }),
  getAbhaRegistry: (hospitalId: number) =>
    abdmFetch<AbhaRegistryDto[]>(`/v1/m1/abha/registry/${hospitalId}`),
  getScanShareQr: (hospitalId: number) =>
    abdmFetch<ScanShareQrDto>(`/v1/m1/scan-share/qr/${hospitalId}`),
  simulatePatientScan: (req: { hospitalId: number; patientName?: string; mobile?: string; gender?: string; yearOfBirth?: number }) =>
    abdmFetch<ScanShareTokenDto>('/v1/m1/scan-share/simulate-patient-scan', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  getScanShareQueue: (hospitalId: number) =>
    abdmFetch<ScanShareTokenDto[]>(`/v1/m1/scan-share/queue/${hospitalId}`),
  claimScanShareToken: (tokenId: number, existingHospitalPID?: string) =>
    abdmFetch<ScanShareTokenDto>(`/v1/m1/scan-share/${tokenId}/claim`, {
      method: 'POST',
      body: JSON.stringify({ existingHospitalPID }),
    }),

  // M2
  syncFromFintal: (hospitalId: number) =>
    abdmFetch<{ pulled: number; fhirBundlesCreated: number; hfrFacilityId: string }>(
      `/v1/m2/care-contexts/sync-from-fintal/${hospitalId}`,
      { method: 'POST' }
    ),
  createCareContextWithPdf: (req: {
    hospitalId: number;
    hospitalPID: string;
    patientName: string;
    abhaNumber?: string;
    abhaAddress?: string;
    hiType: string;
    displayTitle: string;
    clinicalNotes?: string;
    doctorName?: string;
    hprDoctorId?: string;
    pdfFileName?: string;
    pdfBase64?: string;
    autoLinkToAbha?: boolean;
  }) =>
    abdmFetch<CareContextDto>('/v1/m2/care-contexts/create-with-pdf', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  getCareContexts: (hospitalId: number) =>
    abdmFetch<CareContextDto[]>(`/v1/m2/care-contexts/${hospitalId}`),
  linkCareContext: (careContextPk: number, req: { abhaNumber?: string; abhaAddress: string; linkMode?: string; patientConsentAccepted?: boolean }) =>
    abdmFetch<CareContextDto>(`/v1/m2/care-contexts/${careContextPk}/link`, {
      method: 'POST',
      body: JSON.stringify({ patientConsentAccepted: true, ...req }),
    }),
  getFhirDocument: (documentId: number) =>
    abdmFetch<FhirDocumentDto>(`/v1/m2/fhir/${documentId}`),
  simulateHipConsentPush: (req: { hospitalId: number; patientAbhaAddress: string; patientName?: string; requestingHiuName?: string }) =>
    abdmFetch<{ consentId: string; status: string; dataTransferStatus: string; encryptedBundlesPushed: number; encryption: string }>(
      '/v1/m2/hip/simulate-consent-push',
      { method: 'POST', body: JSON.stringify(req) }
    ),

  // M3
  createHiuConsent: (req: {
    hospitalId: number;
    patientAbhaAddress: string;
    patientName?: string;
    purposeCode: string;
    hiTypes: string[];
    dateRangeFrom?: string;
    dateRangeTo?: string;
    requestedBy?: string;
  }) =>
    abdmFetch<ConsentArtifactDto>('/v1/m3/hiu/consent-requests', {
      method: 'POST',
      body: JSON.stringify(req),
    }),
  getConsents: (hospitalId: number) =>
    abdmFetch<ConsentArtifactDto[]>(`/v1/m3/hiu/consents/${hospitalId}`),
  approveAndFetchHiu: (consentId: string) =>
    abdmFetch<ConsentArtifactDto>(`/v1/m3/hiu/consents/${encodeURIComponent(consentId)}/approve-and-fetch`, {
      method: 'POST',
    }),
};
