/**
 * Unit Tests for Scanner TG Security Bot & Role-Adaptive Workspace / VIP BETA Helpers
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectIntrusionProbe,
  maskClientIp,
  runSecurityChecks,
} from '../server/scannerTg';
import {
  hasActiveVipTier,
  resolveDefaultWorkspaceMode,
  WORKSPACE_THEMES,
} from './workspaceTheme';
import { filterAndSortListings } from './logistics';
import { Listing } from '../types/marketplace';

describe('Scanner TG intrusion detection & privacy masking', () => {
  it('blocks path traversal, XSS, and SQL/NoSQL injection probes', () => {
    const traversal = detectIntrusionProbe('/api/scanner-tg/report?q=../etc/passwd');
    assert.equal(traversal.suspicious, true);
    assert.equal(traversal.severity, 'high');

    const xss = detectIntrusionProbe('?search=<script>alert(1)</script>');
    assert.equal(xss.suspicious, true);

    const nosql = detectIntrusionProbe('{"email":{"$gt":""}}');
    assert.equal(nosql.suspicious, true);
  });

  it('allows normal Arabic and logistics search queries without false positives', () => {
    const normal = detectIntrusionProbe('/api/scanner-tg/report?wilaya=28&route=msila-alger');
    assert.equal(normal.suspicious, false);

    const arabic = detectIntrusionProbe('نقل بضائع من المسيلة إلى الجزائر العاصمة');
    assert.equal(arabic.suspicious, false);
  });

  it('masks IPv4 addresses for Law 18-07 data minimization', () => {
    assert.equal(maskClientIp('::ffff:197.201.44.89'), '197.201.x.x');
    assert.equal(maskClientIp('127.0.0.1'), 'localhost');
    assert.equal(maskClientIp('::1'), 'localhost');
  });

  it('passes all 9 security audit checks on the hardened Transport Dz workspace', () => {
    const checks = runSecurityChecks(process.cwd(), {
      headersActive: true,
      rateLimitActive: true,
      blockedProbes: 0,
    });
    assert.equal(checks.length, 9);
    const failedOrWarn = checks.filter((c) => c.status !== 'pass');
    assert.deepEqual(failedOrWarn, []);
  });
});

describe('Role-adaptive workspace uniforms & VIP BETA priority', () => {
  it('resolves distinct default workspace uniforms for shippers vs carriers', () => {
    assert.equal(resolveDefaultWorkspaceMode('shipper'), 'warehouse');
    assert.equal(resolveDefaultWorkspaceMode('carrier'), 'carrier');
    assert.equal(resolveDefaultWorkspaceMode('both'), 'carrier');
    assert.notEqual(
      WORKSPACE_THEMES.carrier.primaryBgClass,
      WORKSPACE_THEMES.warehouse.primaryBgClass
    );
  });

  it('evaluates Director-granted active VIP status accurately', () => {
    assert.equal(hasActiveVipTier('none'), false);
    assert.equal(hasActiveVipTier(undefined), false);
    assert.equal(hasActiveVipTier('active'), true);
  });

  it('places VIP listings ahead of standard listings in national feed sorting', () => {
    const base: Omit<Listing, 'id' | 'ownerVip' | 'createdAt'> = {
      kind: 'freight',
      title: 'شحنة اختبارية',
      description: 'تفاصيل شحنة اختبارية طويلة بما يكفي للتحقق',
      originWilayaCode: '28',
      destinationWilayaCode: '16',
      truckType: 'plateau',
      weightTons: 8,
      needsLoaders: false,
      departureDate: '2026-12-20',
      ownerId: 'u1',
      ownerName: 'ناقل',
      ownerVerified: true,
      ownerRating: 4.8,
      status: 'open',
      visibility: 'public',
      offersCount: 0,
      updatedAt: '2026-12-16T12:00:00Z',
    };

    const sorted = filterAndSortListings(
      [
        { ...base, id: 'newer-standard', ownerVip: false, createdAt: '2026-12-16T12:00:00Z' },
        { ...base, id: 'older-vip', ownerVip: true, createdAt: '2026-12-15T12:00:00Z' },
      ],
      {
        kind: 'freight',
        userWilayaCode: '28',
        proximityRadiusKm: null,
        originWilayaCode: '',
        destinationWilayaCode: '',
        truckType: 'all',
        needsLoadersOnly: false,
        searchQuery: '',
      }
    );

    assert.equal(sorted[0].id, 'older-vip');
    assert.equal(sorted[1].id, 'newer-standard');
  });
});
