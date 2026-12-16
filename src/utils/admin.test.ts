import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canRemoveTeamMember,
  computeAdminStats,
  hasAdminPermission,
  validateTeamMemberInput,
} from './admin';
import { Listing, ManagedUser, ReportRecord, TeamMember } from '../types/marketplace';

const director: TeamMember = {
  id: 'tm-1',
  name: 'هشام — المدير العام',
  email: 'hichambarkat04@gmail.com',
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
  createdAt: '2026-12-01T08:00:00.000Z',
  updatedAt: '2026-12-01T08:00:00.000Z',
};

const moderator: TeamMember = {
  id: 'tm-2',
  name: 'سارة مراقبة',
  email: 'sara@transport.dz',
  role: 'moderator',
  regionScope: 'الوسط (المسيلة، الجزائر، البويرة)',
  permissions: ['moderate_listings', 'resolve_reports'],
  status: 'active',
  addedBy: 'hichambarkat04@gmail.com',
  createdAt: '2026-12-10T08:00:00.000Z',
  updatedAt: '2026-12-10T08:00:00.000Z',
};

test('hasAdminPermission enforces role permissions and blocks suspended members', () => {
  assert.equal(hasAdminPermission(director, 'manage_team'), true);
  assert.equal(hasAdminPermission(director, 'platform_settings'), true);
  assert.equal(hasAdminPermission(moderator, 'moderate_listings'), true);
  assert.equal(hasAdminPermission(moderator, 'manage_team'), false);
  assert.equal(
    hasAdminPermission({ ...moderator, status: 'suspended' }, 'moderate_listings'),
    false
  );
});

test('canRemoveTeamMember protects director from self-removal and blocks non-admins', () => {
  assert.equal(canRemoveTeamMember(director, director).allowed, false);
  assert.equal(canRemoveTeamMember(moderator, director).allowed, false);
  assert.equal(canRemoveTeamMember(director, moderator).allowed, true);
});

test('validateTeamMemberInput rejects invalid emails, duplicates, and empty permissions', () => {
  assert.equal(
    validateTeamMemberInput(
      {
        name: 'أمين',
        email: 'bad-email',
        role: 'support',
        regionScope: 'الشرق',
        permissions: ['resolve_reports'],
      },
      [director, moderator]
    ).valid,
    false
  );

  assert.equal(
    validateTeamMemberInput(
      {
        name: 'سارة',
        email: 'sara@transport.dz',
        role: 'moderator',
        regionScope: 'الوسط',
        permissions: ['moderate_listings'],
      },
      [director, moderator]
    ).valid,
    false
  );

  assert.equal(
    validateTeamMemberInput(
      {
        name: 'أمين بن يوسف',
        email: 'amine@transport.dz',
        role: 'verifier',
        regionScope: 'الغرب (وهران، تلمسان)',
        permissions: ['verify_users'],
      },
      [director, moderator]
    ).valid,
    true
  );
});

test('computeAdminStats accurately aggregates open listings, pending verifications, reports, and team', () => {
  const listings: Listing[] = [
    {
      id: 'l1',
      ownerId: 'u1',
      ownerName: 'تاجر',
      ownerVerified: true,
      ownerRating: 4.8,
      kind: 'freight',
      title: 'شحنة',
      description: 'تفاصيل الشحنة هنا بالكامل',
      originWilayaCode: '28',
      destinationWilayaCode: '16',
      truckType: 'frigo',
      weightTons: 5,
      needsLoaders: false,
      departureDate: '2026-12-20',
      status: 'open',
      visibility: 'public',
      offersCount: 1,
      createdAt: '2026-12-16T08:00:00.000Z',
      updatedAt: '2026-12-16T08:00:00.000Z',
    },
    {
      id: 'l2',
      ownerId: 'u2',
      ownerName: 'سائق',
      ownerVerified: true,
      ownerRating: 4.9,
      kind: 'empty_return',
      title: 'روتور',
      description: 'تفاصيل الروتور هنا بالكامل',
      originWilayaCode: '28',
      destinationWilayaCode: '31',
      truckType: 'plateau',
      weightTons: 10,
      needsLoaders: false,
      departureDate: '2026-12-20',
      status: 'open',
      visibility: 'public',
      offersCount: 0,
      createdAt: '2026-12-16T08:00:00.000Z',
      updatedAt: '2026-12-16T08:00:00.000Z',
    },
  ];
  const users: ManagedUser[] = [
    {
      uid: 'u1',
      displayName: 'تاجر 1',
      role: 'shipper',
      currentWilayaCode: '28',
      isVerified: false,
      verificationStatus: 'pending',
      ratingAvg: 4.5,
      ratingCount: 2,
      completedTrips: 2,
      disclaimerAccepted: true,
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    },
    {
      uid: 'u2',
      displayName: 'حساب مخالف',
      role: 'carrier',
      currentWilayaCode: '16',
      isVerified: false,
      verificationStatus: 'none',
      ratingAvg: 2.1,
      ratingCount: 3,
      completedTrips: 1,
      disclaimerAccepted: true,
      isSuspended: true,
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    },
  ];
  const reports: ReportRecord[] = [
    {
      id: 'r1',
      reporterId: 'u1',
      targetListingId: 'l1',
      targetUserId: 'u2',
      reason: 'no_show',
      details: 'لم يحضر في الموعد',
      status: 'open',
      createdAt: '2026-12-16T09:00:00.000Z',
    },
  ];

  const stats = computeAdminStats(listings, users, reports, [director, moderator]);
  assert.equal(stats.openListingsCount, 2);
  assert.equal(stats.emptyReturnOpenCount, 1);
  assert.equal(stats.pendingVerificationsCount, 1);
  assert.equal(stats.openReportsCount, 1);
  assert.equal(stats.activeTeamCount, 2);
  assert.equal(stats.blacklistedUsersCount, 1);
  assert.equal(stats.topWilayas[0].code, '28');
  assert.equal(stats.topWilayas[0].count, 2);
});
