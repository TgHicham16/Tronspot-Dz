import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { Listing, REPORT_REASONS, ReportReason } from '../types/marketplace';

interface ReportModalProps {
  listing: Listing;
  onClose: () => void;
  onSubmit: (
    listing: Listing,
    reason: ReportReason,
    details: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function ReportModal({ listing, onClose, onSubmit }: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason>('fake_listing');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onSubmit(listing, reason, details);
      if (!res.ok) {
        setError(res.error || 'تعذر إرسال التبليغ.');
      } else {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="report-modal-title" className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <Flag className="w-4 h-4 text-red-600" />
            <span>تبليغ عن إعلان أو مخالفة</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التبليغ"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600">
            الإعلان المعني: <strong className="text-slate-900">{listing.title}</strong>
          </p>

          <div>
            <label htmlFor="report-reason" className="block text-sm font-semibold text-slate-800 mb-1">
              سبب التبليغ
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value as ReportReason)}
              className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.labelAr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-details" className="block text-sm font-semibold text-slate-800 mb-1">
              تفاصيل إضافية
            </label>
            <textarea
              id="report-details"
              rows={3}
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="صف المشكلة بوضوح لمساعدة الإدارة في تحديث القائمة السوداء..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[42px] px-5 py-2 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-60"
            >
              {submitting ? 'جاري الإرسال...' : 'إرسال التبليغ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
