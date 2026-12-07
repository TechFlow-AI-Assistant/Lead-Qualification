import {
  CostRecord,
  DoNotContactEntry,
  Lead,
  QualificationCriterion,
  SearchRound,
} from '../types';
import { triggerBrowserFileDownload } from './csvExport';
import { mergeLeadSnapshots } from './firestoreRepository';
import { buildPlaceIdIndex, migrateWorkspaceRoundsAndIndex } from '../utils/deduplication';
import { DEFAULT_QUALIFICATION_CRITERIA, normalizePipelineStage } from '../utils/qualification';

export const BACKUP_SCHEMA_VERSION = 'techflow_backup_v1' as const;
export const MAX_BACKUP_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface WorkspaceBackupPayload {
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  app: 'TechFlow / Summit Digital Holdings LLC';
  counts: {
    leads: number;
    searchRounds: number;
    auditsTotal: number;
    previewsTotal: number;
    doNotContact: number;
    costRecords: number;
  };
  data: {
    leads: Lead[];
    searchRounds: SearchRound[];
    placeIdIndex: Record<string, string>;
    doNotContactRegistry: DoNotContactEntry[];
    qualificationCriteria: QualificationCriterion[];
    costRecords: CostRecord[];
  };
}

export interface BackupMergePreview {
  valid: true;
  exportedAt: string;
  incomingLeadsCount: number;
  incomingRoundsCount: number;
  incomingAuditsCount: number;
  incomingPreviewsCount: number;
  newLeadsCount: number;
  mergedLeadsCount: number;
  remoteOrCurrentNewerKeptCount: number;
  dncProtectedCount: number;
  newRoundsCount: number;
  newDncCount: number;
  newCostsCount: number;
}

export interface WorkspaceSnapshot {
  leads: Lead[];
  searchRounds: SearchRound[];
  placeIdIndex: Record<string, string>;
  doNotContactRegistry: DoNotContactEntry[];
  qualificationCriteria: QualificationCriterion[];
  costRecords: CostRecord[];
}

export function countWorkspaceStats(ws: {
  leads: Lead[];
  searchRounds: SearchRound[];
  doNotContactRegistry: DoNotContactEntry[];
  costRecords: CostRecord[];
}) {
  let auditsTotal = 0;
  let previewsTotal = 0;
  for (const lead of ws.leads || []) {
    const historyLen = Array.isArray(lead.auditHistory) ? lead.auditHistory.length : 0;
    auditsTotal += historyLen > 0 ? historyLen : lead.auditResult ? 1 : 0;
    if (lead.generatedLandingPages) previewsTotal += 1;
  }
  return {
    leads: (ws.leads || []).length,
    searchRounds: (ws.searchRounds || []).length,
    auditsTotal,
    previewsTotal,
    doNotContact: (ws.doNotContactRegistry || []).length,
    costRecords: (ws.costRecords || []).length,
  };
}

export function createVersionedBackupPayload(ws: WorkspaceSnapshot): WorkspaceBackupPayload {
  const counts = countWorkspaceStats(ws);
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    app: 'TechFlow / Summit Digital Holdings LLC',
    counts,
    data: {
      leads: ws.leads || [],
      searchRounds: ws.searchRounds || [],
      placeIdIndex: ws.placeIdIndex || buildPlaceIdIndex(ws.leads || []),
      doNotContactRegistry: ws.doNotContactRegistry || [],
      qualificationCriteria:
        ws.qualificationCriteria?.length > 0
          ? ws.qualificationCriteria
          : DEFAULT_QUALIFICATION_CRITERIA,
      costRecords: ws.costRecords || [],
    },
  };
}

export function downloadVersionedBackupJson(ws: WorkspaceSnapshot): WorkspaceBackupPayload {
  const payload = createVersionedBackupPayload(ws);
  const jsonText = JSON.stringify(payload, null, 2);
  const datePart = new Date().toISOString().slice(0, 10);
  triggerBrowserFileDownload(
    jsonText,
    `techflow-backup-${datePart}.json`,
    'application/json;charset=utf-8;'
  );
  return payload;
}

