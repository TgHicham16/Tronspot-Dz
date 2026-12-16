import {
  AdminPermission,
  AdminRole,
  FIELD_LIMITS,
  Listing,
  ManagedUser,
  ReportRecord,
  TeamMember,
} from '../types/marketplace';

export function hasAdminPermission(
  member: TeamMember | null | undefined,
  permission: AdminPermission
): boolean {
  if (!member) return false;
  if (member.status !== 'active') return false;
  if (member.role === 'super_admin') return true;
  return member.permissions.includes(permission);
}

export function canRemoveTeamMember(
  actor: TeamMember | null | undefined,
  target: TeamMember
): { allowed: boolean; reason?: string } {
  if (!actor || actor.status !== 'active') {
    return { allowed: false, reason: 'حسابك غير نشط لتنفيذ هذا الإجراء.' };
  }
  if (!hasAdminPermission(actor, 'manage_team')) {
    return { allowed: false, reason: 'لا تملك صلاحية إدارة أعضاء الفريق.' };
  }
  if (actor.id === target.id || actor.email.toLowerCase() === target.email.toLowerCase()) {
    return { allowed: false, reason: 'لا يمكن للمدير العام حذف أو تجميد حسابه الشخصي.' };
  }
  if (target.role === 'super_admin' && actor.role !== 'super_admin') {
    return { allowed: false, reason: 'لا يمكن تعديل صلاحيات المدير العام.' };
  }
  return { allowed: true };
}

export interface TeamMemberDraft {
  name: string;
  email: string;
  role: AdminRole;
  regionScope: string;
  permissions: AdminPermission[];
}

export function validateTeamMemberInput(
  draft: TeamMemberDraft,
  existingMembers: TeamMember[]
): { valid: boolean; error?: string } {
  const name = draft.name.trim();
  const email = draft.email.trim().toLowerCase();

  if (name.length < 2 || name.length > 60) {
    return { valid: false, error: 'اسم العضو يجب أن يكون بين حرفين و 60 حرفاً.' };
  }
  if (!FIELD_LIMITS.EMAIL_REGEX.test(email) || email.length > 120) {
    return { valid: false, error: 'يرجى إدخال بريد إلكتروني صحيح للعضو.' };
  }
  if (existingMembers.some((m) => m.email.toLowerCase() === email)) {
    return { valid: false, error: 'هذا البريد الإلكتروني مضاف مسبقاً ضمن فريق العمل.' };
  }
  if (draft.permissions.length === 0) {
    return { valid: false, error: 'يرجى تحديد صلاحية واحدة على الأقل للعضو.' };
  }
  return { valid: true };
}

export interface AdminOverviewStats {
  openListingsCount: number;
  emptyReturnOpenCount: number;
  pendingVerificationsCount: number;
  openReportsCount: number;
  activeTeamCount: number;
  blacklistedUsersCount: number;
  topWilayas: { code: string; count: number }[];
}

export function computeAdminStats(
  listings: Listing[],
  users: ManagedUser[],
  reports: ReportRecord[],
  team: TeamMember[]
): AdminOverviewStats {
  const openListings = listings.filter((l) => l.status === 'open');
  const emptyReturnOpenCount = openListings.filter((l) => l.kind === 'empty_return').length;
  const pendingVerificationsCount = users.filter(
    (u) => u.verificationStatus === 'pending'
  ).length;
  const openReportsCount = reports.filter((r) => (r.status || 'open') === 'open').length;
  const activeTeamCount = team.filter((m) => m.status === 'active').length;
  const blacklistedUsersCount = users.filter((u) => Boolean(u.isSuspended)).length;

  const wilayaCounts = new Map<string, number>();
  for (const item of listings) {
    wilayaCounts.set(
      item.originWilayaCode,
      (wilayaCounts.get(item.originWilayaCode) || 0) + 1
    );
  }
  const topWilayas = Array.from(wilayaCounts.entries())
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    openListingsCount: openListings.length,
    emptyReturnOpenCount,
    pendingVerificationsCount,
    openReportsCount,
    activeTeamCount,
    blacklistedUsersCount,
    topWilayas,
  };
}
