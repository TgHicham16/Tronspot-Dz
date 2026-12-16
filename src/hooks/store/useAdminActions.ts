/**
 * Admin & Team Control Panel Domain Actions:
 * - RBAC Team member management (add / update / suspend / remove)
 * - Listing moderation (status changes & deletion)
 * - User KYC verification & Blacklist suspension
 * - Report resolution, platform policy settings, and immutable audit logging
 */
import { Dispatch, SetStateAction, useCallback } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { DEMO_USER_ID } from '../../data/seedData';
import {
  AdminPermission,
  AdminRole,
  AuditLogEntry,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  Listing,
  ListingStatus,
  ManagedUser,
  PlatformSettings,
  ReportRecord,
  TeamMember,
  UserPublicProfile,
} from '../../types/marketplace';
import {
  canRemoveTeamMember,
  hasAdminPermission,
  TeamMemberDraft,
  validateTeamMemberInput,
} from '../../utils/admin';
import { mergeSiteContent } from '../../utils/siteContent';
import { ShowToastFn } from './storage';

interface UseAdminActionsDeps {
  isCloudMode: boolean;
  firebaseUser: FirebaseUser | null;
  isCloudAdminVerified: boolean;
  currentUserId: string;
  currentAdminMember: TeamMember | null;
  profileDisplayName: string;
  teamMembers: TeamMember[];
  listings: Listing[];
  managedUsers: ManagedUser[];
  allReports: ReportRecord[];
  platformSettings: PlatformSettings;
  setProfile: Dispatch<SetStateAction<UserPublicProfile>>;
  setDemoListings: Dispatch<SetStateAction<Listing[]>>;
  setDemoTeamMembers: Dispatch<SetStateAction<TeamMember[]>>;
  setDemoManagedUsers: Dispatch<SetStateAction<ManagedUser[]>>;
  setReports: Dispatch<SetStateAction<ReportRecord[]>>;
  setPlatformSettings: Dispatch<SetStateAction<PlatformSettings>>;
  setAuditLogs: Dispatch<SetStateAction<AuditLogEntry[]>>;
  showToast: ShowToastFn;
}

