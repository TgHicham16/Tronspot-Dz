import { FormEvent, useState } from 'react';
import {
  Check,
  Edit3,
  Lock,
  PauseCircle,
  PlayCircle,
  Shield,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ADMIN_PERMISSIONS,
  ADMIN_ROLE_MAP,
  ADMIN_ROLES,
  AdminPermission,
  AdminRole,
  TeamMember,
} from '../../types/marketplace';
import {
  canRemoveTeamMember,
  hasAdminPermission,
  TeamMemberDraft,
} from '../../utils/admin';

interface TeamManagementPanelProps {
  teamMembers: TeamMember[];
  currentAdminMember: TeamMember | null;
  isCloudMode: boolean;
  simulatedActorId: string | null;
  onSelectSimulatedActor: (id: string | null) => void;
  onAddMember: (draft: TeamMemberDraft) => Promise<{ ok: boolean; error?: string }>;
  onUpdateMember: (
    memberId: string,
    updates: { role: AdminRole; regionScope: string; permissions: AdminPermission[] }
  ) => Promise<{ ok: boolean; error?: string }>;
  onToggleStatus: (memberId: string) => Promise<{ ok: boolean; error?: string }>;
  onRemoveMember: (memberId: string) => Promise<{ ok: boolean; error?: string }>;
}

