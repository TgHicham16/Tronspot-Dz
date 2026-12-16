/**
 * Admin Dashboard — Overview Tab (`نظرة عامة`)
 * Displays live KPI counters, top active wilayas chart, and recent audit activity.
 */
import { formatWilayaLabel } from '../../../data/wilayas';
import { AuditLogEntry } from '../../../types/marketplace';
import { AdminOverviewStats } from '../../../utils/admin';
import { formatArabicCount } from '../../../utils/arabicGrammar';

interface AdminOverviewTabProps {
  stats: AdminOverviewStats;
  auditLogs: AuditLogEntry[];
  formatShortDate: (iso: string) => string;
  onNavigateSection: (section: 'team' | 'users' | 'reports' | 'settings') => void;
  onFilterPendingUsers: () => void;
}

export function AdminOverviewTab({
  stats,
  auditLogs,
  formatShortDate,
  onNavigateSection,
  onFilterPendingUsers,
}: AdminOverviewTabProps) {
  const maxWilayaCount = stats.topWilayas[0]?.count || 1;

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="font-display text-lg font-bold text-slate-900">
          ملخص نشاط المنصة عبر 58 ولاية
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          أرقام مباشرة من الإعلانات، طلبات التوثيق، التبليغات، وفريق العمل.
        </p>
      </div>

      {/* 4 Tabular KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500 font-medium">إعلانات مفتوحة</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-slate-900 mt-1">
            {stats.openListingsCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            منها {formatArabicCount(stats.emptyReturnOpenCount, 'trip')} روتور فارغ
          </p>
        </div>

        <div className="border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500 font-medium">طلبات توثيق معلقة</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-amber-700 mt-1">
            {stats.pendingVerificationsCount}
          </p>
          <button
            type="button"
            onClick={onFilterPendingUsers}
            className="text-[11px] font-semibold text-[#0B6E4F] hover:underline mt-1"
          >
            مراجعة الملفات ←
          </button>
        </div>

        <div className="border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500 font-medium">تبليغات مفتوحة</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-red-700 mt-1">
            {stats.openReportsCount}
          </p>
          <button
            type="button"
            onClick={() => onNavigateSection('reports')}
            className="text-[11px] font-semibold text-[#0B6E4F] hover:underline mt-1"
          >
            فتح التبليغات ←
          </button>
        </div>

        <div className="border border-slate-200 rounded-lg p-4">
          <p className="text-xs text-slate-500 font-medium">أعضاء الفريق النشطون</p>
          <p className="font-mono tabular-nums text-2xl font-bold text-[#0B6E4F] mt-1">
            {stats.activeTeamCount}
          </p>
          <button
            type="button"
            onClick={() => onNavigateSection('team')}
            className="text-[11px] font-semibold text-[#0B6E4F] hover:underline mt-1"
          >
            إدارة الفريق ←
          </button>
        </div>
      </div>

      {/* Top Wilayas + Recent Audit Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 pt-2">
        <div className="border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">أكثر الولايات نشاطاً في الشحن</h3>
          <div className="space-y-3">
            {stats.topWilayas.map((w) => {
              const pct = Math.max(12, Math.round((w.count / maxWilayaCount) * 100));
              return (
                <div key={w.code} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{formatWilayaLabel(w.code)}</span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {formatArabicCount(w.count, 'listing')}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#0B6E4F] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">آخر الإجراءات الإدارية</h3>
            <button
              type="button"
              onClick={() => onNavigateSection('settings')}
              className="text-xs font-semibold text-[#0B6E4F] hover:underline"
            >
              السجل الكامل
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {auditLogs.slice(0, 4).map((entry) => (
              <div key={entry.id} className="py-2.5 text-xs space-y-0.5">
                <p className="font-semibold text-slate-900">{entry.actionLabel}</p>
                <p className="text-slate-600">{entry.targetLabel}</p>
                <p className="text-[11px] text-slate-400">
                  {entry.actorName} · {formatShortDate(entry.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
