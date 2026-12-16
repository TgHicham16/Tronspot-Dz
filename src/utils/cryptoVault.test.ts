/**
 * Unit Tests for Transport Dz Cryptographic Vault (`src/server/cryptoVault.ts`)
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  decryptSensitiveField,
  encryptSensitiveField,
  getCryptoVaultStatus,
  hashLookupIdentifier,
  redactSensitiveForLogs,
  runCryptoSelfTest,
  signAuditEntry,
  verifyAuditChain,
} from '../server/cryptoVault';

describe('AES-256-GCM authenticated encryption & AAD context binding', () => {
  it('encrypts and decrypts Arabic + Algerian phone payloads accurately with unique IVs', () => {
    const secret = '0550 12 34 56 — مخزن المسيلة الصناعي';
    const aad = 'user:u-28:phone';
    const env1 = encryptSensitiveField(secret, aad);
    const env2 = encryptSensitiveField(secret, aad);

    assert.equal(env1.alg, 'AES-256-GCM');
    assert.notEqual(env1.iv, env2.iv);
    assert.notEqual(env1.ct, env2.ct);
    assert.equal(decryptSensitiveField(env1, aad), secret);
    assert.equal(decryptSensitiveField(env2, aad), secret);
  });

  it('rejects decryption when AAD context or ciphertext is tampered with', () => {
    const env = encryptSensitiveField('0661998877', 'user:alice:phone');

    // Cross-user transplant attack fails AAD check
    assert.throws(() => decryptSensitiveField(env, 'user:bob:phone'));

    // Ciphertext bit flip fails GCM authentication tag
    const tamperedCt = env.ct.slice(0, -1) + (env.ct.endsWith('A') ? 'B' : 'A');
    assert.throws(() => decryptSensitiveField({ ...env, ct: tamperedCt }, 'user:alice:phone'));
  });
});

describe('HMAC blind indexing, tamper-evident audit chain & PII redaction', () => {
  it('produces deterministic blind index hashes independent of spacing or case', () => {
    const h1 = hashLookupIdentifier('0550 12 34 56', 'phone');
    const h2 = hashLookupIdentifier('0550123456', 'phone');
    const h3 = hashLookupIdentifier('0550123456', 'cni');

    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
    assert.equal(h1.length, 64);
  });

  it('detects tampering anywhere inside a signed audit chain', () => {
    const e1 = signAuditEntry(
      { id: '1', actor: 'admin', action: 'verify_user', timestamp: '2026-12-16T10:00:00Z' },
      'GENESIS'
    );
    const e2 = signAuditEntry(
      { id: '2', actor: 'admin', action: 'approve_listing', timestamp: '2026-12-16T10:05:00Z' },
      e1.signature
    );

    assert.deepEqual(verifyAuditChain([e1, e2]), { valid: true, brokenIndex: null });

    // Tamper with first entry's action
    const tampered = [{ ...e1, action: 'delete_user' }, e2];
    assert.deepEqual(verifyAuditChain(tampered), { valid: false, brokenIndex: 0 });
  });

  it('redacts Algerian mobile numbers, emails, and national IDs from log text', () => {
    const raw =
      'اتصال من 0550 12 34 56 أو +213 661-22-33-44 البريد test@transport.dz الهوية 109928012345678901';
    const cleaned = redactSensitiveForLogs(raw);
    assert.ok(!cleaned.includes('0550'));
    assert.ok(!cleaned.includes('661'));
    assert.ok(!cleaned.includes('test@transport.dz'));
    assert.ok(!cleaned.includes('109928012345678901'));
    assert.ok(cleaned.includes('[PHONE_REDACTED]'));
    assert.ok(cleaned.includes('[EMAIL_REDACTED]'));
    assert.ok(cleaned.includes('[ID_REDACTED]'));
  });

  it('passes live cryptographic self-test and reports healthy vault status', () => {
    assert.equal(runCryptoSelfTest(), true);
    const status = getCryptoVaultStatus();
    assert.equal(status.algorithm, 'AES-256-GCM');
    assert.equal(status.keyLengthBits, 256);
    assert.equal(status.selfTestPassed, true);
  });
});
