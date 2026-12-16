/**
 * Admin & Team Control Panel Shell (`AdminDashboard`)
 *
 * Routes cleanly between 6 focused sub-modules:
 * - `overview` -> `tabs/AdminOverviewTab.tsx`
 * - `team`     -> `TeamManagementPanel.tsx`
 * - `listings` -> `tabs/AdminListingsTab.tsx`
 * - `users`    -> `tabs/AdminUsersTab.tsx`
 * - `reports`  -> `tabs/AdminReportsTab.tsx`
 * - `settings` -> `tabs/AdminSettingsTab.tsx`
 */
import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  FileWarning,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  Type,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  ADMIN_ROLE_MAP,
  AdminPermission,
  AdminRole,
  AuditLogEntry,
  Listing,
  ListingStatus,
  ManagedUser,
  PlatformSettings,
  ReportRecord,
  TeamMember,
} from '../../types/marketplace';
import { computeAdminStats, hasAdminPermission, TeamMemberDraft } from '../../utils/admin';
import { TeamManagementPanel } from './TeamManagementPanel';
import { AdminOverviewTab } from './tabs/AdminOverviewTab';
import { AdminListingsTab } from './tabs/AdminListingsTab';
import { AdminUserFilter, AdminUsersTab } from './tabs/AdminUsersTab';
import { AdminReportsTab } from './tabs/AdminReportsTab';
import { AdminSettingsTab } from './tabs/AdminSettingsTab';
import { AdminContentTab } from './tabs/AdminContentTab';
import { AdminScannerTab } from './tabs/AdminScannerTab';

type AdminSection =
  | 'overview'
  | 'content'
  | 'scanner'
  | 'team'
  | 'listings'
  | 'users'
  | 'reports'
  | 'settings';

