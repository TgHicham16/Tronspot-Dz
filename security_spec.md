# Tronspot Dz — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation (Law 18-07)**: Phone numbers, emails, and ID verification references live strictly in `/users/{userId}/private/{docId}` and are readable/writable ONLY by the authenticated verified owner (`request.auth.uid == userId`). Public `/users/{userId}` and `/listings/{listingId}` NEVER store phone numbers or emails.
2. **Self-Verification Ban**: A user cannot self-assign `isVerified: true` on profile creation or update.
3. **Intermediary Deal Integrity**: A conversation can only be created for an existing listing with `participantIds.size() == 2` containing `[ownerId, request.auth.uid]`.
4. **Master Gate on Chat Messages**: `/conversations/{conversationId}/messages/{messageId}` checks parent conversation membership via `get()`. Non-participants receive `PERMISSION_DENIED` on read and write.
5. **Phone Sharing Consent**: Inside `/conversations/{conversationId}`, the owner may ONLY set `ownerSharedPhone` and the bidder may ONLY set `bidderSharedPhone`. Neither can forge the other's phone field.
6. **Terminal State Locking**: Once a conversation reaches `dealStatus == 'rated'` or `'cancelled'`, or a listing reaches `'completed'` or `'cancelled'`, further client mutations are rejected.
7. **Temporal Integrity & Immutability**: `createdAt == request.time` on create; `updatedAt == request.time` on update; `ownerId`, `uid`, `fromUserId`, `reporterId`, `createdAt` are immutable.
8. **Secure List Queries**: Every `allow list` explicitly filters on `resource.data` (zero blanket `isSignedIn()` lists).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Self-Verified Privilege Escalation**: `POST /users/{uid}` with `isVerified: true`.
2. **Shadow Field Injection**: `POST /listings/{id}` including an extra ghost key `isFeaturedAdmin: true`.
3. **PII Blanket Read**: `GET /users/{victimUid}/private/contact` as a different signed-in user.
4. **Identity Spoofing on Listing**: `POST /listings/{id}` with `ownerId != request.auth.uid`.
5. **Unverified Email Write**: `POST /listings/{id}` with `request.auth.token.email_verified == false`.
6. **Resource Poisoning via Oversized ID**: `PUT /listings/{1500_char_junk_id}`.
7. **Value Poisoning on Update**: `PATCH /listings/{id}` with `status: 12345` or `title` > 100 chars.
8. **Partner Phone Forgery**: Bidder attempting to update `ownerSharedPhone` in `/conversations/{id}`.
9. **Orphaned Chat Injection**: `POST /conversations/nonexistent/messages/m1` where parent conversation does not exist or user is not a participant.
10. **Terminal State Resurrection**: `PATCH /conversations/{ratedId}` attempting to change `dealStatus` from `'rated'` back to `'negotiating'`.
11. **Fake Rating Without Confirmed Deal**: `POST /ratings/{id}` where referenced conversation is not `'confirmed'` or user is not a participant.
12. **Client-Delegated Report Scraping**: `LIST /reports` without `where('reporterId', '==', uid)` to read other users' confidential reports.
13. **Admin Roster Escalation**: Non-super-admin attempting `POST /admins/{uid}` or `PATCH /admins/{uid}` to promote themselves to `super_admin` or `active`.
14. **Audit Log Tampering**: Any user or admin attempting `PATCH` or `DELETE` on `/auditLogs/{logId}` (strictly immutable append-only trail).
15. **Unverified Director Spoof**: Unverified email token (`email_verified == false`) attempting to invoke `isSuperAdmin()`.
16. **Suspended Admin Bypass**: An admin with `status == 'suspended'` in `/admins/{uid}` attempting to moderate listings, verify users, or update `/settings/platform`.

## 3. Admin RBAC Invariants
1. **Bootstrapped Super Admin**: Only verified `hichambarkat04@gmail.com` (`request.auth.token.email_verified == true`) can create, update, or delete `/admins/{memberId}`.
2. **Active Admin Gate**: All admin overrides (`users` verification/blacklist, `listings` moderation/delete, `reports` resolution, `settings/platform` write, `auditLogs` append) require `isSuperAdmin()` or an active `/admins/{request.auth.uid}` record.
3. **Immutable Audit Trail**: `/auditLogs/{logId}` allows `create` and `read` only by active admins; `update` and `delete` are unconditionally denied.

