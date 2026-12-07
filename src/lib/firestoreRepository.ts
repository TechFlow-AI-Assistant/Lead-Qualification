import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  DocumentData,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  QueryDocumentSnapshot,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  CostRecord,
  DoNotContactEntry,
  GeneratedLandingPagesData,
  Lead,
  LeadHistoryEntry,
  OutreachLanguage,
  PageSpeedAudit,
  QualificationCriterion,
  RoundParticipation,
  SearchRound,
} from '../types';
import { normalizePipelineStage } from '../utils/qualification';
import { buildDoNotContactKey } from '../utils/deduplication';

export const FIRESTORE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function fnv1aHex(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function toFirestoreDocId(raw: string, prefix: string = 'doc'): string {
  const trimmed = String(raw || '').trim();
  if (FIRESTORE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }
  const safeBase = trimmed
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 96);
  const suffix = fnv1aHex(trimmed || `${prefix}_empty`);
  const combined = safeBase ? `${safeBase}_${suffix}` : `${prefix}_${suffix}`;
  return combined.slice(0, 128);
}

const utf8Encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;

export function clampStr(val: unknown, maxLen: number): string {
  if (val === null || val === undefined) return '';
  let str = String(val).slice(0, maxLen);
  if (!utf8Encoder || maxLen <= 0) return str;
  // Ensure UTF-8 byte length also stays <= maxLen for Firestore security rules
  while (str.length > 0 && utf8Encoder.encode(str).length > maxLen) {
    str = str.slice(0, -1);
  }
  return str;
}

export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const proto = Object.getPrototypeOf(value);
    // Preserve Firestore FieldValue sentinels (serverTimestamp) untouched
    if (proto !== Object.prototype && proto !== null) {
      return value;
    }
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value as Record<string, any>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

export interface LeadDraftDocument {
  channel: 'sms' | 'whatsapp' | 'email' | 'call' | 'report';
  language: OutreachLanguage;
  subject?: string;
  body: string;
  updatedAt?: string;
}

export interface ConflictResolutionItem {
  leadId: string;
  title: string;
  winner: 'remote' | 'local' | 'merged_dnc';
  reason: string;
}

export function getLeadEffectiveTimestampMs(lead?: Partial<Lead> & { clientUpdatedAt?: string }): number {
  if (!lead) return 0;
  const candidates = [
    lead.clientUpdatedAt,
    lead.qualification?.updatedAt,
    lead.financials?.updatedAt,
    lead.lastSeenAt,
    lead.auditResult?.analyzedAt,
    lead.searchDate,
  ].filter(Boolean) as string[];

  let maxMs = 0;
  for (const iso of candidates) {
    const ms = Date.parse(iso);
    if (Number.isFinite(ms) && ms > maxMs) {
      maxMs = ms;
    }
  }
  return maxMs;
}

function mergeRoundParticipations(
  a?: RoundParticipation[],
  b?: RoundParticipation[]
): RoundParticipation[] {
  const map = new Map<string, RoundParticipation>();
  for (const item of [...(a || []), ...(b || [])]) {
    if (!item?.batchId) continue;
    const existing = map.get(item.batchId);
    if (!existing) {
      map.set(item.batchId, item);
    } else if (existing.statusInRound !== 'blocked_dnc' && item.statusInRound === 'blocked_dnc') {
      map.set(item.batchId, item);
    }
  }
  return Array.from(map.values()).slice(0, 100);
}

export function mergeAuditHistoryLists(
  a?: PageSpeedAudit[],
  b?: PageSpeedAudit[]
): PageSpeedAudit[] {
  const seen = new Set<string>();
  const combined: PageSpeedAudit[] = [];
  for (const item of [...(a || []), ...(b || [])]) {
    if (!item?.url) continue;
    const key = `${item.strategy}::${item.analyzedAt}::${item.url}`;
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(item);
    }
  }
  return combined.sort((x, y) => Date.parse(y.analyzedAt || '') - Date.parse(x.analyzedAt || ''));
}

export function mergeHistoryEntries(
  a?: LeadHistoryEntry[],
  b?: LeadHistoryEntry[]
): LeadHistoryEntry[] {
  const seen = new Set<string>();
  const combined: LeadHistoryEntry[] = [];
  for (const item of [...(a || []), ...(b || [])]) {
    if (!item) continue;
    const key = item.id || `${item.date}::${item.type}::${item.summary}`;
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(item);
    }
  }
  return combined.sort((x, y) => Date.parse(x.date || '') - Date.parse(y.date || ''));
}

/**
 * Deterministic, conflict-safe Lead merge:
 * - Never overwrites newer remote commercial state with an older local snapshot.
 * - Enforces monotonic Do Not Contact (`nao_contatar`) priority.
 * - Unions roundIds, roundParticipations, auditHistory, history, and demoMeasurements without loss.
 */
export function mergeLeadSnapshots(params: {
  localLead?: Lead | null;
  remoteLead?: Lead | null;
  doNotContactRegistry?: DoNotContactEntry[];
}): { merged: Lead; resolution: ConflictResolutionItem | null } {
  const { localLead, remoteLead, doNotContactRegistry = [] } = params;
  if (!localLead && !remoteLead) {
    throw new Error('mergeLeadSnapshots requires at least one lead');
  }
  if (!remoteLead && localLead) {
    const isDnc = doNotContactRegistry.some(
      (d) =>
        (d.placeId && localLead.placeId && d.placeId === localLead.placeId) ||
        d.key === buildDoNotContactKey(localLead)
    );
    return {
      merged: isDnc ? { ...localLead, proposalStatus: 'nao_contatar' } : { ...localLead },
      resolution: null,
    };
  }
  if (!localLead && remoteLead) {
    return { merged: { ...remoteLead }, resolution: null };
  }

  const local = localLead!;
  const remote = remoteLead!;
  const localMs = getLeadEffectiveTimestampMs(local);
  const remoteMs = getLeadEffectiveTimestampMs(remote);
  const remoteWins = remoteMs > localMs;
  const primary = remoteWins ? remote : local;
  const secondary = remoteWins ? local : remote;

  const localStage = normalizePipelineStage(local.proposalStatus);
  const remoteStage = normalizePipelineStage(remote.proposalStatus);
  const dncMatch = doNotContactRegistry.some(
    (d) =>
      (d.placeId && primary.placeId && d.placeId === primary.placeId) ||
      d.key === buildDoNotContactKey(primary)
  );
  const isDnc = localStage === 'nao_contatar' || remoteStage === 'nao_contatar' || dncMatch;

  const unionRoundIds = Array.from(
    new Set([
      ...(remote.roundIds || []),
      ...(local.roundIds || []),
      ...(remote.sourceBatchId ? [remote.sourceBatchId] : []),
      ...(local.sourceBatchId ? [local.sourceBatchId] : []),
    ])
  ).slice(0, 100);

  const mergedDemoMeasurements = {
    ...(secondary.demoMeasurements || {}),
    ...(primary.demoMeasurements || {}),
  };

  const mergedAuditHistory = mergeAuditHistoryLists(remote.auditHistory, local.auditHistory);
  const mergedHistory = mergeHistoryEntries(remote.history, local.history);

  const primaryAuditMs = Date.parse(primary.auditResult?.analyzedAt || '') || 0;
  const secondaryAuditMs = Date.parse(secondary.auditResult?.analyzedAt || '') || 0;
  const bestAuditResult =
    primaryAuditMs >= secondaryAuditMs
      ? primary.auditResult || secondary.auditResult
      : secondary.auditResult || primary.auditResult;

  const merged: Lead = {
    ...secondary,
    ...primary,
    id: remote.id || local.id,
    proposalStatus: isDnc ? 'nao_contatar' : normalizePipelineStage(primary.proposalStatus),
    roundIds: unionRoundIds,
    roundParticipations: mergeRoundParticipations(
      remote.roundParticipations,
      local.roundParticipations
    ),
    auditResult: bestAuditResult,
    auditHistory: mergedAuditHistory,
    history: mergedHistory,
    generatedLandingPages: primary.generatedLandingPages || secondary.generatedLandingPages,
    demoMeasurements:
      Object.keys(mergedDemoMeasurements).length > 0 ? mergedDemoMeasurements : undefined,
    qualification: primary.qualification || secondary.qualification,
    financials: primary.financials || secondary.financials,
    notes: primary.notes || secondary.notes,
  };

  const resolution: ConflictResolutionItem | null =
    localMs !== remoteMs
      ? {
          leadId: merged.id,
          title: merged.title,
          winner: isDnc && primary.proposalStatus !== 'nao_contatar' ? 'merged_dnc' : remoteWins ? 'remote' : 'local',
          reason:
            isDnc && primary.proposalStatus !== 'nao_contatar'
              ? 'Bloqueio "Não Contatar" preservado com prioridade máxima; rodadas e históricos unificados.'
              : remoteWins
              ? 'Versão na nuvem mais recente preservada; rodadas/auditorias/eventos locais ausentes foram mesclados sem perda.'
              : 'Versão local mais recente aplicada sobre a nuvem; histórico remoto preservado.',
        }
      : null;

  return { merged, resolution };
}

