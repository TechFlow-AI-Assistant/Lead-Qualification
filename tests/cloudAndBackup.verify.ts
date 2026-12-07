import { createRequireFirebaseAuthMiddleware } from '../serverAuth';
import {
  buildLeadFirestorePayload,
  buildSearchRoundFirestorePayload,
  clampStr,
  FIRESTORE_ID_REGEX,
  hasLeadCloudChanges,
  mergeLeadSnapshots,
  toFirestoreDocId,
  validateLeadPayloadConstraints,
} from '../src/lib/firestoreRepository';
import { classifyFirebaseError } from '../src/firebase';
import {
  applyIdempotentBackupMerge,
  createVersionedBackupPayload,
  MAX_BACKUP_FILE_BYTES,
  parseAndValidateBackupJson,
  previewBackupMerge,
  WorkspaceSnapshot,
} from '../src/lib/jsonBackup';
import { buildLeadsCsvContent } from '../src/lib/csvExport';
import { mergeRoundLeads, migrateWorkspaceRoundsAndIndex } from '../src/utils/deduplication';
import { DEFAULT_QUALIFICATION_CRITERIA } from '../src/utils/qualification';
import { Lead, PageSpeedAudit } from '../src/types';

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`TEST FAILED: ${msg}`);
}

function makeSampleAudit(url: string, analyzedAt: string, score: number): PageSpeedAudit {
  return {
    url,
    analyzedAt,
    strategy: 'mobile',
    measurementSource: 'Google PageSpeed Insights API v5',
    scores: {
      performance: score,
      seo: 88,
      accessibility: 84,
      bestPractices: 92,
    },
    coreWebVitals: {
      fcp: { value: '1.8 s', status: 'needs-improvement' },
      lcp: { value: '3.2 s', status: 'needs-improvement' },
      cls: { value: '0.04', status: 'good' },
      tbt: { value: '180 ms', status: 'good' },
      speedIndex: { value: '2.9 s', status: 'needs-improvement' },
      ttfb: { value: '0.5 s', status: 'good' },
    },
    diagnostics: [],
  };
}

function makeSampleLead(index: number): Lead {
  const pid = `ChIJTestPlace_${index}`;
  const hasWeb = index % 2 === 0;
  const audit = hasWeb ? makeSampleAudit(`https://example${index}.com`, '2026-12-01T10:00:00.000Z', 62) : undefined;
  return {
    id: `place_${pid}`,
    title: `Legacy Roofing ${index}`,
    category: 'Roofing',
    address: `${100 + index} Main St, Miami, FL`,
    city: 'Miami',
    state: 'FL',
    country: 'USA',
    phone: `+130555501${String(index).padStart(2, '0')}`,
    website: hasWeb ? `https://example${index}.com` : null,
    hasWebsite: hasWeb,
    rating: 4.7,
    reviewCount: 45 + index,
    googleMapsUrl: `https://maps.google.com/?q=place_id:${pid}`,
    placeId: pid,
    status: 'open_now',
    searchDate: '2026-12-01T09:00:00.000Z',
    auditStatus: hasWeb ? 'completed' : 'no_website',
    auditResult: audit,
    auditHistory: audit ? [audit] : [],
    proposalStatus: index === 19 ? 'nao_contatar' : 'qualificado',
    history: [
      {
        id: `hist_init_${index}`,
        date: '2026-12-01T10:05:00.000Z',
        type: 'note',
        summary: `Initial note for lead ${index}`,
      },
    ],
    generatedLandingPages:
      index === 0
        ? {
            generatedAt: '2026-12-01T11:00:00.000Z',
            businessName: `Legacy Roofing ${index}`,
            niche: 'Roofing',
            city: 'Miami',
            phone: '+13055550100',
            website: 'https://example0.com',
            lifecycleStage: 'pagina_gerada',
            models: {
              model1: {
                id: 'model1',
                name: 'Editorial',
                styleTagline: 'Local preview',
                colors: {
                  primary: '#f59e0b',
                  bg: '#0f172a',
                  surface: '#1e293b',
                  text: '#f8fafc',
                  textMuted: '#94a3b8',
                },
                hero: {
                  headline: 'Roofing Experts',
                  subheadline: 'Miami service',
                  heroImage: '',
                },
                painPoints: [],
                services: [],
                faq: [],
              },
            },
          }
        : undefined,
  };
}

