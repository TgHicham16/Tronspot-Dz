# Transport Dz — Security & Code Architecture Guide

This guide documents the modular code layout, encryption design, and Algerian Law 18-07 compliance boundaries of **Transport Dz** so any human engineer or AI coding assistant (**Claude, Gemini, ChatGPT**) can read, audit, debug, and extend every subsystem cleanly **without ever accessing raw customer private data**.

---

## 1. Strict Privacy Boundary (Code Readable, Customer Data Encrypted)

- **Source code & schemas**: Cleanly modularized in TypeScript (`src/types/`, `src/utils/`, `src/hooks/`, `src/components/`, `src/server/`) with clear JSDoc comments so any developer or AI assistant can understand and maintain the application safely.
- **Customer PII (Never readable without the server key)**: Phone numbers, private contact notes, KYC references, and private identifiers are protected by:
  1. **Firestore Isolation (`users/{uid}/private/contact`)**: Enforced by `firestore.rules` (owner-only access, Default-Deny fallback, Law 18-07).
  2. **AES-256-GCM Server Encryption (`src/server/cryptoVault.ts`)**: Authenticated encryption with random 96-bit IVs and AAD context binding (`user:<uid>:<field>`), keyed exclusively via `process.env.DATA_ENCRYPTION_KEY` (never hardcoded, never shipped to the browser).
  3. **Zero-Retention Automatic KYC (`src/server/kycVerifier.ts`)**: Algerian CNI and Carte Grise scans are analyzed strictly in volatile memory (`store: false`), with zero disk writes.
  4. **Automatic PII Log Redaction**: `redactSensitiveForLogs` strips Algerian phone numbers (`05/06/07...`), email addresses, and national ID numbers before any security telemetry is recorded.

---

## 2. Encrypted Envelope Format (`src/server/cryptoVault.ts`)

Every encrypted record uses a self-describing JSON envelope:

```json
{
  "v": 1,
  "alg": "AES-256-GCM",
  "iv": "<12-byte base64url random nonce>",
  "tag": "<16-byte base64url GCM authentication tag>",
  "ct": "<base64url ciphertext>"
}
```

### Additional Cryptographic Safeguards
- **Purpose-Derived Subkeys**: Separate HMAC-SHA256 subkeys for field encryption (`field_enc`), blind indexing (`blind_index`), and audit log chaining (`audit_chain`).
- **AAD Context Binding**: Ciphertext encrypted for `user:A:phone` cannot be transplanted into `user:B:phone`—decryption rejects any context mismatch.
- **Tamper-Evident Audit Chain (`signAuditEntry` / `verifyAuditChain`)**: Links consecutive administrative actions with constant-time HMAC verification (`crypto.timingSafeEqual`).
- **Blind Indexing (`hashLookupIdentifier`)**: Allows duplicate/blacklist verification without storing plaintext identifiers.

---

## 3. Periodic Security Monitor — `Scanner TG` (`src/server/scannerTg.ts`)

`Scanner TG` runs automatically on server startup, every **5 minutes**, and on-demand from the Admin Dashboard (`أمان Scanner TG`):

1. HTTP Security Headers (`nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, hidden `X-Powered-By`).
2. Firestore Security Rules Integrity (Default-Deny, Law 18-07 PII isolation, driver-only `empty_return`, VIP privilege guard).
3. Client Bundle Secrets Boundary (scans all `src/` client files for exposed keys).
4. Frontend Code Safety (verifies zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `new Function`).
5. KYC Zero-Retention Compliance (`store: false`, zero disk writes).
6. Memory-Bounded Rate Limiting (`MAX_TRACKED_KEYS = 5000`).
7. Live Intrusion Probe Shield (blocks path traversal, XSS, and SQL/NoSQL injection probes on `/api/*` with HTTP `400`).
8. **AES-256-GCM Vault Self-Test** (live encrypt -> decrypt -> AAD tamper-rejection verification).
9. **Tamper-Evident HMAC Audit & PII Redaction Check**.

---

## 4. Modular Directory Map (Easy Debugging & Feature Expansion)

- `server.ts` — Express + Vite middleware entry point (`ws: false, hmr: false` in preview).
- `src/server/cryptoVault.ts` — AES-256-GCM encryption, HMAC blind index, audit chain, PII redaction.
- `src/server/scannerTg.ts` — Periodic `Scanner TG` security monitor & intrusion detector.
- `src/server/kycVerifier.ts` — Automatic zero-retention CNI + Carte Grise verification.
- `src/server/middleware/` — Security headers (`securityHeaders.ts`) & bounded rate limiting (`rateLimit.ts`).
- `src/server/routes/` — Modular Express routers (`kycRoutes.ts`, `scannerRoutes.ts`, `securityRoutes.ts`).
- `src/utils/workspaceTheme.ts` — Role-adaptive visual uniforms (`زي السائق` vs `زي المستودعات`).
- `src/utils/logistics.ts` — 58-wilaya Haversine proximity, driver return-corridor matcher, VIP priority sort.
- `src/utils/arabicGrammar.ts` — Proper Arabic `العدد والمعدود` pluralization.
- `src/hooks/store/` — Decoupled domain actions (`useMarketplaceActions`, `useKycActions`, `useAdminActions`).
- `firestore.rules` — Server-enforced authorization & Law 18-07 PII isolation.
