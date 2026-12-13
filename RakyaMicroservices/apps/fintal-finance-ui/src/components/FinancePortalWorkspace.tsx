'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Building2,
  BarChart3,
  Split,
  ShieldCheck,
  Network,
  Users,
  ChevronDown,
  Check,
  RefreshCw,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Crown,
  Server,
  Database,
  Globe,
  Lock,
  Activity,
  Sparkles,
} from 'lucide-react';
import {
  gwFetchMeta,
  setPortalOperator,
  formatINR,
  TenantDto,
  UserAccountDto,
  RoleAccessDto,
  TenantLicenseDto,
  AccountShareStatementDto,
  SchemeBillingSummaryDto,
  DailySummaryReportDto,
  OperatorCollectionReportDto,
  ServiceWiseRowDto,
  GatewayHealthResponse,
} from '@/lib/gatewayApi';

type PortalTab = 'MESH_HEALTH' | 'REVENUE_SPLITS' | 'MIS_REPORTS' | 'PLATFORM_RBAC';
type MisSubTab = 'SCHEME' | 'DAILY' | 'OPERATOR' | 'SERVICE';

interface ProvenanceProbeRow {
  label: string;
  endpoint: string;
  servedBy: string;
  gateway: string;
  latencyMs: number;
  ok: boolean;
}

function getRoleBadge(accessCode?: number): string {
  switch (accessCode) {
    case 0: return 'bg-amber-100 text-amber-900 border-amber-300';
    case 1: return 'bg-purple-100 text-purple-900 border-purple-300';
    case 2: return 'bg-teal-100 text-teal-900 border-teal-300';
    case 3: return 'bg-cyan-100 text-cyan-900 border-cyan-300';
    case 4: return 'bg-emerald-100 text-emerald-900 border-emerald-300';
    case 5: return 'bg-rose-100 text-rose-900 border-rose-300';
    default: return 'bg-slate-100 text-slate-800 border-slate-300';
  }
}