function sanitizeAuditSummary(audit?: PageSpeedAudit | null): Record<string, any> | undefined {
  if (!audit) return undefined;
  return stripUndefinedDeep({
    url: clampStr(audit.url, 500),
    requestedUrl: audit.requestedUrl ? clampStr(audit.requestedUrl, 500) : undefined,
    normalizedUrl: audit.normalizedUrl ? clampStr(audit.normalizedUrl, 500) : undefined,
    finalUrl: audit.finalUrl ? clampStr(audit.finalUrl, 500) : undefined,
    analyzedAt: clampStr(audit.analyzedAt, 64),
    strategy: audit.strategy === 'desktop' ? 'desktop' : 'mobile',
    measurementSource: clampStr(audit.measurementSource || 'Google PageSpeed Insights API v5', 160),
    lighthouseVersion: audit.lighthouseVersion ? clampStr(audit.lighthouseVersion, 64) : undefined,
    reusedFromCache: Boolean(audit.reusedFromCache),
    scores: audit.scores || {},
    coreWebVitals: audit.coreWebVitals || {},
    fieldData: audit.fieldData,
    diagnostics: Array.isArray(audit.diagnostics) ? audit.diagnostics.slice(0, 30) : [],
    mobileFriendliness: audit.mobileFriendliness,
  });
}

export function buildLeadFirestorePayload(
  lead: Lead,
  ownerId: string,
  clientUpdatedAtOverride?: string
): Record<string, any> {
  const safeId = toFirestoreDocId(lead.id, 'lead');
  const stage = normalizePipelineStage(lead.proposalStatus);
  const clientUpdatedAt =
    clientUpdatedAtOverride ||
    new Date(Math.max(getLeadEffectiveTimestampMs(lead), Date.now())).toISOString();

  const optNonEmpty = (val: unknown, maxLen: number): string | undefined => {
    if (val === null || val === undefined) return undefined;
    const trimmed = String(val).trim();
    if (!trimmed) return undefined;
    const clamped = clampStr(trimmed, maxLen);
    return clamped.length > 0 ? clamped : undefined;
  };

  const payload: Record<string, any> = {
    ownerId,
    id: safeId,
    title: clampStr((lead.title || '').trim() || 'Empresa sem nome', 240),
    category: clampStr(lead.category || '', 120),
    address: clampStr(lead.address || '', 400),
    city: clampStr(lead.city || '', 120),
    neighborhood: optNonEmpty(lead.neighborhood, 120),
    state: optNonEmpty(lead.state, 64),
    country: optNonEmpty(lead.country, 64),
    phone: optNonEmpty(lead.phone, 64),
    phoneType: optNonEmpty(lead.phoneType, 32),
    isMobile: typeof lead.isMobile === 'boolean' ? lead.isMobile : undefined,
    hasWhatsApp: typeof lead.hasWhatsApp === 'boolean' ? lead.hasWhatsApp : undefined,
    whatsappUrl: optNonEmpty(lead.whatsappUrl, 450),
    phoneFormatted: optNonEmpty(lead.phoneFormatted, 64),
    phoneExplanation: optNonEmpty(lead.phoneExplanation, 280),
    email: optNonEmpty(lead.email, 320),
    emailSource: optNonEmpty(lead.emailSource, 120),
    website: optNonEmpty(lead.website, 500),
    hasWebsite: Boolean(lead.hasWebsite || lead.website),
    rating:
      typeof lead.rating === 'number' && Number.isFinite(lead.rating)
        ? Math.min(5, Math.max(0, lead.rating))
        : 0,
    reviewCount:
      typeof lead.reviewCount === 'number' && Number.isFinite(lead.reviewCount)
        ? Math.min(1000000, Math.max(0, Math.round(lead.reviewCount)))
        : 0,
    googleMapsUrl: optNonEmpty(lead.googleMapsUrl, 600),
    placeId: optNonEmpty(lead.placeId, 256),
    status: optNonEmpty(lead.status, 32) || 'unknown',
    searchDate: optNonEmpty(lead.searchDate, 64),
    lastSeenAt: optNonEmpty(lead.lastSeenAt, 64),
    sourceProvider: optNonEmpty(lead.sourceProvider, 120),
    sourceBatchId: lead.sourceBatchId ? clampStr(toFirestoreDocId(lead.sourceBatchId, 'batch'), 128) : undefined,
    lastBatchId: lead.lastBatchId ? clampStr(toFirestoreDocId(lead.lastBatchId, 'batch'), 128) : undefined,
    roundIds:
      Array.isArray(lead.roundIds) && lead.roundIds.length > 0
        ? lead.roundIds
            .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
            .slice(0, 100)
            .map((r) => toFirestoreDocId(r, 'batch'))
        : undefined,
    roundParticipations:
      Array.isArray(lead.roundParticipations) && lead.roundParticipations.length > 0
        ? lead.roundParticipations
            .filter((p): p is RoundParticipation => Boolean(p && typeof p === 'object' && p.batchId))
            .slice(0, 100)
            .map((p) => ({
              batchId: toFirestoreDocId(String(p.batchId), 'batch'),
              statusInRound: clampStr(p.statusInRound || 'new', 32),
              seenAt: clampStr(p.seenAt || '', 64),
            }))
        : undefined,
    dedupeStatus: optNonEmpty(lead.dedupeStatus, 32),
    dedupeNote: optNonEmpty(lead.dedupeNote, 700),
    fieldProvenance:
      lead.fieldProvenance && typeof lead.fieldProvenance === 'object' && !Array.isArray(lead.fieldProvenance)
        ? lead.fieldProvenance
        : undefined,
    auditStatus: (
      [
        'pending',
        'scanning',
        'completed',
        'no_website',
        'timeout',
        'blocked_403',
        'rate_limited_429',
        'server_5xx',
        'error',
      ].includes(String(lead.auditStatus || ''))
        ? lead.auditStatus
        : lead.website
        ? 'pending'
        : 'no_website'
    ),
    auditError: optNonEmpty(lead.auditError, 700),
    auditErrorCode: optNonEmpty(lead.auditErrorCode, 64),
    auditResult: sanitizeAuditSummary(lead.auditResult),
    publishedDemoUrl: optNonEmpty(lead.publishedDemoUrl, 500),
    demoMeasurements:
      lead.demoMeasurements && typeof lead.demoMeasurements === 'object' && !Array.isArray(lead.demoMeasurements)
        ? {
            ...(lead.demoMeasurements.model1
              ? { model1: sanitizeAuditSummary(lead.demoMeasurements.model1) }
              : {}),
            ...(lead.demoMeasurements.model2
              ? { model2: sanitizeAuditSummary(lead.demoMeasurements.model2) }
              : {}),
            ...(lead.demoMeasurements.model3
              ? { model3: sanitizeAuditSummary(lead.demoMeasurements.model3) }
              : {}),
          }
        : undefined,
    proposalStatus: stage,
    qualification:
      lead.qualification && typeof lead.qualification === 'object' && !Array.isArray(lead.qualification)
        ? lead.qualification
        : undefined,
    nextAction: optNonEmpty(lead.nextAction, 300),
    nextActionDate: optNonEmpty(lead.nextActionDate, 64),
    objections: optNonEmpty(lead.objections, 700),
    lossReason: optNonEmpty(lead.lossReason, 400),
    financials:
      lead.financials && typeof lead.financials === 'object' && !Array.isArray(lead.financials)
        ? lead.financials
        : undefined,
    reviews: (() => {
      if (!Array.isArray(lead.reviews) || lead.reviews.length === 0) return undefined;
      const sanitized = lead.reviews
        .filter((r): r is NonNullable<typeof r> => Boolean(r && typeof r === 'object'))
        .slice(0, 15)
        .map((r) => ({
          author_name: clampStr(r.author_name || '', 120),
          text: clampStr(r.text || '', 1800),
          rating:
            typeof r.rating === 'number' && Number.isFinite(r.rating)
              ? Math.min(5, Math.max(0, r.rating))
              : 5,
          relativePublishTimeDescription: clampStr(r.relativePublishTimeDescription || '', 100),
          authorUrl: r.authorUrl ? clampStr(r.authorUrl, 500) : '',
        }));
      return sanitized.length > 0 ? sanitized : undefined;
    })(),
    notes: optNonEmpty(lead.notes, 3000),
    clientUpdatedAt: clampStr(clientUpdatedAt, 64),
  };

  return stripUndefinedDeep(payload);
}

