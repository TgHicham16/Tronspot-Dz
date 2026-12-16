import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canUserPostEmptyReturn,
  canUserPostOrBid,
  computeReturnCorridorDetourKm,
  computeUpdatedRating,
  distanceBetweenWilayasKm,
  filterAndSortListings,
  findFreightAlongReturnRoute,
  maskPhoneNumber,
  validateListingInput,
  validateOfferInput,
  validatePhoneInput,
  validateRatingInput,
} from './logistics';
import { Conversation, Listing } from '../types/marketplace';

const sampleListings: Listing[] = [
  {
    id: 'l-msila',
    ownerId: 'u1',
    ownerName: 'كريم للتجارة',
    ownerVerified: true,
    ownerRating: 4.8,
    kind: 'freight',
    title: 'نقل مواد غذائية من المسيلة إلى الجزائر',
    description: '12 باليط من المواد الغذائية الجافة جاهزة للشحن الصباحي.',
    originWilayaCode: '28',
    originCommune: 'بوسعادة',
    destinationWilayaCode: '16',
    truckType: 'semi_remorque',
    weightTons: 12,
    needsLoaders: true,
    suggestedPriceDzd: 38000,
    departureDate: '2026-12-18',
    status: 'open',
    visibility: 'public',
    offersCount: 2,
    createdAt: '2026-12-16T08:00:00.000Z',
    updatedAt: '2026-12-16T08:00:00.000Z',
  },
  {
    id: 'l-bba',
    ownerId: 'u2',
    ownerName: 'مؤسسة البرج',
    ownerVerified: true,
    ownerRating: 4.6,
    kind: 'freight',
    title: 'نقل أجهزة كهرومنزلية من برج بوعريريج إلى سطيف',
    description: 'شحنة كهرومنزلية مغلفة تحتاج فورغون أو شاحنة مغلقة.',
    originWilayaCode: '34',
    destinationWilayaCode: '19',
    truckType: 'camion_2_5t',
    weightTons: 3.5,
    needsLoaders: false,
    suggestedPriceDzd: 14000,
    departureDate: '2026-12-17',
    status: 'open',
    visibility: 'public',
    offersCount: 1,
    createdAt: '2026-12-16T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
  },
  {
    id: 'l-oran',
    ownerId: 'u3',
    ownerName: 'وهران للاستيراد',
    ownerVerified: false,
    ownerRating: 4.2,
    kind: 'freight',
    title: 'نقل قطع غيار من وهران إلى عنابة',
    description: 'صناديق قطع غيار سيارات بوزن إجمالي 8 طن.',
    originWilayaCode: '31',
    destinationWilayaCode: '23',
    truckType: 'plateau',
    weightTons: 8,
    needsLoaders: false,
    suggestedPriceDzd: 65000,
    departureDate: '2026-12-19',
    status: 'open',
    visibility: 'public',
    offersCount: 0,
    createdAt: '2026-12-16T09:30:00.000Z',
    updatedAt: '2026-12-16T09:30:00.000Z',
  },
  {
    id: 'l-empty',
    ownerId: 'u4',
    ownerName: 'السائق نورالدين',
    ownerVerified: true,
    ownerRating: 4.9,
    kind: 'empty_return',
    title: 'روتور فارغ من وهران نحو المسيلة',
    description: 'شاحنة 10 طن فارغة راجعة غداً صباحاً بسعر مخفض.',
    originWilayaCode: '31',
    destinationWilayaCode: '28',
    truckType: 'plateau',
    weightTons: 10,
    needsLoaders: false,
    suggestedPriceDzd: 28000,
    departureDate: '2026-12-17',
    status: 'open',
    visibility: 'public',
    offersCount: 3,
    createdAt: '2026-12-16T09:40:00.000Z',
    updatedAt: '2026-12-16T09:40:00.000Z',
  },
];

test('distanceBetweenWilayasKm returns 0 for same wilaya and realistic km for M’Sila to BBA vs Oran', () => {
  assert.equal(distanceBetweenWilayasKm('28', '28'), 0);
  const msilaToBba = distanceBetweenWilayasKm('28', '34');
  const msilaToOran = distanceBetweenWilayasKm('28', '31');
  assert.ok(msilaToBba !== null && msilaToBba > 30 && msilaToBba < 70);
  assert.ok(msilaToOran !== null && msilaToOran > 400);
});

test('proximity filter around M’Sila (28) within 100km includes M’Sila and BBA sorted nearest-first, excluding Oran', () => {
  const results = filterAndSortListings(sampleListings, {
    kind: 'freight',
    userWilayaCode: '28',
    proximityRadiusKm: 100,
    originWilayaCode: '',
    destinationWilayaCode: '',
    truckType: 'all',
    needsLoadersOnly: false,
    searchQuery: '',
  });

  assert.deepEqual(
    results.map((r) => r.id),
    ['l-msila', 'l-bba']
  );
  assert.equal(results[0].distanceFromUserKm, 0);
});