export interface AdminDashboardProps {
  listings: Listing[];
  managedUsers: ManagedUser[];
  reports: ReportRecord[];
  teamMembers: TeamMember[];
  platformSettings: PlatformSettings;
  auditLogs: AuditLogEntry[];
  currentAdminMember: TeamMember | null;
  isCloudMode: boolean;
  simulatedActorId: string | null;
  onSelectSimulatedActor: (id: string | null) => void;
  onAddTeamMember: (draft: TeamMemberDraft) => Promise<{ ok: boolean; error?: string }>;
  onUpdateTeamMember: (
    memberId: string,
    updates: { role: AdminRole; regionScope: string; permissions: AdminPermission[] }
  ) => Promise<{ ok: boolean; error?: string }>;
  onToggleTeamMemberStatus: (memberId: string) => Promise<{ ok: boolean; error?: string }>;
  onRemoveTeamMember: (memberId: string) => Promise<{ ok: boolean; error?: string }>;
  onModerateListingStatus: (
    listingId: string,
    status: ListingStatus
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteListingAdmin: (listingId: string) => Promise<{ ok: boolean; error?: string }>;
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
  onResolveReport: (
    reportId: string,
    resolution: 'resolved' | 'dismissed',
    hideTargetListing?: boolean
  ) => Promise<{ ok: boolean; error?: string }>;
  onUpdatePlatformSettings: (
    updates: Partial<PlatformSettings>
  ) => Promise<{ ok: boolean; error?: string }>;
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ar-DZ', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export function AdminDashboard({
  listings,
  managedUsers,
  reports,
  teamMembers,
  platformSettings,
  auditLogs,
  currentAdminMember,
  isCloudMode,
  simulatedActorId,
  onSelectSimulatedActor,
  onAddTeamMember,
  onUpdateTeamMember,
  onToggleTeamMemberStatus,
  onRemoveTeamMember,
  onModerateListingStatus,
  onDeleteListingAdmin,
  onUpdateUserVerification,
  onUpdateUserVip,
  onToggleUserSuspension,
  onResolveReport,
  onUpdatePlatformSettings,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [userFilter, setUserFilter] = useState<AdminUserFilter>('all');

  const stats = useMemo(
    () => computeAdminStats(listings, managedUsers, reports, teamMembers),
    [listings, managedUsers, reports, teamMembers]
  );

  const canModerateListings = hasAdminPermission(currentAdminMember, 'moderate_listings');
  const canVerifyUsers = hasAdminPermission(currentAdminMember, 'verify_users');
  const canManageBlacklist = hasAdminPermission(currentAdminMember, 'manage_blacklist');
  const canResolveReports = hasAdminPermission(currentAdminMember, 'resolve_reports');
  const canEditSettings = hasAdminPermission(currentAdminMember, 'platform_settings');

  const navSections: {
    id: AdminSection;
    label: string;
    icon: typeof LayoutDashboard;
    count?: number;
  }[] = [
    { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'content', label: 'نصوص التطبيق والمحتوى', icon: Type },
    { id: 'team', label: 'فريق المشروع', icon: Users, count: stats.activeTeamCount },
    { id: 'listings', label: 'مراقبة الإعلانات', icon: Package, count: listings.length },
    {
      id: 'users',
      label: 'التوثيق والقائمة السوداء',
      icon: UserCheck,
      count: stats.pendingVerificationsCount,
    },
    {
      id: 'reports',
      label: 'التبليغات والمنازعات',
      icon: FileWarning,
      count: stats.openReportsCount,
    },
    { id: 'scanner', label: 'أمان Scanner TG', icon: ShieldCheck },
    { id: 'settings', label: 'الإعدادات والسجل', icon: Settings },
  ];

  if (!currentAdminMember || currentAdminMember.status !== 'active') {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
        <h1 className="font-display text-xl font-bold text-slate-900">
          وصول مقيّد — لوحة إدارة Transport Dz
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          هذا الحساب غير مخوّل حالياً للدخول إلى لوحة الإدارة أو تم تجميد صلاحياته من طرف المدير
          العام.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Workspace Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#0B6E4F]">مركز التحكم والإدارة</p>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            لوحة تحكم Transport Dz
          </h1>
        </div>
        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            المشرف الحالي: <strong className="text-slate-900">{currentAdminMember.name}</strong>
          </span>
          <span className="text-slate-400">|</span>
          <span>{ADMIN_ROLE_MAP[currentAdminMember.role].labelAr}</span>
        </div>
      </div>

      {/* Mobile Section Strip */}
      <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1">
        {navSections.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
                active
                  ? 'bg-[#0B6E4F] border-[#0B6E4F] text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
              {typeof item.count === 'number' && item.count > 0 ? ` (${item.count})` : ''}
            </button>
          );
        })}
      </div>

      {/* Desktop 240px Sidebar + Canvas Workspace */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside
          aria-label="أقسام لوحة الإدارة"
          className="hidden lg:block w-60 shrink-0 bg-white border border-slate-200 rounded-xl p-2 space-y-1 sticky top-20"
        >
          {navSections.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[42px] px-3 py-2 rounded-lg flex items-center justify-between text-sm transition-colors ${
                  active
                    ? 'bg-emerald-50/80 text-[#0B6E4F] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-500">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Active Admin Tab Canvas */}
        <section className="flex-1 min-w-0 w-full bg-white border border-slate-200 rounded-xl p-4 sm:p-6">
          {section === 'overview' && (
            <AdminOverviewTab
              stats={stats}
              auditLogs={auditLogs}
              formatShortDate={formatShortDate}
              onNavigateSection={(next) => setSection(next)}
              onFilterPendingUsers={() => {
                setUserFilter('pending');
                setSection('users');
              }}
            />
          )}

          {section === 'content' && (
            <AdminContentTab
              platformSettings={platformSettings}
              canEditSettings={canEditSettings}
              onUpdatePlatformSettings={onUpdatePlatformSettings}
            />
          )}

          {section === 'team' && (
            <TeamManagementPanel
              teamMembers={teamMembers}
              currentAdminMember={currentAdminMember}
              isCloudMode={isCloudMode}
              simulatedActorId={simulatedActorId}
              onSelectSimulatedActor={onSelectSimulatedActor}
              onAddMember={onAddTeamMember}
              onUpdateMember={onUpdateTeamMember}
              onToggleStatus={onToggleTeamMemberStatus}
              onRemoveMember={onRemoveTeamMember}
            />
          )}

          {section === 'listings' && (
            <AdminListingsTab
              listings={listings}
              canModerateListings={canModerateListings}
              onModerateListingStatus={onModerateListingStatus}
              onDeleteListingAdmin={onDeleteListingAdmin}
            />
          )}

          {section === 'users' && (
            <AdminUsersTab
              managedUsers={managedUsers}
              stats={stats}
              userFilter={userFilter}
              onChangeFilter={setUserFilter}
              canVerifyUsers={canVerifyUsers}
              canManageBlacklist={canManageBlacklist}
              isSuperAdmin={currentAdminMember.role === 'super_admin'}
              onUpdateUserVerification={onUpdateUserVerification}
              onUpdateUserVip={onUpdateUserVip}
              onToggleUserSuspension={onToggleUserSuspension}
            />
          )}

          {section === 'reports' && (
            <AdminReportsTab
              reports={reports}
              listings={listings}
              canResolveReports={canResolveReports}
              formatShortDate={formatShortDate}
              onResolveReport={onResolveReport}
            />
          )}

          {section === 'scanner' && (
            <AdminScannerTab formatShortDate={formatShortDate} />
          )}

          {section === 'settings' && (
            <AdminSettingsTab
              platformSettings={platformSettings}
              auditLogs={auditLogs}
              canEditSettings={canEditSettings}
              formatShortDate={formatShortDate}
              onUpdatePlatformSettings={onUpdatePlatformSettings}
            />
          )}
        </section>
      </div>
    </div>
  );
}
