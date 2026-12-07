# Security Specification — TechFlow Firestore & Backend

## 1. Data Invariants
1. Every document in `/users/{userId}` and its subcollections (`rounds`, `placeIndex`, `doNotContact`, `leads`, `audits`, `events`, `previews`, `drafts`, `costs`, `settings`) MUST belong to a verified, non-anonymous Google-authenticated user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. Unauthenticated requests (`request.auth == null`), anonymous accounts (`sign_in_provider == 'anonymous'`), and accounts without `email_verified == true` MUST be denied all reads and writes.
3. User A (`uid_A`) MUST NEVER read, list, create, update, or delete any document under `/users/uid_B/...`.
4. All document IDs (`userId`, `roundId`, `placeKey`, `entryId`, `leadId`, `auditId`, `eventId`, `previewId`, `draftId`, `costId`, `settingId`) MUST match `^[a-zA-Z0-9_-]{1,128}$`.
5. `createdAt` and `ownerId` are immutable once created (`incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`); `createdAt == request.time` on create and `updatedAt == request.time` on create & update.
6. Every `create` validates exact allowed/required keys (`hasAll` + `hasOnly`), and every `update` validates `affectedKeys().hasOnly(...)` inside the entity validation gate to prevent shadow/ghost fields.
7. Every string and array field enforces strict bounded lengths to prevent resource exhaustion.
8. Backend `/api/*` endpoints (except `/api/health`) require a valid `Authorization: Bearer <Firebase ID Token>` verified via `firebase-admin` `verifyIdToken()` and never trust client-supplied `uid` body/header fields.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: `auth = null` attempting `get(/users/uidA/leads/lead1)` or `create`.
2. **Cross-tenant read (UID A -> UID B)**: `auth = uidA` attempting `get` or `list` on `/users/uidB/leads`.
3. **Cross-tenant write (UID A -> UID B)**: `auth = uidA` creating `/users/uidB/leads/leadX` with `ownerId: 'uidA'`.
4. **UID spoofing in payload**: `auth = uidA` creating `/users/uidA/leads/lead1` with `ownerId: 'uidB'`.
5. **Anonymous user write**: `auth = { uid: 'anon1', token: { firebase: { sign_in_provider: 'anonymous' }, email_verified: false } }` writing to `/users/anon1`.
6. **Email unverified spoofing**: `auth = { uid: 'uidA', token: { email: 'owner@example.com', email_verified: false } }` writing to `/users/uidA/leads/lead1`.
7. **Shadow / ghost field injection**: `auth = uidA` creating or updating `/users/uidA/leads/lead1` with extra field `isAdmin: true` or `role: 'superadmin'`.
8. **ID poisoning / oversized path ID**: `auth = uidA` writing to `/users/uidA/leads/../../other` or a 300-char ID.
9. **Immutable field tampering**: `auth = uidA` updating `/users/uidA/leads/lead1` to change `ownerId` or `createdAt`.
10. **Client-forged server timestamp**: `auth = uidA` creating `/users/uidA/leads/lead1` with `createdAt` set to a past client date instead of `request.time`.
11. **Oversized array / resource poisoning**: `auth = uidA` writing a lead with `roundIds` exceeding 100 items or `notes` exceeding 4,000 chars.
12. **Orphan subcollection write**: `auth = uidA` writing `/users/uidA/leads/nonexistent_lead/events/ev1` when parent `leads/nonexistent_lead` does not exist.