function canonicalStableStringify(value: unknown): string {
  if (value === null || value === undefined) return 'null';
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStableStringify(item)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalStableStringify(obj[k])}`).join(',')}}`;
}

export function hasLeadCloudChanges(params: {
  remoteLead: Lead & { clientUpdatedAt?: string };
  candidateLead: Lead & { clientUpdatedAt?: string };
  uid: string;
}): boolean {
  const { remoteLead, candidateLead, uid } = params;
  const fixedTs = remoteLead.clientUpdatedAt || candidateLead.clientUpdatedAt || '1970-01-01T00:00:00.000Z';
  const remoteNormalized = buildLeadFirestorePayload(remoteLead, uid, fixedTs);
  const candidateNormalized = buildLeadFirestorePayload(candidateLead, uid, fixedTs);
  return canonicalStableStringify(remoteNormalized) !== canonicalStableStringify(candidateNormalized);
}

const CLEARABLE_LEAD_OPTIONAL_FIELDS = [
  'email',
  'emailSource',
  'website',
  'auditError',
  'auditErrorCode',
  'publishedDemoUrl',
  'nextAction',
  'nextActionDate',
  'objections',
  'lossReason',
  'notes',
] as const;

function buildLeadUpdateFields(
  remoteRawData: DocumentData | undefined,
  nextPayload: Record<string, any>
): Record<string, any> {
  const { ownerId: _o, id: _i, createdAt: _c, ...updateFields } = nextPayload;
  if (remoteRawData) {
    for (const key of CLEARABLE_LEAD_OPTIONAL_FIELDS) {
      if (key in remoteRawData && remoteRawData[key] !== undefined && !(key in updateFields)) {
        updateFields[key] = deleteField();
      }
    }
  }
  return updateFields;
}

const ALLOWED_LEAD_KEYS = new Set([
  'ownerId', 'id', 'title', 'category', 'address', 'city',
  'neighborhood', 'state', 'country', 'phone', 'phoneType', 'isMobile',
  'hasWhatsApp', 'whatsappUrl', 'phoneFormatted', 'phoneExplanation',
  'email', 'emailSource', 'website', 'hasWebsite', 'rating', 'reviewCount',
  'googleMapsUrl', 'placeId', 'status', 'searchDate', 'lastSeenAt',
  'sourceProvider', 'sourceBatchId', 'lastBatchId', 'roundIds',
  'roundParticipations', 'dedupeStatus', 'dedupeNote', 'fieldProvenance',
  'auditStatus', 'auditError', 'auditErrorCode', 'auditResult',
  'publishedDemoUrl', 'demoMeasurements', 'proposalStatus',
  'qualification', 'nextAction', 'nextActionDate', 'objections',
  'lossReason', 'financials', 'reviews', 'notes', 'clientUpdatedAt',
  'createdAt', 'updatedAt',
]);

export function validateLeadPayloadConstraints(
  payload: Record<string, any>,
  ownerId: string,
  leadId: string
): string[] {
  const issues: string[] = [];
  if (!FIRESTORE_ID_REGEX.test(ownerId)) issues.push('ownerId_regex');
  if (!FIRESTORE_ID_REGEX.test(leadId)) issues.push('leadId_regex');
  for (const key of Object.keys(payload)) {
    if (!ALLOWED_LEAD_KEYS.has(key)) issues.push(`unexpected_key:${key}`);
  }
  const required = ['ownerId', 'id', 'title', 'category', 'address', 'city', 'hasWebsite', 'auditStatus', 'proposalStatus', 'clientUpdatedAt'];
  for (const key of required) {
    if (payload[key] === undefined || payload[key] === null) issues.push(`missing:${key}`);
  }
  if (typeof payload.rating === 'number' && (payload.rating < 0 || payload.rating > 5)) issues.push('rating_range');
  if (typeof payload.reviewCount === 'number' && (payload.reviewCount < 0 || payload.reviewCount > 1000000)) issues.push('reviewCount_range');
  return issues;
}

export function buildSearchRoundFirestorePayload(round: SearchRound, ownerId: string): Record<string, any> {
  const safeBatchId = toFirestoreDocId(round.batchId, 'batch');
  const mapIds = (arr?: string[]) =>
    Array.isArray(arr) ? arr.slice(0, 150).map((id) => toFirestoreDocId(id, 'lead')) : undefined;

  const safeExecutionStatus = ['completed', 'partial', 'empty', 'error', 'legacy'].includes(
    String(round.executionStatus || '')
  )
    ? round.executionStatus
    : round.isLegacyRound
    ? 'legacy'
    : 'completed';

  return stripUndefinedDeep({
    ownerId,
    batchId: safeBatchId,
    executedAt: clampStr(round.executedAt || '', 64),
    isLegacyRound: Boolean(round.isLegacyRound),
    sourceProvider: clampStr((round.sourceProvider || '').trim() || 'Google Places API (New)', 160),
    filters: round.filters || {},
    requestedCount:
      typeof round.requestedCount === 'number' ? Math.min(1000, Math.max(0, round.requestedCount)) : null,
    returnedCount: Math.min(1000, Math.max(0, Number(round.returnedCount) || 0)),
    rawFetchedCount: Math.min(1000, Math.max(0, Number(round.rawFetchedCount) || 0)),
    executionStatus: safeExecutionStatus,
    executionMessage: round.executionMessage ? clampStr(round.executionMessage, 1000) : null,
    leadIds: mapIds(round.leadIds),
    newLeadIds: mapIds(round.newLeadIds),
    reencounteredLeadIds: mapIds(round.reencounteredLeadIds),
    inconclusiveLeadIds: mapIds(round.inconclusiveLeadIds),
    blockedLeadIds: mapIds(round.blockedLeadIds),
    dedupeStats: round.dedupeStats || {},
  });
}

function leadDocToClient(docData: DocumentData, docId: string): Lead {
  const data = docData || {};
  return {
    ...(data as Lead),
    id: data.id || docId,
    phone: typeof data.phone === 'string' ? data.phone : '',
    proposalStatus: normalizePipelineStage(data.proposalStatus),
    website: data.website ?? null,
    hasWebsite: Boolean(data.hasWebsite || data.website),
    rating: typeof data.rating === 'number' ? data.rating : 0,
    reviewCount: typeof data.reviewCount === 'number' ? data.reviewCount : 0,
  };
}

