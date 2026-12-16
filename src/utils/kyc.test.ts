import test from 'node:test';
import assert from 'node:assert/strict';
import {
  doesRoleRequireCarteGrise,
  evaluateKycDecision,
  maskDocumentNumber,
  validateKycUploadPayload,
} from './kyc.ts';

const SAMPLE_BASE64 = Buffer.from('a'.repeat(500)).toString('base64');

test('doesRoleRequireCarteGrise enforces Carte Grise for drivers and dual roles only', () => {
  assert.equal(doesRoleRequireCarteGrise('carrier'), true);
  assert.equal(doesRoleRequireCarteGrise('both'), true);
  assert.equal(doesRoleRequireCarteGrise('shipper'), false);
});

test('validateKycUploadPayload requires CNI for shipper and CNI + Carte Grise for driver', () => {
  const missingCni = validateKycUploadPayload({
    role: 'shipper',
    displayName: 'أحمد بن علي',
    wilayaCode: '28',
    cniImage: null,
  });
  assert.equal(missingCni.valid, false);

  const validShipper = validateKycUploadPayload({
    role: 'shipper',
    displayName: 'أحمد بن علي',
    wilayaCode: '28',
    cniImage: { mimeType: 'image/jpeg', base64Data: SAMPLE_BASE64 },
  });
  assert.equal(validShipper.valid, true);

  const driverMissingCg = validateKycUploadPayload({
    role: 'carrier',
    displayName: 'كريم منصور',
    wilayaCode: '28',
    cniImage: { mimeType: 'image/png', base64Data: SAMPLE_BASE64 },
    carteGriseImage: null,
  });
  assert.equal(driverMissingCg.valid, false);

  const validDriver = validateKycUploadPayload({
    role: 'carrier',
    displayName: 'كريم منصور',
    wilayaCode: '28',
    cniImage: { mimeType: 'image/png', base64Data: SAMPLE_BASE64 },
    carteGriseImage: { mimeType: 'image/jpeg', base64Data: SAMPLE_BASE64 },
  });
  assert.equal(validDriver.valid, true);

  const badMime = validateKycUploadPayload({
    role: 'shipper',
    displayName: 'أحمد بن علي',
    wilayaCode: '28',
    cniImage: { mimeType: 'application/pdf', base64Data: SAMPLE_BASE64 },
  });
  assert.equal(badMime.valid, false);
});

test('evaluateKycDecision auto-approves high-confidence authentic driver CNI + Carte Grise', () => {
  const result = evaluateKycDecision(
    {
      cni: {
        isAuthenticDocument: true,
        isReadable: true,
        confidence: 92,
        holderNameDetected: 'كريم منصور',
        documentNumberDetected: '1098472615',
        wilayaCodeDetected: '28',
        reasonAr: 'بطاقة تعريف بيومترية جزائرية واضحة.',
      },
      carteGrise: {
        isAuthenticDocument: true,
        isReadable: true,
        confidence: 88,
        holderNameDetected: 'كريم منصور',
        documentNumberDetected: '004829-118-28',
        wilayaCodeDetected: '28',
        vehicleCategoryDetected: 'شاحنة نقل بضائع',
        reasonAr: 'بطاقة رمادية جزائرية مطابقة لمركبة نفعية.',
      },
      nameConsistencyOk: true,
      summaryAr: 'تم التحقق التلقائي من الوثيقتين بنجاح.',
    },
    true
  );

  assert.equal(result.status, 'verified');
  assert.equal(result.verificationMethod, 'auto_cni_cg');
  assert.equal(result.score, 90);
  assert.equal(result.cniCheck.valid, true);
  assert.equal(result.carteGriseCheck?.valid, true);
  assert.match(result.maskedReference, /CNI-\*\*\*\*2615/);
  assert.match(result.maskedReference, /CG-28-\*\*\*\*8-28/);
});

test('evaluateKycDecision rejects non-document images and escalates borderline scans to needs_review', () => {
  const rejected = evaluateKycDecision(
    {
      cni: {
        isAuthenticDocument: false,
        isReadable: false,
        confidence: 18,
        reasonAr: 'الصورة لا تظهر بطاقة تعريف وطنية.',
      },
      carteGrise: {
        isAuthenticDocument: false,
        isReadable: false,
        confidence: 12,
        reasonAr: 'الصورة ليست بطاقة رمادية.',
      },
      nameConsistencyOk: false,
      summaryAr: 'الصور غير صالحة.',
    },
    true
  );
  assert.equal(rejected.status, 'rejected');
  assert.equal(rejected.verificationMethod, 'none');

  const borderline = evaluateKycDecision(
    {
      cni: {
        isAuthenticDocument: true,
        isReadable: true,
        confidence: 65,
        documentNumberDetected: '99881122',
        reasonAr: 'الصورة متوسطة الوضوح.',
      },
      nameConsistencyOk: true,
      summaryAr: 'تحتاج مراجعة إضافية.',
    },
    false
  );
  assert.equal(borderline.status, 'needs_review');
  assert.equal(maskDocumentNumber('123456789', 'CNI'), 'CNI-****6789');
});
