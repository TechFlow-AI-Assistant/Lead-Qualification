import {
  DedupeStatus,
  DoNotContactEntry,
  Lead,
  RoundParticipation,
  SearchRound,
} from '../types';
import { normalizePipelineStage } from './qualification';

export function normalizeDomain(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    return parsed.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return trimmed
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0]
      .split('?')[0]
      .trim();
  }
}

export function normalizePhoneDigits(phone?: string | null): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  // Normalize US/NANP 11-digit numbers starting with 1 down to 10 digits for comparison
  if (digits.length === 11 && digits.startsWith('1')) {
    return digits.slice(1);
  }
  return digits;
}

export function normalizeAddress(address?: string | null): string {
  if (!address) return '';
  return address
    .toLowerCase()
    .replace(/[.,#]/g, ' ')
    .replace(/\b(street|st)\b/g, 'st')
    .replace(/\b(avenue|ave)\b/g, 'ave')
    .replace(/\b(boulevard|blvd)\b/g, 'blvd')
    .replace(/\b(road|rd)\b/g, 'rd')
    .replace(/\b(drive|dr)\b/g, 'dr')
    .replace(/\b(lane|ln)\b/g, 'ln')
    .replace(/\b(court|ct)\b/g, 'ct')
    .replace(/\b(suite|ste|unit|apt)\b/g, 'ste')
    .replace(/\b(north|n)\b/g, 'n')
    .replace(/\b(south|s)\b/g, 's')
    .replace(/\b(east|e)\b/g, 'e')
    .replace(/\b(west|w)\b/g, 'w')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractStreetSegment(address?: string | null): string {
  if (!address) return '';
  const firstPart = address.split(',')[0] || address;
  return normalizeAddress(firstPart);
}

export function addressesMatch(addrA?: string | null, addrB?: string | null): boolean {
  const normA = normalizeAddress(addrA);
  const normB = normalizeAddress(addrB);
  if (!normA || !normB) return false;
  if (normA === normB) return true;
  const streetA = extractStreetSegment(addrA);
  const streetB = extractStreetSegment(addrB);
  return Boolean(streetA && streetB && streetA === streetB);
}

export function addressesAreClearlyDifferent(addrA?: string | null, addrB?: string | null): boolean {
  const streetA = extractStreetSegment(addrA);
  const streetB = extractStreetSegment(addrB);
  if (!streetA || !streetB) return false;
  if (streetA === streetB) return false;

  const numA = streetA.match(/^\d+/)?.[0];
  const numB = streetB.match(/^\d+/)?.[0];
  if (numA && numB && numA !== numB) {
    return true;
  }

  return streetA !== streetB;
}

export function buildDoNotContactKey(lead: { placeId?: string; title?: string; address?: string }): string {
  if (lead.placeId && lead.placeId.trim()) {
    return `place:${lead.placeId.trim()}`;
  }
  const titleNorm = (lead.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const addrNorm = normalizeAddress(lead.address || '');
  return `name_addr:${titleNorm}::${addrNorm}`;
}

export function isLeadInDoNotContact(
  lead: { placeId?: string; title?: string; address?: string },
  registry: DoNotContactEntry[]
): DoNotContactEntry | undefined {
  if (!Array.isArray(registry) || registry.length === 0) return undefined;
  const leadKey = buildDoNotContactKey(lead);
  const titleNorm = (lead.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const addrNorm = normalizeAddress(lead.address || '');

  return registry.find((entry) => {
    if (entry.placeId && lead.placeId && entry.placeId === lead.placeId) return true;
    if (entry.key === leadKey) return true;
    const entryTitle = (entry.title || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const entryAddr = normalizeAddress(entry.address || '');
    return Boolean(titleNorm && addrNorm && entryTitle === titleNorm && entryAddr === addrNorm);
  });
}

export function buildPlaceIdIndex(leads: Lead[]): Record<string, string> {
  const index: Record<string, string> = {};
  for (const lead of leads) {
    const pid = (lead.placeId || '').trim();
    if (pid) {
      index[pid] = lead.id;
    }
  }
  return index;
}

function appendRoundParticipation(
  existing: RoundParticipation[] | undefined,
  entry: RoundParticipation
): RoundParticipation[] {
  const list = Array.isArray(existing) ? existing : [];
  if (list.some((p) => p.batchId === entry.batchId)) {
    return list;
  }
  return [...list, entry];
}

function appendRoundId(existing: string[] | undefined, batchId: string, fallbackFirst?: string): string[] {
  const set = new Set<string>(Array.isArray(existing) ? existing : []);
  if (fallbackFirst) set.add(fallbackFirst);
  if (batchId) set.add(batchId);
  return Array.from(set);
}

/**
 * Updates only source fields on an existing Lead when re-encountered in a newer round,
 * strictly preserving all commercial data (qualification, audits, previews, funnel, notes, history, DNC).
 */
function mergeSourceFieldsPreservingCommercialData(
  existing: Lead,
  incoming: Lead,
  batchId: string,
  seenAt: string,
  isBlockedDnc: boolean
): Lead {
  const nextWebsite = incoming.website || existing.website;
  const nextHasWebsite = Boolean(incoming.hasWebsite || existing.hasWebsite || nextWebsite);
  const nextAuditStatus =
    existing.auditStatus === 'no_website' && nextHasWebsite && !existing.auditResult
      ? 'pending'
      : existing.auditStatus;

  const existingStage = normalizePipelineStage(existing.proposalStatus);
  const preservedStage = isBlockedDnc || existingStage === 'nao_contatar' ? 'nao_contatar' : existing.proposalStatus;

  const participation: RoundParticipation = {
    batchId,
    statusInRound: preservedStage === 'nao_contatar' ? 'blocked_dnc' : 'reencountered',
    seenAt,
  };

  return {
    ...existing,
    // Refresh source listing metadata only
    title: incoming.title || existing.title,
    address: incoming.address || existing.address,
    city: incoming.city || existing.city,
    neighborhood: incoming.neighborhood ?? existing.neighborhood,
    state: incoming.state ?? existing.state,
    country: incoming.country ?? existing.country,
    phone: incoming.phone || existing.phone,
    phoneType: incoming.phoneType ?? existing.phoneType,
    isMobile: incoming.isMobile ?? existing.isMobile,
    hasWhatsApp: incoming.hasWhatsApp ?? existing.hasWhatsApp,
    whatsappUrl: incoming.whatsappUrl ?? existing.whatsappUrl,
    phoneFormatted: incoming.phoneFormatted ?? existing.phoneFormatted,
    phoneExplanation: incoming.phoneExplanation ?? existing.phoneExplanation,
    website: nextWebsite,
    hasWebsite: nextHasWebsite,
    rating: typeof incoming.rating === 'number' && incoming.rating > 0 ? incoming.rating : existing.rating,
    reviewCount:
      typeof incoming.reviewCount === 'number' && incoming.reviewCount > 0
        ? incoming.reviewCount
        : existing.reviewCount,
    googleMapsUrl: incoming.googleMapsUrl || existing.googleMapsUrl,
    status: incoming.status !== 'unknown' ? incoming.status : existing.status,
    reviews:
      Array.isArray(incoming.reviews) && incoming.reviews.length > 0 ? incoming.reviews : existing.reviews,
    sourceProvider: incoming.sourceProvider || existing.sourceProvider,
    lastSeenAt: seenAt,
    lastBatchId: batchId,
    sourceBatchId: existing.sourceBatchId || batchId,
    roundIds: appendRoundId(existing.roundIds, batchId, existing.sourceBatchId),
    roundParticipations: appendRoundParticipation(existing.roundParticipations, participation),
    auditStatus: nextAuditStatus,
    proposalStatus: preservedStage,
    // Keep dedupeStatus accurate if previously new/reencountered
    dedupeStatus: 'reencountered',
    dedupeNote:
      preservedStage === 'nao_contatar'
        ? `Reencontrado na rodada ${batchId} — mantido bloqueado ("Não Contatar") com dados comerciais preservados.`
        : `Reencontrado na rodada ${batchId} pelo mesmo place_id (${existing.placeId}). Dados comerciais preservados.`,
  };
}

export interface RoundMergeResult {
  mergedLeads: Lead[];
  updatedPlaceIdIndex: Record<string, string>;
  roundLeadIds: string[];
  newLeadIds: string[];
  reencounteredLeadIds: string[];
  inconclusiveLeadIds: string[];
  blockedLeadIds: string[];
  stats: {
    newCount: number;
    reencounteredCount: number;
    duplicateCount: number;
    inconclusiveCount: number;
    doNotContactCount: number;
  };
}

/**
 * Multi-round deduplication & source update:
 * - Same `placeId`: single Lead entity, updates source fields, associates with new round, preserves ALL commercial data.
 * - Different `placeId` sharing normalized domain or normalized phone: NEVER merged automatically; preserved as branch/review alert.
 * - Global Do Not Contact (`nao_contatar`) takes priority on both new and re-encountered leads.
 */
export function mergeRoundLeads(params: {
  incomingLeads: Lead[];
  existingLeads: Lead[];
  batchId: string;
  seenAt?: string;
  doNotContactRegistry?: DoNotContactEntry[];
  placeIdIndex?: Record<string, string>;
}): RoundMergeResult {
  const {
    incomingLeads,
    existingLeads,
    batchId,
    seenAt = new Date().toISOString(),
    doNotContactRegistry = [],
    placeIdIndex: incomingIndex,
  } = params;

  const workingLeads: Lead[] = existingLeads.map((l) => ({ ...l }));
  const indexById = new Map<string, number>();
  workingLeads.forEach((l, idx) => indexById.set(l.id, idx));

  const placeIndex: Record<string, string> = {
    ...buildPlaceIdIndex(workingLeads),
    ...(incomingIndex || {}),
  };

  const newlyAddedLeads: Lead[] = [];
  const roundLeadIds: string[] = [];
  const newLeadIds: string[] = [];
  const reencounteredLeadIds: string[] = [];
  const inconclusiveLeadIds: string[] = [];
  const blockedLeadIds: string[] = [];

  for (const rawLead of incomingLeads) {
    const incomingPlaceId = (rawLead.placeId || '').trim();
    const incomingDomain = normalizeDomain(rawLead.website);
    const incomingPhone = normalizePhoneDigits(rawLead.phone);
    const dncMatch = isLeadInDoNotContact(rawLead, doNotContactRegistry);

    // 1. Primary stable match by persisted placeId index, direct placeId/id in existingLeads, or within-batch duplicate
    const knownExistingId =
      (incomingPlaceId && placeIndex[incomingPlaceId]) ||
      workingLeads.find(
        (ex) =>
          ex.id === rawLead.id ||
          (incomingPlaceId && (ex.placeId || '').trim() === incomingPlaceId)
      )?.id;

    if (knownExistingId) {
      const existingIdx = indexById.get(knownExistingId);
      if (existingIdx !== undefined) {
        const existingLead = workingLeads[existingIdx];
        const isDnc = Boolean(dncMatch || normalizePipelineStage(existingLead.proposalStatus) === 'nao_contatar');
        const updated = mergeSourceFieldsPreservingCommercialData(
          existingLead,
          rawLead,
          batchId,
          seenAt,
          isDnc
        );
        workingLeads[existingIdx] = updated;
        if (incomingPlaceId) placeIndex[incomingPlaceId] = updated.id;

        if (!roundLeadIds.includes(updated.id)) roundLeadIds.push(updated.id);
        if (!reencounteredLeadIds.includes(updated.id)) reencounteredLeadIds.push(updated.id);
        if (isDnc && !blockedLeadIds.includes(updated.id)) blockedLeadIds.push(updated.id);
        continue;
      }

      // Check if it was already added earlier in this same incoming batch
      const inBatchIdx = newlyAddedLeads.findIndex(
        (n) =>
          n.id === knownExistingId ||
          n.id === rawLead.id ||
          (incomingPlaceId && (n.placeId || '').trim() === incomingPlaceId)
      );
      if (inBatchIdx !== -1) {
        const existingBatchLead = newlyAddedLeads[inBatchIdx];
        const isDnc = Boolean(dncMatch || normalizePipelineStage(existingBatchLead.proposalStatus) === 'nao_contatar');
        const updated = mergeSourceFieldsPreservingCommercialData(
          existingBatchLead,
          rawLead,
          batchId,
          seenAt,
          isDnc
        );
        newlyAddedLeads[inBatchIdx] = updated;
        if (incomingPlaceId) placeIndex[incomingPlaceId] = updated.id;
        if (!roundLeadIds.includes(updated.id)) roundLeadIds.push(updated.id);
        if (!reencounteredLeadIds.includes(updated.id)) reencounteredLeadIds.push(updated.id);
        if (isDnc && !blockedLeadIds.includes(updated.id)) blockedLeadIds.push(updated.id);
        continue;
      }
    }

    // 2. Same normalized title + matching address ONLY when placeId is missing on at least one side
    if (!incomingPlaceId) {
      const noPlaceIdMatchIdx = workingLeads.findIndex((existing) => {
        const exPlace = (existing.placeId || '').trim();
        if (exPlace && incomingPlaceId && exPlace !== incomingPlaceId) return false;
        const sameTitle = existing.title.trim().toLowerCase() === rawLead.title.trim().toLowerCase();
        return sameTitle && addressesMatch(existing.address, rawLead.address);
      });
      if (noPlaceIdMatchIdx !== -1) {
        const existingLead = workingLeads[noPlaceIdMatchIdx];
        const isDnc = Boolean(dncMatch || normalizePipelineStage(existingLead.proposalStatus) === 'nao_contatar');
        const updated = mergeSourceFieldsPreservingCommercialData(
          existingLead,
          rawLead,
          batchId,
          seenAt,
          isDnc
        );
        workingLeads[noPlaceIdMatchIdx] = updated;
        if (!roundLeadIds.includes(updated.id)) roundLeadIds.push(updated.id);
        if (!reencounteredLeadIds.includes(updated.id)) reencounteredLeadIds.push(updated.id);
        if (isDnc && !blockedLeadIds.includes(updated.id)) blockedLeadIds.push(updated.id);
        continue;
      }
    }

    // 3. Auxiliary signals: normalized domain or normalized phone across DIFFERENT placeIds
    //    NEVER auto-merge! Preserve as separate lead / branch / review case.
    const pool = [...workingLeads, ...newlyAddedLeads];
    const domainOrPhoneMatches = pool.filter((existing) => {
      const exDomain = normalizeDomain(existing.website);
      const exPhone = normalizePhoneDigits(existing.phone);
      const domainMatch = Boolean(incomingDomain && exDomain && incomingDomain === exDomain);
      const phoneMatch = Boolean(incomingPhone && exPhone && incomingPhone === exPhone);
      return domainMatch || phoneMatch;
    });

    const isBlocked = Boolean(dncMatch || normalizePipelineStage(rawLead.proposalStatus) === 'nao_contatar');

    if (domainOrPhoneMatches.length > 0) {
      const branchRef = domainOrPhoneMatches[0];
      const sharedSignals: string[] = [];
      if (incomingDomain && normalizeDomain(branchRef.website) === incomingDomain) {
        sharedSignals.push(`domínio (${incomingDomain})`);
      }
      if (incomingPhone && normalizePhoneDigits(branchRef.phone) === incomingPhone) {
        sharedSignals.push(`telefone (${rawLead.phone || incomingPhone})`);
      }

      const sameAddr = addressesMatch(rawLead.address, branchRef.address);
      const alertPrefix = sameAddr
        ? `Possível duplicidade com place_id distinto: compartilha ${sharedSignals.join(' e ')} e endereço semelhante a "${branchRef.title}" (${branchRef.placeId || branchRef.id}). Preservado separado para revisão.`
        : `Possível filial / registro relacionado: compartilha ${sharedSignals.join(' e ')} com "${branchRef.title}" (${branchRef.address}), mas o endereço diverge. Preservado separado sem fusão automática.`;

      const branchLead: Lead = {
        ...rawLead,
        proposalStatus: isBlocked ? 'nao_contatar' : rawLead.proposalStatus,
        sourceBatchId: rawLead.sourceBatchId || batchId,
        lastBatchId: batchId,
        lastSeenAt: seenAt,
        roundIds: appendRoundId(rawLead.roundIds, batchId, rawLead.sourceBatchId),
        roundParticipations: appendRoundParticipation(rawLead.roundParticipations, {
          batchId,
          statusInRound: isBlocked ? 'blocked_dnc' : 'inconclusive_branch',
          seenAt,
        }),
        dedupeStatus: 'inconclusive_branch' as DedupeStatus,
        dedupeNote: alertPrefix,
      };

      newlyAddedLeads.push(branchLead);
      if (incomingPlaceId) placeIndex[incomingPlaceId] = branchLead.id;
      roundLeadIds.push(branchLead.id);
      newLeadIds.push(branchLead.id);
      inconclusiveLeadIds.push(branchLead.id);
      if (isBlocked) blockedLeadIds.push(branchLead.id);
      continue;
    }

    // 4. Distinct new lead
    const cleanLead: Lead = {
      ...rawLead,
      proposalStatus: isBlocked ? 'nao_contatar' : rawLead.proposalStatus,
      sourceBatchId: rawLead.sourceBatchId || batchId,
      lastBatchId: batchId,
      lastSeenAt: seenAt,
      roundIds: appendRoundId(rawLead.roundIds, batchId, rawLead.sourceBatchId),
      roundParticipations: appendRoundParticipation(rawLead.roundParticipations, {
        batchId,
        statusInRound: isBlocked ? 'blocked_dnc' : 'new',
        seenAt,
      }),
      dedupeStatus: 'new',
      dedupeNote: dncMatch
        ? `Marcado anteriormente como "Não contatar" em ${new Date(dncMatch.markedAt).toLocaleDateString('pt-BR')}.`
        : undefined,
    };

    newlyAddedLeads.push(cleanLead);
    if (incomingPlaceId) placeIndex[incomingPlaceId] = cleanLead.id;
    roundLeadIds.push(cleanLead.id);
    newLeadIds.push(cleanLead.id);
    if (isBlocked) blockedLeadIds.push(cleanLead.id);
  }

  // Place newly discovered leads first while preserving updated existing leads in place
  const mergedLeads = [...newlyAddedLeads, ...workingLeads];

  return {
    mergedLeads,
    updatedPlaceIdIndex: { ...placeIndex, ...buildPlaceIdIndex(mergedLeads) },
    roundLeadIds,
    newLeadIds,
    reencounteredLeadIds,
    inconclusiveLeadIds,
    blockedLeadIds,
    stats: {
      newCount: newLeadIds.length,
      reencounteredCount: reencounteredLeadIds.length,
      duplicateCount: reencounteredLeadIds.length,
      inconclusiveCount: inconclusiveLeadIds.length,
      doNotContactCount: blockedLeadIds.length,
    },
  };
}

export interface BatchDedupeResult {
  acceptedLeads: Lead[];
  duplicateLeads: Lead[];
  inconclusiveBranchLeads: Lead[];
  doNotContactLeads: Lead[];
  stats: {
    newCount: number;
    duplicateCount: number;
    inconclusiveCount: number;
    doNotContactCount: number;
  };
}

/**
 * Compatibility helper used by older callers/tests while preserving branch protection.
 */
export function dedupeLeadsBatch(
  incomingLeads: Lead[],
  existingLeads: Lead[],
  doNotContactRegistry: DoNotContactEntry[] = []
): BatchDedupeResult {
  const merged = mergeRoundLeads({
    incomingLeads,
    existingLeads,
    batchId: `batch_compat_${Date.now()}`,
    doNotContactRegistry,
  });

  const existingIds = new Set(existingLeads.map((l) => l.id));
  const acceptedLeads = merged.mergedLeads.filter((l) => !existingIds.has(l.id));
  const duplicateLeads = merged.mergedLeads.filter((l) =>
    merged.reencounteredLeadIds.includes(l.id)
  );
  const inconclusiveBranchLeads = acceptedLeads.filter((l) =>
    merged.inconclusiveLeadIds.includes(l.id)
  );
  const doNotContactLeads = acceptedLeads.filter((l) =>
    merged.blockedLeadIds.includes(l.id)
  );

  return {
    acceptedLeads,
    duplicateLeads,
    inconclusiveBranchLeads,
    doNotContactLeads,
    stats: {
      newCount: Math.max(0, acceptedLeads.length - inconclusiveBranchLeads.length),
      duplicateCount: duplicateLeads.length,
      inconclusiveCount: inconclusiveBranchLeads.length,
      doNotContactCount: doNotContactLeads.length,
    },
  };
}

/**
 * Safe backward-compatible migration for existing persisted leads (e.g. existing 20 leads)
 * when upgrading to multi-round history. Creates a legacy round WITHOUT inventing origin/dates.
 */
export function migrateWorkspaceRoundsAndIndex(params: {
  leads: Lead[];
  existingRounds?: SearchRound[];
  lastSearchBatch?: SearchRound | null;
  existingPlaceIdIndex?: Record<string, string>;
}): {
  leads: Lead[];
  searchRounds: SearchRound[];
  placeIdIndex: Record<string, string>;
} {
  const normalizedLeads = params.leads.map((l) => ({
    ...l,
    proposalStatus: normalizePipelineStage(l.proposalStatus),
  }));

  const rounds: SearchRound[] = Array.isArray(params.existingRounds)
    ? [...params.existingRounds]
    : [];

  // Preserve lastSearchBatch if rounds list was empty
  if (rounds.length === 0 && params.lastSearchBatch) {
    const batch = params.lastSearchBatch;
    const matchingLeads = normalizedLeads.filter((l) => l.sourceBatchId === batch.batchId);
    rounds.push({
      ...batch,
      executionStatus: batch.executionStatus || 'completed',
      leadIds: batch.leadIds || matchingLeads.map((l) => l.id),
      newLeadIds: batch.newLeadIds || matchingLeads.map((l) => l.id),
      reencounteredLeadIds: batch.reencounteredLeadIds || [],
      inconclusiveLeadIds: batch.inconclusiveLeadIds || [],
      blockedLeadIds:
        batch.blockedLeadIds ||
        matchingLeads
          .filter((l) => normalizePipelineStage(l.proposalStatus) === 'nao_contatar')
          .map((l) => l.id),
      dedupeStats: {
        ...batch.dedupeStats,
        reencounteredCount: batch.dedupeStats?.reencounteredCount ?? 0,
      },
    });
  }

  const knownRoundIds = new Set(rounds.map((r) => r.batchId));
  const legacyLeadsWithoutRound: Lead[] = [];

  const updatedLeads: Lead[] = normalizedLeads.map((lead): Lead => {
    const existingRoundIds = Array.isArray(lead.roundIds) ? lead.roundIds.filter(Boolean) : [];
    if (existingRoundIds.length > 0 && existingRoundIds.some((id) => knownRoundIds.has(id))) {
      return lead;
    }
    if (lead.sourceBatchId && knownRoundIds.has(lead.sourceBatchId)) {
      const statusInRound: RoundParticipation['statusInRound'] =
        normalizePipelineStage(lead.proposalStatus) === 'nao_contatar' ? 'blocked_dnc' : 'new';
      return {
        ...lead,
        roundIds: [lead.sourceBatchId],
        roundParticipations: lead.roundParticipations?.length
          ? lead.roundParticipations
          : [
              {
                batchId: lead.sourceBatchId,
                statusInRound,
                seenAt: lead.searchDate || '',
              },
            ],
      };
    }
    legacyLeadsWithoutRound.push(lead);
    const legacyParticipation: RoundParticipation = {
      batchId: 'legacy_imported',
      statusInRound: 'legacy',
      seenAt: lead.searchDate || '',
    };
    return {
      ...lead,
      sourceBatchId: lead.sourceBatchId || 'legacy_imported',
      roundIds: Array.from(new Set([...(lead.roundIds || []), 'legacy_imported'])),
      roundParticipations: lead.roundParticipations?.length
        ? lead.roundParticipations
        : [legacyParticipation],
    };
  });

  if (legacyLeadsWithoutRound.length > 0 && !knownRoundIds.has('legacy_imported')) {
    const legacyRound: SearchRound = {
      batchId: 'legacy_imported',
      executedAt: '', // Do NOT invent date for legacy records
      isLegacyRound: true,
      sourceProvider: 'Registros anteriores (origem/data da rodada não registradas)',
      filters: {
        country: 'USA',
        category: 'Registros legados',
        city: 'Não registrado',
        state: '',
        neighborhood: '',
        query: '',
        onlyWithWebsite: false,
        onlyWithoutWebsite: false,
        minRating: 0,
        minReviews: 0,
        radiusKm: 0,
      },
      requestedCount: null,
      returnedCount: legacyLeadsWithoutRound.length,
      rawFetchedCount: legacyLeadsWithoutRound.length,
      executionStatus: 'legacy',
      executionMessage:
        'Rodada legada criada automaticamente na migração para preservar registros anteriores sem inventar data, filtros ou origem.',
      leadIds: legacyLeadsWithoutRound.map((l) => l.id),
      newLeadIds: legacyLeadsWithoutRound.map((l) => l.id),
      reencounteredLeadIds: [],
      inconclusiveLeadIds: [],
      blockedLeadIds: legacyLeadsWithoutRound
        .filter((l) => normalizePipelineStage(l.proposalStatus) === 'nao_contatar')
        .map((l) => l.id),
      dedupeStats: {
        newCount: legacyLeadsWithoutRound.length,
        reencounteredCount: 0,
        duplicateCount: 0,
        inconclusiveCount: 0,
        doNotContactCount: legacyLeadsWithoutRound.filter(
          (l) => normalizePipelineStage(l.proposalStatus) === 'nao_contatar'
        ).length,
      },
    };
    rounds.push(legacyRound);
  }

  return {
    leads: updatedLeads,
    searchRounds: rounds,
    placeIdIndex: {
      ...(params.existingPlaceIdIndex || {}),
      ...buildPlaceIdIndex(updatedLeads),
    },
  };
}
