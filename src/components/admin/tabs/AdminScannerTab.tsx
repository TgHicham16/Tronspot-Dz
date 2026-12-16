/**
 * Admin Security Bot Tab — Scanner TG (`AdminScannerTab.tsx`)
 *
 * Fetches live periodic security audit reports from `/api/scanner-tg/report`,
 * lets the Director trigger an immediate full scan via `POST /api/scanner-tg/run`,
 * and displays active intrusion shield telemetry strictly inside the Admin Panel.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { ScannerTgReport } from '../../../types/marketplace';

interface EncryptionSelfTestResult {
  ok: boolean;
  algorithm: string;
  ciphertextPreview: string;
  tamperBlocked: boolean;
  redactedLogPreview: string;
  checkedAt: string;
}

interface AdminScannerTabProps {
  formatShortDate: (iso: string) => string;
}

export function AdminScannerTab({ formatShortDate }: AdminScannerTabProps) {
  const [report, setReport] = useState<ScannerTgReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [testingCrypto, setTestingCrypto] = useState(false);
  const [cryptoTest, setCryptoTest] = useState<EncryptionSelfTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchReport = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch('/api/scanner-tg/report');
      if (!res.ok) throw new Error('HTTP_' + res.status);
      const data = (await res.json()) as ScannerTgReport;
      setReport(data);
    } catch {
      setError('تعذر الاتصال بخدمة Scanner TG على الخادم حالياً.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchReport();
  }, [fetchReport]);

  async function handleRunNow() {
    setScanning(true);
    setError(null);
    try {
      const res = await fetch('/api/scanner-tg/run', { method: 'POST' });
      if (!res.ok) throw new Error('HTTP_' + res.status);
      const data = (await res.json()) as ScannerTgReport;
      setReport(data);
    } catch {
      setError('تعذر تشغيل فحص Scanner TG اليدوي في هذه اللحظة.');
    } finally {
      setScanning(false);
    }
  }

  async function handleRunCryptoSelfTest() {
    setTestingCrypto(true);
    setError(null);
    try {
      const res = await fetch('/api/security/self-test', { method: 'POST' });
      if (!res.ok) throw new Error('HTTP_' + res.status);
      const data = (await res.json()) as EncryptionSelfTestResult;
      setCryptoTest(data);
    } catch {
      setError('تعذر تشغيل الاختبار المباشر لخزنة التشفير حالياً.');
    } finally {
      setTestingCrypto(false);
    }
  }

  return (
    <div className="space-y-6" data-testid="scanner-tg-panel">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#0B6E4F]" />
            <span>بوت مراقبة الأمان الدوري — Scanner TG</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            يفحص التطبيق والخادم تلقائياً كل 5 دقائق لرصد أي خلل أمني، تسريب مفاتيح، أو محاولات اختراق.
          </p>
        </div>

        <button
          type="button"
          data-testid="scanner-tg-run-btn"
          disabled={scanning}
          onClick={() => void handleRunNow()}
          className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
          <span>{scanning ? 'جاري الفحص الآن...' : 'تشغيل فحص Scanner TG الآن'}</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
          {error}
        </div>
      )}

      {loading && !report ? (
        <div className="p-8 text-center text-sm text-slate-500">جاري تحميل تقرير Scanner TG...</div>
      ) : report ? (
        <>
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <p className="text-xs text-slate-500 font-medium">مؤشر الأمان العام</p>
              <p
                data-testid="scanner-tg-score"
                className={`font-mono tabular-nums text-2xl font-extrabold mt-1 ${
                  report.score >= 90
                    ? 'text-[#0B6E4F]'
                    : report.score >= 70
                    ? 'text-amber-700'
                    : 'text-red-700'
                }`}
              >
                {report.score} / 100
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {report.status === 'healthy'
                  ? 'الحالة: محمي ومستقر'
                  : report.status === 'warning'
                  ? 'الحالة: يتطلب مراجعة'
                  : 'الحالة: تنبيه أمني'}
              </p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <p className="text-xs text-slate-500 font-medium">محاولات اختراق تم صدّها</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-900 mt-1">
                {report.blockedProbesCount}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">حظر تلقائي على مستوى الخادم</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <p className="text-xs text-slate-500 font-medium">حظر الإغراق (Rate Limit)</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-900 mt-1">
                {report.rateLimitHitsCount}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">حماية ضد الطلبات المكثفة</p>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50">
              <p className="text-xs text-slate-500 font-medium">دورات الفحص الدورية</p>
              <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-900 mt-1">
                {report.totalScansCompleted}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>تلقائي كل {report.intervalMinutes} دقائق</span>
              </p>
            </div>
          </div>

          {/* Live Encryption Vault & Tamper-Detection Panel */}
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Lock className="w-4 h-4 text-[#0B6E4F] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    خزنة تشفير بيانات العملاء (AES-256-GCM + HMAC-SHA256)
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    تشفير مصادَق عليه للبيانات الحساسة على الخادم، كشف التلاعب بالسياق (AAD)، وحجب
                    تلقائي لأرقام الهواتف والهويات في السجلات (القانون 18-07).
                  </p>
                </div>
              </div>
              <button
                type="button"
                data-testid="crypto-self-test-btn"
                disabled={testingCrypto}
                onClick={() => void handleRunCryptoSelfTest()}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-emerald-300 text-[#0B6E4F] text-xs font-bold hover:bg-emerald-50 disabled:opacity-50 whitespace-nowrap transition-colors"
              >
                {testingCrypto ? 'جاري اختبار التشفير...' : 'اختبار تشفير حي الآن'}
              </button>
            </div>

            {cryptoTest && (
              <div
                data-testid="crypto-self-test-result"
                className="p-3 rounded-lg bg-white border border-emerald-200 text-xs space-y-1.5"
              >
                <p className="font-bold text-[#0B6E4F] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    نجح اختبار {cryptoTest.algorithm} — تم رفض محاولة التلاعب بالسياق تلقائياً.
                  </span>
                </p>
                <p className="text-slate-600 font-mono text-[11px]" dir="ltr">
                  Ciphertext: {cryptoTest.ciphertextPreview}
                </p>
                <p className="text-slate-600">
                  معاينة السجل المحجوب: <span className="font-mono text-[11px]">{cryptoTest.redactedLogPreview}</span>
                </p>
              </div>
            )}
          </div>

          {/* Live Automated Security Checks */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900">
                نتائج فحوصات الأمان النشطة ({report.checks.length} محاور)
              </h3>
              <span className="text-[11px] text-slate-500">
                آخر فحص: {formatShortDate(report.lastScanAt)}
              </span>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {report.checks.map((check) => (
                <div
                  key={check.id}
                  className="p-4 bg-white flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {check.status === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 text-[#0B6E4F] shrink-0 mt-0.5" />
                    ) : check.status === 'warn' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900">{check.titleAr}</p>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {check.detailAr}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold shrink-0 px-2 py-0.5 rounded ${
                      check.status === 'pass'
                        ? 'bg-emerald-50 text-[#0B6E4F]'
                        : check.status === 'warn'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-red-50 text-red-800'
                    }`}
                  >
                    {check.status === 'pass' ? 'سليم' : check.status === 'warn' ? 'تنبيه' : 'خطر'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Scanner TG Events */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-slate-900">
              سجل مراقبة Scanner TG المباشر
            </h3>
            <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-64 overflow-y-auto">
              {report.recentEvents.length === 0 ? (
                <p className="p-4 text-xs text-slate-500 text-center">
                  لا توجد أحداث أمنية مسجلة حتى الآن.
                </p>
              ) : (
                report.recentEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 bg-white"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-slate-900">{ev.summaryAr}</p>
                      <p className="text-[11px] text-slate-500 font-mono" dir="ltr">
                        {ev.path} · {ev.clientIpMasked}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatShortDate(ev.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
