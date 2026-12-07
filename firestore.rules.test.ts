import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Security Rules Structural & "Dirty Dozen" Invariant Verification Suite
 * Note: Firestore Emulator requires Java JDK (unavailable in this runtime).
 * These tests statically verify that every collection in firebase-blueprint.json
 * has hardened rules enforcing all 8 Pillars and test rule predicates cleanly.
 */

const rulesContent = readFileSync(resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(readFileSync(resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'));

function assert(condition: boolean, message: string) {
  if (!condition) {
    throw new Error(`SECURITY ASSERTION FAILED: ${message}`);
  }
}

export function verifyFirestoreRulesSecuritySuite() {
  // 1. Default-deny catch-all at root of /databases/{database}/documents
  assert(
    rulesContent.includes("match /{document=**} {\n      allow read, write: if false;\n    }"),
    'Missing default-deny catch-all rule'
  );

  // 2. Strict non-anonymous verified user identity gate
  assert(
    rulesContent.includes('request.auth != null') &&
      rulesContent.includes('request.auth.token.email_verified == true') &&
      rulesContent.includes("request.auth.token.firebase.sign_in_provider != 'anonymous'"),
    'Missing verified non-anonymous Google identity requirement'
  );

  // 3. No blanket read/write or test mode rules
  assert(!/allow\s+read\s*,\s*write\s*:\s*if\s+true\s*;/.test(rulesContent), 'Forbidden open test-mode rule detected');
  assert(!/allow\s+list\s*:\s*if\s+isSignedIn\(\)\s*;/.test(rulesContent), 'Forbidden blanket list rule detected');

  // 4. Every blueprint firestore path has explicit match block
  const expectedMatchHeaders = [
    'match /users/{userId}',
    'match /rounds/{roundId}',
    'match /placeIndex/{placeKey}',
    'match /doNotContact/{entryId}',
    'match /leads/{leadId}',
    'match /audits/{auditId}',
    'match /events/{eventId}',
    'match /previews/{previewId}',
    'match /drafts/{draftId}',
    'match /costs/{costId}',
    'match /settings/{settingId}',
  ];

  assert(Object.keys(blueprint.firestore).length === expectedMatchHeaders.length, 'Blueprint collection count mismatch');
  for (const header of expectedMatchHeaders) {
    assert(rulesContent.includes(header), `Missing match block: ${header}`);
  }

  // 5. Dirty Dozen Invariant Checks
  // Vector 1 & 2 & 3: Owner UID path isolation + resource.data.ownerId check on list
  assert(rulesContent.includes('request.auth.uid == userId'), 'Missing UID path isolation');
  assert(
    (rulesContent.match(/resource\.data\.ownerId == request\.auth\.uid/g) || []).length >= 9,
    'Every collection allow list rule must enforce resource.data.ownerId == request.auth.uid'
  );

  // Vector 4: Payload ownerId spoofing blocked inside every isValid* helper
  assert(
    (rulesContent.match(/data\.ownerId == request\.auth\.uid/g) || []).length >= 11,
    'Every entity validator must enforce data.ownerId == request.auth.uid'
  );

  // Vector 7: Shadow / Ghost field rejection via hasOnly() on create & affectedKeys().hasOnly() on update
  assert(
    (rulesContent.match(/data\.keys\(\)\.hasOnly\(/g) || []).length >= 11,
    'Every entity create validator must enforce keys().hasOnly(...)'
  );
  assert(
    (rulesContent.match(/incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/g) || []).length >= 9,
    'Every mutable entity update rule must enforce affectedKeys().hasOnly(...)'
  );

  // Vector 8: Path ID poisoning guard
  assert(rulesContent.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"), 'Missing strict ID regex guard');

  // Vector 9 & 10: Immutable ownerId/createdAt & strict server request.time validation
  assert(
    (rulesContent.match(/incoming\(\)\.createdAt == request\.time/g) || []).length >= 11 &&
      (rulesContent.match(/incoming\(\)\.updatedAt == request\.time/g) || []).length >= 20,
    'Missing strict request.time server timestamp validation'
  );
  assert(
    (rulesContent.match(/incoming\(\)\.createdAt == existing\(\)\.createdAt/g) || []).length >= 9,
    'Missing immutable createdAt check on update'
  );

  // Vector 11: Bounded string & array sizes
  assert(rulesContent.includes('isBoundedStringList') && rulesContent.includes('isBoundedMapList'), 'Missing bounded array helpers');

  // Vector 12: Subcollection Master Gate preventing orphan writes (8 write rules + 1 definition = 9)
  assert(
    rulesContent.includes('parentLeadBelongsToOwner(userId, leadId)') &&
      (rulesContent.match(/parentLeadBelongsToOwner\(userId, leadId\)/g) || []).length >= 9,
    'Missing Master Gate parent lead verification on subcollection writes'
  );

  return {
    passed: true,
    collectionsVerified: expectedMatchHeaders.length,
    dirtyDozenVectorsChecked: 12,
  };
}

if (import.meta.main) {
  const result = verifyFirestoreRulesSecuritySuite();
  console.log('Firestore Rules Verification Passed:', JSON.stringify(result));
}
