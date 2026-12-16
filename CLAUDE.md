# CLAUDE.md — Engineering & AI Assistant Guide for Transport Dz

This file gives Claude Code and human engineers an exact, authoritative map of **Transport Dz** so any section can be debugged, modified, or extended safely without breaking existing flows or Algerian regulatory compliance.

## 1. Product Overview
- **Name**: Transport Dz
- **Domain**: Algerian Arabic (`dir="rtl"`) freight & logistics marketplace connecting shippers (`أصحاب البضائع`) and truck carriers (`أصحاب الشاحنات`) across all **58 Algerian wilayas**, including Driver-Only Empty Return mode (`الروتور فارغ` / Retour à vide).
- **Legal Posture**: Strict technical intermediary only (Law 18-05 & Algerian Civil Code). Never introduce payment processing, escrow, or cargo guarantees unless explicitly requested.
- **Data Protection**: Strict Algerian **Law 18-07 (ANPDP)** compliance:
  - Phone numbers live ONLY in `users/{uid}/private/contact` (owner-readable only) and are hidden from public listings until opt-in chat sharing or mutual deal confirmation.
  - Automatic KYC (`POST /api/kyc/verify`) verifies Algerian National ID (`CNI`) and Vehicle Registration (`Carte Grise` for drivers/both) **strictly in memory (`store: false`)**. **NEVER persist raw CNI or Carte Grise photos to disk, Storage, or Firestore.**

## 2. Tech Stack & Commands
- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons (`dir="rtl"` in `index.html`).
- **Backend**: Express (`server.ts` via `tsx`) serving `/api/*` routes + Vite middleware in dev (`dist/` static in prod).
- **Database & Auth**: Firebase Auth (Google Sign-In) + Firestore (`src/lib/firebase.ts`, `firestore.rules`, `firebase-blueprint.json`). Falls back seamlessly to local demo storage when unauthenticated.
- **AI KYC Engine**: Server-side `@google/genai` Interactions API (`src/server/kycVerifier.ts`, `GEMINI_API_KEY` env var only — never exposed to client).

### Verification Commands
```bash
# 1. Run all pure domain unit tests (logistics, RBAC admin, KYC rules)
npx --yes tsx --test src/utils/logistics.test.ts src/utils/admin.test.ts src/utils/kyc.test.ts

# 2. Type-check (strict zero errors)
npm run lint

# 3. Production build
npm run build

# 4. Lint Firestore security rules (after editing firestore.rules)
npx eslint firestore.rules
```

## 3. Exact Module Map (Where to Edit Each Section)

| Section / Feature | Files to Open |
|---|---|
| **App Shell & Modals Wiring** | `src/App.tsx`, `src/components/Header.tsx`, `src/components/layout/Footer.tsx` |
| **Marketplace Feed & 58-Wilaya Proximity Radar** | `src/components/feed/MarketplaceHero.tsx`, `src/components/feed/ProximityFilterBar.tsx`, `src/components/ListingCard.tsx`, `src/components/ListingDetailModal.tsx`, `src/components/PostListingModal.tsx` |
| **In-App Protected Chat & Deal Locking** | `src/components/ChatWorkspace.tsx`, `src/components/MandatoryRatingModal.tsx`, `src/components/ReportModal.tsx` |
| **Automatic KYC (CNI + Carte Grise)** | UI: `src/components/KycVerificationModal.tsx`<br>Pure Rules: `src/utils/kyc.ts` (+ `kyc.test.ts`)<br>API Route: `src/server/routes/kycRoutes.ts`<br>AI Engine: `src/server/kycVerifier.ts`<br>Rate Limit: `src/server/middleware/rateLimit.ts` |
| **Algerian Law 18-07 & Legal Clauses** | Clauses Data: `src/data/algerianLegalClauses.ts`<br>Compliance Modal & Article 34 JSON Export: `src/components/legal/LegalComplianceModal.tsx`<br>Auth Consent: `src/components/AuthDisclaimerModal.tsx` |
| **User Profile & Private Contact** | `src/components/ProfileView.tsx`, `src/hooks/store/useKycActions.ts` |
| **Admin & Team Control Panel (RBAC)** | Shell: `src/components/admin/AdminDashboard.tsx`<br>Team RBAC: `src/components/admin/TeamManagementPanel.tsx`<br>Tabs: `src/components/admin/tabs/Admin{Overview,Listings,Users,Reports,Settings}Tab.tsx`<br>Pure RBAC Helpers: `src/utils/admin.ts` (+ `admin.test.ts`) |
| **Central State Store (Split by Domain)** | Orchestrator: `src/hooks/useTronspotStore.ts`<br>Helpers: `src/hooks/store/storage.ts`<br>Marketplace: `src/hooks/store/useMarketplaceActions.ts`<br>Profile/KYC: `src/hooks/store/useKycActions.ts`<br>Admin: `src/hooks/store/useAdminActions.ts` |
| **Shared Types & Static Data** | `src/types/marketplace.ts`, `src/data/wilayas.ts` (58 wilayas + GPS coords), `src/data/seedData.ts` |
| **Pure Logistics Math & Validators** | `src/utils/logistics.ts` (+ `logistics.test.ts`) |
| **Firestore Schema & Security Rules** | `firebase-blueprint.json`, `firestore.rules`, `src/lib/firebase.ts` |

## 4. Non-Negotiable Architecture Rules
1. **Keep pure logic pure**: Any new calculation, validator, RBAC rule, or KYC scoring change MUST go in `src/utils/*.ts` with unit tests in `src/utils/*.test.ts`.
2. **Keep `server.ts` thin**: Never dump route handlers into `server.ts`. Add new Express routers inside `src/server/routes/<feature>Routes.ts` and mount them in `server.ts`.
3. **Keep `useTronspotStore.ts` modular**: Add new state mutations to the matching domain hook under `src/hooks/store/` (or create a new domain hook) rather than bloating the orchestrator.
4. **Keep Firestore Rules & Schema in sync**: Any new field persisted to Firestore MUST be added to both `firebase-blueprint.json` and the matching validator function in `firestore.rules`, then linted with `npx eslint firestore.rules`.
5. **Respect RTL Arabic UI & Privacy**:
   - All user-facing copy is in clear Algerian-friendly Arabic (`dir="rtl"`), with `dir="ltr"` + `tabular-nums` for phone numbers, masked ID references, and numeric codes.
   - Never expose `GEMINI_API_KEY` or server secrets to the browser.
   - Never store raw identity document images.