export function parseAndValidateBackupJson(
  rawText: string,
  fileSizeBytes?: number
): WorkspaceBackupPayload {
  const bytes = typeof fileSizeBytes === 'number' ? fileSizeBytes : new Blob([rawText]).size;
  if (bytes > MAX_BACKUP_FILE_BYTES) {
    throw new Error(
      `Arquivo de backup excede o limite máximo permitido (${Math.round(MAX_BACKUP_FILE_BYTES / (1024 * 1024))} MB).`
    );
  }
  const trimmed = String(rawText || '').trim();
  if (!trimmed || /^\s*</.test(trimmed)) {
    throw new Error('Arquivo inválido: esperado JSON estruturado (HTML/scripts não são permitidos).');
  }

  let parsed: any;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('JSON inválido ou corrompido.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Estrutura de backup inválida.');
  }
  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    throw new Error(
      `Versão de schema incompatível ("${String(parsed.schemaVersion || 'ausente')}"). Esperado "${BACKUP_SCHEMA_VERSION}".`
    );
  }
  const data = parsed.data;
  if (!data || typeof data !== 'object') {
    throw new Error('Bloco "data" ausente no arquivo de backup.');
  }
  if (!Array.isArray(data.leads) || !Array.isArray(data.searchRounds)) {
    throw new Error('Campos obrigatórios "data.leads" e "data.searchRounds" devem ser listas válidas.');
  }

  for (let i = 0; i < data.leads.length; i++) {
    const l = data.leads[i];
    if (!l || typeof l !== 'object' || typeof l.id !== 'string' || typeof l.title !== 'string') {
      throw new Error(`Lead inválido no índice ${i}: "id" e "title" são obrigatórios.`);
    }
  }

  for (let i = 0; i < data.searchRounds.length; i++) {
    const r = data.searchRounds[i];
    if (!r || typeof r !== 'object' || typeof r.batchId !== 'string') {
      throw new Error(`Rodada inválida no índice ${i}: "batchId" é obrigatório.`);
    }
  }

  const normalizedLeads: Lead[] = data.leads.map((l: Lead) => ({
    ...l,
    proposalStatus: normalizePipelineStage(l.proposalStatus),
  }));

  const normalizedDnc: DoNotContactEntry[] = Array.isArray(data.doNotContactRegistry)
    ? data.doNotContactRegistry.filter(
        (d: any) => d && typeof d.key === 'string' && typeof d.title === 'string'
      )
    : [];

  const normalizedCosts: CostRecord[] = Array.isArray(data.costRecords)
    ? data.costRecords.filter(
        (c: any) => c && typeof c.id === 'string' && typeof c.description === 'string'
      )
    : [];

  const normalizedCriteria: QualificationCriterion[] =
    Array.isArray(data.qualificationCriteria) && data.qualificationCriteria.length > 0
      ? data.qualificationCriteria
      : DEFAULT_QUALIFICATION_CRITERIA;

  const migrated = migrateWorkspaceRoundsAndIndex({
    leads: normalizedLeads,
    existingRounds: data.searchRounds,
    existingPlaceIdIndex:
      data.placeIdIndex && typeof data.placeIdIndex === 'object' ? data.placeIdIndex : undefined,
  });

  const stats = countWorkspaceStats({
    leads: migrated.leads,
    searchRounds: migrated.searchRounds,
    doNotContactRegistry: normalizedDnc,
    costRecords: normalizedCosts,
  });

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '',
    app: 'TechFlow / Summit Digital Holdings LLC',
    counts: stats,
    data: {
      leads: migrated.leads,
      searchRounds: migrated.searchRounds,
      placeIdIndex: migrated.placeIdIndex,
      doNotContactRegistry: normalizedDnc,
      qualificationCriteria: normalizedCriteria,
      costRecords: normalizedCosts,
    },
  };
}

