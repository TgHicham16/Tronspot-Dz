import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { Conversation } from '../types/marketplace';

interface MandatoryRatingModalProps {
  conversation: Conversation;
  currentUserId: string;
  onClose: () => void;
  onSubmitRating: (
    conv: Conversation,
    stars: number,
    comment: string,
    punctualityOk: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  onCancelDeal: (conv: Conversation, reason: string) => Promise<{ ok: boolean; error?: string }>;
}

export function MandatoryRatingModal({
  conversation,
  currentUserId,
  onClose,
  onSubmitRating,
  onCancelDeal,
}: MandatoryRatingModalProps) {
  const [mode, setMode] = useState<'rate' | 'cancel'>('rate');
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [punctualityOk, setPunctualityOk] = useState(true);
  const [cancelReason, setCancelReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const partnerName =
    conversation.ownerId === currentUserId
      ? conversation.bidderName
      : conversation.ownerName;

  async function handleRate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onSubmitRating(conversation, stars, comment, punctualityOk);
      if (!res.ok) {
        setError(res.error || 'تعذر حفظ التقييم.');
      } else {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onCancelDeal(conversation, cancelReason);
      if (!res.ok) {
        setError(res.error || 'تعذر تسجيل الإلغاء.');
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
      aria-labelledby="mandatory-rating-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="mandatory-rating-title" className="font-display text-lg font-bold text-slate-900">
            تقييم العملية: {partnerName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التقييم"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
            الإعلان: <strong className="text-slate-900">{conversation.listingTitle}</strong>. تقييمك
            الصادق يحمي التجار والسائقين ويرفع مصداقية الجميع في Transport Dz.
          </p>

          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setMode('rate');
                setError(null);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                mode === 'rate' ? 'bg-white text-[#0B6E4F] shadow-xs' : 'text-slate-600'
              }`}
            >
              تمت عملية النقل (تقييم)
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('cancel');
                setError(null);
              }}
              className={`min-h-[40px] rounded-lg text-xs font-semibold transition-colors ${
                mode === 'cancel' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              لم تتم العملية (ذكر السبب)
            </button>
          </div>

          {mode === 'rate' ? (
            <form onSubmit={handleRate} className="space-y-4">
              <div>
                <span className="block text-sm font-semibold text-slate-800 mb-2">
                  كم نجمة تمنح لـ {partnerName}؟
                </span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-label={`تقييم ${value} نجوم`}
                      onClick={() => setStars(value)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border border-slate-200 hover:border-amber-400 transition-colors"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          value <= stars
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="mr-2 text-sm font-bold text-slate-800 tabular-nums">
                    {stars} / 5
                  </span>
                </div>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={punctualityOk}
                  onChange={(e) => setPunctualityOk(e.target.checked)}
                  className="w-4 h-4 accent-[#0B6E4F]"
                />
                <span className="text-sm text-slate-800">
                  التزم بالموعد والاتفاق المبدئي بكل مصداقية
                </span>
              </label>

              <div>
                <label
                  htmlFor="rating-comment"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  رأيك المختصر (سيظهر في ملف الطرف الآخر)
                </label>
                <textarea
                  id="rating-comment"
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="مثال: تعامل راقٍ والتزام دقيق بالوقت وحفظ البضاعة."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-60"
              >
                {submitting ? 'جاري حفظ التقييم...' : 'إرسال التقييم وفتح الإعلانات الجديدة'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleCancel} className="space-y-4">
              <div>
                <label
                  htmlFor="cancel-reason"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  لماذا لم تكتمل عملية النقل؟
                </label>
                <textarea
                  id="cancel-reason"
                  rows={3}
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="مثال: تم تأجيل موعد الشحن من طرف المصنع أو تعذر حضور الشاحنة."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                />
              </div>

              {error && (
                <p role="alert" className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? 'جاري التوثيق...' : 'تأكيد إلغاء الاتفاق وفك قفل الحساب'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
