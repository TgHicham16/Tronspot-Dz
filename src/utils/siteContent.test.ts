import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_CONTENT, mergeSiteContent, SITE_CONTENT_LIMITS } from './siteContent.ts';

test('DEFAULT_SITE_CONTENT uses the requested Algerian hero headline and team voice', () => {
  assert.equal(
    DEFAULT_SITE_CONTENT.heroTitle,
    'أرسل بضاعتك مع أقرب شاحنة إلى كامل ربوع الوطن بكل أمان'
  );
  assert.ok(DEFAULT_SITE_CONTENT.footerDisclaimer.includes('لا نتدخل في الأسعار أو الدفع'));
  assert.ok(DEFAULT_SITE_CONTENT.listingDisclaimer.includes('لا نتدخل في التسعير أو الدفع'));
});

test('mergeSiteContent safely falls back on missing or empty fields, trims overlong input, and normalizes روتور', () => {
  const result = mergeSiteContent({
    heroTitle: '   عنوان مخصص جديد للمنصة   ',
    heroPrimaryCta: '   ',
    heroEyebrow: 'أ'.repeat(300),
    emptyReturnCta: 'أعلن عن روطور فارغ',
  });

  assert.equal(result.heroTitle, 'عنوان مخصص جديد للمنصة');
  assert.equal(result.heroPrimaryCta, DEFAULT_SITE_CONTENT.heroPrimaryCta);
  assert.equal(result.heroEyebrow.length, SITE_CONTENT_LIMITS.heroEyebrow);
  assert.equal(result.emptyReturnCta, 'أعلن عن روتور فارغ');
  assert.equal(result.footerDisclaimer, DEFAULT_SITE_CONTENT.footerDisclaimer);
  assert.ok(!Object.values(DEFAULT_SITE_CONTENT).some((v) => v.includes('روطور')));
});