export async function upsertUserProfile(user: User): Promise<void> {
  if (!db) return;
  const uid = user.uid;
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        email: clampStr(user.email || '', 320),
        displayName: clampStr(user.displayName || '', 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email: clampStr(user.email || '', 320),
        displayName: clampStr(user.displayName || '', 120),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export interface CloudWorkspacePage {
  leads: Lead[];
  totalRemoteLeads: number;
  lastLeadDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMoreLeads: boolean;
  searchRounds: SearchRound[];
  placeIdIndex: Record<string, string>;
  doNotContactRegistry: DoNotContactEntry[];
  costRecords: CostRecord[];
  qualificationCriteria: QualificationCriterion[] | null;
}

export async function fetchCloudWorkspacePage(params: {
  uid: string;
  leadsLimit?: number;
}): Promise<CloudWorkspacePage> {
  if (!db) {
    throw new Error('Firestore não configurado.');
  }
  const { uid, leadsLimit = 100 } = params;

  const [leadsSnap, leadsCountSnap, roundsSnap, placeSnap, dncSnap, costsSnap, settingsSnap] =
    await Promise.all([
      getDocs(
        query(collection(db, 'users', uid, 'leads'), where('ownerId', '==', uid), limit(leadsLimit))
      ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/leads`)),
      getCountFromServer(
        query(collection(db, 'users', uid, 'leads'), where('ownerId', '==', uid))
      ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/leads`)),
      getDocs(
        query(collection(db, 'users', uid, 'rounds'), where('ownerId', '==', uid), limit(60))
      ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/rounds`)),
      getDocs(
        query(collection(db, 'users', uid, 'placeIndex'), where('ownerId', '==', uid), limit(500))
      ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/placeIndex`)),
      getDocs(
        query(collection(db, 'users', uid, 'doNotContact'), where('ownerId', '==', uid), limit(300))
      ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/doNotContact`)),
      getDocs(
        query(collection(db, 'users', uid, 'costs'), where('ownerId', '==', uid), limit(250))
      ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/costs`)),
      getDoc(doc(db, 'users', uid, 'settings', 'qualification')).catch((e) =>
        handleFirestoreError(e, OperationType.GET, `users/${uid}/settings/qualification`)
      ),
    ]);

  const leads = leadsSnap.docs
    .map((d) => leadDocToClient(d.data(), d.id))
    .sort((a, b) => Date.parse(b.searchDate || '') - Date.parse(a.searchDate || ''));

  const searchRounds: SearchRound[] = roundsSnap.docs
    .map((d) => d.data() as SearchRound)
    .sort((a, b) => {
      if (a.isLegacyRound && !b.isLegacyRound) return 1;
      if (!a.isLegacyRound && b.isLegacyRound) return -1;
      return Date.parse(b.executedAt || '') - Date.parse(a.executedAt || '');
    });

  const placeIdIndex: Record<string, string> = {};
  for (const d of placeSnap.docs) {
    const data = d.data();
    if (data?.placeId && data?.leadId) {
      placeIdIndex[String(data.placeId)] = String(data.leadId);
    }
  }

  const doNotContactRegistry: DoNotContactEntry[] = dncSnap.docs.map((d) => d.data() as DoNotContactEntry);

  const costRecords: CostRecord[] = costsSnap.docs
    .map((d) => d.data() as CostRecord)
    .sort((a, b) => Date.parse(b.date || '') - Date.parse(a.date || ''));

  const qualificationCriteria = settingsSnap.exists()
    ? ((settingsSnap.data()?.criteria as QualificationCriterion[]) || null)
    : null;

  const totalRemoteLeads = leadsCountSnap.data().count;
  const lastLeadDoc = leadsSnap.docs.length > 0 ? leadsSnap.docs[leadsSnap.docs.length - 1] : null;

  return {
    leads,
    totalRemoteLeads,
    lastLeadDoc,
    hasMoreLeads: leadsSnap.docs.length < totalRemoteLeads,
    searchRounds,
    placeIdIndex,
    doNotContactRegistry,
    costRecords,
    qualificationCriteria,
  };
}

