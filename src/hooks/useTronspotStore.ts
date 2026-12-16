/**
 * Central Application Store Orchestrator (`useTronspotStore`)
 *
 * Responsibilities:
 * 1. Manages Firebase Auth state & demo/cloud fallback persistence.
 * 2. Subscribes to public & admin-gated Firestore real-time collections.
 * 3. Composes focused domain action hooks:
 *    - `useMarketplaceActions` (listings, chat, offers, deals, ratings, reports)
 *    - `useKycActions`         (profile, wilaya preference, automatic KYC)
 *    - `useAdminActions`       (RBAC team, moderation, blacklist, settings, audit)
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_DEMO_PROFILE,
  DEFAULT_PLATFORM_SETTINGS,
  DEMO_USER_ID,
  SEED_AUDIT_LOGS,
  SEED_CONVERSATIONS,
  SEED_LISTINGS,
  SEED_MANAGED_USERS,
  SEED_RATINGS,
  SEED_REPORTS,
  SEED_TEAM_MEMBERS,
} from '../data/seedData';
import {
  AdminPermission,
  AdminRole,
  AuditLogEntry,
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  ChatMessage,
  Conversation,
  Listing,
  ManagedUser,
  PlatformSettings,
  RatingRecord,
  ReportReason,
  ReportRecord,
  TeamMember,
  TruckType,
  UserPrivateContact,
  UserPublicProfile,
  UserRole,
} from '../types/marketplace';
import { canUserPostOrBid } from '../utils/logistics';
import { readStorage, STORAGE_KEYS, ToastTone, toIso, writeStorage } from './store/storage';
import { useMarketplaceActions } from './store/useMarketplaceActions';
import { useKycActions } from './store/useKycActions';
import { useAdminActions } from './store/useAdminActions';
import { mergeSiteContent } from '../utils/siteContent';

export function useTronspotStore() {
  // ---- 1. Authentication State ----
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // ---- 2. Domain Entity State (Demo + Cloud Sync) ----
  const [profile, setProfile] = useState<UserPublicProfile>(() => {
    const stored = readStorage(STORAGE_KEYS.PROFILE, DEFAULT_DEMO_PROFILE);
    if (stored.displayName === 'زائر Tronspot Dz') {
      return { ...stored, displayName: 'زائر Transport Dz' };
    }
    return stored;
  });
  const [privateContact, setPrivateContact] = useState<UserPrivateContact>(() =>
    readStorage(STORAGE_KEYS.CONTACT, {
      uid: DEMO_USER_ID,
      phone: '0550 48 29 10',
      email: '',
      idDocReference: '',
      updatedAt: new Date().toISOString(),
    })
  );

  const [demoListings, setDemoListings] = useState<Listing[]>(() =>
    readStorage(STORAGE_KEYS.LISTINGS, SEED_LISTINGS)
  );
  const [cloudListings, setCloudListings] = useState<Listing[]>([]);

  const [demoConversations, setDemoConversations] = useState<Conversation[]>(() =>
    readStorage(STORAGE_KEYS.CONVERSATIONS, SEED_CONVERSATIONS)
  );
  const [cloudConversations, setCloudConversations] = useState<Conversation[]>([]);
  const [cloudMessagesMap, setCloudMessagesMap] = useState<Record<string, ChatMessage[]>>({});

  const [demoRatings, setDemoRatings] = useState<RatingRecord[]>(() => {
    const stored = readStorage(STORAGE_KEYS.RATINGS, SEED_RATINGS);
    const existingIds = new Set(stored.map((r) => r.id));
    const missingSeeds = SEED_RATINGS.filter((r) => !existingIds.has(r.id));
    return missingSeeds.length > 0 ? [...stored, ...missingSeeds] : stored;
  });
  const [cloudRatings, setCloudRatings] = useState<RatingRecord[]>([]);

  const [reports, setReports] = useState<ReportRecord[]>(() =>
    readStorage(STORAGE_KEYS.REPORTS, SEED_REPORTS)
  );
  const [cloudReports, setCloudReports] = useState<ReportRecord[]>([]);

  const [demoTeamMembers, setDemoTeamMembers] = useState<TeamMember[]>(() =>
    readStorage(STORAGE_KEYS.TEAM, SEED_TEAM_MEMBERS)
  );
  const [cloudTeamMembers, setCloudTeamMembers] = useState<TeamMember[]>([]);
  const [isCloudAdminVerified, setIsCloudAdminVerified] = useState(false);
  const [simulatedActorId, setSimulatedActorId] = useState<string | null>(null);

  const [demoManagedUsers, setDemoManagedUsers] = useState<ManagedUser[]>(() =>
    readStorage(STORAGE_KEYS.MANAGED_USERS, SEED_MANAGED_USERS)
  );
  const [cloudManagedUsers, setCloudManagedUsers] = useState<ManagedUser[]>([]);

  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(() => {
    const stored = readStorage(STORAGE_KEYS.SETTINGS, DEFAULT_PLATFORM_SETTINGS);
    return {
      ...DEFAULT_PLATFORM_SETTINGS,
      ...stored,
      siteContent: mergeSiteContent(stored.siteContent),
    };
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    readStorage(STORAGE_KEYS.AUDIT_LOGS, SEED_AUDIT_LOGS)
  );
  const [cloudAuditLogs, setCloudAuditLogs] = useState<AuditLogEntry[]>([]);

  const [toast, setToast] = useState<{ text: string; tone: ToastTone } | null>(null);

  const showToast = useCallback((text: string, tone: ToastTone = 'success') => {
    setToast({ text, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const isCloudMode = Boolean(firebaseUser);
  const currentUserId = firebaseUser?.uid ?? DEMO_USER_ID;

  // ---- 3. Local Fallback Persistence ----
  useEffect(() => {
    if (!isCloudMode) writeStorage(STORAGE_KEYS.PROFILE, profile);
  }, [isCloudMode, profile]);

  useEffect(() => {
    if (!isCloudMode) writeStorage(STORAGE_KEYS.CONTACT, privateContact);
  }, [isCloudMode, privateContact]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.LISTINGS, demoListings);
  }, [demoListings]);

  useEffect(() => {
    if (!isCloudMode) writeStorage(STORAGE_KEYS.CONVERSATIONS, demoConversations);
  }, [isCloudMode, demoConversations]);

  useEffect(() => {
    if (!isCloudMode) writeStorage(STORAGE_KEYS.RATINGS, demoRatings);
  }, [isCloudMode, demoRatings]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.REPORTS, reports);
  }, [reports]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.TEAM, demoTeamMembers);
  }, [demoTeamMembers]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.MANAGED_USERS, demoManagedUsers);
  }, [demoManagedUsers]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.SETTINGS, platformSettings);
  }, [platformSettings]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.AUDIT_LOGS, auditLogs);
  }, [auditLogs]);

  // ---- 4. Firebase Auth Listener & Profile Bootstrap ----
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (!user) {
        setProfile(readStorage(STORAGE_KEYS.PROFILE, DEFAULT_DEMO_PROFILE));
        setPrivateContact(
          readStorage(STORAGE_KEYS.CONTACT, {
            uid: DEMO_USER_ID,
            phone: '0550 48 29 10',
            email: '',
            idDocReference: '',
            updatedAt: new Date().toISOString(),
          })
        );
        return;
      }

      const userPath = `users/${user.uid}`;
      const contactPath = `users/${user.uid}/private/contact`;
      try {
        const userSnap = await getDoc(doc(db, 'users', user.uid));
        if (userSnap.exists()) {
          const data = userSnap.data();
          setProfile({
            uid: user.uid,
            displayName: String(data.displayName || user.displayName || 'مستخدم Transport Dz'),
            role: (data.role as UserRole) || 'both',
            currentWilayaCode: String(data.currentWilayaCode || '28'),
            truckType: data.truckType as TruckType | undefined,
            truckCapacityTons:
              typeof data.truckCapacityTons === 'number' ? data.truckCapacityTons : undefined,
            truckPlatePrefix:
              typeof data.truckPlatePrefix === 'string' ? data.truckPlatePrefix : undefined,
            operatingWilayas: Array.isArray(data.operatingWilayas)
              ? (data.operatingWilayas as string[])
              : ['28', '16'],
            isVerified: Boolean(data.isVerified),
            verificationStatus:
              (data.verificationStatus as UserPublicProfile['verificationStatus']) || 'none',
            verificationMethod: data.verificationMethod as UserPublicProfile['verificationMethod'],
            kycScore: typeof data.kycScore === 'number' ? data.kycScore : undefined,
            kycReceipt: typeof data.kycReceipt === 'string' ? data.kycReceipt : undefined,
            vipStatus: data.vipStatus === 'active' ? 'active' : 'none',
            ratingAvg: typeof data.ratingAvg === 'number' ? data.ratingAvg : 5.0,
            ratingCount: typeof data.ratingCount === 'number' ? data.ratingCount : 0,
            completedTrips: typeof data.completedTrips === 'number' ? data.completedTrips : 0,
            disclaimerAccepted: Boolean(data.disclaimerAccepted),
            createdAt: toIso(data.createdAt),
            updatedAt: toIso(data.updatedAt),
          });
        } else {
          const displayName = (user.displayName || 'مستخدم جديد').slice(0, 60);
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            displayName,
            role: 'both',
            currentWilayaCode: '28',
            truckType: 'camion_2_5t',
            truckCapacityTons: 4,
            truckPlatePrefix: '28',
            operatingWilayas: ['28', '34', '19', '16'],
            isVerified: false,
            verificationStatus: 'none',
            ratingAvg: 5,
            ratingCount: 0,
            completedTrips: 0,
            disclaimerAccepted: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile({
            uid: user.uid,
            displayName,
            role: 'both',
            currentWilayaCode: '28',
            truckType: 'camion_2_5t',
            truckCapacityTons: 4,
            truckPlatePrefix: '28',
            operatingWilayas: ['28', '34', '19', '16'],
            isVerified: false,
            verificationStatus: 'none',
            ratingAvg: 5,
            ratingCount: 0,
            completedTrips: 0,
            disclaimerAccepted: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        }

        const contactSnap = await getDoc(doc(db, 'users', user.uid, 'private', 'contact'));
        if (contactSnap.exists()) {
          const c = contactSnap.data();
          setPrivateContact({
            uid: user.uid,
            phone: String(c.phone || '0550 00 00 00'),
            email: String(c.email || user.email || ''),
            idDocReference: String(c.idDocReference || ''),
            updatedAt: toIso(c.updatedAt),
          });
        } else {
          setPrivateContact({
            uid: user.uid,
            phone: '0550 48 29 10',
            email: user.email || '',
            idDocReference: '',
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (error) {
        if (String(error).includes('private')) {
          handleFirestoreError(error, OperationType.GET, contactPath);
        } else {
          handleFirestoreError(error, OperationType.GET, userPath);
        }
      }
    });

    return unsub;
  }, []);

  // ---- 5. Public & Participant Firestore Subscriptions ----
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const unsubListings = onSnapshot(
      query(collection(db, 'listings'), where('visibility', '==', 'public'), limit(50)),
      (snap) => {
        const items: Listing[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            ownerId: String(data.ownerId),
            ownerName: String(data.ownerName),
            ownerVerified: Boolean(data.ownerVerified),
            ownerVip: Boolean(data.ownerVip),
            ownerRating: Number(data.ownerRating ?? 5),
            kind: data.kind === 'empty_return' ? 'empty_return' : 'freight',
            title: String(data.title),
            description: String(data.description),
            originWilayaCode: String(data.originWilayaCode),
            originCommune: data.originCommune ? String(data.originCommune) : undefined,
            destinationWilayaCode: String(data.destinationWilayaCode),
            destinationCommune: data.destinationCommune
              ? String(data.destinationCommune)
              : undefined,
            truckType: (data.truckType as TruckType) || 'camion_2_5t',
            weightTons: Number(data.weightTons ?? 1),
            needsLoaders: Boolean(data.needsLoaders),
            suggestedPriceDzd:
              typeof data.suggestedPriceDzd === 'number' ? data.suggestedPriceDzd : undefined,
            departureDate: String(data.departureDate || ''),
            status: (data.status as Listing['status']) || 'open',
            agreedPartnerId: data.agreedPartnerId ? String(data.agreedPartnerId) : undefined,
            visibility: 'public',
            offersCount: Number(data.offersCount ?? 0),
            createdAt: toIso(data.createdAt),
            updatedAt: toIso(data.updatedAt),
          };
        });
        setCloudListings(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'listings')
    );

    const unsubConvs = onSnapshot(
      query(collection(db, 'conversations'), where('participantIds', 'array-contains', uid), limit(30)),
      (snap) => {
        const items: Conversation[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            listingId: String(data.listingId),
            listingTitle: String(data.listingTitle),
            listingKind: data.listingKind === 'empty_return' ? 'empty_return' : 'freight',
            ownerId: String(data.ownerId),
            ownerName: String(data.ownerName),
            bidderId: String(data.bidderId),
            bidderName: String(data.bidderName),
            participantIds: [String(data.ownerId), String(data.bidderId)],
            proposedPriceDzd: Number(data.proposedPriceDzd ?? 0),
            availabilityNote: data.availabilityNote ? String(data.availabilityNote) : undefined,
            ownerSharedPhone: data.ownerSharedPhone ? String(data.ownerSharedPhone) : undefined,
            bidderSharedPhone: data.bidderSharedPhone ? String(data.bidderSharedPhone) : undefined,
            dealStatus: (data.dealStatus as Conversation['dealStatus']) || 'negotiating',
            ownerRated: Boolean(data.ownerRated),
            bidderRated: Boolean(data.bidderRated),
            cancelReason: data.cancelReason ? String(data.cancelReason) : undefined,
            lastMessageText: String(data.lastMessageText || ''),
            createdAt: toIso(data.createdAt),
            updatedAt: toIso(data.updatedAt),
          };
        });
        setCloudConversations(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'conversations')
    );

    void getDocs(query(collection(db, 'ratings'), where('visibility', '==', 'public'), limit(50)))
      .then((snap) => {
        const items: RatingRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            conversationId: String(data.conversationId),
            listingId: String(data.listingId),
            fromUserId: String(data.fromUserId),
            fromUserName: String(data.fromUserName),
            toUserId: String(data.toUserId),
            stars: Number(data.stars ?? 5),
            comment: String(data.comment || ''),
            punctualityOk: Boolean(data.punctualityOk),
            visibility: 'public',
            createdAt: toIso(data.createdAt),
          };
        });
        setCloudRatings(items);
      })
      .catch((error) => handleFirestoreError(error, OperationType.LIST, 'ratings'));

    const unsubSettings = onSnapshot(
      doc(db, 'settings', 'platform'),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setPlatformSettings({
          mandatoryRatingEnabled: Boolean(d.mandatoryRatingEnabled ?? true),
          hidePhonesByDefault: Boolean(d.hidePhonesByDefault ?? true),
          freeLaunchMode: Boolean(d.freeLaunchMode ?? true),
          autoKycEnabled: Boolean(d.autoKycEnabled ?? true),
          announcementBanner: String(d.announcementBanner || ''),
          siteContent: mergeSiteContent(
            d.siteContent && typeof d.siteContent === 'object'
              ? (d.siteContent as Record<string, unknown>)
              : undefined
          ),
          updatedAt: toIso(d.updatedAt),
        });
      },
      () => {
        // Fallback silently to defaults if settings doc not yet initialized
      }
    );

    let cancelled = false;
    const checkCloudAdmin = async () => {
      const isDirectorEmail =
        firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase() &&
        firebaseUser.emailVerified;
      if (isDirectorEmail) {
        if (!cancelled) setIsCloudAdminVerified(true);
        return;
      }
      try {
        const adminSnap = await getDoc(doc(db, 'admins', uid));
        if (!cancelled && adminSnap.exists() && adminSnap.data().status === 'active') {
          setIsCloudAdminVerified(true);
        } else if (!cancelled) {
          setIsCloudAdminVerified(false);
        }
      } catch {
        if (!cancelled) setIsCloudAdminVerified(false);
      }
    };
    void checkCloudAdmin();

    return () => {
      cancelled = true;
      unsubListings();
      unsubConvs();
      unsubSettings();
    };
  }, [authReady, firebaseUser]);

  // ---- 6. Admin-Only Firestore Subscriptions ----
  useEffect(() => {
    if (!authReady || !firebaseUser || !isCloudAdminVerified) {
      setCloudTeamMembers([]);
      setCloudManagedUsers([]);
      setCloudReports([]);
      setCloudAuditLogs([]);
      return;
    }

    const unsubTeam = onSnapshot(
      query(collection(db, 'admins'), limit(50)),
      (snap) => {
        const items: TeamMember[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            uid: data.uid ? String(data.uid) : undefined,
            name: String(data.name || ''),
            email: String(data.email || ''),
            role: (data.role as AdminRole) || 'support',
            regionScope: String(data.regionScope || 'كل الولايات'),
            permissions: Array.isArray(data.permissions)
              ? (data.permissions as AdminPermission[])
              : [],
            status: data.status === 'suspended' ? 'suspended' : 'active',
            addedBy: String(data.addedBy || BOOTSTRAPPED_SUPER_ADMIN_EMAIL),
            createdAt: toIso(data.createdAt),
            updatedAt: toIso(data.updatedAt),
          };
        });
        setCloudTeamMembers(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'admins')
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), limit(100)),
      (snap) => {
        const items: ManagedUser[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            displayName: String(data.displayName || 'مستخدم'),
            role: (data.role as UserRole) || 'both',
            currentWilayaCode: String(data.currentWilayaCode || '28'),
            truckType: data.truckType as TruckType | undefined,
            truckCapacityTons:
              typeof data.truckCapacityTons === 'number' ? data.truckCapacityTons : undefined,
            truckPlatePrefix:
              typeof data.truckPlatePrefix === 'string' ? data.truckPlatePrefix : undefined,
            isVerified: Boolean(data.isVerified),
            verificationStatus:
              (data.verificationStatus as UserPublicProfile['verificationStatus']) || 'none',
            verificationMethod: data.verificationMethod as UserPublicProfile['verificationMethod'],
            kycScore: typeof data.kycScore === 'number' ? data.kycScore : undefined,
            vipStatus: data.vipStatus === 'active' ? 'active' : 'none',
            ratingAvg: typeof data.ratingAvg === 'number' ? data.ratingAvg : 5,
            ratingCount: typeof data.ratingCount === 'number' ? data.ratingCount : 0,
            completedTrips: typeof data.completedTrips === 'number' ? data.completedTrips : 0,
            disclaimerAccepted: Boolean(data.disclaimerAccepted),
            isSuspended: Boolean(data.isSuspended),
            suspensionReason: data.suspensionReason ? String(data.suspensionReason) : undefined,
            createdAt: toIso(data.createdAt),
            updatedAt: toIso(data.updatedAt),
          };
        });
        setCloudManagedUsers(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );

    const unsubReports = onSnapshot(
      query(collection(db, 'reports'), limit(60)),
      (snap) => {
        const items: ReportRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            reporterId: String(data.reporterId || ''),
            targetListingId: String(data.targetListingId || ''),
            targetUserId: String(data.targetUserId || ''),
            reason: (data.reason as ReportReason) || 'other',
            details: String(data.details || ''),
            status: (data.status as ReportRecord['status']) || 'open',
            resolvedBy: data.resolvedBy ? String(data.resolvedBy) : undefined,
            createdAt: toIso(data.createdAt),
          };
        });
        setCloudReports(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'reports')
    );

    const unsubAudit = onSnapshot(
      query(collection(db, 'auditLogs'), limit(60)),
      (snap) => {
        const items: AuditLogEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              actorName: String(data.actorName || ''),
              actorEmail: String(data.actorEmail || ''),
              actionLabel: String(data.actionLabel || ''),
              targetLabel: String(data.targetLabel || ''),
              category: (data.category as AuditLogEntry['category']) || 'settings',
              createdAt: toIso(data.createdAt),
            };
          })
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setCloudAuditLogs(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'auditLogs')
    );

    return () => {
      unsubTeam();
      unsubUsers();
      unsubReports();
      unsubAudit();
    };
  }, [authReady, firebaseUser, isCloudAdminVerified]);

  // ---- 7. Derived & Merged Selectors ----
  const listings = useMemo(() => {
    if (!isCloudMode) return demoListings;
    const cloudIds = new Set(cloudListings.map((l) => l.id));
    return [...cloudListings, ...demoListings.filter((s) => s.isDemoSeed && !cloudIds.has(s.id))];
  }, [isCloudMode, cloudListings, demoListings]);

  const conversations = useMemo(() => {
    if (!isCloudMode) return demoConversations;
    const mappedCloud = cloudConversations.map((c) => ({
      ...c,
      messages: cloudMessagesMap[c.id] || [],
    }));
    const demoOnly = demoConversations.filter((c) => c.id.startsWith('local-'));
    return [...mappedCloud, ...demoOnly].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }, [isCloudMode, cloudConversations, cloudMessagesMap, demoConversations]);

  const ratings = useMemo(() => {
    return isCloudMode ? [...cloudRatings, ...SEED_RATINGS] : demoRatings;
  }, [isCloudMode, cloudRatings, demoRatings]);

  const teamMembers = useMemo(() => {
    if (!isCloudAdminVerified) return demoTeamMembers;
    const emails = new Set(cloudTeamMembers.map((m) => m.email.toLowerCase()));
    return [
      ...cloudTeamMembers,
      ...demoTeamMembers.filter((m) => !emails.has(m.email.toLowerCase())),
    ];
  }, [isCloudAdminVerified, cloudTeamMembers, demoTeamMembers]);

  const managedUsers = useMemo(() => {
    const base = isCloudAdminVerified
      ? [
          ...cloudManagedUsers,
          ...demoManagedUsers.filter((u) => !cloudManagedUsers.some((c) => c.uid === u.uid)),
        ]
      : demoManagedUsers;
    if (!base.some((u) => u.uid === profile.uid)) {
      return [
        {
          ...profile,
          docReferencePreview: privateContact.idDocReference || undefined,
        },
        ...base,
      ];
    }
    return base.map((u) =>
      u.uid === profile.uid
        ? {
            ...u,
            displayName: profile.displayName,
            verificationStatus: profile.verificationStatus,
            verificationMethod: profile.verificationMethod,
            kycScore: profile.kycScore,
            isVerified: profile.isVerified,
            docReferencePreview: privateContact.idDocReference || u.docReferencePreview,
          }
        : u
    );
  }, [
    isCloudAdminVerified,
    cloudManagedUsers,
    demoManagedUsers,
    profile,
    privateContact.idDocReference,
  ]);

  const allReports = useMemo(() => {
    if (!isCloudAdminVerified) return reports;
    const cloudIds = new Set(cloudReports.map((r) => r.id));
    return [...cloudReports, ...reports.filter((r) => !cloudIds.has(r.id))];
  }, [isCloudAdminVerified, cloudReports, reports]);

  const allAuditLogs = useMemo(() => {
    if (!isCloudAdminVerified) return auditLogs;
    const cloudIds = new Set(cloudAuditLogs.map((a) => a.id));
    return [...cloudAuditLogs, ...auditLogs.filter((a) => !cloudIds.has(a.id))].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [isCloudAdminVerified, cloudAuditLogs, auditLogs]);

  const currentAdminMember = useMemo<TeamMember | null>(() => {
    if (isCloudMode && firebaseUser) {
      const email = (firebaseUser.email || '').toLowerCase();
      if (email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase()) {
        return (
          teamMembers.find((m) => m.email.toLowerCase() === email) || {
            id: 'director-bootstrapped',
            uid: firebaseUser.uid,
            name: firebaseUser.displayName || 'المدير العام',
            email,
            role: 'super_admin',
            regionScope: 'كل التراب الوطني (58 ولاية)',
            permissions: [
              'manage_team',
              'moderate_listings',
              'verify_users',
              'manage_blacklist',
              'resolve_reports',
              'platform_settings',
            ],
            status: 'active',
            addedBy: 'system',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }
        );
      }
      return teamMembers.find((m) => m.email.toLowerCase() === email) || null;
    }
    if (simulatedActorId) {
      const found = teamMembers.find((m) => m.id === simulatedActorId);
      if (found) return found;
    }
    return teamMembers.find((m) => m.role === 'super_admin') || teamMembers[0] || null;
  }, [isCloudMode, firebaseUser, teamMembers, simulatedActorId]);

  const ratingGate = useMemo(() => {
    if (!platformSettings.mandatoryRatingEnabled) {
      return { allowed: true, pendingConversation: null };
    }
    return canUserPostOrBid(conversations, currentUserId);
  }, [platformSettings.mandatoryRatingEnabled, conversations, currentUserId]);

  // ---- 8. Auth Actions ----
  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('تم تسجيل الدخول بنجاح وتفعيل المزامنة السحابية الآمنة.', 'success');
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.');
      } else {
        setAuthError('تعذر إكمال تسجيل الدخول عبر Google حالياً. يمكنك المتابعة بوضع التجربة.');
      }
      return false;
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      showToast('تم تسجيل الخروج بأمان.', 'info');
    } catch {
      showToast('تعذر تسجيل الخروج حالياً.', 'warning');
    }
  }, [showToast]);

  // ---- 9. Domain Action Modules ----
  const adminActions = useAdminActions({
    isCloudMode,
    firebaseUser,
    isCloudAdminVerified,
    currentUserId,
    currentAdminMember,
    profileDisplayName: profile.displayName,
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
  });

  const kycActions = useKycActions({
    isCloudMode,
    firebaseUser,
    currentUserId,
    profile,
    privateContact,
    setProfile,
    setPrivateContact,
    setDemoListings,
    setDemoManagedUsers,
    appendAuditLog: adminActions.appendAuditLog,
    showToast,
  });

  const marketplaceActions = useMarketplaceActions({
    isCloudMode,
    firebaseUser,
    currentUserId,
    profile,
    privateContact,
    conversations,
    ratingGateAllowed: ratingGate.allowed,
    setProfile,
    setDemoListings,
    setDemoConversations,
    setDemoRatings,
    setReports,
    setCloudMessagesMap,
    showToast,
  });

  return {
    authReady,
    firebaseUser,
    authLoading,
    authError,
    isCloudMode,
    currentUserId,
    profile,
    privateContact,
    listings,
    conversations,
    ratings,
    reports: allReports,
    ratingGate,
    teamMembers,
    managedUsers,
    platformSettings,
    auditLogs: allAuditLogs,
    currentAdminMember,
    simulatedActorId,
    setSimulatedActorId,
    toast,
    dismissToast: () => setToast(null),
    signInWithGoogle,
    logout,
    ...kycActions,
    ...marketplaceActions,
    addTeamMember: adminActions.addTeamMember,
    updateTeamMember: adminActions.updateTeamMember,
    toggleTeamMemberStatus: adminActions.toggleTeamMemberStatus,
    removeTeamMember: adminActions.removeTeamMember,
    moderateListingStatus: adminActions.moderateListingStatus,
    deleteListingAdmin: adminActions.deleteListingAdmin,
    updateUserVerification: adminActions.updateUserVerification,
    updateUserVipStatus: adminActions.updateUserVipStatus,
    toggleUserSuspension: adminActions.toggleUserSuspension,
    resolveReport: adminActions.resolveReport,
    updatePlatformSettings: adminActions.updatePlatformSettings,
  };
}
