'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Users,
  KeyRound,
  Crown,
  Lock,
  CheckCircle2,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import {
  fintalApi,
  FintalApiError,
  TenantLicenseDto,
  UserAccountDto,
  RoleAccessDto,
  FunctionalityDto,
} from '@/data/fintalApi';
import { FUNC, hasAnyFunc } from '@/data/rbacUtils';

interface RbacUsersPanelProps {
  hospitalId: number;
  license: TenantLicenseDto | null;
  activeUser: UserAccountDto | null;
  onOpenPackageModal: () => void;
  onRequireUpgrade: (reason: string, requiredTier: string) => void;
  onUsersUpdated: () => void;
  onAuthenticatedUser: (user: UserAccountDto) => void;
}

export default function RbacUsersPanel({
  hospitalId,
  license,
  activeUser,
  onOpenPackageModal,
  onRequireUpgrade,
  onUsersUpdated,
  onAuthenticatedUser,
}: RbacUsersPanelProps) {
  const [users, setUsers] = useState<UserAccountDto[]>([]);
  const [roles, setRoles] = useState<RoleAccessDto[]>([]);
  const [funcs, setFuncs] = useState<FunctionalityDto[]>([]);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  // User Form
  const [uName, setUName] = useState('');
  const [uFull, setUFull] = useState('');
  const [uPass, setUPass] = useState('desk123');
  const [uRole, setURole] = useState(2);
  const [uEmail, setUEmail] = useState('');

  // Role Permission Editor
  const [selectedRoleCode, setSelectedRoleCode] = useState<number>(2);
  const [roleNameEdit, setRoleNameEdit] = useState('');
  const [roleFuncIds, setRoleFuncIds] = useState<number[]>([]);

  // Real Credential Sign-In Test
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');

  const canRbac = !!license?.features?.multi_user_rbac;
  const canManageUsers = hasAnyFunc(activeUser, FUNC.USER_ACCOUNTS);
  const canManageRoles = hasAnyFunc(activeUser, FUNC.USER_LEVELS);
  const canManagePlan = hasAnyFunc(activeUser, FUNC.HOSPITAL_INFO, FUNC.USER_LEVELS);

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

  const loadRbac = useCallback(async () => {
    try {
      const [u, r, f] = await Promise.all([
        fintalApi.getUsers(hospitalId),
        fintalApi.getRoles(hospitalId),
        fintalApi.getFunctionalities(hospitalId),
      ]);
      setUsers(u);
      setRoles(r);
      setFuncs(f);
      if (r.length > 0) {
        const pick = r.find((x) => x.accessCode === selectedRoleCode) || r[0];
        setSelectedRoleCode(pick.accessCode);
        setRoleNameEdit(pick.description);
        setRoleFuncIds(pick.functionalityIds);
      }
      if (u.length > 0 && !loginUser) setLoginUser(u[0].username);
    } catch (e) {
      console.error(e);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hospitalId]);

  useEffect(() => {
    loadRbac();
  }, [loadRbac]);

  const handleCreateUser = async () => {
    if (!uName.trim() || !uFull.trim()) return;
    try {
      await fintalApi.saveUser(hospitalId, {
        username: uName.trim(),
        fullName: uFull.trim(),
        password: uPass,
        accessCode: uRole,
        email: uEmail.trim() || undefined,
        status: 'Active',
      });
      setUName('');
      setUFull('');
      setUEmail('');
      notify('ok', 'Staff user account created.');
      await loadRbac();
      onUsersUpdated();
    } catch (e) {
      handleApiError(e);
    }
  };

  const handleSaveRole = async () => {
    try {
      await fintalApi.saveRole(hospitalId, {
        accessCode: selectedRoleCode,
        description: roleNameEdit,
        functionalityIds: roleFuncIds,
      });
      notify('ok', `Role permissions updated for '${roleNameEdit}'.`);
      await loadRbac();
      onUsersUpdated();
    } catch (e) {
      handleApiError(e);
    }
  };

  const handleVerifyLogin = async () => {
    try {
      const res = await fintalApi.login(hospitalId, loginUser, loginPass);
      if (res.success && res.user) {
        onAuthenticatedUser(res.user);
        notify('ok', `${res.message} Active Role: ${res.user.roleName}`);
        setLoginPass('');
      }
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Login failed.');
    }
  };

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

      {/* Package & Quota Summary Strip */}
      {license && (
        <div className="bg-gradient-to-r from-slate-900 to-teal-950 text-white rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Crown className="w-5 h-5 text-amber-300" />
              <span className="text-base font-black">{license.packageDisplayName}</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                {license.licenseStatus}
              </span>
            </div>
            <p className="text-xs text-teal-200 mt-1">
              Users: <b>{license.quotas.activeUsers}/{license.quotas.maxUsers}</b> • Buildings:{' '}
              <b>{license.quotas.activeBuildings}/{license.quotas.maxBuildings}</b> • Wards:{' '}
              <b>{license.quotas.activeWards}/{license.quotas.maxWards}</b> • Receipts Remaining:{' '}
              <b>{license.quotas.receiptsRemaining.toLocaleString('en-IN')}</b>
            </p>
          </div>
          {canManagePlan && (
            <button
              onClick={onOpenPackageModal}
              className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shrink-0"
            >
              Manage Plan / Upgrade / Top-Up Pack
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Staff User Accounts (Requires Func #22) */}
        {canManageUsers ? (
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-teal-600" />
              Hospital Staff Login Accounts ({users.filter((u) => u.status === 'Active').length}/{license?.quotas.maxUsers ?? 1})
            </h3>
            {!canRbac && (
              <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                <Lock className="w-3 h-3" /> Starter: 1-User Limit
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 text-xs">
            <input placeholder="Username *" value={uName} onChange={(e) => setUName(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2" />
            <input placeholder="Full Name *" value={uFull} onChange={(e) => setUFull(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2" />
            <input type="password" placeholder="Password" value={uPass} onChange={(e) => setUPass(e.target.value)} className="border border-slate-300 rounded-lg px-2.5 py-2" />
            <select value={uRole} onChange={(e) => setURole(Number(e.target.value))} className="border border-slate-300 rounded-lg px-2 py-2 bg-white">
              {roles.map((r) => (
                <option key={r.accessCode} value={r.accessCode}>
                  {r.description}
                </option>
              ))}
            </select>
            <button onClick={handleCreateUser} className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold px-3 py-2">
              + Add User
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-[11px] text-slate-500 border-b">
                <tr>
                  <th className="px-3 py-2 text-left">Username</th>
                  <th className="px-3 py-2 text-left">Full Name</th>
                  <th className="px-3 py-2 text-left">Role / User Level</th>
                  <th className="px-3 py-2 text-center">Permissions</th>
                  <th className="px-3 py-2 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.userId} className="hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono font-bold text-slate-900">{u.username}</td>
                    <td className="px-3 py-2 font-semibold">{u.fullName}</td>
                    <td className="px-3 py-2">{u.roleName}</td>
                    <td className="px-3 py-2 text-center">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-bold text-[10px]">{u.functionalityIds.length} funcs</span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {u.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        ) : (
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 flex items-center gap-3 text-slate-600 text-xs">
            <Lock className="w-5 h-5 text-rose-500 shrink-0" />
            <div>
              <div className="font-bold text-slate-900 text-sm">Staff Account Administration Restricted (Func #22)</div>
              <p className="mt-0.5">Your active role (<b>{activeUser?.roleName}</b>) cannot create or modify staff user accounts. You may switch operator credentials on the right.</p>
            </div>
          </div>
        )}

        {/* Real Credential Sign-In Box */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 h-fit">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-teal-600" /> Staff Credential Sign-In
          </h3>
          <p className="text-[11px] text-slate-500">
            Verify hospital user credentials directly against <code>rt_user_accounts</code> & switch active RBAC session (demo passwords: <code>admin123</code>, <code>desk123</code>, <code>fin123</code>, <code>starter123</code>).
          </p>
          <div className="space-y-2 text-xs">
            <input placeholder="Username" value={loginUser} onChange={(e) => setLoginUser(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            <input type="password" placeholder="Password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2" />
            <button onClick={handleVerifyLogin} className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1.5">
              <LogIn className="w-3.5 h-3.5" /> Authenticate & Switch Operator
            </button>
          </div>
        </div>
      </div>

      {/* Role Permissions Matrix (79 Functionalities — Requires Func #67) */}
      {canManageRoles && (
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600" />
            Role / User-Level Permission Matrix (Legacy 79 Functionalities)
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={selectedRoleCode}
              onChange={(e) => {
                const code = Number(e.target.value);
                setSelectedRoleCode(code);
                const r = roles.find((x) => x.accessCode === code);
                if (r) {
                  setRoleNameEdit(r.description);
                  setRoleFuncIds(r.functionalityIds);
                }
              }}
              className="text-xs border border-slate-300 rounded-lg px-3 py-1.5 bg-white font-semibold"
            >
              {roles.map((r) => (
                <option key={r.accessCode} value={r.accessCode}>
                  Level {r.accessCode}: {r.description}
                </option>
              ))}
            </select>
            <button
              onClick={handleSaveRole}
              className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
            >
              Save Role Permissions
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto p-1">
          {funcs.map((f) => {
            const checked = roleFuncIds.includes(f.functionalityId);
            return (
              <label
                key={f.functionalityId}
                className={`flex items-center gap-2 p-2 rounded-lg border text-[11px] cursor-pointer ${
                  checked ? 'bg-teal-50 border-teal-300 text-teal-950 font-semibold' : 'border-slate-200 text-slate-600'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setRoleFuncIds((prev) =>
                      prev.includes(f.functionalityId)
                        ? prev.filter((x) => x !== f.functionalityId)
                        : [...prev, f.functionalityId]
                    )
                  }
                />
                <span className="font-mono text-[10px] text-slate-400">#{f.functionalityId}</span>
                <span className="truncate">{f.functionalityName}</span>
              </label>
            );
          })}
        </div>
      </div>
      )}
    </div>
  );
}
