/**
 * Admin Dashboard — Reports & Disputes Tab (`التبليغات والمنازعات`)
 * Resolves abuse/no-show reports and optionally hides the offending listing in one click.
 */
import { Listing, REPORT_REASONS, ReportRecord } from '../../../types/marketplace';

interface AdminReportsTabProps {
  reports: ReportRecord[];
  listings: Listing[];
  canResolveReports: boolean;
  formatShortDate: (iso: string) => string;
  onResolveReport: (
    reportId: string,
    resolution: 'resolved' | 'dismissed',
    hideTargetListing?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function AdminReportsTab({
  reports,
  listings,
  canResolveReports,
  formatShortDate,
  onResolveReport,
}: AdminReportsTabProps) {
  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-slate-200">
        <h2 className="font-display text-lg font-bold text-slate-900">التبليغات والمنازعات</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          معالجة بلاغات عدم الحضور أو الإعلانات الوهمية مع إمكانية إخفاء الإعلان المخالف بنقرة
          واحدة.
        </p>
      </div>

      {reports.length === 0 ? (
        <p className="text-sm text-slate-500 py-8 text-center">لا توجد تبليغات مسجلة حالياً.</p>
      ) : (
        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
          {reports.map((rep) => {
            const status = rep.status || 'open';
            const reasonLabel =
              REPORT_REASONS.find((r) => r.value === rep.reason)?.labelAr || rep.reason;
            const targetListing = listings.find((l) => l.id === rep.targetListingId);

            return (
              <div
                key={rep.id}
                className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`font-bold ${
                        status === 'open'
                          ? 'text-red-700'
                          : status === 'resolved'
                          ? 'text-[#0B6E4F]'
                          : 'text-slate-500'
                      }`}
                    >
                      {status === 'open'
                        ? 'تبليغ مفتوح'
                        : status === 'resolved'
                        ? 'تمت المعالجة'
                        : 'مغلق'}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="font-semibold text-slate-900">{reasonLabel}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-slate-500">{formatShortDate(rep.createdAt)}</span>
                  </div>
                  <p className="text-sm text-slate-800">{rep.details}</p>
                  {targetListing && (
                    <p className="text-xs text-slate-500">
                      الإعلان المعني: <strong>{targetListing.title}</strong>
                    </p>
                  )}
                </div>

                {status === 'open' ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!canResolveReports}
                      onClick={() => void onResolveReport(rep.id, 'resolved', true)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-40 whitespace-nowrap"
                    >
                      حل وإخفاء الإعلان
                    </button>
                    <button
                      type="button"
                      disabled={!canResolveReports}
                      onClick={() => void onResolveReport(rep.id, 'resolved', false)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-emerald-200 text-[#0B6E4F] text-xs font-semibold hover:bg-emerald-50 disabled:opacity-40 whitespace-nowrap"
                    >
                      تمت المعالجة
                    </button>
                    <button
                      type="button"
                      disabled={!canResolveReports}
                      onClick={() => void onResolveReport(rep.id, 'dismissed', false)}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-50 disabled:opacity-40 whitespace-nowrap"
                    >
                      إغلاق
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400 whitespace-nowrap">
                    عولج بواسطة {rep.resolvedBy || 'الإدارة'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