function createMockRes() {
  const res: any = {
    statusCode: 200,
    body: null as any,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: any) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

async function runTests() {
  // 1. Auth Middleware Verification (401/403 & UID non-spoofing)
  {
    const mw = createRequireFirebaseAuthMiddleware(async (token) => {
      if (token === 'valid_google_token_1234567890') {
        return {
          uid: 'realOwnerUidA',
          email: 'owner@summit.test',
          email_verified: true,
          firebase: { sign_in_provider: 'google.com' },
        } as any;
      }
      if (token === 'anon_token_123456789012345') {
        return {
          uid: 'anon123',
          email_verified: false,
          firebase: { sign_in_provider: 'anonymous' },
        } as any;
      }
      if (token === 'unverified_token_1234567890') {
        return {
          uid: 'unverified123',
          email: 'spoof@test.com',
          email_verified: false,
          firebase: { sign_in_provider: 'google.com' },
        } as any;
      }
      throw new Error('Invalid token');
    });

    // Missing header -> 401
    let nextCalled = false;
    const res1 = createMockRes();
    await mw({ headers: {} } as any, res1, () => {
      nextCalled = true;
    });
    assert(!nextCalled && res1.statusCode === 401, 'Missing Bearer header must return 401');

    // Anonymous -> 403
    const res2 = createMockRes();
    await mw({ headers: { authorization: 'Bearer anon_token_123456789012345' } } as any, res2, () => {
      nextCalled = true;
    });
    assert(!nextCalled && res2.statusCode === 403, 'Anonymous token must return 403');

    // Unverified email -> 403
    const res3 = createMockRes();
    await mw({ headers: { authorization: 'Bearer unverified_token_1234567890' } } as any, res3, () => {
      nextCalled = true;
    });
    assert(!nextCalled && res3.statusCode === 403, 'Unverified email token must return 403');

    // Spoofed body.uid ignored; decoded.uid used -> next()
    const req4: any = {
      headers: { authorization: 'Bearer valid_google_token_1234567890' },
      body: { uid: 'attackerSpoofedUidB' },
    };
    const res4 = createMockRes();
    await mw(req4, res4, () => {
      nextCalled = true;
    });
    assert(nextCalled && req4.authUser?.uid === 'realOwnerUidA', 'Middleware must trust decoded.uid only');
  }

  // 2. Doc ID sanitization, Lead/Round payload serialization & error classification details
  {
    const id1 = toFirestoreDocId('place_ChIJabc-123');
    assert(id1 === 'place_ChIJabc-123' && FIRESTORE_ID_REGEX.test(id1), 'Valid place ID stays intact');
    const id2 = toFirestoreDocId('../../evil/path?x=1&y=' + 'z'.repeat(200), 'aud');
    assert(FIRESTORE_ID_REGEX.test(id2), 'Poisoned path ID must sanitize cleanly');
    const noisyLead: any = {
      ...makeSampleLead(0),
      reviews: [null, 'bad-string', { author_name: 'Ana', text: 'Great', rating: 5 }],
      roundParticipations: [null, { batchId: 'batch/evil?1', statusInRound: 'new', seenAt: '2026-12-06T10:00:00Z' }],
      roundIds: ['', 'batch/evil?1'],
    };
    const payload = buildLeadFirestorePayload(noisyLead, 'owner123');
    assert(payload.ownerId === 'owner123' && !('auditHistory' in payload) && !('history' in payload), 'Summary lead doc excludes subcollections');
    assert(Array.isArray(payload.reviews) && payload.reviews.length === 1 && payload.reviews[0].author_name === 'Ana', 'Malformed reviews filtered safely');
    assert(Array.isArray(payload.roundParticipations) && payload.roundParticipations.length === 1 && FIRESTORE_ID_REGEX.test(payload.roundParticipations[0].batchId), 'Round participations sanitized to valid IDs');

    const roundPayload = buildSearchRoundFirestorePayload(
      {
        batchId: 'batch_123',
        executedAt: '2026-12-06T18:18:09.000Z',
        sourceProvider: 'Google Places API (New)',
        filters: {
          country: 'USA',
          category: 'Roofing',
          city: 'Miami',
          state: 'FL',
          neighborhood: 'Brickell',
          query: '',
          onlyWithWebsite: false,
          onlyWithoutWebsite: false,
          minRating: 4,
          minReviews: 10,
          radiusKm: 15,
        },
        requestedCount: 10,
        returnedCount: 10,
        rawFetchedCount: 10,
        executionStatus: 'completed',
        leadIds: ['place_ChIJTestPlace_0'],
        dedupeStats: {
          newCount: 1,
          reencounteredCount: 0,
          duplicateCount: 0,
          inconclusiveCount: 0,
          doNotContactCount: 0,
        },
      },
      'owner123'
    );
    assert(roundPayload.batchId === 'batch_123' && roundPayload.returnedCount === 10, 'Round payload keeps expected fields');

    const classified = classifyFirebaseError(
      new Error(
        JSON.stringify({
          error: 'Missing or insufficient permissions.',
          operationType: 'create',
          path: 'users/uid1/leads/place_123',
        })
      )
    );
    assert(
      classified.code === 'permission' && classified.message.includes('users/uid1/leads/place_123'),
      'classifyFirebaseError preserves failing Firestore path and operation'
    );
  }

  // 3. Conflict resolution & monotonic DNC
  {
    const remoteNewer: Lead = {
      ...makeSampleLead(1),
      proposalStatus: 'proposta_enviada',
      notes: 'Remote newer note',
      roundIds: ['batch_remote'],
      searchDate: '2026-12-05T12:00:00.000Z',
    };
    const localOlder: Lead = {
      ...makeSampleLead(1),
      proposalStatus: 'encontrado',
      notes: 'Older local note',
      roundIds: ['batch_local'],
      searchDate: '2026-12-01T12:00:00.000Z',
      auditHistory: [makeSampleAudit('https://example1.com', '2026-12-02T10:00:00.000Z', 71)],
    };
    const { merged, resolution } = mergeLeadSnapshots({
      localLead: localOlder,
      remoteLead: remoteNewer,
    });
    assert(merged.proposalStatus === 'proposta_enviada', 'Newer remote stage preserved');
    assert(merged.notes === 'Remote newer note', 'Newer remote notes preserved');
    assert(
      Boolean(merged.roundIds?.includes('batch_remote') && merged.roundIds?.includes('batch_local')),
      'Round IDs unioned across local and remote'
    );
    assert((merged.auditHistory?.length || 0) >= 1, 'Missing local audits merged safely');
    assert(resolution?.winner === 'remote', 'Conflict winner flagged as remote');

    // Monotonic DNC test
    const localDnc: Lead = { ...makeSampleLead(2), proposalStatus: 'nao_contatar', searchDate: '2026-12-01T00:00:00.000Z' };
    const remoteNewerNonDnc: Lead = { ...makeSampleLead(2), proposalStatus: 'qualificado', searchDate: '2026-12-06T00:00:00.000Z' };
    const dncMerged = mergeLeadSnapshots({ localLead: localDnc, remoteLead: remoteNewerNonDnc });
    assert(dncMerged.merged.proposalStatus === 'nao_contatar', 'Do Not Contact must never be downgraded');
  }

  // 4. 20 Legacy Leads Migration + Versioned JSON Backup Export/Import + Idempotency + CSV
  {
    const legacyLeads = Array.from({ length: 20 }, (_, i) => makeSampleLead(i));
    const migrated = migrateWorkspaceRoundsAndIndex({ leads: legacyLeads });
    assert(migrated.leads.length === 20, 'Preserves all 20 legacy leads');
    assert(migrated.searchRounds.length === 1 && migrated.searchRounds[0].isLegacyRound === true, 'Creates legacy round without inventing date');
    assert(Object.keys(migrated.placeIdIndex).length === 20, 'Builds placeId index for all 20 leads');

    const snapshot: WorkspaceSnapshot = {
      leads: migrated.leads,
      searchRounds: migrated.searchRounds,
      placeIdIndex: migrated.placeIdIndex,
      doNotContactRegistry: [
        {
          key: 'place:ChIJTestPlace_19',
          placeId: 'ChIJTestPlace_19',
          title: 'Legacy Roofing 19',
          address: '119 Main St, Miami, FL',
          markedAt: '2026-12-01T10:00:00.000Z',
        },
      ],
      qualificationCriteria: DEFAULT_QUALIFICATION_CRITERIA,
      costRecords: [],
    };

    const backupPayload = createVersionedBackupPayload(snapshot);
    assert(backupPayload.schemaVersion === 'techflow_backup_v1', 'Backup uses versioned schema');
    assert(backupPayload.counts.leads === 20 && backupPayload.counts.previewsTotal === 1, 'Counts match real data');

    const parsed = parseAndValidateBackupJson(JSON.stringify(backupPayload));
    const preview = previewBackupMerge(snapshot, parsed);
    assert(preview.newLeadsCount === 0 && preview.mergedLeadsCount === 20, 'Preview detects idempotent overlap accurately');

    const mergedOnce = applyIdempotentBackupMerge(snapshot, parsed);
    const mergedTwice = applyIdempotentBackupMerge(mergedOnce, parsed);
    assert(mergedOnce.leads.length === 20 && mergedTwice.leads.length === 20, 'Idempotent JSON merge never duplicates leads');
    assert(mergedTwice.searchRounds.length === 1, 'Idempotent JSON merge never duplicates rounds');

    // Rejection checks
    let rejectedHtml = false;
    try {
      parseAndValidateBackupJson('<html><script>alert(1)</script></html>');
    } catch {
      rejectedHtml = true;
    }
    assert(rejectedHtml, 'HTML/script backup payload rejected');

    let rejectedSchema = false;
    try {
      parseAndValidateBackupJson(JSON.stringify({ schemaVersion: 'wrong_v0', data: { leads: [], searchRounds: [] } }));
    } catch {
      rejectedSchema = true;
    }
    assert(rejectedSchema, 'Wrong backup schema version rejected');

    let rejectedOversize = false;
    try {
      parseAndValidateBackupJson('{}', MAX_BACKUP_FILE_BYTES + 10);
    } catch {
      rejectedOversize = true;
    }
    assert(rejectedOversize, 'Oversized backup rejected');

    // CSV export check (skip BOM + verify header & row count)
    const csvConsolidated = buildLeadsCsvContent(migrated.leads, { mode: 'consolidated' });
    assert(csvConsolidated.split('\n').length >= 21, 'CSV export includes header + 20 leads');

    // 5. UTF-8 byte clamping + pre-registration deduplication checks
    const multiByteStr = 'Formato válido • Nº não confirmado — çãé'.repeat(20);
    const clamped = clampStr(multiByteStr, 120);
    assert(new TextEncoder().encode(clamped).length <= 120, 'clampStr enforces UTF-8 byte limit for Firestore rules');

    const existingLead = makeSampleLead(5);
    const dupByPlaceId: Lead = { ...makeSampleLead(5), title: 'Updated Name From Search', proposalStatus: 'encontrado' };
    const brandNew: Lead = makeSampleLead(99);
    const roundMerge = mergeRoundLeads({
      incomingLeads: [dupByPlaceId, brandNew, { ...brandNew }],
      existingLeads: [{ ...existingLead, proposalStatus: 'proposta_enviada', notes: 'Preserved commercial note' }],
      batchId: 'batch_check_dup',
      placeIdIndex: { ChIJ_REMOTE_ONLY: 'place_ChIJ_REMOTE_ONLY' },
    });
    assert(roundMerge.mergedLeads.length === 2, 'Already-registered lead & within-batch duplicate are never registered again');
    assert(roundMerge.stats.newCount === 1 && roundMerge.stats.reencounteredCount === 2, 'Counts new vs reencountered accurately');
    assert(roundMerge.updatedPlaceIdIndex['ChIJ_REMOTE_ONLY'] === 'place_ChIJ_REMOTE_ONLY', 'Preserves existing remote placeIndex mappings');
    const updatedExisting = roundMerge.mergedLeads.find((l) => l.id === existingLead.id);
    assert(
      updatedExisting?.proposalStatus === 'proposta_enviada' && updatedExisting?.notes === 'Preserved commercial note',
      'Commercial data preserved when already registered lead is re-encountered'
    );

    // 6. Null/empty field stripping + skip-already-saved change detection
    const leadWithoutWebsite: Lead = {
      ...makeSampleLead(7),
      website: null,
      hasWebsite: false,
      email: undefined,
      auditError: null,
      auditErrorCode: null,
      notes: '   ',
    };
    const strippedPayload = buildLeadFirestorePayload(leadWithoutWebsite, 'owner123', '2026-12-07T00:00:00.000Z');
    assert(
      !('website' in strippedPayload) &&
        !('email' in strippedPayload) &&
        !('auditError' in strippedPayload) &&
        !('auditErrorCode' in strippedPayload) &&
        !('notes' in strippedPayload),
      'buildLeadFirestorePayload omits null and empty optional fields'
    );
    assert(
      validateLeadPayloadConstraints(strippedPayload, 'owner123', strippedPayload.id).length === 0,
      'Stripped Lead payload satisfies all rule constraints'
    );

    const savedLead = makeSampleLead(8);
    assert(
      !hasLeadCloudChanges({
        remoteLead: savedLead,
        candidateLead: { ...savedLead },
        uid: 'owner123',
      }),
      'Already-saved identical lead must report no cloud changes (skip redundant write)'
    );
    assert(
      hasLeadCloudChanges({
        remoteLead: savedLead,
        candidateLead: { ...savedLead, notes: 'Updated follow-up note' },
        uid: 'owner123',
      }),
      'Modified lead must report cloud changes for update'
    );
  }

  console.log('ALL CLOUD & BACKUP VERIFICATION TESTS PASSED');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
