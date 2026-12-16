export type UserRole = 'shipper' | 'carrier' | 'both';
export type WorkspaceViewMode = 'carrier' | 'warehouse';
export type VipStatus = 'none' | 'active';
export type VerificationStatus = 'none' | 'pending' | 'verified';
export type VerificationMethod = 'none' | 'auto_cni' | 'auto_cni_cg' | 'manual_admin';
export type ListingKind = 'freight' | 'empty_return';
export type ListingStatus = 'open' | 'agreed' | 'completed' | 'cancelled';
export type DealStatus = 'negotiating' | 'owner_confirmed' | 'confirmed' | 'rated' | 'cancelled';
export type TruckType =
  | 'harbin'
  | 'fourgon'
  | 'camion_2_5t'
  | 'frigo'
  | 'plateau'
  | 'semi_remorque'
  | 'benne'
  | 'grue';

export type ReportReason = 'fake_listing' | 'no_show' | 'spam' | 'harassment' | 'other';

export interface TruckTypeOption {
  value: TruckType;
  labelAr: string;
  shortAr: string;
  capacityHint: string;
  image?: string;
}

export const TRUCK_TYPES: TruckTypeOption[] = [
  {
    value: 'harbin',
    labelAr: 'هاربين / شاحنة خفيفة (1.5 طن)',
    shortAr: 'هاربين',
    capacityHint: 'حتى 1.5 طن',
    image: '/src/assets/images/truck_fourgon_transport_dz_1797449636561.jpg',
  },
  {
    value: 'fourgon',
    labelAr: 'فورغون مغلق (Fourgon)',
    shortAr: 'فورغون',
    capacityHint: '1.5 - 3 أطنان',
    image: '/src/assets/images/truck_fourgon_transport_dz_1797449636561.jpg',
  },
  {
    value: 'camion_2_5t',
    labelAr: 'شاحنة صغيرة (2.5 - 5 أطنان)',
    shortAr: 'شاحنة 2.5 طن',
    capacityHint: '2.5 - 5 أطنان',
    image: '/src/assets/images/truck_fourgon_transport_dz_1797449636561.jpg',
  },
  {
    value: 'frigo',
    labelAr: 'شاحنة مبردة (Frigo)',
    shortAr: 'مبردة (Frigo)',
    capacityHint: '3 - 20 طناً',
    image: '/src/assets/images/truck_frigo_transport_dz_1797449637759.jpg',
  },
  {
    value: 'plateau',
    labelAr: 'شاحنة مسطحة (Plateau / باطو)',
    shortAr: 'باطو (Plateau)',
    capacityHint: '8 - 22 طناً',
    image: '/src/assets/images/truck_plateau_transport_dz_1797449583530.jpg',
  },
  {
    value: 'semi_remorque',
    labelAr: 'سيمي رومورك (Semi-Remorque)',
    shortAr: 'سيمي رومورك',
    capacityHint: '20 - 32 طناً',
    image: '/src/assets/images/hero_transport_dz_1797449648119.jpg',
  },
  {
    value: 'benne',
    labelAr: 'شاحنة قلاب (Benne)',
    shortAr: 'قلاب (Benne)',
    capacityHint: '10 - 25 طناً',
    image: '/src/assets/images/truck_benne_transport_dz_1797449584652.jpg',
  },
  {
    value: 'grue',
    labelAr: 'شاحنة برافعة (Camion Grue)',
    shortAr: 'برافعة (Grue)',
    capacityHint: '5 - 18 طناً',
    image: '/src/assets/images/truck_plateau_transport_dz_1797449583530.jpg',
  },
];

export const TRUCK_TYPE_MAP: Record<TruckType, TruckTypeOption> = Object.fromEntries(
  TRUCK_TYPES.map((t) => [t.value, t])
) as Record<TruckType, TruckTypeOption>;

export const REPORT_REASONS: { value: ReportReason; labelAr: string }[] = [
  { value: 'fake_listing', labelAr: 'إعلان وهمي أو معلومات مضللة' },
  { value: 'no_show', labelAr: 'عدم الالتزام بالموعد بعد الاتفاق' },
  { value: 'spam', labelAr: 'إعلانات متكررة أو إزعاج' },
  { value: 'harassment', labelAr: 'سلوك غير لائق في المحادثة' },
  { value: 'other', labelAr: 'سبب آخر' },
];