export function useAdminActions(deps: UseAdminActionsDeps) {
  const {
    isCloudMode,
    firebaseUser,
    isCloudAdminVerified,
    currentUserId,
    currentAdminMember,
    profileDisplayName,
    teamMembers,
    listings,
    managedUsers,
    allReports,
    platformSettings,
    setProfile,
    setDemoListings,
    setDemoTeamMembers,
    setDemoManagedUsers,
    setReports,
    setPlatformSettings,
    setAuditLogs,
    showToast,
  } = deps;

  const appendAuditLog = useCallback(
    async (
      actionLabel: string,
      targetLabel: string,
      category: AuditLogEntry['category']
    ) => {
      const actorName = currentAdminMember?.name || profileDisplayName;
      const actorEmail = currentAdminMember?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL;
      const entry: AuditLogEntry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorName,
        actorEmail,
        actionLabel,
        targetLabel,
        category,
        createdAt: new Date().toISOString(),
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 100));
      if (isCloudMode && firebaseUser && isCloudAdminVerified) {
        try {
          await addDoc(collection(db, 'auditLogs'), {
            actorName: actorName.slice(0, 60),
            actorEmail: actorEmail.slice(0, 120),
            actionLabel: actionLabel.slice(0, 160),
            targetLabel: targetLabel.slice(0, 160),
            category,
            createdAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'auditLogs');
        }
      }
    },
    [
      currentAdminMember,
      profileDisplayName,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setAuditLogs,
    ]
  );

  const addTeamMember = useCallback(
    async (draft: TeamMemberDraft): Promise<{ ok: boolean; error?: string }> => {
      if (!hasAdminPermission(currentAdminMember, 'manage_team')) {
        return { ok: false, error: 'لا تملك صلاحية إضافة أعضاء جدد إلى فريق الإدارة.' };
      }
      const check = validateTeamMemberInput(draft, teamMembers);
      if (!check.valid) return { ok: false, error: check.error };

      const nowIso = new Date().toISOString();
      const email = draft.email.trim().toLowerCase();
      const name = draft.name.trim();
      const regionScope = draft.regionScope.trim() || 'كل التراب الوطني (58 ولاية)';
      const newMember: TeamMember = {
        id: `team-${Date.now()}`,
        name,
        email,
        role: draft.role,
        regionScope,
        permissions: draft.permissions,
        status: 'active',
        addedBy: currentAdminMember?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setDemoTeamMembers((prev) => [newMember, ...prev]);

      if (isCloudMode && firebaseUser && isCloudAdminVerified) {
        try {
          await addDoc(collection(db, 'admins'), {
            name,
            email,
            role: draft.role,
            regionScope,
            permissions: draft.permissions,
            status: 'active',
            addedBy: currentAdminMember?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'admins');
        }
      }

      void appendAuditLog('إضافة عضو جديد إلى فريق المشروع', `${name} (${email})`, 'team');
      showToast(`تمت إضافة ${name} إلى فريق الإدارة بصلاحيات مخصصة.`, 'success');
      return { ok: true };
    },
    [
      currentAdminMember,
      teamMembers,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoTeamMembers,
      appendAuditLog,
      showToast,
    ]
  );

  const updateTeamMember = useCallback(
    async (
      memberId: string,
      updates: { role: AdminRole; regionScope: string; permissions: AdminPermission[] }
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!hasAdminPermission(currentAdminMember, 'manage_team')) {
        return { ok: false, error: 'لا تملك صلاحية تعديل صلاحيات الفريق.' };
      }
      const target = teamMembers.find((m) => m.id === memberId);
      if (!target) return { ok: false, error: 'العضو غير موجود.' };
      if (target.role === 'super_admin' && currentAdminMember?.role !== 'super_admin') {
        return { ok: false, error: 'لا يمكن تعديل صلاحيات المدير العام.' };
      }
      if (updates.permissions.length === 0) {
        return { ok: false, error: 'يجب الإبقاء على صلاحية واحدة على الأقل.' };
      }

      const nowIso = new Date().toISOString();
      setDemoTeamMembers((prev) =>
        prev.map((m) =>
          m.id === memberId
            ? {
                ...m,
                role: updates.role,
                regionScope: updates.regionScope.trim() || m.regionScope,
                permissions: updates.permissions,
                updatedAt: nowIso,
              }
            : m
        )
      );

      if (isCloudMode && firebaseUser && isCloudAdminVerified && !memberId.startsWith('team-')) {
        try {
          await updateDoc(doc(db, 'admins', memberId), {
            role: updates.role,
            regionScope: updates.regionScope.trim() || target.regionScope,
            permissions: updates.permissions,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `admins/${memberId}`);
        }
      }

      void appendAuditLog('تحديث دور وصلاحيات عضو فريق', `${target.name} (${target.email})`, 'team');
      showToast(`تم تحديث صلاحيات ${target.name} بنجاح.`, 'success');
      return { ok: true };
    },
    [
      currentAdminMember,
      teamMembers,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoTeamMembers,
      appendAuditLog,
      showToast,
    ]
  );

  const toggleTeamMemberStatus = useCallback(
    async (memberId: string): Promise<{ ok: boolean; error?: string }> => {
      const target = teamMembers.find((m) => m.id === memberId);
      if (!target) return { ok: false, error: 'العضو غير موجود.' };
      const check = canRemoveTeamMember(currentAdminMember, target);
      if (!check.allowed) return { ok: false, error: check.reason };

      const nextStatus: TeamMember['status'] = target.status === 'active' ? 'suspended' : 'active';
      const nowIso = new Date().toISOString();
      setDemoTeamMembers((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, status: nextStatus, updatedAt: nowIso } : m))
      );

      if (isCloudMode && firebaseUser && isCloudAdminVerified && !memberId.startsWith('team-')) {
        try {
          await updateDoc(doc(db, 'admins', memberId), {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `admins/${memberId}`);
        }
      }

      const label = nextStatus === 'suspended' ? 'تجميد صلاحيات عضو فريق' : 'إعادة تفعيل عضو فريق';
      void appendAuditLog(label, `${target.name} (${target.email})`, 'team');
      showToast(
        nextStatus === 'suspended'
          ? `تم تجميد وصول ${target.name} فوراً.`
          : `تمت إعادة تفعيل وصول ${target.name}.`,
        'info'
      );
      return { ok: true };
    },
    [
      teamMembers,
      currentAdminMember,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoTeamMembers,
      appendAuditLog,
      showToast,
    ]
  );

  const removeTeamMember = useCallback(
    async (memberId: string): Promise<{ ok: boolean; error?: string }> => {
      const target = teamMembers.find((m) => m.id === memberId);
      if (!target) return { ok: false, error: 'العضو غير موجود.' };
      const check = canRemoveTeamMember(currentAdminMember, target);
      if (!check.allowed) return { ok: false, error: check.reason };

      setDemoTeamMembers((prev) => prev.filter((m) => m.id !== memberId));
      if (isCloudMode && firebaseUser && isCloudAdminVerified && !memberId.startsWith('team-')) {
        try {
          await deleteDoc(doc(db, 'admins', memberId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `admins/${memberId}`);
        }
      }

      void appendAuditLog('حذف عضو من فريق الإدارة', `${target.name} (${target.email})`, 'team');
      showToast(`تمت إزالة ${target.name} من فريق الإدارة.`, 'info');
      return { ok: true };
    },
    [
      teamMembers,
      currentAdminMember,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoTeamMembers,
      appendAuditLog,
      showToast,
    ]
  );

  const moderateListingStatus = useCallback(
    async (listingId: string, nextStatus: ListingStatus): Promise<{ ok: boolean; error?: string }> => {
      if (!hasAdminPermission(currentAdminMember, 'moderate_listings')) {
        return { ok: false, error: 'لا تملك صلاحية تعديل حالة الإعلانات.' };
      }
      const target = listings.find((l) => l.id === listingId);
      if (!target) return { ok: false, error: 'الإعلان غير موجود.' };

      const nowIso = new Date().toISOString();
      setDemoListings((prev) =>
        prev.map((l) => (l.id === listingId ? { ...l, status: nextStatus, updatedAt: nowIso } : l))
      );

      if (
        isCloudMode &&
        firebaseUser &&
        isCloudAdminVerified &&
        !target.isDemoSeed &&
        !listingId.startsWith('local-')
      ) {
        try {
          await updateDoc(doc(db, 'listings', listingId), {
            status: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `listings/${listingId}`);
        }
      }

      const statusLabels: Record<ListingStatus, string> = {
        open: 'إعادة فتح الإعلان',
        agreed: 'تحديد الإعلان كمغلق بالاتفاق',
        completed: 'تحديد الإعلان كمكتمل',
        cancelled: 'إخفاء وإيقاف الإعلان إدارياً',
      };
      void appendAuditLog(statusLabels[nextStatus], target.title, 'listing');
      showToast(`${statusLabels[nextStatus]}: ${target.title}`, 'info');
      return { ok: true };
    },
    [
      currentAdminMember,
      listings,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoListings,
      appendAuditLog,
      showToast,
    ]
  );

  const deleteListingAdmin = useCallback(
    async (listingId: string): Promise<{ ok: boolean; error?: string }> => {
      if (!hasAdminPermission(currentAdminMember, 'moderate_listings')) {
        return { ok: false, error: 'لا تملك صلاحية حذف الإعلانات.' };
      }
      const target = listings.find((l) => l.id === listingId);
      if (!target) return { ok: false, error: 'الإعلان غير موجود.' };

      setDemoListings((prev) => prev.filter((l) => l.id !== listingId));
      if (
        isCloudMode &&
        firebaseUser &&
        isCloudAdminVerified &&
        !target.isDemoSeed &&
        !listingId.startsWith('local-')
      ) {
        try {
          await deleteDoc(doc(db, 'listings', listingId));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `listings/${listingId}`);
        }
      }

      void appendAuditLog('حذف إعلان نهائياً من المنصة', target.title, 'listing');
      showToast(`تم حذف الإعلان «${target.title}» نهائياً.`, 'warning');
      return { ok: true };
    },
    [
      currentAdminMember,
      listings,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoListings,
      appendAuditLog,
      showToast,
    ]
  );

  const updateUserVerification = useCallback(
    async (uid: string, nextStatus: 'verified' | 'none'): Promise<{ ok: boolean; error?: string }> => {
      if (!hasAdminPermission(currentAdminMember, 'verify_users')) {
        return { ok: false, error: 'لا تملك صلاحية توثيق حسابات المستخدمين.' };
      }
      const target = managedUsers.find((u) => u.uid === uid);
      if (!target) return { ok: false, error: 'الحساب غير موجود.' };

      const isVerified = nextStatus === 'verified';
      const nowIso = new Date().toISOString();

      setDemoManagedUsers((prev) =>
        prev.map((u) =>
          u.uid === uid
            ? { ...u, isVerified, verificationStatus: nextStatus, updatedAt: nowIso }
            : u
        )
      );
      if (uid === currentUserId) {
        setProfile((prev) => ({
          ...prev,
          isVerified,
          verificationStatus: nextStatus,
          updatedAt: nowIso,
        }));
      }
      setDemoListings((prev) =>
        prev.map((l) => (l.ownerId === uid ? { ...l, ownerVerified: isVerified } : l))
      );

      if (
        isCloudMode &&
        firebaseUser &&
        isCloudAdminVerified &&
        !uid.startsWith('seed-') &&
        uid !== DEMO_USER_ID
      ) {
        try {
          await updateDoc(doc(db, 'users', uid), {
            isVerified,
            verificationStatus: nextStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }

      const label = isVerified
        ? 'الموافقة على التوثيق ومنح شارة الموثوقية'
        : 'رفض أو سحب شارة التوثيق';
      void appendAuditLog(label, target.displayName, 'user');
      showToast(
        isVerified
          ? `تم توثيق حساب «${target.displayName}» وإظهار شارة الثقة على إعلاناته.`
          : `تم تحديث حالة توثيق «${target.displayName}».`,
        'success'
      );
      return { ok: true };
    },
    [
      currentAdminMember,
      managedUsers,
      currentUserId,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoManagedUsers,
      setProfile,
      setDemoListings,
      appendAuditLog,
      showToast,
    ]
  );

  const updateUserVipStatus = useCallback(
    async (uid: string, grantVip: boolean): Promise<{ ok: boolean; error?: string }> => {
      if (currentAdminMember?.role !== 'super_admin' || currentAdminMember.status !== 'active') {
        return {
          ok: false,
          error: 'منح أو سحب شارة VIP محصور حصرياً بالمدير العام (المؤسس).',
        };
      }
      const target = managedUsers.find((u) => u.uid === uid);
      if (!target) return { ok: false, error: 'الحساب غير موجود.' };

      const nextVipStatus = grantVip ? 'active' : 'none';
      const nowIso = new Date().toISOString();

      setDemoManagedUsers((prev) =>
        prev.map((u) =>
          u.uid === uid ? { ...u, vipStatus: nextVipStatus, updatedAt: nowIso } : u
        )
      );
      if (uid === currentUserId) {
        setProfile((prev) => ({
          ...prev,
          vipStatus: nextVipStatus,
          updatedAt: nowIso,
        }));
      }
      setDemoListings((prev) =>
        prev.map((l) => (l.ownerId === uid ? { ...l, ownerVip: grantVip } : l))
      );

      if (
        isCloudMode &&
        firebaseUser &&
        isCloudAdminVerified &&
        !uid.startsWith('seed-') &&
        uid !== DEMO_USER_ID
      ) {
        try {
          await updateDoc(doc(db, 'users', uid), {
            vipStatus: nextVipStatus,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }

      const label = grantVip
        ? 'منح شارة VIP حصرياً من المدير العام'
        : 'سحب شارة VIP من الحساب';
      void appendAuditLog(label, target.displayName, 'user');
      showToast(
        grantVip
          ? `تم منح عضوية VIP لحساب «${target.displayName}» وإبراز إعلاناته بالشارة الذهبية.`
          : `تم سحب عضوية VIP من حساب «${target.displayName}».`,
        grantVip ? 'success' : 'info'
      );
      return { ok: true };
    },
    [
      currentAdminMember,
      managedUsers,
      currentUserId,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoManagedUsers,
      setProfile,
      setDemoListings,
      appendAuditLog,
      showToast,
    ]
  );

  const toggleUserSuspension = useCallback(
    async (
      uid: string,
      suspend: boolean,
      reason?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!hasAdminPermission(currentAdminMember, 'manage_blacklist')) {
        return { ok: false, error: 'لا تملك صلاحية إدارة القائمة السوداء.' };
      }
      const target = managedUsers.find((u) => u.uid === uid);
      if (!target) return { ok: false, error: 'الحساب غير موجود.' };

      const nowIso = new Date().toISOString();
      const cleanReason = (reason || 'مخالفة شروط الاستخدام أو عدم الالتزام بالمواعيد').trim();

      setDemoManagedUsers((prev) =>
        prev.map((u) =>
          u.uid === uid
            ? {
                ...u,
                isSuspended: suspend,
                suspensionReason: suspend ? cleanReason : undefined,
                updatedAt: nowIso,
              }
            : u
        )
      );

      if (suspend) {
        setDemoListings((prev) =>
          prev.map((l) =>
            l.ownerId === uid && l.status === 'open' ? { ...l, status: 'cancelled' } : l
          )
        );
      }

      if (
        isCloudMode &&
        firebaseUser &&
        isCloudAdminVerified &&
        !uid.startsWith('seed-') &&
        uid !== DEMO_USER_ID
      ) {
        try {
          await updateDoc(doc(db, 'users', uid), {
            isSuspended: suspend,
            suspensionReason: suspend ? cleanReason : '',
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
        }
      }

      const label = suspend ? 'إدراج حساب في القائمة السوداء وتجميده' : 'رفع الحظر عن الحساب';
      void appendAuditLog(label, target.displayName, 'user');
      showToast(
        suspend
          ? `تم إدراج «${target.displayName}» في القائمة السوداء وإيقاف إعلاناته المفتوحة.`
          : `تم رفع الحظر عن «${target.displayName}».`,
        suspend ? 'warning' : 'info'
      );
      return { ok: true };
    },
    [
      currentAdminMember,
      managedUsers,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setDemoManagedUsers,
      setDemoListings,
      appendAuditLog,
      showToast,
    ]
  );

  const resolveReport = useCallback(
    async (
      reportId: string,
      resolution: 'resolved' | 'dismissed',
      hideTargetListing = false
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!hasAdminPermission(currentAdminMember, 'resolve_reports')) {
        return { ok: false, error: 'لا تملك صلاحية معالجة التبليغات.' };
      }
      const target = allReports.find((r) => r.id === reportId);
      if (!target) return { ok: false, error: 'التبليغ غير موجود.' };

      const resolverEmail = currentAdminMember?.email || BOOTSTRAPPED_SUPER_ADMIN_EMAIL;
      setReports((prev) =>
        prev.map((r) =>
          r.id === reportId ? { ...r, status: resolution, resolvedBy: resolverEmail } : r
        )
      );

      if (hideTargetListing && target.targetListingId) {
        setDemoListings((prev) =>
          prev.map((l) =>
            l.id === target.targetListingId ? { ...l, status: 'cancelled' } : l
          )
        );
      }

      if (
        isCloudMode &&
        firebaseUser &&
        isCloudAdminVerified &&
        !reportId.startsWith('seed-') &&
        !reportId.startsWith('rep-')
      ) {
        try {
          await updateDoc(doc(db, 'reports', reportId), {
            status: resolution,
            resolvedBy: resolverEmail,
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
        }
      }

      const actionLabel = hideTargetListing
        ? 'معالجة التبليغ وإخفاء الإعلان المخالف'
        : resolution === 'resolved'
        ? 'تأكيد معالجة التبليغ'
        : 'إغلاق التبليغ بعد المراجعة';
      void appendAuditLog(actionLabel, `تبليغ #${reportId}`, 'report');
      showToast('تم تحديث حالة التبليغ وتسجيل الإجراء في السجل الإداري.', 'success');
      return { ok: true };
    },
    [
      currentAdminMember,
      allReports,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setReports,
      setDemoListings,
      appendAuditLog,
      showToast,
    ]
  );

  const updatePlatformSettings = useCallback(
    async (updates: Partial<PlatformSettings>): Promise<{ ok: boolean; error?: string }> => {
      if (!hasAdminPermission(currentAdminMember, 'platform_settings')) {
        return { ok: false, error: 'لا تملك صلاحية تعديل إعدادات المنصة العامة.' };
      }
      const nowIso = new Date().toISOString();
      const mergedSiteContent = mergeSiteContent(
        updates.siteContent !== undefined
          ? { ...platformSettings.siteContent, ...updates.siteContent }
          : platformSettings.siteContent
      );
      const next: PlatformSettings = {
        ...platformSettings,
        ...updates,
        announcementBanner:
          updates.announcementBanner !== undefined
            ? updates.announcementBanner.trim().slice(0, 180)
            : platformSettings.announcementBanner,
        siteContent: mergedSiteContent,
        updatedAt: nowIso,
      };
      setPlatformSettings(next);

      if (isCloudMode && firebaseUser && isCloudAdminVerified) {
        try {
          await setDoc(doc(db, 'settings', 'platform'), {
            mandatoryRatingEnabled: next.mandatoryRatingEnabled,
            hidePhonesByDefault: next.hidePhonesByDefault,
            freeLaunchMode: next.freeLaunchMode,
            autoKycEnabled: next.autoKycEnabled,
            announcementBanner: next.announcementBanner,
            siteContent: mergedSiteContent,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'settings/platform');
        }
      }

      const isContentUpdate = updates.siteContent !== undefined;
      void appendAuditLog(
        isContentUpdate
          ? 'تحديث نصوص وعبارات واجهات التطبيق'
          : 'تحديث إعدادات المنصة والسياسات العامة',
        isContentUpdate ? 'لوحة إدارة النصوص والمحتوى' : 'إعدادات Transport Dz',
        'settings'
      );
      showToast(
        isContentUpdate
          ? 'تم حفظ وتطبيق نصوص التطبيق الجديدة بنجاح.'
          : 'تم حفظ إعدادات المنصة وتطبيقها مباشرة.',
        'success'
      );
      return { ok: true };
    },
    [
      currentAdminMember,
      platformSettings,
      isCloudMode,
      firebaseUser,
      isCloudAdminVerified,
      setPlatformSettings,
      appendAuditLog,
      showToast,
    ]
  );

  return {
    appendAuditLog,
    addTeamMember,
    updateTeamMember,
    toggleTeamMemberStatus,
    removeTeamMember,
    moderateListingStatus,
    deleteListingAdmin,
    updateUserVerification,
    updateUserVipStatus,
    toggleUserSuspension,
    resolveReport,
    updatePlatformSettings,
  };
}