test('empty_return filter isolates driver return trips only', () => {
  const results = filterAndSortListings(sampleListings, {
    kind: 'empty_return',
    userWilayaCode: '28',
    proximityRadiusKm: null,
    originWilayaCode: '',
    destinationWilayaCode: '',
    truckType: 'all',
    needsLoadersOnly: false,
    searchQuery: '',
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].id, 'l-empty');
});

test('mandatory rating gate blocks posting/bidding until confirmed deal is rated', () => {
  const confirmedUnrated: Conversation = {
    id: 'conv-1',
    listingId: 'l-msila',
    listingTitle: 'نقل مواد غذائية',
    listingKind: 'freight',
    ownerId: 'u-me',
    ownerName: 'أنا',
    bidderId: 'u-driver',
    bidderName: 'سائق',
    participantIds: ['u-me', 'u-driver'],
    proposedPriceDzd: 35000,
    dealStatus: 'confirmed',
    ownerRated: false,
    bidderRated: false,
    lastMessageText: 'تم الاتفاق',
    createdAt: '2026-12-16T08:00:00.000Z',
    updatedAt: '2026-12-16T08:00:00.000Z',
  };

  const blocked = canUserPostOrBid([confirmedUnrated], 'u-me');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.pendingConversation?.id, 'conv-1');

  const unblocked = canUserPostOrBid(
    [{ ...confirmedUnrated, ownerRated: true }],
    'u-me'
  );
  assert.equal(unblocked.allowed, true);
});

test('computeUpdatedRating averages and clamps stars deterministically', () => {
  assert.deepEqual(computeUpdatedRating(0, 0, 5), { ratingAvg: 5, ratingCount: 1 });
  assert.deepEqual(computeUpdatedRating(4.5, 4, 5), { ratingAvg: 4.6, ratingCount: 5 });
});

test('maskPhoneNumber hides middle digits for privacy', () => {
  assert.equal(maskPhoneNumber('0550 12 34 89'), '0550 •• •• 89');
  assert.equal(validatePhoneInput('0550 12 34 89'), true);
  assert.equal(validatePhoneInput('123'), false);
});

test('validators reject invalid inputs and accept valid inputs', () => {
  assert.equal(
    validateListingInput({
      kind: 'freight',
      title: 'أب',
      description: 'قصير',
      originWilayaCode: '28',
      destinationWilayaCode: '16',
      truckType: 'frigo',
      weightTons: 5,
      needsLoaders: false,
      departureDate: '2026-12-20',
    }).valid,
    false
  );

  assert.equal(
    validateListingInput({
      kind: 'freight',
      title: 'نقل خضر وفواكه مبردة',
      description: 'شحنة طازجة جاهزة للنقل من المسيلة إلى الجزائر العاصمة.',
      originWilayaCode: '28',
      destinationWilayaCode: '16',
      truckType: 'frigo',
      weightTons: 5,
      needsLoaders: true,
      suggestedPriceDzd: 25000,
      departureDate: '2026-12-20',
    }).valid,
    true
  );

  assert.equal(validateOfferInput(200, 'جاهز').valid, false);
  assert.equal(validateOfferInput(24000, 'متوفر غداً صباحاً').valid, true);
  assert.equal(validateRatingInput(0, 'جيد').valid, false);
  assert.equal(validateRatingInput(5, 'سائق محترم وملتزم بالموعد').valid, true);
});

test('canUserPostEmptyReturn restricts empty return feature strictly to drivers and dual accounts', () => {
  assert.equal(canUserPostEmptyReturn('carrier'), true);
  assert.equal(canUserPostEmptyReturn('both'), true);
  assert.equal(canUserPostEmptyReturn('shipper'), false);
});

test('findFreightAlongReturnRoute matches shipper freight along driver return corridor and rejects opposite-direction loads', () => {
  // Exact match: driver returning M'Sila (28) -> Algiers (16) finds l-msila (28 -> 16) with 0 km detour
  assert.equal(computeReturnCorridorDetourKm('28', '16', '28', '16'), 0);

  // Corridor match: driver returning M'Sila (28) -> Constantine (25) passes near BBA (34) -> Setif (19)
  const corridorMatches = findFreightAlongReturnRoute(sampleListings, {
    driverOriginWilayaCode: '28',
    driverDestinationWilayaCode: '25',
    maxDetourKm: 100,
    truckType: 'all',
  });
  assert.ok(corridorMatches.some((m) => m.id === 'l-bba'));
  assert.ok(!corridorMatches.some((m) => m.id === 'l-empty')); // never returns empty_return listings

  // Opposite direction: driver returning Algiers (16) -> M'Sila (28) should NOT match M'Sila (28) -> Algiers (16)
  const oppositeMatches = findFreightAlongReturnRoute(sampleListings, {
    driverOriginWilayaCode: '16',
    driverDestinationWilayaCode: '28',
    maxDetourKm: 100,
    truckType: 'all',
  });
  assert.ok(!oppositeMatches.some((m) => m.id === 'l-msila'));
});