export default function FinancePortalWorkspace() {
  const sp = useSearchParams();
  const initHosp = Number(sp.get('hospitalId') || '1') || 1;
  const initOp = sp.get('operator') || 'admin';

  const [hospitalId, setHospitalId] = useState<number>(initHosp);
  const [operatorUser, setOperatorUser] = useState<string>(initOp);
  const [activeTab, setActiveTab] = useState<PortalTab>('MESH_HEALTH');
  const [misTab, setMisTab] = useState<MisSubTab>('SCHEME');

  const [isTenantOpen, setIsTenantOpen] = useState(false);
  const [isOpOpen, setIsOpOpen] = useState(false);

  const [tenants, setTenants] = useState<TenantDto[]>([]);
  const [users, setUsers] = useState<UserAccountDto[]>([]);
  const [roles, setRoles] = useState<RoleAccessDto[]>([]);
  const [license, setLicense] = useState<TenantLicenseDto | null>(null);
  const [meshHealth, setMeshHealth] = useState<GatewayHealthResponse | null>(null);
  const [shareStmt, setShareStmt] = useState<AccountShareStatementDto | null>(null);
  const [schemeRows, setSchemeRows] = useState<SchemeBillingSummaryDto[]>([]);
  const [dailyRep, setDailyRep] = useState<DailySummaryReportDto | null>(null);
  const [opRep, setOpRep] = useState<OperatorCollectionReportDto | null>(null);
  const [svcRows, setSvcRows] = useState<ServiceWiseRowDto[]>([]);

  const [lastProvenance, setLastProvenance] = useState<{ endpoint: string; servedBy: string; latencyMs: number } | null>(null);
  const [probeRows, setProbeRows] = useState<ProvenanceProbeRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentTenant = tenants.find((t) => t.hospitalId === hospitalId) || tenants[0] || null;
  const activeUserObj = users.find((u) => u.username === operatorUser) || users[0] || null;
  const canViewAmounts = !activeUserObj || activeUserObj.functionalityIds.includes(69);

  const loadPlatformAndMesh = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setPortalOperator(operatorUser);
    try {
      const [tRes, uRes, rRes, lRes, mRes] = await Promise.all([
        gwFetchMeta<TenantDto[]>('/tenants', hospitalId),
        gwFetchMeta<UserAccountDto[]>('/rbac/users', hospitalId),
        gwFetchMeta<RoleAccessDto[]>('/rbac/roles', hospitalId),
        gwFetchMeta<TenantLicenseDto>('/saas/license', hospitalId),
        gwFetchMeta<GatewayHealthResponse>('/gateway/health', hospitalId),
      ]);
      setTenants(tRes.data);
      setUsers(uRes.data);
      setRoles(rRes.data);
      setLicense(lRes.data);
      setMeshHealth(mRes.data);
      setLastProvenance({ endpoint: '/api/saas/license', servedBy: lRes.servedBy, latencyMs: lRes.latencyMs });

      const activeList = uRes.data.filter((u) => u.status === 'Active');
      if (activeList.length > 0 && !activeList.some((u) => u.username === operatorUser)) {
        setOperatorUser(activeList[0].username);
        setPortalOperator(activeList[0].username);
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Failed to connect to YARP Gateway (:5000)');
    } finally {
      setLoading(false);
    }
  }, [hospitalId, operatorUser]);

  const loadActiveTabData = useCallback(async () => {
    setPortalOperator(operatorUser);
    setErrorMsg(null);
    try {
      if (activeTab === 'REVENUE_SPLITS') {
        const res = await gwFetchMeta<AccountShareStatementDto>('/accounts-share/report', hospitalId);
        setShareStmt(res.data);
        setLastProvenance({ endpoint: '/api/accounts-share/report', servedBy: res.servedBy, latencyMs: res.latencyMs });
      } else if (activeTab === 'MIS_REPORTS') {
        if (misTab === 'SCHEME') {
          const res = await gwFetchMeta<SchemeBillingSummaryDto[]>('/reports/scheme-summary', hospitalId);
          setSchemeRows(res.data);
          setLastProvenance({ endpoint: '/api/reports/scheme-summary', servedBy: res.servedBy, latencyMs: res.latencyMs });
        } else if (misTab === 'DAILY') {
          const res = await gwFetchMeta<DailySummaryReportDto>('/reports/daily-summary', hospitalId);
          setDailyRep(res.data);
          setLastProvenance({ endpoint: '/api/reports/daily-summary', servedBy: res.servedBy, latencyMs: res.latencyMs });
        } else if (misTab === 'OPERATOR') {
          const res = await gwFetchMeta<OperatorCollectionReportDto>('/reports/operator-collection', hospitalId);
          setOpRep(res.data);
          setLastProvenance({ endpoint: '/api/reports/operator-collection', servedBy: res.servedBy, latencyMs: res.latencyMs });
        } else if (misTab === 'SERVICE') {
          const res = await gwFetchMeta<ServiceWiseRowDto[]>('/reports/service-wise', hospitalId);
          setSvcRows(res.data);
          setLastProvenance({ endpoint: '/api/reports/service-wise', servedBy: res.servedBy, latencyMs: res.latencyMs });
        }
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Access restricted or error loading data.');
    }
  }, [activeTab, misTab, hospitalId, operatorUser]);

  useEffect(() => {
    loadPlatformAndMesh();
  }, [loadPlatformAndMesh]);

  useEffect(() => {
    loadActiveTabData();
  }, [loadActiveTabData]);

  const runLiveProvenanceProbe = async () => {
    setPortalOperator('admin');
    const checks = [
      { label: '1. Platform & RBAC Service', endpoint: '/saas/license' },
      { label: '2. Patient MPI & Geo Service', endpoint: '/patients/search?limit=3' },
      { label: '3. Core ACID Finance & Splits Service', endpoint: '/accounts-share/report' },
      { label: '4. Dedicated MIS Reports Service', endpoint: '/reports/scheme-summary' },
      { label: '5. Isolated NHA ABDM Gateway Service', endpoint: '/v1/abdm/readiness' },
    ];
    const results: ProvenanceProbeRow[] = [];
    for (const c of checks) {
      try {
        const res = await gwFetchMeta<unknown>(c.endpoint, hospitalId);
        results.push({ label: c.label, endpoint: `/api${c.endpoint}`, servedBy: res.servedBy, gateway: res.gateway, latencyMs: res.latencyMs, ok: true });
      } catch {
        results.push({ label: c.label, endpoint: `/api${c.endpoint}`, servedBy: 'ERROR', gateway: 'rakya-yarp-gateway', latencyMs: 0, ok: false });
      }
    }
    setPortalOperator(operatorUser);
    setProbeRows(results);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Unified Multi-Zone Top Header */}
      <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800 shadow-lg">
        <div className="max-w-[1600px] mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          {/* Left: Brand + Tenant Popover */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-slate-950 font-black text-sm shadow-md">
                FIN
              </div>
              <div className="hidden sm:block">
                <div className="flex items-center gap-1.5">
                  <span className="font-black text-sm tracking-tight text-white">FINTAL FINANCE & MIS</span>
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    UI Zone 2 • /finance
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  Owner Analytics, Splits, RBAC & Microservices Mesh
                </div>
              </div>
            </div>

            <div className="h-6 w-px bg-slate-800 hidden lg:block shrink-0" />

            {/* White High-Contrast Tenant Switcher */}
            <div className="relative">
              <button
                type="button"
                aria-label="Active Hospital Tenant"
                onClick={() => { setIsTenantOpen((o) => !o); setIsOpOpen(false); }}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl px-2.5 py-1.5 text-left"
              >
                <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[8px] font-bold uppercase tracking-wider text-slate-400 leading-none mb-0.5">SaaS Hospital Tenant</div>
                  <div className="text-xs font-bold text-white truncate max-w-[190px]">
                    {currentTenant ? `${currentTenant.hospitalDisplayName} (${currentTenant.hospitalCode})` : 'Loading...'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              </button>
              {isTenantOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsTenantOpen(false)} />
                  <div className="absolute left-0 mt-2 w-[360px] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 py-2 z-50">
                    <div className="px-3.5 py-1.5 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Switch Cloud SaaS Hospital
                    </div>
                    <div className="divide-y divide-slate-100">
                      {tenants.map((t) => (
                        <button
                          key={t.hospitalId}
                          type="button"
                          onClick={() => { setHospitalId(t.hospitalId); setIsTenantOpen(false); }}
                          className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between ${t.hospitalId === hospitalId ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}
                        >
                          <div>
                            <div className="text-xs font-extrabold text-slate-900">{t.hospitalDisplayName}</div>
                            <div className="text-[11px] font-mono text-teal-700">{t.hospitalCode} • {t.packageDisplayName}</div>
                          </div>
                          {t.hospitalId === hospitalId && <Check className="w-4 h-4 text-emerald-600" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right: Zone Switchers + High-Contrast White Operator Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="http://localhost:5000/"
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/40 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Front Desk (/)
            </a>
            <a
              href={`http://localhost:5000/abdm?hospitalId=${hospitalId}`}
              className="px-2.5 py-1.5 rounded-xl bg-indigo-950 hover:bg-indigo-900 text-indigo-200 border border-indigo-500/50 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              ABDM Desk (/abdm)
            </a>

            {/* White High-Contrast Operator Role Switcher */}
            <div className="relative">
              <button
                type="button"
                aria-label="Active Operator"
                onClick={() => { setIsOpOpen((o) => !o); setIsTenantOpen(false); }}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl px-2.5 py-1.5 text-left"
              >
                <div className="w-2 h-2 rounded-full bg-emerald-400" />
                <div>
                  <div className="text-[11px] font-bold text-white leading-tight">{activeUserObj?.username || operatorUser}</div>
                  <div className="text-[9px] font-semibold text-emerald-300 leading-tight">
                    {activeUserObj ? `${activeUserObj.roleName} • ${activeUserObj.functionalityIds.length}/79` : 'Operator'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              </button>
              {isOpOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsOpOpen(false)} />
                  <div className="absolute right-0 mt-2 w-[390px] max-w-[92vw] bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 py-2 z-50">
                    <div className="px-3.5 py-2 border-b border-slate-100 flex items-center justify-between whitespace-nowrap">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-600">Switch Operator & Legacy Role</span>
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">rakya-platform-svc</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {users.filter((u) => u.status === 'Active').map((u) => (
                        <button
                          key={u.userId}
                          type="button"
                          onClick={() => { setOperatorUser(u.username); setPortalOperator(u.username); setIsOpOpen(false); }}
                          className={`w-full px-3.5 py-2.5 text-left flex items-start justify-between ${u.username === operatorUser ? 'bg-emerald-50' : 'hover:bg-slate-50'}`}
                        >
                          <div>
                            <div className="text-xs font-extrabold text-slate-900">{u.fullName}</div>
                            <div className="text-[11px] font-mono text-slate-500">@{u.username}</div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getRoleBadge(u.accessCode)}`}>L{u.accessCode}: {u.roleName}</span>
                              <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{u.functionalityIds.length}/79</span>
                            </div>
                          </div>
                          {u.username === operatorUser && <Check className="w-4 h-4 text-emerald-600 mt-1" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Sub-Navigation Bar */}
        <div className="bg-slate-900 border-t border-slate-800">
          <div className="max-w-[1600px] mx-auto px-4 py-1.5 flex items-center justify-between gap-2 overflow-x-auto">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'MESH_HEALTH', label: 'Live Microservices Mesh', icon: Network },
                  { id: 'REVENUE_SPLITS', label: 'Hospital vs. Doctor Splits', icon: Split },
                  { id: 'MIS_REPORTS', label: 'MIS Reports (fintal-reports-svc)', icon: BarChart3 },
                  { id: 'PLATFORM_RBAC', label: 'Platform SaaS & RBAC (rakya-platform-svc)', icon: Users },
                ] as { id: PortalTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                      activeTab === t.id ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => { loadPlatformAndMesh(); loadActiveTabData(); }} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1600px] w-full mx-auto px-4 py-5 space-y-4 flex-1">
        {/* Live Gateway Provenance Banner */}
        <div className="bg-white border border-emerald-200 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold flex items-center gap-1">
              <Globe className="w-3.5 h-3.5" /> Unified Edge Gateway: http://localhost:5000
            </span>
            {lastProvenance && (
              <span className="text-slate-700 font-mono text-[11px]">
                Last Call: <b>{lastProvenance.endpoint}</b> → Served By:{' '}
                <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 font-extrabold">{lastProvenance.servedBy}</span>{' '}
                ({lastProvenance.latencyMs}ms)
              </span>
            )}
          </div>
          {license && (
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
              <Crown className="w-3.5 h-3.5 text-amber-600" />
              {license.packageDisplayName} • {license.quotas.receiptsRemaining.toLocaleString('en-IN')} rcpts left
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="bg-rose-50 border border-rose-300 text-rose-900 px-4 py-3 rounded-xl text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* TAB 1: LIVE CLOUD MICROSERVICES MESH MONITOR */}
        {activeTab === 'MESH_HEALTH' && meshHealth && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <Server className="w-5 h-5 text-emerald-600" />
                    5 Domain .NET 10 Microservices & 4 Isolated Databases (Behind YARP Gateway :5000)
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real-time health & latency aggregated by <code className="font-mono font-bold text-indigo-700">GET /api/gateway/health</code>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={runLiveProvenanceProbe}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Run Live Cross-Service X-Served-By Probe
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {meshHealth.services.map((s) => (
                  <div key={s.name} className={`rounded-2xl border p-4 space-y-2 ${s.healthy ? 'bg-emerald-50/40 border-emerald-200' : 'bg-rose-50 border-rose-300'}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-extrabold text-slate-900">{s.name}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${s.healthy ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {s.healthy ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                        {s.healthy ? `UP • ${s.latencyMs}ms` : 'DOWN'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 font-medium">{s.domain}</p>
                    <div className="text-[11px] font-mono text-slate-600 space-y-0.5 pt-1 border-t border-slate-200/70">
                      <div className="flex items-center gap-1.5"><Database className="w-3 h-3 text-indigo-600" /> DB: <b>{s.database}</b> • Port <b>:{s.port}</b></div>
                      <div className="text-[10px] text-slate-500 truncate">Routes: {s.routePrefix}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Live Cross-Service Probe Results */}
              {probeRows.length > 0 && (
                <div className="bg-slate-950 text-emerald-300 rounded-xl p-4 space-y-2 text-xs font-mono">
                  <div className="text-white font-bold flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    Live YARP Gateway Routing Proof (Exact X-Served-By Microservice Headers):
                  </div>
                  <div className="divide-y divide-slate-800">
                    {probeRows.map((p) => (
                      <div key={p.endpoint} className="py-1.5 flex flex-wrap items-center justify-between gap-2">
                        <span>{p.label} <span className="text-slate-400">({p.endpoint})</span></span>
                        <span className={p.ok ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                          X-Served-By: {p.servedBy} • {p.latencyMs}ms
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3 Multi-Zone UI Apps */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">3 Independent Next.js 15 Cloud Multi-Zone UI Applications</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                {meshHealth.uiZones.map((u) => (
                  <a
                    key={u.name}
                    href={`http://localhost:5000${u.path}`}
                    className="rounded-xl border border-slate-200 hover:border-emerald-400 bg-slate-50/70 hover:bg-emerald-50/40 p-4 space-y-1.5 transition block"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-extrabold text-slate-900">{u.name} (:{u.port})</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.healthy ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                        {u.healthy ? `LIVE • ${u.latencyMs}ms` : 'OFFLINE'}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] font-bold text-indigo-700">http://localhost:5000{u.path}</div>
                    <p className="text-slate-600">{u.purpose}</p>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: HOSPITAL VS. DOCTOR REVENUE SPLITS */}
        {activeTab === 'REVENUE_SPLITS' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Split className="w-5 h-5 text-emerald-600" />
                  Hospital Account vs. Doctor Account Share Statement
                </h2>
                <p className="text-xs text-slate-500">Served by ACID Core <code className="font-mono font-bold">fintal-finance-svc (:5165)</code> via YARP Gateway</p>
              </div>
            </div>

            {shareStmt && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-4 rounded-xl bg-teal-50 border border-teal-200">
                    <div className="text-teal-700 font-bold">Hospital Account Share</div>
                    <div className="text-xl font-black text-teal-950 mt-1">{canViewAmounts ? formatINR(shareStmt.totalHospitalAccountShare) : '••••'}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200">
                    <div className="text-indigo-700 font-bold">Doctor Accounts Share</div>
                    <div className="text-xl font-black text-indigo-950 mt-1">{canViewAmounts ? formatINR(shareStmt.totalDoctorAccountsShare) : '••••'}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <div className="text-amber-700 font-bold">Trust / Other Share</div>
                    <div className="text-xl font-black text-amber-950 mt-1">{canViewAmounts ? formatINR(shareStmt.totalOtherAccountsShare) : '••••'}</div>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-900 text-white">
                    <div className="text-slate-300 font-bold">Reconciled Revenue Billed</div>
                    <div className="text-xl font-black text-emerald-400 mt-1">{canViewAmounts ? formatINR(shareStmt.totalRevenueBilled) : '••••'}</div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 border-y border-slate-200 text-slate-500 font-bold">
                      <tr>
                        <th className="px-3 py-2.5">Account Name & Code</th>
                        <th className="px-3 py-2.5">Account Type</th>
                        <th className="px-3 py-2.5 text-right">Receipts</th>
                        <th className="px-3 py-2.5 text-right">Cons / Lab Share</th>
                        <th className="px-3 py-2.5 text-right">Gross Earned (₹)</th>
                        <th className="px-3 py-2.5 text-right">Net Payable (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {shareStmt.accountSummaries.map((a) => (
                        <tr key={a.accountId} className="hover:bg-slate-50">
                          <td className="px-3 py-2.5">
                            <div className="font-bold text-slate-900">{a.accountName}</div>
                            <div className="font-mono text-[10px] text-slate-400">{a.accountNumber}</div>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${a.accountType === 'DOCTOR' ? 'bg-indigo-100 text-indigo-800' : 'bg-teal-100 text-teal-800'}`}>
                              {a.accountType}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">{a.receiptCount}</td>
                          <td className="px-3 py-2.5 text-right font-mono text-slate-600">
                            {canViewAmounts ? `${formatINR(a.consultationShare)} / ${formatINR(a.investigationShare)}` : '••••'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">{canViewAmounts ? formatINR(a.grossEarnedShare) : '••••'}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">{canViewAmounts ? formatINR(a.netPayableShare) : '••••'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: ROLE-SCOPED MIS REPORTS (fintal-reports-svc :5174) */}
        {activeTab === 'MIS_REPORTS' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-emerald-600" />
                  Dedicated Reporting Microservice <code className="text-xs font-mono bg-slate-100 text-indigo-800 px-2 py-0.5 rounded-lg">fintal-reports-svc :5174</code>
                </h2>
                <p className="text-xs text-slate-500">Heavy MIS queries execute independently of front-desk billing with full legacy Role RBAC enforcement</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'SCHEME', label: 'PM-JAY / Schemes' },
                    { id: 'DAILY', label: 'Daily Summary (#26/#28)' },
                    { id: 'OPERATOR', label: 'Operator Shift (#29/#68)' },
                    { id: 'SERVICE', label: 'Service-Wise (#45/#46)' },
                  ] as { id: MisSubTab; label: string }[]
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMisTab(t.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                      misTab === t.id ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {!canViewAmounts && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" /> Active role lacks legacy Func #69 — Financial totals masked.
              </div>
            )}

            {misTab === 'SCHEME' && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-y border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-3 py-2.5">Scheme / Patient Group</th>
                      <th className="px-3 py-2.5">Standard Code</th>
                      <th className="px-3 py-2.5 text-right">Patients</th>
                      <th className="px-3 py-2.5 text-right">ABHA Verified</th>
                      <th className="px-3 py-2.5 text-right">Active Bills</th>
                      {canViewAmounts && <th className="px-3 py-2.5 text-right">Total Billed</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schemeRows.map((s) => (
                      <tr key={s.groupId} className={s.schemeCode === 'AB_PMJAY' ? 'bg-emerald-50/70' : ''}>
                        <td className="px-3 py-2.5 font-bold text-slate-900">{s.groupName}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px]">{s.schemeCode}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{s.registeredPatients}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">{s.abhaVerifiedPatients}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{s.activeBillCount}</td>
                        {canViewAmounts && <td className="px-3 py-2.5 text-right font-mono font-bold">{formatINR(s.totalBilledAmount)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {misTab === 'DAILY' && dailyRep && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-slate-500 font-bold">Total Active Bills</div>
                    <div className="text-lg font-black text-slate-900">{dailyRep.totalBills}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                    <div className="text-emerald-700 font-bold">Net Collection</div>
                    <div className="text-lg font-black text-emerald-950">{canViewAmounts ? formatINR(dailyRep.totalNet) : '••••'}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200">
                    <div className="text-teal-700 font-bold">Cash / UPI</div>
                    <div className="text-sm font-black text-teal-950">{canViewAmounts ? `${formatINR(dailyRep.totalCash)} / ${formatINR(dailyRep.totalUpi)}` : '••••'}</div>
                  </div>
                  <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                    <div className="text-indigo-700 font-bold">Card / Credit</div>
                    <div className="text-sm font-black text-indigo-950">{canViewAmounts ? `${formatINR(dailyRep.totalCard)} / ${formatINR(dailyRep.totalCreditOther)}` : '••••'}</div>
                  </div>
                </div>
              </div>
            )}

            {misTab === 'OPERATOR' && opRep && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-y border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-3 py-2.5">Operator / Cashier</th>
                      <th className="px-3 py-2.5 text-right">Active Bills</th>
                      <th className="px-3 py-2.5 text-right">Cancelled</th>
                      {canViewAmounts && <th className="px-3 py-2.5 text-right">Cash</th>}
                      {canViewAmounts && <th className="px-3 py-2.5 text-right">UPI</th>}
                      {canViewAmounts && <th className="px-3 py-2.5 text-right">Net Collection</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {opRep.operatorSummaries.map((o) => (
                      <tr key={o.cashierUserId}>
                        <td className="px-3 py-2.5 font-mono font-bold text-slate-900">{o.cashierUserId}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{o.activeBillCount}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-rose-600">{o.cancelledBillCount}</td>
                        {canViewAmounts && <td className="px-3 py-2.5 text-right font-mono">{formatINR(o.cashCollected)}</td>}
                        {canViewAmounts && <td className="px-3 py-2.5 text-right font-mono">{formatINR(o.upiCollected)}</td>}
                        {canViewAmounts && <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-700">{formatINR(o.netCollection)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {misTab === 'SERVICE' && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 border-y border-slate-200 text-slate-500 font-bold">
                    <tr>
                      <th className="px-3 py-2.5">Category / Dept</th>
                      <th className="px-3 py-2.5">Service Name</th>
                      <th className="px-3 py-2.5 text-right">Bills</th>
                      <th className="px-3 py-2.5 text-right">Qty</th>
                      {canViewAmounts && <th className="px-3 py-2.5 text-right">Net Revenue</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {svcRows.map((r, i) => (
                      <tr key={`${r.serviceName}-${i}`}>
                        <td className="px-3 py-2.5 text-slate-600">{r.categoryName} • {r.departmentName}</td>
                        <td className="px-3 py-2.5 font-bold text-slate-900">{r.serviceName}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{r.billCount}</td>
                        <td className="px-3 py-2.5 text-right font-mono">{r.totalQuantity}</td>
                        {canViewAmounts && <td className="px-3 py-2.5 text-right font-mono font-bold text-slate-900">{formatINR(r.netAmount)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PLATFORM RBAC & SAAS PLANS (rakya-platform-svc :5171) */}
        {activeTab === 'PLATFORM_RBAC' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">
                Legacy 79-Functionality Role Levels — {currentTenant?.hospitalDisplayName} ({roles.length})
              </h3>
              <p className="text-xs text-slate-500">Served from isolated <code className="font-mono font-bold">rakya_platform</code> DB via <code className="font-mono font-bold">rakya-platform-svc (:5171)</code></p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {roles.map((r) => (
                  <div key={r.accessCode} className="p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getRoleBadge(r.accessCode)}`}>L{r.accessCode}</span>
                      <span className="font-bold text-slate-900">{r.description}</span>
                    </div>
                    <span className="font-mono font-bold text-indigo-700">{r.functionalityIds.length} / 79 perms</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">Active Hospital Operators ({users.length})</h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden text-xs">
                {users.map((u) => (
                  <div key={u.userId} className="p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{u.fullName} <span className="font-mono text-slate-500">(@{u.username})</span></div>
                      <div className="text-[11px] text-slate-500">L{u.accessCode}: {u.roleName}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">{u.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