export function TeamManagementPanel({
  teamMembers,
  currentAdminMember,
  isCloudMode,
  simulatedActorId,
  onSelectSimulatedActor,
  onAddMember,
  onUpdateMember,
  onToggleStatus,
  onRemoveMember,
}: TeamManagementPanelProps) {
  const canManage = hasAdminPermission(currentAdminMember, 'manage_team');

  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('moderator');
  const [regionScope, setRegionScope] = useState('كل التراب الوطني (58 ولاية)');
  const [permissions, setPermissions] = useState<AdminPermission[]>(
    ADMIN_ROLE_MAP.moderator.defaultPermissions
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRole, setEditRole] = useState<AdminRole>('moderator');
  const [editRegion, setEditRegion] = useState('');
  const [editPerms, setEditPerms] = useState<AdminPermission[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);

  function handleRolePresetChange(nextRole: AdminRole) {
    setRole(nextRole);
    setPermissions([...ADMIN_ROLE_MAP[nextRole].defaultPermissions]);
  }

  function togglePerm(list: AdminPermission[], key: AdminPermission): AdminPermission[] {
    return list.includes(key) ? list.filter((p) => p !== key) : [...list, key];
  }

  async function handleAddSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await onAddMember({
        name,
        email,
        role,
        regionScope,
        permissions,
      });
      if (!res.ok) {
        setFormError(res.error || 'تعذر إضافة العضو.');
        return;
      }
      setName('');
      setEmail('');
      setRole('moderator');
      setRegionScope('كل التراب الوطني (58 ولاية)');
      setPermissions([...ADMIN_ROLE_MAP.moderator.defaultPermissions]);
      setShowAddForm(false);
    } finally {
      setSubmitting(false);
    }
  }

  function startEditing(member: TeamMember) {
    setActionError(null);
    setEditingId(member.id);
    setEditRole(member.role);
    setEditRegion(member.regionScope);
    setEditPerms([...member.permissions]);
  }

  async function saveEditing(memberId: string) {
    setActionError(null);
    const res = await onUpdateMember(memberId, {
      role: editRole,
      regionScope: editRegion,
      permissions: editPerms,
    });
    if (!res.ok) {
      setActionError(res.error || 'تعذر حفظ التعديلات.');
      return;
    }
    setEditingId(null);
  }

  async function handleToggle(memberId: string) {
    setActionError(null);
    const res = await onToggleStatus(memberId);
    if (!res.ok && res.error) setActionError(res.error);
  }

  async function handleRemove(memberId: string) {
    setActionError(null);
    const res = await onRemoveMember(memberId);
    if (!res.ok && res.error) setActionError(res.error);
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            إدارة فريق المشروع والصلاحيات
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تحكم كامل في شركائك وموظفي المشروع — أضف أعضاء، حدد دور كل شخص، وجمّد أو اسحب صلاحياته
            فوراً.
          </p>
        </div>

        <button
          type="button"
          disabled={!canManage}
          onClick={() => {
            setFormError(null);
            setShowAddForm((v) => !v);
          }}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          <span>{showAddForm ? 'إغلاق النموذج' : 'إضافة عضو للفريق'}</span>
        </button>
      </div>

      {/* Role Preview Switcher (Demo mode only so Director can inspect team restrictions) */}
      {!isCloudMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
          <div className="flex items-center gap-2 text-slate-700">
            <Shield className="w-4 h-4 text-[#0B6E4F] shrink-0" />
            <span>
              معاينة الصلاحيات بدور:{' '}
              <strong className="text-slate-900">
                {currentAdminMember?.name || 'المدير العام'}
              </strong>
            </span>
          </div>
          <select
            aria-label="تبديل عضو الفريق للمعاينة"
            value={simulatedActorId || currentAdminMember?.id || ''}
            onChange={(e) => onSelectSimulatedActor(e.target.value || null)}
            className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800"
          >
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {ADMIN_ROLE_MAP[m.role].labelAr}
                {m.status === 'suspended' ? ' (مجمّد)' : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      {!canManage && (
        <div className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
          <Lock className="w-4 h-4 shrink-0 text-amber-700" />
          <span>
            حسابك الحالي لا يملك صلاحية «إدارة الفريق والصلاحيات». يمكن للمدير العام فقط إضافة أو
            تعديل أعضاء الفريق.
          </span>
        </div>
      )}

      {/* Add Member Form */}
      {showAddForm && canManage && (
        <form
          onSubmit={handleAddSubmit}
          className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">إضافة متعاون أو شريك جديد</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-700 p-1"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="team-member-name"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                الاسم الكامل للعضو
              </label>
              <input
                id="team-member-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: أمين بن يوسف"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              />
            </div>

            <div>
              <label
                htmlFor="team-member-email"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                البريد الإلكتروني (حساب Google للدخول)
              </label>
              <input
                id="team-member-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="amine@transport.dz"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 text-left focus:outline-none focus:border-[#0B6E4F]"
              />
            </div>

            <div>
              <label
                htmlFor="team-member-role"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                الدور الوظيفي
              </label>
              <select
                id="team-member-role"
                value={role}
                onChange={(e) => handleRolePresetChange(e.target.value as AdminRole)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              >
                {ADMIN_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.labelAr}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                {ADMIN_ROLE_MAP[role].descriptionAr}
              </p>
            </div>

            <div>
              <label
                htmlFor="team-member-scope"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                النطاق الجغرافي / الولايات المكلف بها
              </label>
              <input
                id="team-member-scope"
                type="text"
                value={regionScope}
                onChange={(e) => setRegionScope(e.target.value)}
                placeholder="مثال: الوسط (المسيلة، برج بوعريريج، سطيف)"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200">
            <span className="block text-xs font-semibold text-slate-700">
              الصلاحيات التفصيلية الممنوحة:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {ADMIN_PERMISSIONS.map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-center gap-2 text-xs text-slate-800 cursor-pointer select-none py-1"
                >
                  <input
                    type="checkbox"
                    checked={permissions.includes(perm.key)}
                    onChange={() => setPermissions((prev) => togglePerm(prev, perm.key))}
                    className="w-4 h-4 accent-[#0B6E4F]"
                  />
                  <span>{perm.labelAr}</span>
                </label>
              ))}
            </div>
          </div>

          {formError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] disabled:opacity-50"
            >
              {submitting ? 'جاري الحفظ...' : 'حفظ وإضافة العضو'}
            </button>
          </div>
        </form>
      )}

      {actionError && (
        <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
          {actionError}
        </div>
      )}

      {/* Team Members Table */}
      <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white">
        <table className="w-full text-right text-sm border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">العضو والبريد</th>
              <th className="py-3 px-4">الدور والنطاق الجغرافي</th>
              <th className="py-3 px-4">الصلاحيات</th>
              <th className="py-3 px-4">الحالة</th>
              <th className="py-3 px-4 text-left">التحكم</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {teamMembers.map((member) => {
              const removable = canRemoveTeamMember(currentAdminMember, member);
              const isEditing = editingId === member.id;
              const isSelf =
                currentAdminMember &&
                (currentAdminMember.id === member.id ||
                  currentAdminMember.email.toLowerCase() === member.email.toLowerCase());

              return (
                <tr key={member.id} className="align-top hover:bg-slate-50/50 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <span>{member.name}</span>
                      {isSelf && (
                        <span className="text-[11px] font-medium text-[#0B6E4F]">(أنت)</span>
                      )}
                    </div>
                    <div dir="ltr" className="text-xs text-slate-500 font-mono text-right mt-0.5">
                      {member.email}
                    </div>
                  </td>

                  <td className="py-3.5 px-4">
                    {isEditing ? (
                      <div className="space-y-2">
                        <select
                          aria-label="تعديل الدور"
                          value={editRole}
                          onChange={(e) => {
                            const r = e.target.value as AdminRole;
                            setEditRole(r);
                            setEditPerms([...ADMIN_ROLE_MAP[r].defaultPermissions]);
                          }}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                        >
                          {ADMIN_ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.labelAr}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editRegion}
                          onChange={(e) => setEditRegion(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded border border-slate-300 bg-white text-xs"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="text-xs font-semibold text-slate-800">
                          {ADMIN_ROLE_MAP[member.role].labelAr}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{member.regionScope}</div>
                      </>
                    )}
                  </td>

                  <td className="py-3.5 px-4">
                    {isEditing ? (
                      <div className="grid grid-cols-1 gap-1.5">
                        {ADMIN_PERMISSIONS.map((perm) => (
                          <label
                            key={perm.key}
                            className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={editPerms.includes(perm.key)}
                              onChange={() => setEditPerms((prev) => togglePerm(prev, perm.key))}
                              className="w-3.5 h-3.5 accent-[#0B6E4F]"
                            />
                            <span>{perm.labelAr}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-600 leading-relaxed max-w-[240px]">
                        {member.role === 'super_admin'
                          ? 'جميع الصلاحيات الإدارية الكاملة'
                          : member.permissions
                              .map((p) => ADMIN_PERMISSIONS.find((ap) => ap.key === p)?.labelAr)
                              .filter(Boolean)
                              .join(' · ')}
                      </div>
                    )}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`text-xs font-semibold ${
                        member.status === 'active' ? 'text-[#0B6E4F]' : 'text-red-700'
                      }`}
                    >
                      {member.status === 'active' ? 'نشط' : 'مجمّد'}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap text-left">
                    {isEditing ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void saveEditing(member.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F]"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>حفظ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-2.5 py-1.5 rounded-md border border-slate-300 text-xs text-slate-600 hover:bg-slate-50"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-2">
                        {canManage && member.role !== 'super_admin' && (
                          <button
                            type="button"
                            onClick={() => startEditing(member)}
                            title="تعديل الصلاحيات"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>تعديل</span>
                          </button>
                        )}
                        {removable.allowed && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleToggle(member.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-medium ${
                                member.status === 'active'
                                  ? 'border-amber-200 text-amber-800 hover:bg-amber-50'
                                  : 'border-emerald-200 text-[#0B6E4F] hover:bg-emerald-50'
                              }`}
                            >
                              {member.status === 'active' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5" />
                                  <span>تجميد</span>
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  <span>تفعيل</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRemove(member.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50"
                              aria-label={`حذف ${member.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>حذف</span>
                            </button>
                          </>
                        )}
                        {!removable.allowed && member.role === 'super_admin' && (
                          <span className="text-[11px] text-slate-400">حساب محمي</span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
