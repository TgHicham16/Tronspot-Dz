/**
 * Transport Dz Cryptographic Vault (`src/server/cryptoVault.ts`)
 *
 * Industry-standard server-side encryption & data integrity module designed
 * for Algerian Law 18-07 compliance and clean maintainability across teams
 * and AI coding assistants (Claude, Gemini, ChatGPT) without ever exposing
 * raw customer PII or secret keys.
 *
 * Capabilities:
 * 1. AES-256-GCM Authenticated Encryption with AAD (Associated Authenticated Data)
 *    context binding so ciphertexts cannot be swapped between users or fields.
 * 2. HMAC-SHA256 Blind Indexing for deterministic duplicate checks without plaintext storage.
 * 3. Tamper-Evident Audit Log Chaining (HMAC-SHA256 linked signatures).
 * 4. Automatic PII Log Redaction (Algerian 05/06/07 phones, emails, national IDs).
 *
 * Key Management:
 * - Production: Reads `process.env.DATA_ENCRYPTION_KEY` (never hardcoded, never in client bundle).
 * - Preview/Dev fallback: Generates an in-memory 256-bit `crypto.randomBytes(32)` key per boot.
 */
import crypto from 'node:crypto';

export interface EncryptedEnvelope {
  v: 1;
  alg: 'AES-256-GCM';
  iv: string; // base64url (12 bytes)
  tag: string; // base64url (16 bytes GCM authentication tag)
  ct: string; // base64url ciphertext
}

export interface CryptoVaultStatus {
  algorithm: 'AES-256-GCM';
  keyLengthBits: 256;
  keySource: 'env_secret' | 'ephemeral_preview';
  aadBindingEnabled: boolean;
  tamperEvidentAuditEnabled: boolean;
  piiLogRedactionEnabled: boolean;
  selfTestPassed: boolean;
}

const EPHEMERAL_FALLBACK_KEY = crypto.randomBytes(32);

function getMasterKeyMaterial(): { key: Buffer; source: 'env_secret' | 'ephemeral_preview' } {
  const envKey = process.env.DATA_ENCRYPTION_KEY?.trim();
  if (envKey && envKey.length >= 16 && envKey !== 'MY_DATA_ENCRYPTION_KEY') {
    // Derive a fixed 32-byte (256-bit) key via HKDF-style SHA-256 domain separation
    const derived = crypto
      .createHash('sha256')
      .update(`transport-dz:master-key:v1:${envKey}`)
      .digest();
    return { key: derived, source: 'env_secret' };
  }
  return { key: EPHEMERAL_FALLBACK_KEY, source: 'ephemeral_preview' };
}

function derivePurposeKey(purpose: 'field_enc' | 'blind_index' | 'audit_chain'): Buffer {
  const { key } = getMasterKeyMaterial();
  return crypto
    .createHmac('sha256', key)
    .update(`transport-dz:purpose:${purpose}:v1`)
    .digest();
}

/**
 * Encrypts a sensitive UTF-8 string using AES-256-GCM with AAD context binding.
 * Example contextAad: `user:<uid>:phone` or `kyc:<uid>:summary`.
 */
export function encryptSensitiveField(
  plaintext: string,
  contextAad = 'transport-dz:general'
): EncryptedEnvelope {
  const key = derivePurposeKey('field_enc');
  const iv = crypto.randomBytes(12); // Recommended 96-bit nonce for GCM
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(contextAad, 'utf8'));

  const encrypted = Buffer.concat([
    cipher.update(Buffer.from(plaintext, 'utf8')),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return {
    v: 1,
    alg: 'AES-256-GCM',
    iv: iv.toString('base64url'),
    tag: tag.toString('base64url'),
    ct: encrypted.toString('base64url'),
  };
}

/**
 * Decrypts and authenticates an AES-256-GCM envelope.
 * Throws if the ciphertext, tag, IV, or AAD context was tampered with.
 */
export function decryptSensitiveField(
  envelope: EncryptedEnvelope,
  contextAad = 'transport-dz:general'
): string {
  if (!envelope || envelope.v !== 1 || envelope.alg !== 'AES-256-GCM') {
    throw new Error('Invalid or unsupported encrypted envelope format.');
  }

  const key = derivePurposeKey('field_enc');
  const iv = Buffer.from(envelope.iv, 'base64url');
  const tag = Buffer.from(envelope.tag, 'base64url');
  const ct = Buffer.from(envelope.ct, 'base64url');

  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error('Malformed encryption parameters.');
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(Buffer.from(contextAad, 'utf8'));
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ct), decipher.final()]);
  return decrypted.toString('utf8');
}