export function previewBackupMerge(
  current: WorkspaceSnapshot,
  backup: WorkspaceBackupPayload
): BackupMergePreview {
  const currentLeadsById = new Map(current.leads.map((l) => [l.id, l]));
  const currentRoundIds = new Set(current.searchRounds.map((r) => r.batchId));
  const currentDncKeys = new Set(current.doNotContactRegistry.map((d) => d.key));
  const currentCostIds = new Set(current.costRecords.map((c) => c.id));

  let newLeadsCount = 0;
  let mergedLeadsCount = 0;
  let remoteOrCurrentNewerKeptCount = 0;
  let dncProtectedCount = 0;

  const combinedDnc = [...current.doNotContactRegistry, ...backup.data.doNotContactRegistry];

  for (const incoming of backup.data.leads) {
    const existing = currentLeadsById.get(incoming.id);
    if (!existing) {
      newLeadsCount += 1;
    } else {
      mergedLeadsCount += 1;
      const { resolution } = mergeLeadSnapshots({
        localLead: incoming,
        remoteLead: existing,
        doNotContactRegistry: combinedDnc,
      });
      if (resolution?.winner === 'remote') {
        remoteOrCurrentNewerKeptCount += 1;
      }
      if (resolution?.winner === 'merged_dnc') {
        dncProtectedCount += 1;
      }
    }
  }

  return {
    valid: true,
    exportedAt: backup.exportedAt,
    incomingLeadsCount: backup.counts.leads,
    incomingRoundsCount: backup.counts.searchRounds,
    incomingAuditsCount: backup.counts.auditsTotal,
    incomingPreviewsCount: backup.counts.previewsTotal,
    newLeadsCount,
    mergedLeadsCount,
    remoteOrCurrentNewerKeptCount,
    dncProtectedCount,
    newRoundsCount: backup.data.searchRounds.filter((r) => !currentRoundIds.has(r.batchId)).length,
    newDncCount: backup.data.doNotContactRegistry.filter((d) => !currentDncKeys.has(d.key)).length,
    newCostsCount: backup.data.costRecords.filter((c) => !currentCostIds.has(c.id)).length,
  };
}

export function applyIdempotentBackupMerge(
  current: WorkspaceSnapshot,
  backup: WorkspaceBackupPayload
): WorkspaceSnapshot {
  const dncMap = new Map<string, DoNotContactEntry>();
  for (const entry of current.doNotContactRegistry || []) {
    dncMap.set(entry.key, entry);
  }
  for (const entry of backup.data.doNotContactRegistry || []) {
    if (!dncMap.has(entry.key)) {
      dncMap.set(entry.key, entry);
    }
  }
  const mergedDnc = Array.from(dncMap.values());

  const leadMap = new Map<string, Lead>();
  for (const existing of current.leads || []) {
    leadMap.set(existing.id, existing);
  }
  for (const incoming of backup.data.leads || []) {
    const existing = leadMap.get(incoming.id) || null;
    const { merged } = mergeLeadSnapshots({
      localLead: incoming,
      remoteLead: existing,
      doNotContactRegistry: mergedDnc,
    });
    leadMap.set(merged.id, merged);
  }
  const mergedLeadsList = Array.from(leadMap.values());

  const roundMap = new Map<string, SearchRound>();
  for (const r of current.searchRounds || []) {
    roundMap.set(r.batchId, r);
  }
  for (const r of backup.data.searchRounds || []) {
    const existing = roundMap.get(r.batchId);
    if (!existing) {
      roundMap.set(r.batchId, r);
    } else {
      const unionIds = Array.from(
        new Set([...(existing.leadIds || []), ...(r.leadIds || [])])
      );
      roundMap.set(r.batchId, {
        ...existing,
        leadIds: unionIds,
      });
    }
  }
  const mergedRoundsList = Array.from(roundMap.values()).sort((a, b) => {
    if (a.isLegacyRound && !b.isLegacyRound) return 1;
    if (!a.isLegacyRound && b.isLegacyRound) return -1;
    return Date.parse(b.executedAt || '') - Date.parse(a.executedAt || '');
  });

  const costMap = new Map<string, CostRecord>();
  for (const c of current.costRecords || []) {
    costMap.set(c.id, c);
  }
  for (const c of backup.data.costRecords || []) {
    if (!costMap.has(c.id)) {
      costMap.set(c.id, c);
    }
  }

  return {
    leads: mergedLeadsList,
    searchRounds: mergedRoundsList,
    placeIdIndex: {
      ...(backup.data.placeIdIndex || {}),
      ...(current.placeIdIndex || {}),
      ...buildPlaceIdIndex(mergedLeadsList),
    },
    doNotContactRegistry: mergedDnc,
    qualificationCriteria:
      current.qualificationCriteria?.length > 0
        ? current.qualificationCriteria
        : backup.data.qualificationCriteria,
    costRecords: Array.from(costMap.values()),
  };
}