export async function fetchMoreLeadsPage(params: {
  uid: string;
  cursor: QueryDocumentSnapshot<DocumentData>;
  pageSize?: number;
}): Promise<{
  leads: Lead[];
  lastLeadDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}> {
  if (!db) throw new Error('Firestore não configurado.');
  const { uid, cursor, pageSize = 100 } = params;
  const path = `users/${uid}/leads`;
  try {
    const snap = await getDocs(
      query(
        collection(db, 'users', uid, 'leads'),
        where('ownerId', '==', uid),
        startAfter(cursor),
        limit(pageSize)
      )
    );
    return {
      leads: snap.docs.map((d) => leadDocToClient(d.data(), d.id)),
      lastLeadDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : cursor,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribeOwnerRealtimeCollections(params: {
  uid: string;
  leadsLimit?: number;
  onLeads: (leads: Lead[], totalDocsInSnapshot: number) => void;
  onRounds: (rounds: SearchRound[]) => void;
  onDoNotContact: (entries: DoNotContactEntry[]) => void;
  onError: (err: unknown) => void;
}): Unsubscribe {
  if (!db) return () => {};
  const { uid, leadsLimit = 100, onLeads, onRounds, onDoNotContact, onError } = params;

  const unsubLeads = onSnapshot(
    query(collection(db, 'users', uid, 'leads'), where('ownerId', '==', uid), limit(leadsLimit)),
    (snapshot) => {
      const list = snapshot.docs.map((d) => leadDocToClient(d.data(), d.id));
      onLeads(list, snapshot.docs.length);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/leads`);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );

  const unsubRounds = onSnapshot(
    query(collection(db, 'users', uid, 'rounds'), where('ownerId', '==', uid), limit(60)),
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => d.data() as SearchRound)
        .sort((a, b) => {
          if (a.isLegacyRound && !b.isLegacyRound) return 1;
          if (!a.isLegacyRound && b.isLegacyRound) return -1;
          return Date.parse(b.executedAt || '') - Date.parse(a.executedAt || '');
        });
      onRounds(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/rounds`);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );

  const unsubDnc = onSnapshot(
    query(collection(db, 'users', uid, 'doNotContact'), where('ownerId', '==', uid), limit(300)),
    (snapshot) => {
      onDoNotContact(snapshot.docs.map((d) => d.data() as DoNotContactEntry));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/doNotContact`);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );

  return () => {
    unsubLeads();
    unsubRounds();
    unsubDnc();
  };
}

export async function loadLeadSubcollections(
  uid: string,
  leadId: string
): Promise<{
  audits: PageSpeedAudit[];
  events: LeadHistoryEntry[];
  preview: GeneratedLandingPagesData | null;
  drafts: Record<string, LeadDraftDocument>;
}> {
  if (!db) throw new Error('Firestore não configurado.');
  const safeLeadId = toFirestoreDocId(leadId, 'lead');

  const [auditsSnap, eventsSnap, previewSnap, draftsSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, 'users', uid, 'leads', safeLeadId, 'audits'),
        where('ownerId', '==', uid),
        limit(40)
      )
    ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/leads/${safeLeadId}/audits`)),
    getDocs(
      query(
        collection(db, 'users', uid, 'leads', safeLeadId, 'events'),
        where('ownerId', '==', uid),
        limit(120)
      )
    ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/leads/${safeLeadId}/events`)),
    getDoc(doc(db, 'users', uid, 'leads', safeLeadId, 'previews', 'landing_pages')).catch((e) =>
      handleFirestoreError(e, OperationType.GET, `users/${uid}/leads/${safeLeadId}/previews/landing_pages`)
    ),
    getDocs(
      query(
        collection(db, 'users', uid, 'leads', safeLeadId, 'drafts'),
        where('ownerId', '==', uid),
        limit(10)
      )
    ).catch((e) => handleFirestoreError(e, OperationType.LIST, `users/${uid}/leads/${safeLeadId}/drafts`)),
  ]);

  const audits = auditsSnap.docs
    .map((d) => d.data() as PageSpeedAudit)
    .sort((a, b) => Date.parse(b.analyzedAt || '') - Date.parse(a.analyzedAt || ''));

  const events = eventsSnap.docs
    .map((d) => d.data() as LeadHistoryEntry)
    .sort((a, b) => Date.parse(a.date || '') - Date.parse(b.date || ''));

  const preview = previewSnap.exists() ? (previewSnap.data() as GeneratedLandingPagesData) : null;

  const drafts: Record<string, LeadDraftDocument> = {};
  for (const d of draftsSnap.docs) {
    const data = d.data() as LeadDraftDocument;
    if (data?.channel) {
      drafts[data.channel] = data;
    }
  }

  return { audits, events, preview, drafts };
}

export async function lookupExistingLeadsInCloud(params: {
  uid: string;
  incomingLeads: Lead[];
}): Promise<{ existingRemoteLeads: Lead[]; remotePlaceIndex: Record<string, string> }> {
  if (!db) return { existingRemoteLeads: [], remotePlaceIndex: {} };
  const { uid, incomingLeads } = params;
  const remotePlaceIndex: Record<string, string> = {};
  const foundLeadsMap = new Map<string, Lead>();

  try {
    const uniquePlaceIds = Array.from(
      new Set(
        incomingLeads
          .map((l) => (l.placeId || '').trim())
          .filter(Boolean)
      )
    );
    const candidateLeadIds = new Set<string>(
      incomingLeads.map((l) => toFirestoreDocId(l.id, 'lead'))
    );

    if (uniquePlaceIds.length > 0) {
      const placeSnaps = await Promise.all(
        uniquePlaceIds.map((pid) =>
          getDoc(doc(db!, 'users', uid, 'placeIndex', toFirestoreDocId(pid, 'pl'))).catch(() => null)
        )
      );
      placeSnaps.forEach((snap, idx) => {
        if (snap && snap.exists()) {
          const data = snap.data();
          const mappedLeadId = data?.leadId ? toFirestoreDocId(String(data.leadId), 'lead') : '';
          if (mappedLeadId) {
            remotePlaceIndex[uniquePlaceIds[idx]] = mappedLeadId;
            candidateLeadIds.add(mappedLeadId);
          }
        }
      });
    }

    const idsToFetch = Array.from(candidateLeadIds);
    if (idsToFetch.length > 0) {
      const leadSnaps = await Promise.all(
        idsToFetch.map((safeId) =>
          getDoc(doc(db!, 'users', uid, 'leads', safeId)).catch(() => null)
        )
      );
      leadSnaps.forEach((snap) => {
        if (snap && snap.exists()) {
          const remoteLead = leadDocToClient(snap.data(), snap.id);
          foundLeadsMap.set(remoteLead.id, remoteLead);
          if (remoteLead.placeId) {
            remotePlaceIndex[remoteLead.placeId] = remoteLead.id;
          }
        }
      });
    }
  } catch (err) {
    console.warn('Falha ao consultar pré-existência no Firestore:', err);
  }

  return {
    existingRemoteLeads: Array.from(foundLeadsMap.values()),
    remotePlaceIndex,
  };
}

export async function upsertLeadIncremental(uid: string, lead: Lead): Promise<void> {
  if (!db) return;
  let safeLeadId = toFirestoreDocId(lead.id, 'lead');
  let path = `users/${uid}/leads/${safeLeadId}`;
  try {
    // Always verify placeIndex first so we never create a duplicate lead for an already-registered placeId
    if (lead.placeId) {
      const placeKey = toFirestoreDocId(lead.placeId, 'pl');
      const placeSnap = await getDoc(doc(db, 'users', uid, 'placeIndex', placeKey));
      if (placeSnap.exists()) {
        const mappedLeadId = placeSnap.data()?.leadId;
        if (mappedLeadId && typeof mappedLeadId === 'string') {
          safeLeadId = toFirestoreDocId(mappedLeadId, 'lead');
          path = `users/${uid}/leads/${safeLeadId}`;
        }
      }
    }

    const ref = doc(db, 'users', uid, 'leads', safeLeadId);
    const snap = await getDoc(ref);
    const leadWithCanonicalId: Lead = safeLeadId !== lead.id ? { ...lead, id: safeLeadId } : lead;
    const remoteLead = snap.exists() ? leadDocToClient(snap.data(), safeLeadId) : null;
    const effectiveLead = remoteLead
      ? mergeLeadSnapshots({ localLead: leadWithCanonicalId, remoteLead }).merged
      : leadWithCanonicalId;

    if (!snap.exists()) {
      const fullPayload = buildLeadFirestorePayload(effectiveLead, uid, new Date().toISOString());
      await setDoc(ref, {
        ...fullPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (remoteLead && hasLeadCloudChanges({ remoteLead, candidateLead: effectiveLead, uid })) {
      const fullPayload = buildLeadFirestorePayload(effectiveLead, uid, new Date().toISOString());
      const updateFields = buildLeadUpdateFields(snap.data(), fullPayload);
      await updateDoc(ref, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveRoundAndMergedLeadsToCloud(params: {
  uid: string;
  round: SearchRound;
  affectedLeads: Lead[];
  updatedPlaceEntries: Array<{ placeId: string; leadId: string }>;
}): Promise<void> {
  if (!db) return;
  const { uid, round, affectedLeads, updatedPlaceEntries } = params;
  const safeRoundId = toFirestoreDocId(round.batchId, 'batch');
  const roundRef = doc(db, 'users', uid, 'rounds', safeRoundId);

  try {
    // 1. Always check placeIndex + leads in Firestore BEFORE deciding create vs update
    const uniquePlaceMap = new Map<string, { placeId: string; leadId: string }>();
    for (const entry of updatedPlaceEntries) {
      if (!entry.placeId || !entry.leadId) continue;
      const placeKey = toFirestoreDocId(entry.placeId, 'pl');
      uniquePlaceMap.set(placeKey, entry);
    }
    for (const lead of affectedLeads) {
      if (lead.placeId) {
        const placeKey = toFirestoreDocId(lead.placeId, 'pl');
        if (!uniquePlaceMap.has(placeKey)) {
          uniquePlaceMap.set(placeKey, { placeId: lead.placeId, leadId: lead.id });
        }
      }
    }

    const placeEntries = Array.from(uniquePlaceMap.entries());
    const [roundSnap, placeSnaps] = await Promise.all([
      getDoc(roundRef),
      Promise.all(
        placeEntries.map(([placeKey]) => getDoc(doc(db!, 'users', uid, 'placeIndex', placeKey)))
      ),
    ]);

    // Resolve canonical lead IDs from Firestore placeIndex so an already-registered placeId is NEVER re-created
    const existingPlaceKeyToLeadId = new Map<string, string>();
    placeEntries.forEach(([placeKey], idx) => {
      const snap = placeSnaps[idx];
      if (snap && snap.exists()) {
        const existingMapped = snap.data()?.leadId;
        if (existingMapped && typeof existingMapped === 'string') {
          existingPlaceKeyToLeadId.set(placeKey, toFirestoreDocId(existingMapped, 'lead'));
        }
      }
    });

    const uniqueLeadsMap = new Map<string, Lead>();
    for (const lead of affectedLeads) {
      const placeKey = lead.placeId ? toFirestoreDocId(lead.placeId, 'pl') : '';
      const canonicalId =
        (placeKey && existingPlaceKeyToLeadId.get(placeKey)) ||
        toFirestoreDocId(lead.id, 'lead');
      uniqueLeadsMap.set(
        canonicalId,
        canonicalId !== lead.id ? { ...lead, id: canonicalId } : lead
      );
      if (placeKey) {
        uniquePlaceMap.set(placeKey, { placeId: lead.placeId, leadId: canonicalId });
      }
    }

    const leadEntries = Array.from(uniqueLeadsMap.entries());
    const leadSnaps = await Promise.all(
      leadEntries.map(([safeId]) => getDoc(doc(db!, 'users', uid, 'leads', safeId)))
    );

    type PendingOp =
      | { kind: 'set'; path: string; ref: ReturnType<typeof doc>; data: Record<string, any> }
      | { kind: 'update'; path: string; ref: ReturnType<typeof doc>; data: Record<string, any> };

    const ops: PendingOp[] = [];
    const seenPaths = new Set<string>();
    const pushOp = (op: PendingOp) => {
      if (seenPaths.has(op.path)) return;
      seenPaths.add(op.path);
      ops.push(op);
    };

    // 2. Enqueue leads FIRST (update ONLY if changed vs remote, create ONLY if genuinely new)
    leadEntries.forEach(([safeId, lead], idx) => {
      const ref = doc(db!, 'users', uid, 'leads', safeId);
      const snap = leadSnaps[idx];
      if (snap?.exists()) {
        const remoteLead = leadDocToClient(snap.data(), safeId);
        const { merged } = mergeLeadSnapshots({ localLead: lead, remoteLead });
        if (!hasLeadCloudChanges({ remoteLead, candidateLead: merged, uid })) {
          return; // Lead already saved in Firestore with exact same state — do not save again
        }
        const payload = buildLeadFirestorePayload(merged, uid, new Date().toISOString());
        const updateFields = buildLeadUpdateFields(snap.data(), payload);
        pushOp({
          kind: 'update',
          path: ref.path,
          ref,
          data: { ...updateFields, updatedAt: serverTimestamp() },
        });
      } else {
        const payload = buildLeadFirestorePayload(lead, uid, new Date().toISOString());
        pushOp({
          kind: 'set',
          path: ref.path,
          ref,
          data: { ...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
        });
      }
    });

    // 3. Enqueue placeIndex entries (only create if absent; never overwrite existing mapping unnecessarily)
    const finalPlaceEntries = Array.from(uniquePlaceMap.entries());
    finalPlaceEntries.forEach(([placeKey, entry], idx) => {
      const pRef = doc(db!, 'users', uid, 'placeIndex', placeKey);
      const existingSnap = placeSnaps[idx];
      const canonicalLeadId = toFirestoreDocId(entry.leadId, 'lead');
      if (!existingSnap?.exists()) {
        pushOp({
          kind: 'set',
          path: pRef.path,
          ref: pRef,
          data: {
            ownerId: uid,
            placeId: clampStr(entry.placeId, 256),
            leadId: canonicalLeadId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      } else if (!existingSnap.data()?.leadId) {
        pushOp({
          kind: 'update',
          path: pRef.path,
          ref: pRef,
          data: {
            leadId: canonicalLeadId,
            updatedAt: serverTimestamp(),
          },
        });
      }
    });

    // 4. Enqueue round LAST (atomic with leads when <= 350 ops; skip if already saved identically)
    const roundPayload = buildSearchRoundFirestorePayload(round, uid);
    if (!roundSnap.exists()) {
      pushOp({
        kind: 'set',
        path: roundRef.path,
        ref: roundRef,
        data: { ...roundPayload, createdAt: serverTimestamp(), updatedAt: serverTimestamp() },
      });
    } else {
      const existingRoundPayload = buildSearchRoundFirestorePayload(roundSnap.data() as SearchRound, uid);
      if (canonicalStableStringify(existingRoundPayload) !== canonicalStableStringify(roundPayload)) {
        const { ownerId: _o, batchId: _b, createdAt: _c, ...updateFields } = roundPayload;
        pushOp({
          kind: 'update',
          path: roundRef.path,
          ref: roundRef,
          data: { ...updateFields, updatedAt: serverTimestamp() },
        });
      }
    }

    // 5. Commit chunked batches (<= 350 ops per batch)
    for (let i = 0; i < ops.length; i += 350) {
      const batch = writeBatch(db);
      const chunk = ops.slice(i, i + 350);
      for (const op of chunk) {
        if (op.kind === 'set') batch.set(op.ref, op.data);
        else batch.update(op.ref, op.data);
      }
      try {
        await batch.commit();
      } catch {
        // Fallback: write leads/placeIndex sequentially so valid docs save; hold roundRef unless all leads in chunk succeeded
        let firstDocError: Error | null = null;
        const nonRoundOps = chunk.filter((op) => op.path !== roundRef.path);
        const roundOps = chunk.filter((op) => op.path === roundRef.path);

        for (const op of nonRoundOps) {
          try {
            if (op.kind === 'set') await setDoc(op.ref, op.data);
            else await updateDoc(op.ref, op.data);
          } catch (docErr) {
            const constraintIssues =
              op.path.includes('/leads/')
                ? validateLeadPayloadConstraints(op.data, uid, op.path.split('/').pop() || '')
                : [];
            const enrichedErr =
              constraintIssues.length > 0
                ? new Error(
                    `${docErr instanceof Error ? docErr.message : String(docErr)} [rule-check: ${constraintIssues.join(',')}]`
                  )
                : docErr;
            try {
              handleFirestoreError(
                enrichedErr,
                op.kind === 'set' ? OperationType.CREATE : OperationType.UPDATE,
                op.path
              );
            } catch (wrapped: any) {
              if (!firstDocError) {
                firstDocError = wrapped instanceof Error ? wrapped : new Error(String(wrapped));
              }
            }
          }
        }

        if (!firstDocError) {
          for (const op of roundOps) {
            try {
              if (op.kind === 'set') await setDoc(op.ref, op.data);
              else await updateDoc(op.ref, op.data);
            } catch (docErr) {
              try {
                handleFirestoreError(
                  docErr,
                  op.kind === 'set' ? OperationType.CREATE : OperationType.UPDATE,
                  op.path
                );
              } catch (wrapped: any) {
                if (!firstDocError) {
                  firstDocError = wrapped instanceof Error ? wrapped : new Error(String(wrapped));
                }
              }
            }
          }
        }

        if (firstDocError) {
          throw firstDocError;
        }
      }
    }
  } catch (err) {
    // Preserve inner handleFirestoreError JSON if already thrown with specific path
    if (err instanceof Error && err.message.startsWith('{') && err.message.includes('"operationType"')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/rounds/${safeRoundId}`);
  }
}

export async function appendLeadAuditToCloud(
  uid: string,
  leadId: string,
  audit: PageSpeedAudit
): Promise<void> {
  if (!db) return;
  const safeLeadId = toFirestoreDocId(leadId, 'lead');
  const auditId = toFirestoreDocId(`${audit.strategy}_${audit.analyzedAt}_${audit.url}`, 'aud');
  const path = `users/${uid}/leads/${safeLeadId}/audits/${auditId}`;
  const ref = doc(db, 'users', uid, 'leads', safeLeadId, 'audits', auditId);

  try {
    const snap = await getDoc(ref);
    const payload = sanitizeAuditSummary(audit) || {};
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        leadId: safeLeadId,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingAudit = snap.data();
      if (
        existingAudit?.analyzedAt === payload.analyzedAt &&
        existingAudit?.scores?.performance === payload.scores?.performance
      ) {
        return; // Already saved identically
      }
      const { ownerId: _o, leadId: _l, url: _u, analyzedAt: _a, strategy: _s, measurementSource: _m, lighthouseVersion: _lv, createdAt: _c, ...updateFields } = payload;
      await updateDoc(ref, {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function appendLeadEventToCloud(
  uid: string,
  leadId: string,
  event: LeadHistoryEntry
): Promise<void> {
  if (!db) return;
  const safeLeadId = toFirestoreDocId(leadId, 'lead');
  const rawEventKey =
    event.id || `${event.date || ''}_${event.type || 'note'}_${(event.summary || '').slice(0, 24)}`;
  const safeEventId = toFirestoreDocId(rawEventKey, 'ev');
  const path = `users/${uid}/leads/${safeLeadId}/events/${safeEventId}`;
  const ref = doc(db, 'users', uid, 'leads', safeLeadId, 'events', safeEventId);

  const allowedTypes = new Set([
    'status',
    'qualification',
    'audit',
    'demo',
    'outreach_opened',
    'outreach_copied',
    'outreach_confirmed',
    'reply',
    'financial',
    'note',
  ]);
  const safeType = allowedTypes.has(String(event.type || '')) ? event.type : 'note';

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) return; // Append-only idempotent guard
    await setDoc(
      ref,
      stripUndefinedDeep({
        ownerId: uid,
        leadId: safeLeadId,
        id: safeEventId,
        date: clampStr(event.date || new Date().toISOString(), 64),
        type: safeType,
        channel: event.channel ? clampStr(event.channel, 32) : undefined,
        summary: clampStr(event.summary || '', 1500),
        confirmedSent: typeof event.confirmedSent === 'boolean' ? event.confirmedSent : undefined,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveLeadPreviewToCloud(
  uid: string,
  leadId: string,
  preview: GeneratedLandingPagesData
): Promise<void> {
  if (!db) return;
  const safeLeadId = toFirestoreDocId(leadId, 'lead');
  const path = `users/${uid}/leads/${safeLeadId}/previews/landing_pages`;
  const ref = doc(db, 'users', uid, 'leads', safeLeadId, 'previews', 'landing_pages');

  const basePayload = stripUndefinedDeep({
    generatedAt: clampStr(preview.generatedAt || new Date().toISOString(), 64),
    businessName: clampStr(preview.businessName || 'Prospect', 240),
    niche: preview.niche ? clampStr(preview.niche, 120) : undefined,
    city: preview.city ? clampStr(preview.city, 120) : undefined,
    phone: preview.phone ? clampStr(preview.phone, 64) : undefined,
    website: preview.website ? clampStr(preview.website, 500) : null,
    detectedLanguage: preview.detectedLanguage ? clampStr(preview.detectedLanguage, 16) : undefined,
    detectedLanguageName: preview.detectedLanguageName ? clampStr(preview.detectedLanguageName, 64) : undefined,
    extractedImagesCount:
      typeof preview.extractedImagesCount === 'number' ? preview.extractedImagesCount : undefined,
    extractedImages: Array.isArray(preview.extractedImages)
      ? preview.extractedImages
          .filter((x): x is string => typeof x === 'string' && x.length > 0)
          .slice(0, 30)
      : undefined,
    logoUrl: preview.logoUrl ? clampStr(preview.logoUrl, 600) : undefined,
    targetAudience: preview.targetAudience ? clampStr(preview.targetAudience, 500) : undefined,
    uniqueValueProposition: preview.uniqueValueProposition
      ? clampStr(preview.uniqueValueProposition, 500)
      : undefined,
    lifecycleStage: preview.lifecycleStage,
    costDisclosure: preview.costDisclosure,
    models: preview.models || {},
    benchmarks: preview.benchmarks,
  });

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        leadId: safeLeadId,
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      if (
        existingData?.generatedAt === basePayload.generatedAt &&
        Object.keys(existingData?.models || {}).length === Object.keys(basePayload.models || {}).length
      ) {
        return; // Preview already saved with same generation timestamp and models
      }
      await updateDoc(ref, {
        ...basePayload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveLeadDraftToCloud(
  uid: string,
  leadId: string,
  draft: LeadDraftDocument
): Promise<void> {
  if (!db) return;
  const safeLeadId = toFirestoreDocId(leadId, 'lead');
  const draftId = toFirestoreDocId(draft.channel, 'draft');
  const path = `users/${uid}/leads/${safeLeadId}/drafts/${draftId}`;
  const ref = doc(db, 'users', uid, 'leads', safeLeadId, 'drafts', draftId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(
        ref,
        stripUndefinedDeep({
          ownerId: uid,
          leadId: safeLeadId,
          channel: draft.channel,
          language: draft.language,
          subject: draft.subject ? clampStr(draft.subject, 300) : undefined,
          body: clampStr(draft.body, 8000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await updateDoc(
        ref,
        stripUndefinedDeep({
          language: draft.language,
          subject: draft.subject ? clampStr(draft.subject, 300) : undefined,
          body: clampStr(draft.body, 8000),
          updatedAt: serverTimestamp(),
        })
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function upsertDoNotContactEntry(uid: string, entry: DoNotContactEntry): Promise<void> {
  if (!db) return;
  const entryId = toFirestoreDocId(entry.key, 'dnc');
  const path = `users/${uid}/doNotContact/${entryId}`;
  const ref = doc(db, 'users', uid, 'doNotContact', entryId);
  try {
    const snap = await getDoc(ref);
    const payload = stripUndefinedDeep({
      placeId: entry.placeId ? clampStr(entry.placeId, 256) : undefined,
      title: clampStr(entry.title || 'Bloqueado', 240),
      address: clampStr(entry.address || '', 400),
      markedAt: clampStr(entry.markedAt || new Date().toISOString(), 64),
      reason: entry.reason ? clampStr(entry.reason, 500) : undefined,
    });
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        key: clampStr(entry.key, 256),
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...payload,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDoNotContactEntry(uid: string, key: string): Promise<void> {
  if (!db) return;
  const entryId = toFirestoreDocId(key, 'dnc');
  const path = `users/${uid}/doNotContact/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'doNotContact', entryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertCostRecord(uid: string, cost: CostRecord): Promise<void> {
  if (!db) return;
  const safeId = toFirestoreDocId(cost.id, 'cost');
  const path = `users/${uid}/costs/${safeId}`;
  const ref = doc(db, 'users', uid, 'costs', safeId);
  const fields = stripUndefinedDeep({
    date: clampStr(cost.date, 32),
    category: cost.category,
    description: clampStr(cost.description || 'Registro de custo', 400),
    amount: Math.max(0, Number(cost.amount) || 0),
    currency: cost.currency === 'BRL' ? 'BRL' : 'USD',
    batchId: cost.batchId ? clampStr(cost.batchId, 128) : undefined,
    segment: cost.segment ? clampStr(cost.segment, 120) : undefined,
    region: cost.region ? clampStr(cost.region, 120) : undefined,
    origin: cost.origin ? clampStr(cost.origin, 160) : undefined,
  });

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        id: safeId,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCostRecordFromCloud(uid: string, costId: string): Promise<void> {
  if (!db) return;
  const safeId = toFirestoreDocId(costId, 'cost');
  const path = `users/${uid}/costs/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'costs', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveQualificationCriteriaToCloud(
  uid: string,
  criteria: QualificationCriterion[]
): Promise<void> {
  if (!db) return;
  const path = `users/${uid}/settings/qualification`;
  const ref = doc(db, 'users', uid, 'settings', 'qualification');
  const safeCriteria = stripUndefinedDeep(criteria.slice(0, 30));
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        criteria: safeCriteria,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        criteria: safeCriteria,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export interface MigrationFailedItem {
  itemKey: string;
  kind: 'setting' | 'dnc' | 'round' | 'placeIndex' | 'cost' | 'lead';
  label: string;
  error: string;
}

export interface MigrationProgress {
  totalItems: number;
  completedItems: number;
  succeededCount: number;
  skippedRemoteNewerCount: number;
  failedItems: MigrationFailedItem[];
  conflicts: ConflictResolutionItem[];
  succeededKeys: string[];
  finished: boolean;
}

export async function migrateLocalWorkspaceToCloud(params: {
  uid: string;
  localWorkspace: {
    leads: Lead[];
    searchRounds: SearchRound[];
    placeIdIndex: Record<string, string>;
    doNotContactRegistry: DoNotContactEntry[];
    qualificationCriteria: QualificationCriterion[];
    costRecords: CostRecord[];
  };
  onlyFailedKeys?: string[];
  onProgress?: (progress: MigrationProgress) => void;
}): Promise<MigrationProgress> {
  if (!db) throw new Error('Firestore não configurado.');
  const { uid, localWorkspace, onlyFailedKeys, onProgress } = params;
  const filterSet = onlyFailedKeys && onlyFailedKeys.length > 0 ? new Set(onlyFailedKeys) : null;

  const progress: MigrationProgress = {
    totalItems: 0,
    completedItems: 0,
    succeededCount: 0,
    skippedRemoteNewerCount: 0,
    failedItems: [],
    conflicts: [],
    succeededKeys: [],
    finished: false,
  };

  type WorkUnit = {
    itemKey: string;
    kind: MigrationFailedItem['kind'];
    label: string;
    run: () => Promise<void>;
  };

  const queue: WorkUnit[] = [];

  if (localWorkspace.qualificationCriteria?.length > 0) {
    const key = 'setting:qualification';
    if (!filterSet || filterSet.has(key)) {
      queue.push({
        itemKey: key,
        kind: 'setting',
        label: 'Critérios de qualificação',
        run: () => saveQualificationCriteriaToCloud(uid, localWorkspace.qualificationCriteria),
      });
    }
  }

  for (const dnc of localWorkspace.doNotContactRegistry || []) {
    const key = `dnc:${toFirestoreDocId(dnc.key, 'dnc')}`;
    if (!filterSet || filterSet.has(key)) {
      queue.push({
        itemKey: key,
        kind: 'dnc',
        label: `Não Contatar: ${dnc.title}`,
        run: () => upsertDoNotContactEntry(uid, dnc),
      });
    }
  }

  for (const round of localWorkspace.searchRounds || []) {
    const key = `round:${toFirestoreDocId(round.batchId, 'batch')}`;
    if (!filterSet || filterSet.has(key)) {
      queue.push({
        itemKey: key,
        kind: 'round',
        label: `Rodada: ${round.filters?.category || round.batchId}`,
        run: async () => {
          const safeRoundId = toFirestoreDocId(round.batchId, 'batch');
          const roundRef = doc(db!, 'users', uid, 'rounds', safeRoundId);
          const roundPayload = buildSearchRoundFirestorePayload(round, uid);
          const snap = await getDoc(roundRef);
          if (!snap.exists()) {
            await setDoc(roundRef, {
              ...roundPayload,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            const existingPayload = buildSearchRoundFirestorePayload(snap.data() as SearchRound, uid);
            if (canonicalStableStringify(existingPayload) !== canonicalStableStringify(roundPayload)) {
              const { ownerId: _o, batchId: _b, createdAt: _c, ...updateFields } = roundPayload;
              await updateDoc(roundRef, {
                ...updateFields,
                updatedAt: serverTimestamp(),
              });
            }
          }
        },
      });
    }
  }

  for (const [placeId, leadId] of Object.entries(localWorkspace.placeIdIndex || {})) {
    const key = `place:${toFirestoreDocId(placeId, 'pl')}`;
    if (!filterSet || filterSet.has(key)) {
      queue.push({
        itemKey: key,
        kind: 'placeIndex',
        label: `Índice Place ID (${placeId.slice(0, 14)}...)`,
        run: async () => {
          const placeKey = toFirestoreDocId(placeId, 'pl');
          const pRef = doc(db!, 'users', uid, 'placeIndex', placeKey);
          const snap = await getDoc(pRef);
          if (!snap.exists()) {
            await setDoc(pRef, {
              ownerId: uid,
              placeId: clampStr(placeId, 256),
              leadId: toFirestoreDocId(leadId, 'lead'),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            // Preserve existing mapping unless empty
            const existing = snap.data();
            if (!existing?.leadId) {
              await updateDoc(pRef, {
                leadId: toFirestoreDocId(leadId, 'lead'),
                updatedAt: serverTimestamp(),
              });
            }
          }
        },
      });
    }
  }

  for (const cost of localWorkspace.costRecords || []) {
    const key = `cost:${toFirestoreDocId(cost.id, 'cost')}`;
    if (!filterSet || filterSet.has(key)) {
      queue.push({
        itemKey: key,
        kind: 'cost',
        label: `Custo: ${cost.description}`,
        run: () => upsertCostRecord(uid, cost),
      });
    }
  }

  for (const localLead of localWorkspace.leads || []) {
    const fallbackLeadId = toFirestoreDocId(localLead.id, 'lead');
    const key = `lead:${fallbackLeadId}`;
    if (!filterSet || filterSet.has(key)) {
      queue.push({
        itemKey: key,
        kind: 'lead',
        label: `Lead: ${localLead.title}`,
        run: async () => {
          // Always check placeIndex in Firestore first so already-registered placeIds are never duplicated
          let canonicalLeadId = fallbackLeadId;
          if (localLead.placeId) {
            const placeKey = toFirestoreDocId(localLead.placeId, 'pl');
            const placeSnap = await getDoc(doc(db!, 'users', uid, 'placeIndex', placeKey));
            if (placeSnap.exists()) {
              const existingLeadId = placeSnap.data()?.leadId;
              if (existingLeadId && typeof existingLeadId === 'string') {
                canonicalLeadId = toFirestoreDocId(existingLeadId, 'lead');
              }
            }
          }

          const leadPath = `users/${uid}/leads/${canonicalLeadId}`;
          const leadRef = doc(db!, 'users', uid, 'leads', canonicalLeadId);
          const remoteSnap = await getDoc(leadRef);
          const remoteLead = remoteSnap.exists()
            ? leadDocToClient(remoteSnap.data(), canonicalLeadId)
            : null;

          const { merged, resolution } = mergeLeadSnapshots({
            localLead: canonicalLeadId !== localLead.id ? { ...localLead, id: canonicalLeadId } : localLead,
            remoteLead,
            doNotContactRegistry: localWorkspace.doNotContactRegistry,
          });

          if (resolution) {
            progress.conflicts.push(resolution);
          }

          const leadNeedsWrite =
            !remoteSnap.exists() ||
            (remoteLead ? hasLeadCloudChanges({ remoteLead, candidateLead: merged, uid }) : true);

          if (!leadNeedsWrite) {
            progress.skippedRemoteNewerCount += 1;
          } else {
            if (resolution?.winner === 'remote') {
              progress.skippedRemoteNewerCount += 1;
            }
            const payload = buildLeadFirestorePayload(
              merged,
              uid,
              new Date(Math.max(getLeadEffectiveTimestampMs(merged), Date.now())).toISOString()
            );

            try {
              if (!remoteSnap.exists()) {
                await setDoc(leadRef, {
                  ...payload,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
              } else {
                const updateFields = buildLeadUpdateFields(remoteSnap.data(), payload);
                await updateDoc(leadRef, {
                  ...updateFields,
                  updatedAt: serverTimestamp(),
                });
              }
            } catch (docErr) {
              const constraintIssues = validateLeadPayloadConstraints(payload, uid, canonicalLeadId);
              const enrichedErr =
                constraintIssues.length > 0
                  ? new Error(
                      `${docErr instanceof Error ? docErr.message : String(docErr)} [rule-check: ${constraintIssues.join(',')}]`
                    )
                  : docErr;
              handleFirestoreError(
                enrichedErr,
                remoteSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
                leadPath
              );
            }
          }

          // Migrate subcollections idempotently only if lead is new or changed (or local has audits/events/preview)
          const auditsToSync = mergeAuditHistoryLists(
            localLead.auditResult ? [localLead.auditResult] : [],
            localLead.auditHistory
          );
          if (leadNeedsWrite || auditsToSync.length > 0) {
            for (const audit of auditsToSync) {
              await appendLeadAuditToCloud(uid, canonicalLeadId, audit);
            }
          }

          if (leadNeedsWrite || (localLead.history && localLead.history.length > 0)) {
            for (const ev of localLead.history || []) {
              await appendLeadEventToCloud(uid, canonicalLeadId, ev);
            }
          }

          if (localLead.generatedLandingPages) {
            await saveLeadPreviewToCloud(uid, canonicalLeadId, localLead.generatedLandingPages);
          }
        },
      });
    }
  }

  progress.totalItems = queue.length;
  onProgress?.({ ...progress });

  for (const unit of queue) {
    try {
      await unit.run();
      progress.succeededCount += 1;
      progress.succeededKeys.push(unit.itemKey);
    } catch (err: any) {
      progress.failedItems.push({
        itemKey: unit.itemKey,
        kind: unit.kind,
        label: unit.label,
        error: err?.message || 'Erro desconhecido ao gravar no Firestore.',
      });
    } finally {
      progress.completedItems += 1;
      onProgress?.({ ...progress });
    }
  }

  progress.finished = true;
  onProgress?.({ ...progress });
  return progress;
}