export interface UserPublicProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  currentWilayaCode: string;
  truckType?: TruckType;
  truckCapacityTons?: number;
  truckPlatePrefix?: string;
  operatingWilayas?: string[];
  isVerified: boolean;
  verificationStatus: VerificationStatus;
  verificationMethod?: VerificationMethod;
  kycScore?: number;
  kycReceipt?: string;
  vipStatus?: VipStatus;
  ratingAvg: number;
  ratingCount: number;
  completedTrips: number;
  disclaimerAccepted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPrivateContact {
  uid: string;
  phone: string;
  email?: string;
  idDocReference?: string;
  updatedAt: string;
}

export interface Listing {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerVerified: boolean;
  ownerVip?: boolean;
  ownerRating: number;
  kind: ListingKind;
  title: string;
  description: string;
  originWilayaCode: string;
  originCommune?: string;
  destinationWilayaCode: string;
  destinationCommune?: string;
  truckType: TruckType;
  weightTons: number;
  needsLoaders: boolean;
  suggestedPriceDzd?: number;
  departureDate: string;
  status: ListingStatus;
  agreedPartnerId?: string;
  visibility: 'public';
  offersCount: number;
  createdAt: string;
  updatedAt: string;
  isDemoSeed?: boolean;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  messageType: 'text' | 'offer' | 'system';
  createdAt: string;
}

export interface Conversation {
  id: string;
  listingId: string;
  listingTitle: string;
  listingKind: ListingKind;
  ownerId: string;
  ownerName: string;
  bidderId: string;
  bidderName: string;
  participantIds: [string, string];
  proposedPriceDzd: number;
  availabilityNote?: string;
  ownerSharedPhone?: string;
  bidderSharedPhone?: string;
  dealStatus: DealStatus;
  ownerRated: boolean;
  bidderRated: boolean;
  cancelReason?: string;
  lastMessageText: string;
  createdAt: string;
  updatedAt: string;
  messages?: ChatMessage[];
}

export interface RatingRecord {
  id: string;
  conversationId: string;
  listingId: string;
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  stars: number;
  comment: string;
  punctualityOk: boolean;
  visibility: 'public';
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetListingId: string;
  targetUserId: string;
  reason: ReportReason;
  details: string;
  status?: 'open' | 'resolved' | 'dismissed';
  resolvedBy?: string;
  createdAt: string;
}

export type AdminRole =
  | 'super_admin'
  | 'operations_manager'
  | 'verifier'
  | 'moderator'
  | 'support';

export type AdminPermission =
  | 'manage_team'
  | 'moderate_listings'
  | 'verify_users'
  | 'manage_blacklist'
  | 'resolve_reports'
  | 'platform_settings';

export interface AdminRoleMeta {
  value: AdminRole;
  labelAr: string;
  descriptionAr: string;
  defaultPermissions: AdminPermission[];
}

export const ADMIN_PERMISSIONS: { key: AdminPermission; labelAr: string }[] = [
  { key: 'manage_team', labelAr: 'إدارة الفريق والصلاحيات' },
  { key: 'moderate_listings', labelAr: 'مراقبة وحذف الإعلانات' },
  { key: 'verify_users', labelAr: 'توثيق الحسابات والوثائق' },
  { key: 'manage_blacklist', labelAr: 'حظر المستخدمين والقائمة السوداء' },
  { key: 'resolve_reports', labelAr: 'معالجة التبليغات والمنازعات' },
  { key: 'platform_settings', labelAr: 'إعدادات المنصة العامة' },
];

export const ADMIN_ROLES: AdminRoleMeta[] = [
  {
    value: 'super_admin',
    labelAr: 'المدير العام (صلاحيات كاملة)',
    descriptionAr: 'تحكم كامل في أعضاء الفريق، التوثيق، الإعلانات، القائمة السوداء، وإعدادات المنصة.',
    defaultPermissions: [
      'manage_team',
      'moderate_listings',
      'verify_users',
      'manage_blacklist',
      'resolve_reports',
      'platform_settings',
    ],
  },
  {
    value: 'operations_manager',
    labelAr: 'مدير العمليات',
    descriptionAr: 'إدارة الإعلانات، التوثيق، القائمة السوداء، والتبليغات عبر الولايات.',
    defaultPermissions: [
      'moderate_listings',
      'verify_users',
      'manage_blacklist',
      'resolve_reports',
    ],
  },
  {
    value: 'verifier',
    labelAr: 'مسؤول التوثيق والمصداقية',
    descriptionAr: 'مراجعة ملفات بطاقة التعريف والبطاقة الرمادية ومنح شارة الحساب الموثّق.',
    defaultPermissions: ['verify_users'],
  },
  {
    value: 'moderator',
    labelAr: 'مراقب الإعلانات والتبليغات',
    descriptionAr: 'مراقبة الإعلانات الوهمية ومعالجة التبليغات اليومية.',
    defaultPermissions: ['moderate_listings', 'resolve_reports'],
  },
  {
    value: 'support',
    labelAr: 'فريق الدعم والمتابعة',
    descriptionAr: 'متابعة التبليغات ومساعدة السائقين والتجار.',
    defaultPermissions: ['resolve_reports'],
  },
];

