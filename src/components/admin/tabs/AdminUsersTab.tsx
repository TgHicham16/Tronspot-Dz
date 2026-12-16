/**
 * Admin Dashboard — Users, KYC Verification & Blacklist Tab (`التوثيق والقائمة السوداء`)
 * Shows automatic & manual KYC status and lets authorized staff approve/revoke badges or suspend accounts.
 */
import { useMemo } from 'react';
import { Ban, CheckCircle2, Crown, ShieldCheck } from 'lucide-react';
import { formatWilayaLabel } from '../../../data/wilayas';
import { ManagedUser } from '../../../types/marketplace';
import { AdminOverviewStats } from '../../../utils/admin';
import { formatArabicCount } from '../../../utils/arabicGrammar';

export type AdminUserFilter = 'all' | 'pending' | 'verified' | 'vip' | 'blacklisted';

interface AdminUsersTabProps {
  managedUsers: ManagedUser[];
  stats: AdminOverviewStats;
  userFilter: AdminUserFilter;
  onChangeFilter: (filter: AdminUserFilter) => void;
  canVerifyUsers: boolean;
  canManageBlacklist: boolean;
  isSuperAdmin: boolean;
  onUpdateUserVerification: (
    uid: string,
    status: 'verified' | 'none'
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdateUserVip: (
    uid: string,
    grantVip: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  onToggleUserSuspension: (
    uid: string,
    suspend: boolean,
    reason?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function AdminUsersTab({
  managedUsers,
  stats,
  userFilter,
  onChangeFilter,
  canVerifyUsers,
  canManageBlacklist,
  isSuperAdmin,
  onUpdateUserVerification,
  onUpdateUserVip,
  onToggleUserSuspension,
}: AdminUsersTabProps) {
  const vipCount = useMemo(
    () => managedUsers.filter((u) => u.vipStatus === 'active').length,
    [managedUsers]
  );

  const filteredUsers = useMemo(() => {
    return managedUsers.filter((u) => {
      if (userFilter === 'pending') return u.verificationStatus === 'pending';
      if (userFilter === 'verified') return u.isVerified;
      if (userFilter === 'vip') return u.vipStatus === 'active';
      if (userFilter === 'blacklisted') return Boolean(u.isSuspended);
      return true;
    });
  }, [managedUsers, userFilter]);

  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            توثيق الحسابات والقائمة السوداء
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            متابعة التوثيق التلقائي (بطاقة التعريف والكارت غريز) ومراجعة الملفات المعلقة وحظر
            الحسابات المخالفة.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'pending', label: `قيد المراجعة (${stats.pendingVerificationsCount})` },
              { id: 'verified', label: 'موثّق' },
              { id: 'vip', label: `VIP (${vipCount})` },
              { id: 'blacklisted', label: `القائمة السوداء (${stats.blacklistedUsersCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => onChangeFilter(f.id)}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap ${
                userFilter === f.id
                  ? 'bg-white text-[#0B6E4F] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-right text-sm border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">الحساب والولاية</th>
              <th className="py-3 px-4">التقييم والرحلات</th>
              <th className="py-3 px-4">مرجع الوثائق وحالة التوثيق</th>
              <th className="py-3 px-4 text-left">القرار الإداري</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredUsers.map((user) => (
              <tr key={user.uid} className="hover:bg-slate-50/50">
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                    <span>{user.displayName}</span>
                    {user.isVerified && (
                      <ShieldCheck className="w-4 h-4 text-[#0B6E4F] shrink-0" />
                    )}
                    {user.vipStatus === 'active' && (
                      <span
                        data-testid={`user-vip-tag-${user.uid}`}
                        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded shrink-0"
                      >
                        <Crown className="w-3 h-3 text-amber-600" />
                        <span>VIP</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {user.role === 'carrier'
                      ? 'صاحب شاحنة'
                      : user.role === 'shipper'
                      ? 'صاحب بضاعة'
                      : 'ناقل وتاجر'}{' '}
                    · {formatWilayaLabel(user.currentWilayaCode)}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-700">
                  <div>
                    ★ {user.ratingAvg.toFixed(1)} ({user.ratingCount})
                  </div>
                  <div className="text-slate-500 mt-0.5">
                    {formatArabicCount(user.completedTrips, 'trip')}
                  </div>
                </td>
                <td className="py-3.5 px-4 text-xs">
                  <div
                    className={`font-semibold ${
                      user.isSuspended
                        ? 'text-red-700'
                        : user.isVerified
                        ? 'text-[#0B6E4F]'
                        : user.verificationStatus === 'pending'
                        ? 'text-amber-700'
                        : 'text-slate-500'
                    }`}
                  >
                    {user.isSuspended
                      ? 'محظور (القائمة السوداء)'
                      : user.isVerified
                      ? user.verificationMethod === 'auto_cni_cg'
                        ? 'موثّق تلقائياً (CNI + كارت غريز)'
                        : user.verificationMethod === 'auto_cni'
                        ? 'موثّق تلقائياً (CNI)'
                        : 'حساب موثّق'
                      : user.verificationStatus === 'pending'
                      ? 'طلب توثيق قيد المراجعة'
                      : 'غير موثّق'}
                  </div>
                  {user.docReferencePreview && (
                    <div dir="ltr" className="text-[11px] font-mono text-slate-500 text-right mt-0.5">
                      {user.docReferencePreview}
                    </div>
                  )}
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap text-left">
                  <div className="inline-flex items-center gap-1.5">
                    {!user.isVerified ? (
                      <button
                        type="button"
                        disabled={!canVerifyUsers}
                        onClick={() => void onUpdateUserVerification(user.uid, 'verified')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] disabled:opacity-40"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>اعتماد التوثيق</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canVerifyUsers}
                        onClick={() => void onUpdateUserVerification(user.uid, 'none')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                      >
                        سحب الشارة
                      </button>
                    )}

                    {user.vipStatus !== 'active' ? (
                      <button
                        type="button"
                        data-testid={`admin-grant-vip-${user.uid}`}
                        disabled={!isSuperAdmin}
                        title={
                          isSuperAdmin
                            ? 'منح شارة VIP حصرياً من المدير العام'
                            : 'منح شارة VIP محصور بالمدير العام فقط'
                        }
                        onClick={() => void onUpdateUserVip(user.uid, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 disabled:opacity-40"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>منح VIP</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`admin-revoke-vip-${user.uid}`}
                        disabled={!isSuperAdmin}
                        title={
                          isSuperAdmin
                            ? 'سحب شارة VIP من هذا الحساب'
                            : 'سحب شارة VIP محصور بالمدير العام فقط'
                        }
                        onClick={() => void onUpdateUserVip(user.uid, false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-40"
                      >
                        <Crown className="w-3.5 h-3.5 text-amber-600" />
                        <span>سحب VIP</span>
                      </button>
                    )}

                    {!user.isSuspended ? (
                      <button
                        type="button"
                        disabled={!canManageBlacklist}
                        onClick={() => void onToggleUserSuspension(user.uid, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>حظر</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canManageBlacklist}
                        onClick={() => void onToggleUserSuspension(user.uid, false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-emerald-200 text-xs font-medium text-[#0B6E4F] hover:bg-emerald-50 disabled:opacity-40"
                      >
                        رفع الحظر
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
