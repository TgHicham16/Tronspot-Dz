/**
 * Role-Adaptive Workspace Theme & Identity Config (`workspaceTheme.ts`)
 *
 * Gives Carriers (السائقين) and Warehouses/Shippers (المستودعات والشركات) two
 * visually distinct uniforms and extensible quick-action toolbars so future
 * role-specific search filters or dispatch buttons can be added cleanly in one file.
 */
import { UserRole, WorkspaceViewMode } from '../types/marketplace';

export interface WorkspaceThemeConfig {
  mode: WorkspaceViewMode;
  labelAr: string;
  shortLabelAr: string;
  subtitleAr: string;
  pageBgClass: string;
  headerBorderClass: string;
  primaryBgClass: string;
  primaryHoverClass: string;
  primaryTextClass: string;
  softSurfaceClass: string;
  softBorderClass: string;
  badgeTextClass: string;
}

export const WORKSPACE_THEMES: Record<WorkspaceViewMode, WorkspaceThemeConfig> = {
  carrier: {
    mode: 'carrier',
    labelAr: 'واجهة السائق والناقل',
    shortLabelAr: 'زي السائق',
    subtitleAr: 'أدوات مخصّصة للبحث السريع عن الشحنات المناسبة لشاحنتك ووضع الروتور فارغ.',
    pageBgClass: 'bg-[#F8FAFC]',
    headerBorderClass: 'border-b-2 border-[#0B6E4F]/25',
    primaryBgClass: 'bg-[#0B6E4F]',
    primaryHoverClass: 'hover:bg-[#09583F]',
    primaryTextClass: 'text-[#0B6E4F]',
    softSurfaceClass: 'bg-emerald-50/70',
    softBorderClass: 'border-emerald-200',
    badgeTextClass: 'text-[#0B6E4F]',
  },
  warehouse: {
    mode: 'warehouse',
    labelAr: 'واجهة المستودعات والشركات',
    shortLabelAr: 'زي المستودعات',
    subtitleAr: 'أدوات مخصّصة لتسيير شحنات المخازن، اختيار الشاحنات المبرّدة والموثّقة، وطلب الحمّالين.',
    pageBgClass: 'bg-[#F3F6FB]',
    headerBorderClass: 'border-b-2 border-[#1E3A5F]/30',
    primaryBgClass: 'bg-[#1E3A5F]',
    primaryHoverClass: 'hover:bg-[#162D4A]',
    primaryTextClass: 'text-[#1E3A5F]',
    softSurfaceClass: 'bg-[#1E3A5F]/[0.06]',
    softBorderClass: 'border-blue-200/90',
    badgeTextClass: 'text-[#1E3A5F]',
  },
};

/**
 * Resolves the default visual workspace mode from the user's account role.
 */
export function resolveDefaultWorkspaceMode(role: UserRole): WorkspaceViewMode {
  return role === 'shipper' ? 'warehouse' : 'carrier';
}

/**
 * Checks whether a user currently holds a Director-granted VIP tier.
 */
export function hasActiveVipTier(vipStatus?: 'none' | 'active'): boolean {
  return vipStatus === 'active';
}
