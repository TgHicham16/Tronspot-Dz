import test from 'node:test';
import assert from 'node:assert/strict';
import { formatArabicCount, formatArabicTons } from './arabicGrammar.ts';

test('formatArabicCount follows Arabic pluralization rules for listings and nearby listings', () => {
  assert.equal(formatArabicCount(0, 'listing'), 'لا توجد إعلانات');
  assert.equal(formatArabicCount(1, 'listing'), 'إعلان واحد');
  assert.equal(formatArabicCount(2, 'listing'), 'إعلانان');
  assert.equal(formatArabicCount(3, 'listing'), '3 إعلانات');
  assert.equal(formatArabicCount(5, 'listing'), '5 إعلانات');
  assert.equal(formatArabicCount(10, 'listing'), '10 إعلانات');
  assert.equal(formatArabicCount(11, 'listing'), '11 إعلاناً');
  assert.equal(formatArabicCount(25, 'listing'), '25 إعلاناً');
  assert.equal(formatArabicCount(100, 'listing'), '100 إعلان');

  assert.equal(formatArabicCount(0, 'nearby_listing'), 'لا توجد إعلانات قريبة');
  assert.equal(formatArabicCount(1, 'nearby_listing'), 'إعلان واحد قريب');
  assert.equal(formatArabicCount(2, 'nearby_listing'), 'إعلانان قريبان');
  assert.equal(formatArabicCount(3, 'nearby_listing'), '3 إعلانات قريبة');
  assert.equal(formatArabicCount(14, 'nearby_listing'), '14 إعلاناً قريباً');
});

test('formatArabicCount handles offers, ratings, trips, and relative time nouns', () => {
  assert.equal(formatArabicCount(0, 'offer'), 'لا توجد عروض خاصة بعد');
  assert.equal(formatArabicCount(1, 'offer'), 'عرض خاص واحد مقدم');
  assert.equal(formatArabicCount(2, 'offer'), 'عرضان خاصان مقدمان');
  assert.equal(formatArabicCount(4, 'offer'), '4 عروض خاصة مقدمة');
  assert.equal(formatArabicCount(12, 'offer'), '12 عرضاً خاصاً مقدماً');

  assert.equal(formatArabicCount(1, 'rating'), 'تقييم واحد');
  assert.equal(formatArabicCount(2, 'rating'), 'تقييمان');
  assert.equal(formatArabicCount(6, 'rating'), '6 تقييمات');
  assert.equal(formatArabicCount(15, 'rating'), '15 تقييماً');

  assert.equal(formatArabicCount(1, 'trip'), 'رحلة واحدة');
  assert.equal(formatArabicCount(2, 'trip'), 'رحلتان');
  assert.equal(formatArabicCount(8, 'trip'), '8 رحلات');
  assert.equal(formatArabicCount(14, 'trip'), '14 رحلة');

  assert.equal(formatArabicCount(1, 'day'), 'يوم واحد');
  assert.equal(formatArabicCount(2, 'day'), 'يومين');
  assert.equal(formatArabicCount(3, 'day'), '3 أيام');
  assert.equal(formatArabicCount(11, 'day'), '11 يوماً');
});

test('formatArabicTons formats integer and decimal weights accurately', () => {
  assert.equal(formatArabicTons(1), 'طن واحد');
  assert.equal(formatArabicTons(2), 'طنان');
  assert.equal(formatArabicTons(6), '6 أطنان');
  assert.equal(formatArabicTons(10), '10 أطنان');
  assert.equal(formatArabicTons(14), '14 طناً');
  assert.equal(formatArabicTons(24), '24 طناً');
  assert.equal(formatArabicTons(3.5), '3.5 طن');
  assert.equal(formatArabicTons(2.2), '2.2 طن');
});