/**
 * Generates a keyed HMAC-SHA256 blind index for safe deduplication/lookups
 * (e.g., checking duplicate banned phones or KYC references without storing raw PII).
 */
export function hashLookupIdentifier(value: string, namespace = 'contact'): string {
  const normalized = value.trim().toLowerCase().replace(/\s+/g, '');
  const key = derivePurposeKey('blind_index');
  return crypto
    .createHmac('sha256', key)
    .update(`${namespace}:${normalized}`)
    .digest('hex');
}

export interface SignedAuditPayload {
  id: string;
  actor: string;
  action: string;
  timestamp: string;
}

export interface ChainedAuditEntry extends SignedAuditPayload {
  prevHash: string;
  signature: string;
}

/**
 * Signs an audit log entry linked to the previous entry's HMAC signature,
 * creating a tamper-evident hash chain.
 */
export function signAuditEntry(
  payload: SignedAuditPayload,
  prevHash = 'GENESIS'
): ChainedAuditEntry {
  const key = derivePurposeKey('audit_chain');
  const canonical = JSON.stringify({
    id: payload.id,
    actor: payload.actor,
    action: payload.action,
    timestamp: payload.timestamp,
    prevHash,
  });
  const signature = crypto.createHmac('sha256', key).update(canonical).digest('hex');
  return { ...payload, prevHash, signature };
}

/**
 * Verifies that every entry in a chained audit log is authentic and unbroken.
 */
export function verifyAuditChain(entries: ChainedAuditEntry[]): {
  valid: boolean;
  brokenIndex: number | null;
} {
  let expectedPrev = 'GENESIS';
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (entry.prevHash !== expectedPrev) {
      return { valid: false, brokenIndex: i };
    }
    const recomputed = signAuditEntry(
      {
        id: entry.id,
        actor: entry.actor,
        action: entry.action,
        timestamp: entry.timestamp,
      },
      entry.prevHash
    );
    const sigA = Buffer.from(entry.signature, 'utf8');
    const sigB = Buffer.from(recomputed.signature, 'utf8');
    if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
      return { valid: false, brokenIndex: i };
    }
    expectedPrev = entry.signature;
  }
  return { valid: true, brokenIndex: null };
}

/**
 * Automatically redacts Algerian phone numbers, emails, and 18-digit national IDs
 * before any text is written to logs or security telemetry.
 */
export function redactSensitiveForLogs(text: string): string {
  if (!text) return '';
  return text
    // Algerian mobile numbers (05/06/07 or +213 5/6/7)
    .replace(/(?:\+?213[\s-]?|0)(?:5|6|7)(?:[\s-]?\d){8}/g, '[PHONE_REDACTED]')
    // Email addresses
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_REDACTED]')
    // 16-20 digit national ID / card-like numbers
    .replace(/\b\d{16,20}\b/g, '[ID_REDACTED]');
}

/**
 * Executes a non-destructive live cryptographic self-test (encrypt -> decrypt -> tamper check).
 */
export function runCryptoSelfTest(): boolean {
  try {
    const sample = 'TransportDz:SelfTest:28-Msila';
    const aad = 'self-test:v1';
    const envelope = encryptSensitiveField(sample, aad);
    const restored = decryptSensitiveField(envelope, aad);
    if (restored !== sample) return false;

    // Verify AAD tamper detection fails safely
    let aadRejected = false;
    try {
      decryptSensitiveField(envelope, 'wrong-context');
    } catch {
      aadRejected = true;
    }
    if (!aadRejected) return false;

    // Verify audit chain integrity
    const e1 = signAuditEntry(
      { id: '1', actor: 'scanner-tg', action: 'boot', timestamp: '2026-01-01T00:00:00Z' },
      'GENESIS'
    );
    const e2 = signAuditEntry(
      { id: '2', actor: 'scanner-tg', action: 'verify', timestamp: '2026-01-01T00:01:00Z' },
      e1.signature
    );
    const chainCheck = verifyAuditChain([e1, e2]);
    return chainCheck.valid;
  } catch {
    return false;
  }
}

export function getCryptoVaultStatus(): CryptoVaultStatus {
  const { source } = getMasterKeyMaterial();
  return {
    algorithm: 'AES-256-GCM',
    keyLengthBits: 256,
    keySource: source,
    aadBindingEnabled: true,
    tamperEvidentAuditEnabled: true,
    piiLogRedactionEnabled: true,
    selfTestPassed: runCryptoSelfTest(),
  };
}
