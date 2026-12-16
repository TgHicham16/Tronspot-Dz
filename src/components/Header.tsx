import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  MapPin,
  MessageSquare,
  Package,
  Plus,
  Repeat,
  Shield,
  User,
} from 'lucide-react';
import { formatWilayaLabel } from '../data/wilayas';
import { WorkspaceViewMode } from '../types/marketplace';
import { formatDzd, ListingWithDistance } from '../utils/logistics';
import { WORKSPACE_THEMES } from '../utils/workspaceTheme';
import { BrandLogo } from './brand/BrandLogo';

export type ActiveTab = 'freight' | 'empty_return' | 'messages' | 'profile' | 'admin';

interface HeaderProps {
  activeTab: ActiveTab;
  workspaceMode?: WorkspaceViewMode;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenPostModal: () => void;
  pendingRatingsCount: number;
  conversationsCount: number;
  currentWilayaCode: string;
  nearbyAlerts: ListingWithDistance[];
  onSelectAlertListing: (listing: ListingWithDistance) => void;
  showAdminTab?: boolean;
}

export function Header({
  activeTab,
  workspaceMode = 'carrier',
  onSelectTab,
  onOpenPostModal,
  conversationsCount,
  currentWilayaCode,
  nearbyAlerts,
  onSelectAlertListing,
  showAdminTab = true,
}: HeaderProps) {
  const theme = WORKSPACE_THEMES[workspaceMode];
  const [alertsOpen, setAlertsOpen] = useState(false);
  const alertsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    }
    if (alertsOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [alertsOpen]);

  const baseNavItems: { id: ActiveTab; label: string; mobileLabel: string; icon: typeof Package }[] = [
    { id: 'freight', label: 'البضائع', mobileLabel: 'البضائع', icon: Package },
    { id: 'empty_return', label: 'الروتور فارغ', mobileLabel: 'روتور فارغ', icon: Repeat },
    { id: 'messages', label: 'المحادثات', mobileLabel: 'المحادثات', icon: MessageSquare },
    { id: 'profile', label: 'ملفي', mobileLabel: 'ملفي', icon: User },
  ];

  const navItems = showAdminTab
    ? [...baseNavItems, { id: 'admin' as const, label: 'الإدارة', mobileLabel: 'الإدارة', icon: Shield }]
    : baseNavItems;

  return (
    <>
      <header className={`sticky top-0 z-30 bg-white/95 backdrop-blur-md ${theme.headerBorderClass} transition-colors`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-6">
          {/* Zone 1: Official Transport Dz Brand Emblem + BETA Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('freight')}
            className="whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] rounded-lg"
          >
            <BrandLogo size="sm" showSubtitle={false} showBeta accentVariant={workspaceMode} />
          </button>

          {/* Zone 2: Clean single-line navigation links (Desktop) */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] rounded ${
                    isActive
                      ? 'text-[#0B6E4F] font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {item.id === 'messages' && conversationsCount > 0 && (
                    <span className="mr-1.5 text-xs tabular-nums text-slate-400">
                      ({conversationsCount})
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 right-0 left-0 h-0.5 bg-[#0B6E4F]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Proximity Radar Alerts + Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <div ref={alertsRef} className="relative">
              <button
                type="button"
                data-testid="proximity-alerts-btn"
                onClick={() => setAlertsOpen((prev) => !prev)}
                aria-expanded={alertsOpen}
                aria-label="تنبيهات الإعلانات القريبة من موقعك"
                className="relative inline-flex items-center justify-center min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-[#0B6E4F]/40 hover:text-[#0B6E4F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F]"
              >
                <Bell className="w-4 h-4 shrink-0" />
                {nearbyAlerts.length > 0 && (
                  <span className="absolute -top-1.5 -left-1.5 min-w-[20px] h-5 px-1 rounded-full bg-[#0B6E4F] text-white text-[10px] font-bold tabular-nums flex items-center justify-center shadow-xs">
                    {nearbyAlerts.length}
                  </span>
                )}
              </button>

              {alertsOpen && (
                <div
                  data-testid="proximity-alerts-popover"
                  className="absolute left-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-slate-200 shadow-xl z-50 overflow-hidden"
                >
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                      <MapPin className="w-3.5 h-3.5 text-[#0B6E4F]" />
                      <span>رادار القرب ({formatWilayaLabel(currentWilayaCode)})</span>
                    </div>
                    <span className="text-[11px] font-mono text-[#0B6E4F] font-semibold tabular-nums">
                      نطاق 100 كم
                    </span>
                  </div>

                  {nearbyAlerts.length === 0 ? (
                    <div className="p-5 text-center text-xs text-slate-500">
                      لا توجد إعلانات مفتوحة حالياً ضمن 100 كم من ولايتك. غيّر ولاية تواجدك أو وسّع البحث.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {nearbyAlerts.slice(0, 6).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setAlertsOpen(false);
                            onSelectAlertListing(item);
                          }}
                          className="w-full text-right px-4 py-3 hover:bg-emerald-50/50 transition-colors flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span
                              className={
                                item.kind === 'empty_return'
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-[#0B6E4F] font-semibold'
                              }
                            >
                              {item.kind === 'empty_return' ? 'روتور فارغ قريب' : 'بضاعة قريبة منك'}
                            </span>
                            <span className="font-mono tabular-nums text-slate-500">
                              {item.distanceFromUserKm === 0
                                ? 'نفس الولاية'
                                : `${item.distanceFromUserKm} كم`}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-slate-900 line-clamp-1">
                            {item.title}
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                            <span className="inline-flex items-center gap-1 truncate">
                              <span>{formatWilayaLabel(item.originWilayaCode)}</span>
                              <ArrowLeft className="w-3 h-3 text-[#0B6E4F] shrink-0" />
                              <span>{formatWilayaLabel(item.destinationWilayaCode)}</span>
                            </span>
                            <span className="font-mono font-semibold text-slate-800 tabular-nums shrink-0">
                              {formatDzd(item.suggestedPriceDzd)}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onOpenPostModal}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 sm:px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0B6E4F]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>نشر إعلان</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Android-Style Bottom Tab Bar */}
      <nav
        aria-label="التنقل السفلي للهاتف"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 h-14 grid ${
          showAdminTab ? 'grid-cols-5' : 'grid-cols-4'
        } items-center`}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive ? 'text-[#0B6E4F] font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[11px] leading-none whitespace-nowrap">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