export const ADMIN_ROLE_MAP: Record<AdminRole, AdminRoleMeta> = Object.fromEntries(
  ADMIN_ROLES.map((r) => [r.value, r])
) as Record<AdminRole, AdminRoleMeta>;

export interface TeamMember {
  id: string;
  uid?: string;
  name: string;
  email: string;
  role: AdminRole;
  regionScope: string;
  permissions: AdminPermission[];
  status: 'active' | 'suspended';
  addedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ManagedUser extends UserPublicProfile {
  isSuspended?: boolean;
  suspensionReason?: string;
  docReferencePreview?: string;
}

export interface SiteContentSettings {
  heroEyebrow: string;
  heroTitle: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroTrustBadge1: string;
  heroTrustBadge2: string;
  heroTrustBadge3: string;
  heroImageCaption: string;
  emptyReturnEyebrow: string;
  emptyReturnTitle: string;
  emptyReturnDescription: string;
  emptyReturnCta: string;
  feedFreightHeading: string;
  feedEmptyReturnHeading: string;
  onboardingKycText: string;
  footerDisclaimer: string;
  listingDisclaimer: string;
}

export interface PlatformSettings {
  mandatoryRatingEnabled: boolean;
  hidePhonesByDefault: boolean;
  freeLaunchMode: boolean;
  autoKycEnabled: boolean;
  announcementBanner: string;
  siteContent?: SiteContentSettings;
  updatedAt: string;
}

export interface KycVerificationResponse {
  status: 'verified' | 'needs_review' | 'rejected';
  score: number;
  verificationMethod: VerificationMethod;
  cniCheck: {
    valid: boolean;
    reasonAr: string;
    maskedRef?: string;
  };
  carteGriseCheck: {
    valid: boolean;
    reasonAr: string;
    maskedRef?: string;
    detectedWilaya?: string;
  } | null;
  maskedReference: string;
  summaryAr: string;
  receipt?: string;
  verifiedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorEmail: string;
  actionLabel: string;
  targetLabel: string;
  category: 'team' | 'listing' | 'user' | 'report' | 'settings';
  createdAt: string;
}

export interface ScannerCheckItem {
  id: string;
  titleAr: string;
  category:
    | 'headers'
    | 'rules'
    | 'secrets'
    | 'code_safety'
    | 'kyc_privacy'
    | 'rate_limit'
    | 'intrusion'
    | 'encryption'
    | 'integrity';
  status: 'pass' | 'warn' | 'fail';
  detailAr: string;
}

export interface ScannerEventRecord {
  id: string;
  timestamp: string;
  severity: 'low' | 'medium' | 'high';
  category: 'intrusion_probe' | 'rate_limit' | 'payload_anomaly' | 'audit_run';
  clientIpMasked: string;
  path: string;
  summaryAr: string;
}

export interface ScannerTgReport {
  botName: 'Scanner TG';
  status: 'healthy' | 'warning' | 'alert';
  score: number;
  lastScanAt: string;
  nextScheduledScanAt: string;
  intervalMinutes: number;
  totalScansCompleted: number;
  blockedProbesCount: number;
  rateLimitHitsCount: number;
  checks: ScannerCheckItem[];
  recentEvents: ScannerEventRecord[];
}

export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'hichambarkat04@gmail.com';

export const FIELD_LIMITS = {
  DISPLAY_NAME_MIN: 2,
  DISPLAY_NAME_MAX: 60,
  TITLE_MIN: 4,
  TITLE_MAX: 100,
  DESCRIPTION_MIN: 10,
  DESCRIPTION_MAX: 600,
  COMMUNE_MAX: 60,
  NOTE_MAX: 200,
  MESSAGE_MAX: 500,
  COMMENT_MIN: 3,
  COMMENT_MAX: 300,
  REPORT_MIN: 5,
  REPORT_MAX: 400,
  PHONE_REGEX: /^[0-9+\s-]{9,20}$/,
  WILAYA_REGEX: /^[0-5][0-9]$/,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
} as const;
