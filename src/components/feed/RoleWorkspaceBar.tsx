/**
 * Role-Adaptive Workspace Bar (`RoleWorkspaceBar.tsx`)
 *
 * Displays the active visual uniform («زي السائق» in Emerald vs «زي المستودعات» in Royal Indigo)
 * and renders tailored quick-action buttons for each persona, plus a quick BETA VIP trial entry.
 */
import {
  Building2,
  Compass,
  Crown,
  MapPin,
  PackagePlus,
  Repeat,
  Snowflake,
  Truck,
  Users,
} from 'lucide-react';
import { TRUCK_TYPE_MAP, TruckType, VipStatus, WorkspaceViewMode } from '../../types/marketplace';
import { WORKSPACE_THEMES } from '../../utils/workspaceTheme';

interface RoleWorkspaceBarProps {
  workspaceMode: WorkspaceViewMode;
  driverTruckType?: TruckType;
  vipStatus?: VipStatus;
  onChangeWorkspaceMode: (mode: WorkspaceViewMode) => void;
  onQuickDriverReturnMode: () => void;
  onQuickDriverMatchMyTruck: () => void;
  onQuickDriverNearby100: () => void;
  onQuickDriverPostReturn: () => void;
  onQuickWarehousePostFreight: () => void;
  onQuickWarehouseFrigo: () => void;
  onQuickWarehouseLoaders: () => void;
  onQuickWarehouseSemi: () => void;
  onOpenVipModal: () => void;
}

export function RoleWorkspaceBar({
  workspaceMode,
  driverTruckType,
  vipStatus,
  onChangeWorkspaceMode,
  onQuickDriverReturnMode,
  onQuickDriverMatchMyTruck,
  onQuickDriverNearby100,
  onQuickDriverPostReturn,
  onQuickWarehousePostFreight,
  onQuickWarehouseFrigo,
  onQuickWarehouseLoaders,
  onQuickWarehouseSemi,
  onOpenVipModal,
}: RoleWorkspaceBarProps) {
  const theme = WORKSPACE_THEMES[workspaceMode];
  const truckLabel = driverTruckType ? TRUCK_TYPE_MAP[driverTruckType].shortAr : 'شاحنتي';
  const isVipActive = vipStatus === 'active';

  return (
    <section
      data-testid="role-workspace-bar"
      data-workspace-mode={workspaceMode}
      className={`rounded-2xl border ${theme.softBorderClass} ${theme.softSurfaceClass} p-4 sm:p-5 space-y-3.5 transition-colors`}
    >
      {/* Top Row: Distinct Identity + Instant Mode Switcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl ${theme.primaryBgClass} text-white flex items-center justify-center shrink-0 shadow-xs`}
          >
            {workspaceMode === 'carrier' ? (
              <Truck className="w-5 h-5" />
            ) : (
              <Building2 className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                {theme.labelAr}
              </h2>
              <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                نسخة BETA
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">{theme.subtitleAr}</p>
          </div>
        </div>

        {/* Visual Uniform Switcher */}
        <div
          role="group"
          aria-label="تبديل زي الواجهة بين السائق والمستودعات"
          className="inline-flex items-center p-1 rounded-xl bg-white border border-slate-200 self-start md:self-auto shrink-0"
        >
          <button
            type="button"
            data-testid="switch-mode-carrier"
            onClick={() => onChangeWorkspaceMode('carrier')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              workspaceMode === 'carrier'
                ? 'bg-[#0B6E4F] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>زي السائق</span>
          </button>
          <button
            type="button"
            data-testid="switch-mode-warehouse"
            onClick={() => onChangeWorkspaceMode('warehouse')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              workspaceMode === 'warehouse'
                ? 'bg-[#1E3A5F] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>زي المستودعات</span>
          </button>
        </div>
      </div>

      {/* Tailored Role Quick-Action Buttons */}
      <div className="pt-3 border-t border-slate-200/70 flex flex-wrap items-center gap-2">
        {workspaceMode === 'carrier' ? (
          <>
            <button
              type="button"
              data-testid="carrier-action-return-radar"
              onClick={onQuickDriverReturnMode}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] inline-flex items-center gap-1.5 transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>رادار الروتور فارغ</span>
            </button>
            <button
              type="button"
              data-testid="carrier-action-my-truck"
              onClick={onQuickDriverMatchMyTruck}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-emerald-200 text-slate-800 text-xs font-semibold hover:border-[#0B6E4F] hover:text-[#0B6E4F] inline-flex items-center gap-1.5 transition-colors"
            >
              <Truck className="w-3.5 h-3.5 text-[#0B6E4F]" />
              <span>شحنات تطابق ({truckLabel})</span>
            </button>
            <button
              type="button"
              onClick={onQuickDriverNearby100}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-emerald-200 text-slate-800 text-xs font-semibold hover:border-[#0B6E4F] hover:text-[#0B6E4F] inline-flex items-center gap-1.5 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5 text-[#0B6E4F]" />
              <span>شحنات ضمن 100 كم</span>
            </button>
            <button
              type="button"
              onClick={onQuickDriverPostReturn}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-semibold hover:bg-amber-50 inline-flex items-center gap-1.5 transition-colors"
            >
              <Repeat className="w-3.5 h-3.5 text-amber-700" />
              <span>أعلن عن روتور فارغ</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              data-testid="warehouse-action-post"
              onClick={onQuickWarehousePostFreight}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#1E3A5F] text-white text-xs font-semibold hover:bg-[#162D4A] inline-flex items-center gap-1.5 transition-colors"
            >
              <PackagePlus className="w-3.5 h-3.5" />
              <span>إرسال شحنة من المستودع</span>
            </button>
            <button
              type="button"
              data-testid="warehouse-action-frigo"
              onClick={onQuickWarehouseFrigo}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-blue-200 text-slate-800 text-xs font-semibold hover:border-[#1E3A5F] hover:text-[#1E3A5F] inline-flex items-center gap-1.5 transition-colors"
            >
              <Snowflake className="w-3.5 h-3.5 text-[#1E3A5F]" />
              <span>شاحنات مبردة (Frigo)</span>
            </button>
            <button
              type="button"
              onClick={onQuickWarehouseLoaders}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-blue-200 text-slate-800 text-xs font-semibold hover:border-[#1E3A5F] hover:text-[#1E3A5F] inline-flex items-center gap-1.5 transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-[#1E3A5F]" />
              <span>مع حمّالين للتحميل والتفريغ</span>
            </button>
            <button
              type="button"
              onClick={onQuickWarehouseSemi}
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-white border border-blue-200 text-slate-800 text-xs font-semibold hover:border-[#1E3A5F] hover:text-[#1E3A5F] inline-flex items-center gap-1.5 transition-colors"
            >
              <Truck className="w-3.5 h-3.5 text-[#1E3A5F]" />
              <span>سيمي رومورك للشحن الثقيل</span>
            </button>
          </>
        )}

        {/* VIP Status / Info Entry (Director-Granted Only) */}
        <button
          type="button"
          data-testid="open-vip-beta-btn"
          onClick={onOpenVipModal}
          className="mr-auto min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <Crown className="w-3.5 h-3.5 text-amber-600" />
          <span>{isVipActive ? 'شريك VIP معتمد' : 'عضوية VIP'}</span>
        </button>
      </div>
    </section>
  );
}
