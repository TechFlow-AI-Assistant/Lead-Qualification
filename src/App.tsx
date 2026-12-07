import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { Cloud, Upload, Loader2, ArrowDownCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { Header } from './components/Header';
import { LeadSearchSection } from './components/LeadSearchSection';
import { PageSpeedAuditSection } from './components/PageSpeedAuditSection';
import { OpportunitiesSection } from './components/OpportunitiesSection';
import { UAULandingPagesSection } from './components/UAULandingPagesSection';
import { ProposalsKanbanSection } from './components/ProposalsKanbanSection';
import { ProposalPitchModal } from './components/ProposalPitchModal';
import { QualificationModal } from './components/QualificationModal';
import { BatchAuditModal } from './components/BatchAuditModal';
import { StandaloneMobilePreview } from './components/StandaloneMobilePreview';
import { MigrationAndBackupModal } from './components/MigrationAndBackupModal';
import {
  AppTab,
  AuditStatus,
  CostRecord,
  DoNotContactEntry,
  GeneratedLandingPagesData,
  Lead,
  LeadHistoryEntry,
  LeadQualification,
  PageSpeedAudit,
  PitchProposal,
  QualificationCriterion,
  SearchBatchMetadata,
  SearchFilters,
  SearchRound,
} from './types';
import {
  auth,
  classifyFirebaseError,
  CloudSyncStatus,
  getAuthHeaders,
  isFirebaseConfigured,
  signInWithGoogle,
  signOutFirebase,
} from './firebase';
import {
  appendLeadAuditToCloud,
  appendLeadEventToCloud,
  deleteCostRecordFromCloud,
  deleteDoNotContactEntry,
  fetchCloudWorkspacePage,
  fetchMoreLeadsPage,
  LeadDraftDocument,
  loadLeadSubcollections,
  lookupExistingLeadsInCloud,
  mergeAuditHistoryLists,
  mergeHistoryEntries,
  migrateLocalWorkspaceToCloud,
  MigrationProgress,
  saveLeadDraftToCloud,
  saveLeadPreviewToCloud,
  saveQualificationCriteriaToCloud,
  saveRoundAndMergedLeadsToCloud,
  subscribeOwnerRealtimeCollections,
  upsertCostRecord,
  upsertDoNotContactEntry,
  upsertLeadIncremental,
  upsertUserProfile,
} from './lib/firestoreRepository';
import {
  applyIdempotentBackupMerge,
  countWorkspaceStats,
  WorkspaceBackupPayload,
  WorkspaceSnapshot,
} from './lib/jsonBackup';
import { exportLeadsToCSV, ExportedFileResult } from './lib/csvExport';
import {
  buildDoNotContactKey,
  mergeRoundLeads,
  migrateWorkspaceRoundsAndIndex,
} from './utils/deduplication';
import { DEFAULT_QUALIFICATION_CRITERIA, normalizePipelineStage } from './utils/qualification';
import { buildOpportunityAssessments, mapErrorCodeToAuditStatus } from './utils/auditQueue';
import { generateOutreachDrafts } from './utils/phoneValidator';

const WORKSPACE_STORAGE_KEY = 'techflow_workspace_v2';
const LEGACY_STORAGE_KEY = 'maps_leads_uau_data_v1';

interface PersistedWorkspace {
  leads: Lead[];
  searchRounds: SearchRound[];
  placeIdIndex: Record<string, string>;
  lastSearchBatch: SearchBatchMetadata | null;
  doNotContactRegistry: DoNotContactEntry[];
  qualificationCriteria: QualificationCriterion[];
  costRecords: CostRecord[];
}

function hydrateWorkspace(): PersistedWorkspace {
  const empty: PersistedWorkspace = {
    leads: [],
    searchRounds: [],
    placeIdIndex: {},
    lastSearchBatch: null,
    doNotContactRegistry: [],
    qualificationCriteria: DEFAULT_QUALIFICATION_CRITERIA,
    costRecords: [],
  };

  if (typeof window === 'undefined') return empty;

  try {
    const rawV2 = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2);
      const rawLeads: Lead[] = Array.isArray(parsed?.leads) ? parsed.leads : [];
      const migrated = migrateWorkspaceRoundsAndIndex({
        leads: rawLeads,
        existingRounds: Array.isArray(parsed?.searchRounds) ? parsed.searchRounds : undefined,
        lastSearchBatch: parsed?.lastSearchBatch || null,
        existingPlaceIdIndex: parsed?.placeIdIndex || undefined,
      });

      return {
        leads: migrated.leads,
        searchRounds: migrated.searchRounds,
        placeIdIndex: migrated.placeIdIndex,
        lastSearchBatch:
          parsed?.lastSearchBatch ||
          migrated.searchRounds.find((r) => !r.isLegacyRound) ||
          migrated.searchRounds[0] ||
          null,
        doNotContactRegistry: Array.isArray(parsed?.doNotContactRegistry)
          ? parsed.doNotContactRegistry
          : [],
        qualificationCriteria:
          Array.isArray(parsed?.qualificationCriteria) && parsed.qualificationCriteria.length > 0
            ? parsed.qualificationCriteria
            : DEFAULT_QUALIFICATION_CRITERIA,
        costRecords: Array.isArray(parsed?.costRecords) ? parsed.costRecords : [],
      };
    }

    // One-time safe migration from legacy key if present (preserves leads without inventing origin/dates)
    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy);
      if (Array.isArray(parsedLegacy)) {
        const migrated = migrateWorkspaceRoundsAndIndex({ leads: parsedLegacy });
        return {
          ...empty,
          leads: migrated.leads,
          searchRounds: migrated.searchRounds,
          placeIdIndex: migrated.placeIdIndex,
          lastSearchBatch: migrated.searchRounds[0] || null,
        };
      }
    }
  } catch (e) {
    console.warn('Workspace hydration error:', e);
  }

  return empty;
}

export default function App() {
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('preview') === '1' || params.has('model') || params.has('lead');
    }
    return false;
  });

  const [previewLeadTitle] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('lead') || '';
    }
    return '';
  });

  const [previewModelKey] = useState<'model1' | 'model2' | 'model3'>(() => {
    if (typeof window !== 'undefined') {
      const m = new URLSearchParams(window.location.search).get('model');
      if (m === 'model2' || m === 'model3') return m;
    }
    return 'model1';
  });

  const initialWorkspace = React.useMemo(() => hydrateWorkspace(), []);

  const [activeTab, setActiveTab] = useState<AppTab>('miner');
  const [leads, setLeads] = useState<Lead[]>(initialWorkspace.leads);
  const [searchRounds, setSearchRounds] = useState<SearchRound[]>(initialWorkspace.searchRounds);
  const [placeIdIndex, setPlaceIdIndex] = useState<Record<string, string>>(initialWorkspace.placeIdIndex);
  const [activeRoundId, setActiveRoundId] = useState<string>(
    initialWorkspace.searchRounds[0]?.batchId || 'all'
  );
  const [doNotContactRegistry, setDoNotContactRegistry] = useState<DoNotContactEntry[]>(
    initialWorkspace.doNotContactRegistry
  );
  const [qualificationCriteria, setQualificationCriteria] = useState<QualificationCriterion[]>(
    initialWorkspace.qualificationCriteria
  );
  const [costRecords, setCostRecords] = useState<CostRecord[]>(initialWorkspace.costRecords);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(
    initialWorkspace.leads[0]?.id || null
  );

  // Firebase Auth & Cloud Sync State
  const firebaseConfigured = isFirebaseConfigured();
  const [authReady, setAuthReady] = useState<boolean>(!firebaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudInitialLoading, setCloudInitialLoading] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>(
    firebaseConfigured ? 'auth_loading' : 'local_only'
  );
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isCloudModalOpen, setIsCloudModalOpen] = useState<boolean>(false);
  const [localSnapshot, setLocalSnapshot] = useState<WorkspaceSnapshot>(() => ({
    leads: initialWorkspace.leads,
    searchRounds: initialWorkspace.searchRounds,
    placeIdIndex: initialWorkspace.placeIdIndex,
    doNotContactRegistry: initialWorkspace.doNotContactRegistry,
    qualificationCriteria: initialWorkspace.qualificationCriteria,
    costRecords: initialWorkspace.costRecords,
  }));

  // Pagination & Lazy Subcollection Hydration State
  const [totalRemoteLeads, setTotalRemoteLeads] = useState<number>(0);
  const [lastLeadDoc, setLastLeadDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreLeads, setHasMoreLeads] = useState<boolean>(false);
  const [isLoadingMoreLeads, setIsLoadingMoreLeads] = useState<boolean>(false);
  const [leadDraftsByLeadId, setLeadDraftsByLeadId] = useState<
    Record<string, Record<string, LeadDraftDocument>>
  >({});
  const hydratedLeadKeysRef = useRef<Set<string>>(new Set());
  const extraPagedLeadsRef = useRef<Lead[]>([]);
  const activeUidRef = useRef<string | null>(null);
  const leadsRef = useRef<Lead[]>(leads);
  const syncStatusRef = useRef<CloudSyncStatus>(syncStatus);
  const pendingCloudLeadIdsRef = useRef<Set<string>>(new Set());
  const [isRetryingCloudSync, setIsRetryingCloudSync] = useState<boolean>(false);
  useEffect(() => {
    leadsRef.current = leads;
  }, [leads]);
  useEffect(() => {
    syncStatusRef.current = syncStatus;
  }, [syncStatus]);

  // Loading & search status states
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchEmptyMessage, setSearchEmptyMessage] = useState<string | null>(null);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [isGeneratingLP, setIsGeneratingLP] = useState<boolean>(false);
  const [isMeasuringDemo, setIsMeasuringDemo] = useState<boolean>(false);
  const [isProposalLoading, setIsProposalLoading] = useState<boolean>(false);

  // Modals
  const [proposalLeadId, setProposalLeadId] = useState<string | null>(null);
  const [proposalData, setProposalData] = useState<PitchProposal | null>(null);
  const [qualificationLeadId, setQualificationLeadId] = useState<string | null>(null);
  const [batchAuditState, setBatchAuditState] = useState<{
    isOpen: boolean;
    targetLeads: Lead[];
    scopeLabel: string;
    round?: SearchRound | null;
  }>({
    isOpen: false,
    targetLeads: [],
    scopeLabel: '',
    round: null,
  });

  // Toast & CSV fallback download state
  const [toastMessage, setToastMessage] = useState<{
    text: string;
    type: 'success' | 'info' | 'error';
  } | null>(null);
  const [lastCsvExport, setLastCsvExport] = useState<ExportedFileResult | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4500);
  }, []);

  const lastSearchBatch: SearchBatchMetadata | null = useMemo(
    () => searchRounds.find((r) => !r.isLegacyRound) || searchRounds[0] || null,
    [searchRounds]
  );

  // Cloud mutation wrapper — sets truthful Saving / Saved / Offline / Error states & protects pending leads from rollback
  const runCloudWrite = useCallback(
    async (fn: () => Promise<void>, trackedLeadIds: string[] = []) => {
      if (!user) return;
      trackedLeadIds.forEach((id) => {
        if (id) pendingCloudLeadIdsRef.current.add(id);
      });
      syncStatusRef.current = 'saving';
      setSyncStatus('saving');
      setSyncError(null);
      try {
        await fn();
        trackedLeadIds.forEach((id) => {
          if (id) pendingCloudLeadIdsRef.current.delete(id);
        });
        syncStatusRef.current = 'synced';
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());
      } catch (err) {
        const classified = classifyFirebaseError(err);
        const nextStatus: CloudSyncStatus = classified.code === 'offline' ? 'offline_pending' : 'error';
        syncStatusRef.current = nextStatus;
        setSyncError(classified.message);
        setSyncStatus(nextStatus);
        showToast(classified.message, 'error');
      }
    },
    [user, showToast]
  );

  // Persist local copy safely ONLY when operating in local mode (never wipes localStorage during auth loading or cloud logout)
  useEffect(() => {
    if (!authReady || cloudInitialLoading || user) return;
    try {
      const payload: PersistedWorkspace = {
        leads,
        searchRounds,
        placeIdIndex,
        lastSearchBatch,
        doNotContactRegistry,
        qualificationCriteria,
        costRecords,
      };
      localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(payload));
      sessionStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(leads));
      setLocalSnapshot({
        leads,
        searchRounds,
        placeIdIndex,
        doNotContactRegistry,
        qualificationCriteria,
        costRecords,
      });
    } catch (e) {
      console.warn('Workspace persistence error:', e);
    }
  }, [
    authReady,
    cloudInitialLoading,
    user,
    leads,
    searchRounds,
    placeIdIndex,
    lastSearchBatch,
    doNotContactRegistry,
    qualificationCriteria,
    costRecords,
  ]);

  // Listen to Firebase Auth state & bind private owner Firestore workspace
  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setAuthReady(true);
      setSyncStatus('local_only');
      return;
    }

    let unsubscribeRealtime: (() => void) | null = null;
    let cancelled = false;

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (unsubscribeRealtime) {
        unsubscribeRealtime();
        unsubscribeRealtime = null;
      }

      if (nextUser && (nextUser.isAnonymous || !nextUser.emailVerified)) {
        await signOutFirebase().catch(() => {});
        setAuthError('Somente contas Google verificadas são permitidas.');
        setUser(null);
        setAuthReady(true);
        setSyncStatus('local_only');
        return;
      }

      setAuthError(null);
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        // Logged out: clear in-memory cloud session ONLY; restore untouched localStorage copy cleanly
        activeUidRef.current = null;
        hydratedLeadKeysRef.current.clear();
        extraPagedLeadsRef.current = [];
        setTotalRemoteLeads(0);
        setLastLeadDoc(null);
        setHasMoreLeads(false);
        setLeadDraftsByLeadId({});
        setSyncStatus('local_only');
        setSyncError(null);

        const restoredLocal = hydrateWorkspace();
        setLeads(restoredLocal.leads);
        setSearchRounds(restoredLocal.searchRounds);
        setPlaceIdIndex(restoredLocal.placeIdIndex);
        setDoNotContactRegistry(restoredLocal.doNotContactRegistry);
        setQualificationCriteria(restoredLocal.qualificationCriteria);
        setCostRecords(restoredLocal.costRecords);
        setActiveRoundId(restoredLocal.searchRounds[0]?.batchId || 'all');
        setSelectedLeadId(restoredLocal.leads[0]?.id || null);
        return;
      }

      // Signed in as verified Google user -> hydrate remote base WITHOUT erasing localStorage or auto-migrating!
      const uid = nextUser.uid;
      activeUidRef.current = uid;
      hydratedLeadKeysRef.current.clear();
      extraPagedLeadsRef.current = [];
      setSelectedLeadId(null);
      setCloudInitialLoading(true);
      setSyncStatus('saving');
      setSyncError(null);

      try {
        await upsertUserProfile(nextUser);
        const page = await fetchCloudWorkspacePage({ uid, leadsLimit: 100 });
        if (cancelled || activeUidRef.current !== uid) return;

        setLeads(page.leads);
        setTotalRemoteLeads(page.totalRemoteLeads);
        setLastLeadDoc(page.lastLeadDoc);
        setHasMoreLeads(page.hasMoreLeads);
        setSearchRounds(page.searchRounds);
        setPlaceIdIndex(page.placeIdIndex);
        setDoNotContactRegistry(page.doNotContactRegistry);
        setCostRecords(page.costRecords);
        if (page.qualificationCriteria && page.qualificationCriteria.length > 0) {
          setQualificationCriteria(page.qualificationCriteria);
        }
        setActiveRoundId(page.searchRounds[0]?.batchId || 'all');
        setSelectedLeadId(page.leads[0]?.id || null);
        setSyncStatus('synced');
        setLastSyncedAt(new Date().toISOString());

        // Attach bounded live listeners for cross-device updates (read-only inside callback)
        unsubscribeRealtime = subscribeOwnerRealtimeCollections({
          uid,
          leadsLimit: 100,
          onLeads: (firstPageLeads, snapshotCount) => {
            if (activeUidRef.current !== uid) return;
            const pendingIds = pendingCloudLeadIdsRef.current;
            const syncBusyOrFailed =
              syncStatusRef.current === 'saving' ||
              syncStatusRef.current === 'error' ||
              syncStatusRef.current === 'offline_pending' ||
              pendingIds.size > 0;

            setLeads((prevLeads) => {
              // Never wipe in-memory session leads if Firestore emits an empty snapshot due to rollback/error
              if (snapshotCount === 0 && prevLeads.length > 0 && syncBusyOrFailed) {
                return prevLeads;
              }
              const prevMap = new Map<string, Lead>(prevLeads.map((l) => [l.id, l]));
              const seenIds = new Set<string>();
              const updatedFirstPage = firstPageLeads.map((remoteLead) => {
                seenIds.add(remoteLead.id);
                const prev = prevMap.get(remoteLead.id);
                if (!prev) return remoteLead;
                if (pendingIds.has(remoteLead.id)) {
                  return prev;
                }
                return {
                  ...remoteLead,
                  auditHistory: prev.auditHistory,
                  history: prev.history,
                  generatedLandingPages: prev.generatedLandingPages,
                };
              });
              const preservedPendingLeads = prevLeads.filter(
                (l) => pendingIds.has(l.id) && !seenIds.has(l.id)
              );
              const extraPages = extraPagedLeadsRef.current.filter(
                (l) => !seenIds.has(l.id) && !pendingIds.has(l.id)
              );
              return [...preservedPendingLeads, ...updatedFirstPage, ...extraPages].sort(
                (a, b) => Date.parse(b.searchDate || '') - Date.parse(a.searchDate || '')
              );
            });
            setTotalRemoteLeads((prevTotal) => Math.max(prevTotal, snapshotCount));
          },
          onRounds: (rounds) => {
            if (activeUidRef.current !== uid) return;
            setSearchRounds((prevRounds) => {
              if (
                rounds.length === 0 &&
                prevRounds.length > 0 &&
                (syncStatusRef.current === 'saving' ||
                  syncStatusRef.current === 'error' ||
                  syncStatusRef.current === 'offline_pending' ||
                  pendingCloudLeadIdsRef.current.size > 0)
              ) {
                return prevRounds;
              }
              return rounds;
            });
          },
          onDoNotContact: (entries) => {
            if (activeUidRef.current !== uid) return;
            setDoNotContactRegistry(entries);
          },
          onError: (err) => {
            const classified = classifyFirebaseError(err);
            const nextStatus: CloudSyncStatus = classified.code === 'offline' ? 'offline_pending' : 'error';
            syncStatusRef.current = nextStatus;
            setSyncError(classified.message);
            setSyncStatus(nextStatus);
          },
        });
      } catch (err) {
        if (cancelled || activeUidRef.current !== uid) return;
        const classified = classifyFirebaseError(err);
        setSyncError(classified.message);
        setSyncStatus(classified.code === 'offline' ? 'offline_pending' : 'error');
        showToast(classified.message, 'error');
      } finally {
        if (!cancelled && activeUidRef.current === uid) {
          setCloudInitialLoading(false);
        }
      }
    });

    return () => {
      cancelled = true;
      unsubAuth();
      if (unsubscribeRealtime) unsubscribeRealtime();
    };
  }, [firebaseConfigured, showToast]);

  // Lazy-hydrate selected lead subcollections (audits, events, previews, drafts)
  useEffect(() => {
    if (!user || !selectedLeadId || cloudInitialLoading) return;
    if (!leads.some((l) => l.id === selectedLeadId)) return;
    const uid = user.uid;
    const cacheKey = `${uid}:${selectedLeadId}`;
    if (hydratedLeadKeysRef.current.has(cacheKey)) return;
    hydratedLeadKeysRef.current.add(cacheKey);

    loadLeadSubcollections(uid, selectedLeadId)
      .then((sub) => {
        if (activeUidRef.current !== uid) return;
        setLeads((prev) =>
          prev.map((l) => {
            if (l.id !== selectedLeadId) return l;
            return {
              ...l,
              auditHistory:
                sub.audits.length > 0 ? mergeAuditHistoryLists(l.auditHistory, sub.audits) : l.auditHistory,
              history:
                sub.events.length > 0 ? mergeHistoryEntries(l.history, sub.events) : l.history,
              generatedLandingPages: sub.preview || l.generatedLandingPages,
            };
          })
        );
        if (Object.keys(sub.drafts).length > 0) {
          setLeadDraftsByLeadId((prev) => ({
            ...prev,
            [selectedLeadId]: sub.drafts,
          }));
        }
      })
      .catch((err) => {
        hydratedLeadKeysRef.current.delete(cacheKey);
        const classified = classifyFirebaseError(err);
        setSyncError(classified.message);
        setSyncStatus(classified.code === 'offline' ? 'offline_pending' : 'error');
      });
  }, [user, selectedLeadId, cloudInitialLoading, leads]);

  const handleLoadMoreLeads = async () => {
    if (!user || !lastLeadDoc || !hasMoreLeads || isLoadingMoreLeads) return;
    setIsLoadingMoreLeads(true);
    try {
      const next = await fetchMoreLeadsPage({
        uid: user.uid,
        cursor: lastLeadDoc,
        pageSize: 100,
      });
      extraPagedLeadsRef.current = [...extraPagedLeadsRef.current, ...next.leads];
      setLeads((prev) => {
        const existingIds = new Set(prev.map((l) => l.id));
        const appended = next.leads.filter((l) => !existingIds.has(l.id));
        return [...prev, ...appended];
      });
      setLastLeadDoc(next.lastLeadDoc);
      setHasMoreLeads(next.hasMore);
    } catch (err) {
      const classified = classifyFirebaseError(err);
      showToast(classified.message, 'error');
    } finally {
      setIsLoadingMoreLeads(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
      showToast('Sessão Google autenticada com sucesso.', 'success');
    } catch (err: any) {
      const msg = err?.message || 'Não foi possível concluir o login com Google.';
      setAuthError(msg);
      showToast(msg, 'error');
    }
  };

  const handleGoogleLogout = async () => {
    await signOutFirebase();
    showToast('Sessão encerrada. Cópia local no navegador preservada.', 'info');
  };

  const handleRunMigration = async (onlyFailedKeys?: string[]) => {
    if (!user) return null;
    setSyncStatus('saving');
    setSyncError(null);
    const result = await migrateLocalWorkspaceToCloud({
      uid: user.uid,
      localWorkspace: {
        leads: localSnapshot.leads,
        searchRounds: localSnapshot.searchRounds,
        placeIdIndex: localSnapshot.placeIdIndex,
        doNotContactRegistry: localSnapshot.doNotContactRegistry,
        qualificationCriteria: localSnapshot.qualificationCriteria,
        costRecords: localSnapshot.costRecords,
      },
      onlyFailedKeys,
    });
    const refreshed = await fetchCloudWorkspacePage({ uid: user.uid, leadsLimit: 100 });
    setLeads(refreshed.leads);
    setTotalRemoteLeads(refreshed.totalRemoteLeads);
    setLastLeadDoc(refreshed.lastLeadDoc);
    setHasMoreLeads(refreshed.hasMoreLeads);
    setSearchRounds(refreshed.searchRounds);
    setPlaceIdIndex(refreshed.placeIdIndex);
    setDoNotContactRegistry(refreshed.doNotContactRegistry);
    setCostRecords(refreshed.costRecords);
    if (refreshed.qualificationCriteria) {
      setQualificationCriteria(refreshed.qualificationCriteria);
    }
    setActiveRoundId((prev) =>
      prev !== 'all' && refreshed.searchRounds.some((r) => r.batchId === prev)
        ? prev
        : refreshed.searchRounds[0]?.batchId || 'all'
    );
    setSelectedLeadId((prev) =>
      prev && refreshed.leads.some((l) => l.id === prev) ? prev : refreshed.leads[0]?.id || null
    );
    if (result.failedItems.length > 0) {
      setSyncStatus('error');
      setSyncError(`${result.failedItems.length} item(ns) falharam durante a migração.`);
    } else {
      setSyncStatus('synced');
      setSyncError(null);
    }
    setLastSyncedAt(new Date().toISOString());
    showToast(
      result.failedItems.length === 0
        ? `Migração confirmada no servidor (${result.succeededCount} item(ns)${
            result.skippedRemoteNewerCount > 0
              ? `, ${result.skippedRemoteNewerCount} já salvo(s) sem regravação`
              : ''
          }).`
        : `Migração parcial: ${result.succeededCount} processado(s), ${result.failedItems.length} falha(s) pronta(s) para retomada.`,
      result.failedItems.length === 0 ? 'success' : 'error'
    );
    return result;
  };

  const handleRetryCloudSync = async () => {
    if (!user || isRetryingCloudSync) return;
    setIsRetryingCloudSync(true);
    syncStatusRef.current = 'saving';
    setSyncStatus('saving');
    setSyncError(null);
    try {
      const result = await migrateLocalWorkspaceToCloud({
        uid: user.uid,
        localWorkspace: {
          leads,
          searchRounds,
          placeIdIndex,
          doNotContactRegistry,
          qualificationCriteria,
          costRecords,
        },
      });
      if (result.failedItems.length > 0) {
        syncStatusRef.current = 'error';
        setSyncStatus('error');
        setSyncError(
          `${result.failedItems.length} item(ns) falharam ao sincronizar: ${result.failedItems[0]?.error || ''}`.trim()
        );
        showToast('Alguns itens ainda falharam ao gravar no Firestore.', 'error');
      } else {
        pendingCloudLeadIdsRef.current.clear();
        const refreshed = await fetchCloudWorkspacePage({ uid: user.uid, leadsLimit: 100 });
        setLeads(refreshed.leads);
        setTotalRemoteLeads(refreshed.totalRemoteLeads);
        setLastLeadDoc(refreshed.lastLeadDoc);
        setHasMoreLeads(refreshed.hasMoreLeads);
        setSearchRounds(refreshed.searchRounds);
        setPlaceIdIndex(refreshed.placeIdIndex);
        setDoNotContactRegistry(refreshed.doNotContactRegistry);
        setCostRecords(refreshed.costRecords);
        syncStatusRef.current = 'synced';
        setSyncStatus('synced');
        setSyncError(null);
        setLastSyncedAt(new Date().toISOString());
        showToast('Sessão sincronizada e confirmada no Firestore.', 'success');
      }
    } catch (err) {
      const classified = classifyFirebaseError(err);
      const nextStatus: CloudSyncStatus = classified.code === 'offline' ? 'offline_pending' : 'error';
      syncStatusRef.current = nextStatus;
      setSyncStatus(nextStatus);
      setSyncError(classified.message);
      showToast(classified.message, 'error');
    } finally {
      setIsRetryingCloudSync(false);
    }
  };

  const handleConfirmBackupImport = async (backup: WorkspaceBackupPayload) => {
    const currentSnapshot: WorkspaceSnapshot = {
      leads,
      searchRounds,
      placeIdIndex,
      doNotContactRegistry,
      qualificationCriteria,
      costRecords,
    };
    const merged = applyIdempotentBackupMerge(currentSnapshot, backup);
    setLeads(merged.leads);
    setSearchRounds(merged.searchRounds);
    setPlaceIdIndex(merged.placeIdIndex);
    setDoNotContactRegistry(merged.doNotContactRegistry);
    setQualificationCriteria(merged.qualificationCriteria);
    setCostRecords(merged.costRecords);

    if (user) {
      setSyncStatus('saving');
      setSyncError(null);
      const result = await migrateLocalWorkspaceToCloud({
        uid: user.uid,
        localWorkspace: merged,
      });
      if (result.failedItems.length > 0) {
        setSyncStatus('error');
        setSyncError(`${result.failedItems.length} item(ns) falharam ao sincronizar backup.`);
      } else {
        setSyncStatus('synced');
        setSyncError(null);
      }
      setLastSyncedAt(new Date().toISOString());
    }
    showToast('Backup JSON mesclado sem apagar a base existente.', 'success');
  };

  const appendHistory = (lead: Lead, entry: Omit<LeadHistoryEntry, 'id' | 'date'>): LeadHistoryEntry[] => {
    const newEntry: LeadHistoryEntry = {
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      ...entry,
    };
    return [...(lead.history || []), newEntry];
  };

  const appendAuditToHistory = (lead: Lead, newAudit: PageSpeedAudit): PageSpeedAudit[] => {
    const existing: PageSpeedAudit[] = Array.isArray(lead.auditHistory) ? [...lead.auditHistory] : [];
    if (
      lead.auditResult &&
      !existing.some(
        (a) =>
          a.analyzedAt === lead.auditResult!.analyzedAt &&
          a.strategy === lead.auditResult!.strategy &&
          a.url === lead.auditResult!.url
      )
    ) {
      existing.push(lead.auditResult);
    }
    const alreadyInHistory = existing.some(
      (a) =>
        a.analyzedAt === newAudit.analyzedAt &&
        a.strategy === newAudit.strategy &&
        a.url === newAudit.url
    );
    if (!alreadyInHistory) {
      existing.push(newAudit);
    }
    return existing;
  };

  const safeFetchJson = async (url: string, options: RequestInit, retryOnHtml: boolean = true): Promise<any> => {
    const authHeaders = await getAuthHeaders();
    const mergedOptions: RequestInit = {
      ...options,
      headers: {
        ...(options.headers || {}),
        ...authHeaders,
      },
    };
    const res = await fetch(url, mergedOptions);
    const rawText = await res.text();
    const looksLikeHtml = /^\s*</.test(rawText);

    if (looksLikeHtml) {
      if (retryOnHtml) {
        await new Promise((r) => setTimeout(r, 1200));
        return safeFetchJson(url, options, false);
      }
      const err: any = new Error(`Servidor temporariamente indisponível (HTTP ${res.status}).`);
      err.httpStatus = res.status;
      throw err;
    }

    let parsed: any = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      const err: any = new Error(`Resposta inválida do servidor (HTTP ${res.status}).`);
      err.httpStatus = res.status;
      throw err;
    }

    if (!res.ok) {
      if (res.status === 401 && firebaseConfigured && !user) {
        setIsCloudModalOpen(true);
      }
      const err: any = new Error(parsed?.error || `Erro na requisição (HTTP ${res.status}).`);
      err.httpStatus = res.status;
      err.errorCode = parsed?.errorCode;
      throw err;
    }

    return parsed;
  };

  // Search API Call with Multi-Round Persistence & PlaceId Deduplication
  const handleSearchLeads = async (filters: SearchFilters, count: number) => {
    setIsSearching(true);
    setSearchError(null);
    setSearchEmptyMessage(null);
    const fallbackBatchId = `batch_${Date.now()}`;
    const fallbackExecutedAt = new Date().toISOString();

    try {
      const data = await safeFetchJson('/api/leads/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters, count }),
      });

      const incomingLeads: Lead[] = Array.isArray(data?.leads)
        ? data.leads.map((l: Lead) => ({
            ...l,
            proposalStatus: normalizePipelineStage(l.proposalStatus),
          }))
        : [];

      const batchId = data?.batchId || fallbackBatchId;
      const executedAt = data?.executedAt || fallbackExecutedAt;
      const sourceProvider = data?.sourceProvider || 'Google Places API (New)';

      let existingLeadsForMerge = leads;
      let placeIndexForMerge = placeIdIndex;
      if (user && incomingLeads.length > 0) {
        const cloudCheck = await lookupExistingLeadsInCloud({
          uid: user.uid,
          incomingLeads,
        });
        if (cloudCheck.existingRemoteLeads.length > 0) {
          const existingMap = new Map<string, Lead>(leads.map((l) => [l.id, l]));
          for (const remoteLead of cloudCheck.existingRemoteLeads) {
            if (!existingMap.has(remoteLead.id)) {
              existingMap.set(remoteLead.id, remoteLead);
            }
          }
          existingLeadsForMerge = Array.from(existingMap.values());
        }
        placeIndexForMerge = { ...cloudCheck.remotePlaceIndex, ...placeIdIndex };
      }

      const merged = mergeRoundLeads({
        incomingLeads: incomingLeads.map((l) => ({
          ...l,
          sourceProvider: l.sourceProvider || sourceProvider,
        })),
        existingLeads: existingLeadsForMerge,
        batchId,
        seenAt: executedAt,
        doNotContactRegistry,
        placeIdIndex: placeIndexForMerge,
      });

      const executionStatus =
        data?.executionStatus ||
        (incomingLeads.length === 0 ? 'empty' : incomingLeads.length < count ? 'partial' : 'completed');

      const newRound: SearchRound = {
        batchId,
        executedAt,
        sourceProvider,
        filters,
        requestedCount: count,
        returnedCount: merged.roundLeadIds.length,
        rawFetchedCount: data?.rawFetchedCount ?? incomingLeads.length,
        executionStatus,
        executionMessage: data?.executionMessage || null,
        leadIds: merged.roundLeadIds,
        newLeadIds: merged.newLeadIds,
        reencounteredLeadIds: merged.reencounteredLeadIds,
        inconclusiveLeadIds: merged.inconclusiveLeadIds,
        blockedLeadIds: merged.blockedLeadIds,
        dedupeStats: merged.stats,
      };

      setLeads(merged.mergedLeads);
      setPlaceIdIndex(merged.updatedPlaceIdIndex);
      setSearchRounds((prev) => [newRound, ...prev]);
      setActiveRoundId(batchId);

      if (user) {
        const affectedSet = new Set(merged.roundLeadIds);
        const affectedLeads = merged.mergedLeads.filter((l) => affectedSet.has(l.id));
        const updatedPlaceEntries = affectedLeads
          .filter((l) => Boolean(l.placeId))
          .map((l) => ({ placeId: l.placeId, leadId: l.id }));
        runCloudWrite(
          () =>
            saveRoundAndMergedLeadsToCloud({
              uid: user.uid,
              round: newRound,
              affectedLeads,
              updatedPlaceEntries,
            }),
          affectedLeads.map((l) => l.id)
        );
      }

      if (merged.roundLeadIds.length > 0) {
        setSelectedLeadId(merged.roundLeadIds[0]);
        showToast(
          `Rodada concluída: ${merged.stats.newCount} nova(s), ${merged.stats.reencounteredCount} reencontrada(s) (dados comerciais preservados), ${merged.stats.inconclusiveCount} possível(is) filial(is).`,
          executionStatus === 'partial' ? 'info' : 'success'
        );
      } else {
        setSearchEmptyMessage(
          data?.emptyMessage ||
            data?.executionMessage ||
            `Nenhuma empresa retornada pela fonte oficial para ${filters.category} em ${filters.city}, ${filters.state} com os filtros atuais.`
        );
        showToast('Rodada concluída sem resultados.', 'info');
      }
    } catch (err: any) {
      console.error('Search error:', err);
      const msg = err.message || 'Falha na consulta ao Google Places API.';
      const failedRound: SearchRound = {
        batchId: fallbackBatchId,
        executedAt: fallbackExecutedAt,
        sourceProvider: 'Google Places API (New)',
        filters,
        requestedCount: count,
        returnedCount: 0,
        rawFetchedCount: 0,
        executionStatus: 'error',
        executionMessage: msg,
        leadIds: [],
        newLeadIds: [],
        reencounteredLeadIds: [],
        inconclusiveLeadIds: [],
        blockedLeadIds: [],
        dedupeStats: {
          newCount: 0,
          reencounteredCount: 0,
          duplicateCount: 0,
          inconclusiveCount: 0,
          doNotContactCount: 0,
        },
      };
      setSearchRounds((prev) => [failedRound, ...prev]);
      setActiveRoundId(fallbackBatchId);
      setSearchError(msg);
      showToast(msg, 'error');
      if (user && err?.httpStatus !== 401 && err?.httpStatus !== 403) {
        runCloudWrite(() =>
          saveRoundAndMergedLeadsToCloud({
            uid: user.uid,
            round: failedRound,
            affectedLeads: [],
            updatedPlaceEntries: [],
          })
        );
      }
    } finally {
      setIsSearching(false);
    }
  };

  // Single PageSpeed Audit (preserves history and stores distinct failure states without zero score)
  const handleRunAudit = async (lead: Lead, strategy: 'mobile' | 'desktop' = 'mobile') => {
    if (!lead.website) {
      showToast('Este prospect não possui website informado na fonte.', 'info');
      return;
    }

    setIsAuditing(true);
    try {
      const data = await safeFetchJson('/api/pagespeed/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: lead.website,
          businessName: lead.title,
          category: lead.category,
          strategy,
        }),
      });

      const auditResult: PageSpeedAudit = data.audit || data;
      const auditEvent: LeadHistoryEntry = {
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: new Date().toISOString(),
        type: 'audit',
        summary: `Auditoria PageSpeed (${auditResult.strategy}) concluída em ${auditResult.url}: Performance ${
          typeof auditResult.scores?.performance === 'number'
            ? `${auditResult.scores.performance}/100`
            : 'N/A'
        }, LCP ${auditResult.coreWebVitals?.lcp?.value || 'N/A'}.`,
      };

      let updatedLeadForCloud: Lead | null = null;
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id !== lead.id) return l;
          const nextLead: Lead = {
            ...l,
            auditStatus: 'completed',
            auditError: null,
            auditErrorCode: null,
            auditResult,
            auditHistory: appendAuditToHistory(l, auditResult),
            history: [...(l.history || []), auditEvent],
          };
          updatedLeadForCloud = nextLead;
          return nextLead;
        })
      );

      if (user) {
        const target = updatedLeadForCloud || {
          ...lead,
          auditStatus: 'completed' as AuditStatus,
          auditError: null,
          auditErrorCode: null,
          auditResult,
        };
        runCloudWrite(
          async () => {
            await upsertLeadIncremental(user.uid, target);
            await appendLeadAuditToCloud(user.uid, lead.id, auditResult);
            await appendLeadEventToCloud(user.uid, lead.id, auditEvent);
          },
          [lead.id]
        );
      }

      setSelectedLeadId(lead.id);
      setActiveTab('pagespeed');
      showToast(`Auditoria PageSpeed (${strategy}) concluída para ${lead.title}.`, 'success');
    } catch (err: any) {
      console.error('Audit error:', err);
      const errorMsg = err.message || 'Falha ao consultar Google PageSpeed Insights.';
      const auditStatus: AuditStatus = mapErrorCodeToAuditStatus(err.errorCode, err.httpStatus);
      setLeads((prev) =>
        prev.map((l) =>
          l.id === lead.id
            ? {
                ...l,
                auditStatus,
                auditError: errorMsg,
                auditErrorCode: err.errorCode || auditStatus,
              }
            : l
        )
      );
      if (user && err?.httpStatus !== 401 && err?.httpStatus !== 403) {
        runCloudWrite(() =>
          upsertLeadIncremental(user.uid, {
            ...lead,
            auditStatus,
            auditError: errorMsg,
            auditErrorCode: err.errorCode || auditStatus,
          })
        );
      }
      setSelectedLeadId(lead.id);
      setActiveTab('pagespeed');
      showToast(errorMsg, 'error');
    } finally {
      setIsAuditing(false);
    }
  };

  // Batch Audit Queue Modal Open / Result / Failure Handlers
  const handleOpenBatchAudit = (targets: Lead[], scopeLabel: string) => {
    const roundMatch =
      activeRoundId && activeRoundId !== 'all' && activeRoundId !== 'none'
        ? searchRounds.find((r) => r.batchId === activeRoundId) || null
        : null;
    setBatchAuditState({
      isOpen: true,
      targetLeads: targets,
      scopeLabel,
      round: roundMatch,
    });
  };

  const handleApplyBatchAuditResult = (
    leadIds: string[],
    audit: PageSpeedAudit,
    reusedFromCache: boolean
  ) => {
    const idSet = new Set(leadIds);
    const storedAudit: PageSpeedAudit = reusedFromCache
      ? { ...audit, reusedFromCache: true }
      : audit;
    const summary = reusedFromCache
      ? `Medição PageSpeed (${storedAudit.strategy}) reaproveitada de execução recente em ${storedAudit.url}: Performance ${
          typeof storedAudit.scores?.performance === 'number'
            ? `${storedAudit.scores.performance}/100`
            : 'N/A'
        }.`
      : `Auditoria em lote (${storedAudit.strategy}) em ${storedAudit.url}: Performance ${
          typeof storedAudit.scores?.performance === 'number'
            ? `${storedAudit.scores.performance}/100`
            : 'N/A'
        }, LCP ${storedAudit.coreWebVitals?.lcp?.value || 'N/A'}.`;

    const updatedForCloud: Array<{ lead: Lead; event: LeadHistoryEntry }> = [];
    setLeads((prev) =>
      prev.map((l) => {
        if (!idSet.has(l.id)) return l;
        const ev: LeadHistoryEntry = {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          date: new Date().toISOString(),
          type: 'audit',
          summary,
        };
        const nextLead: Lead = {
          ...l,
          auditStatus: 'completed',
          auditError: null,
          auditErrorCode: null,
          auditResult: storedAudit,
          auditHistory: appendAuditToHistory(l, storedAudit),
          history: [...(l.history || []), ev],
        };
        updatedForCloud.push({ lead: nextLead, event: ev });
        return nextLead;
      })
    );

    if (user && updatedForCloud.length > 0) {
      runCloudWrite(
        async () => {
          for (const item of updatedForCloud) {
            await upsertLeadIncremental(user.uid, item.lead);
            await appendLeadAuditToCloud(user.uid, item.lead.id, storedAudit);
            await appendLeadEventToCloud(user.uid, item.lead.id, item.event);
          }
        },
        updatedForCloud.map((item) => item.lead.id)
      );
    }
  };

  const handleApplyBatchAuditFailure = (
    leadIds: string[],
    auditStatus: AuditStatus,
    errorMessage: string,
    errorCode?: string
  ) => {
    const idSet = new Set(leadIds);
    const failedLeads: Lead[] = [];
    setLeads((prev) =>
      prev.map((l) => {
        if (!idSet.has(l.id)) return l;
        const nextLead: Lead = {
          ...l,
          auditStatus,
          auditError: errorMessage,
          auditErrorCode: errorCode || auditStatus,
        };
        failedLeads.push(nextLead);
        return nextLead;
      })
    );
    if (user && failedLeads.length > 0) {
      runCloudWrite(
        async () => {
          for (const item of failedLeads) {
            await upsertLeadIncremental(user.uid, item);
          }
        },
        failedLeads.map((item) => item.id)
      );
    }
  };

  // Generate 1 preview initially (or 3 when requested explicitly)
  const handleGenerateLandingPages = async (
    lead: Lead,
    requestedModels: Array<'model1' | 'model2' | 'model3'> = ['model1']
  ) => {
    setIsGeneratingLP(true);
    setSelectedLeadId(lead.id);
    setActiveTab('landing_pages');

    try {
      const generatedData: GeneratedLandingPagesData = await safeFetchJson('/api/landing-pages/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead, requestedModels }),
      });

      const demoEvent: LeadHistoryEntry = {
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: new Date().toISOString(),
        type: 'demo',
        summary: `Prévia gerada localmente (${requestedModels.join(', ')}) — Custo: ${
          generatedData.costDisclosure?.costEstimateLabel || '$0.00 USD'
        }.`,
      };

      const existingLead = leadsRef.current.find((l) => l.id === lead.id) || lead;
      const mergedPreview: GeneratedLandingPagesData = {
        ...generatedData,
        models: {
          ...(existingLead.generatedLandingPages?.models || {}),
          ...(generatedData.models || {}),
        },
        benchmarks: {
          ...(existingLead.generatedLandingPages?.benchmarks || {}),
          ...(generatedData.benchmarks || {}),
        },
        lifecycleStage: existingLead.publishedDemoUrl ? 'pagina_publicada' : 'pagina_gerada',
      };

      setLeads((prev) =>
        prev.map((l) =>
          l.id === lead.id
            ? {
                ...l,
                generatedLandingPages: mergedPreview,
                history: [...(l.history || []), demoEvent],
              }
            : l
        )
      );

      if (user) {
        runCloudWrite(async () => {
          await saveLeadPreviewToCloud(user.uid, lead.id, mergedPreview);
          await appendLeadEventToCloud(user.uid, lead.id, demoEvent);
        });
      }

      showToast(
        requestedModels.length === 1
          ? `Prévia inicial (Modelo 1) gerada para ${lead.title}.`
          : `3 modelos gerados localmente para ${lead.title}.`,
        'success'
      );
    } catch (err: any) {
      showToast(err.message || 'Erro ao gerar prévia', 'error');
    } finally {
      setIsGeneratingLP(false);
    }
  };

  const handleSavePublishedDemoUrl = (leadId: string, url: string) => {
    const clean = url.trim();
    if (clean && !/^https?:\/\//i.test(clean)) {
      showToast('Informe uma URL válida iniciando com http:// ou https://', 'error');
      return;
    }
    const existingLead = leadsRef.current.find((l) => l.id === leadId);
    const demoEvent: LeadHistoryEntry | null = clean
      ? {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          date: new Date().toISOString(),
          type: 'demo',
          summary: `URL publicada registrada: ${clean}`,
        }
      : null;

    let updatedPreview: GeneratedLandingPagesData | undefined;
    let updatedLead: Lead | null = null;
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        updatedPreview = l.generatedLandingPages
          ? {
              ...l.generatedLandingPages,
              lifecycleStage: clean ? 'pagina_publicada' : 'pagina_gerada',
            }
          : undefined;
        updatedLead = {
          ...l,
          publishedDemoUrl: clean || undefined,
          generatedLandingPages: updatedPreview,
          history: demoEvent ? [...(l.history || []), demoEvent] : l.history,
        };
        return updatedLead;
      })
    );
    if (user && (updatedLead || existingLead)) {
      const targetLead = updatedLead || existingLead!;
      runCloudWrite(async () => {
        await upsertLeadIncremental(user.uid, targetLead);
        if (updatedPreview) await saveLeadPreviewToCloud(user.uid, leadId, updatedPreview);
        if (demoEvent) await appendLeadEventToCloud(user.uid, leadId, demoEvent);
      });
    }
    showToast(clean ? 'URL publicada salva com sucesso.' : 'URL publicada removida.', 'success');
  };

  const handleMeasurePublishedDemo = async (
    lead: Lead,
    modelKey: 'model1' | 'model2' | 'model3',
    url: string,
    strategy: 'mobile' | 'desktop'
  ) => {
    if (!/^https?:\/\//i.test(url)) {
      showToast('Informe uma URL http/https publicada para medir no PageSpeed.', 'error');
      return;
    }
    setIsMeasuringDemo(true);
    try {
      const data = await safeFetchJson('/api/pagespeed/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          businessName: lead.title,
          category: lead.category,
          strategy,
        }),
      });
      const auditResult: PageSpeedAudit = data.audit || data;
      const demoAuditEvent: LeadHistoryEntry = {
        id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: new Date().toISOString(),
        type: 'audit',
        summary: `Demonstração publicada medida (${auditResult.strategy}) em ${auditResult.url}: Performance ${auditResult.scores.performance}/100 (LCP ${auditResult.coreWebVitals.lcp.value}).`,
      };

      let updatedLead: Lead | null = null;
      setLeads((prev) =>
        prev.map((l) => {
          if (l.id !== lead.id) return l;
          const updatedMeasurements = {
            ...(l.demoMeasurements || {}),
            [modelKey]: auditResult,
          };
          const updatedBenchmarks = {
            ...(l.generatedLandingPages?.benchmarks || {}),
            [modelKey]: {
              modelId: modelKey,
              measured: true,
              testedUrl: auditResult.url,
              measuredAt: auditResult.analyzedAt,
              device: auditResult.strategy,
              measurementSource: auditResult.measurementSource,
              loadTime: auditResult.coreWebVitals.lcp.value,
              performanceScore: auditResult.scores.performance,
              seoScore: auditResult.scores.seo,
              accessibilityScore: auditResult.scores.accessibility,
              bestPracticesScore: auditResult.scores.bestPractices,
              fcp: auditResult.coreWebVitals.fcp.value,
              lcp: auditResult.coreWebVitals.lcp.value,
              cls: auditResult.coreWebVitals.cls.value,
              tbt: auditResult.coreWebVitals.tbt.value,
            },
          };
          updatedLead = {
            ...l,
            publishedDemoUrl: url,
            demoMeasurements: updatedMeasurements,
            generatedLandingPages: l.generatedLandingPages
              ? {
                  ...l.generatedLandingPages,
                  lifecycleStage: 'pagina_medida',
                  benchmarks: updatedBenchmarks,
                }
              : undefined,
            history: [...(l.history || []), demoAuditEvent],
          };
          return updatedLead;
        })
      );
      if (user && updatedLead) {
        const target = updatedLead;
        runCloudWrite(async () => {
          await upsertLeadIncremental(user.uid, target);
          if (target.generatedLandingPages) {
            await saveLeadPreviewToCloud(user.uid, lead.id, target.generatedLandingPages);
          }
          await appendLeadAuditToCloud(user.uid, lead.id, auditResult);
          await appendLeadEventToCloud(user.uid, lead.id, demoAuditEvent);
        });
      }
      showToast(`URL publicada medida: ${auditResult.scores.performance}/100 (${strategy}).`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Falha ao medir URL publicada no PageSpeed', 'error');
    } finally {
      setIsMeasuringDemo(false);
    }
  };

  const handleOpenProposalModal = async (lead: Lead) => {
    setProposalLeadId(lead.id);
    setSelectedLeadId(lead.id);
    setIsProposalLoading(true);
    try {
      const localDraft = generateOutreachDrafts({
        lead,
        audit: lead.auditResult,
        language: 'en',
        publishedDemoUrl: lead.publishedDemoUrl,
      });
      setProposalData(localDraft);
    } finally {
      setIsProposalLoading(false);
    }
  };

  const handleSaveDraft = (leadId: string, draft: LeadDraftDocument) => {
    const saved: LeadDraftDocument = {
      ...draft,
      updatedAt: new Date().toISOString(),
    };
    setLeadDraftsByLeadId((prev) => ({
      ...prev,
      [leadId]: {
        ...(prev[leadId] || {}),
        [draft.channel]: saved,
      },
    }));
    if (user) {
      runCloudWrite(() => saveLeadDraftToCloud(user.uid, leadId, saved));
    }
    showToast(`Rascunho (${draft.channel.toUpperCase()}) salvo.`, 'success');
  };

  const handleSaveQualification = (
    leadId: string,
    qualification: LeadQualification,
    updatedCriteria?: QualificationCriterion[]
  ) => {
    if (updatedCriteria && updatedCriteria.length > 0) {
      setQualificationCriteria(updatedCriteria);
    }

    const qualEvent: LeadHistoryEntry = {
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      type: 'qualification',
      summary: `Qualificação atualizada: Adequação "${qualification.techflowFit}", Prioridade "${qualification.commercialPriority}"${
        qualification.observedProblem ? `, Problema: ${qualification.observedProblem}` : ''
      }.`,
    };

    let updatedLead: Lead | null = null;
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        const currentStage = normalizePipelineStage(l.proposalStatus);
        const nextStage =
          qualification.techflowFit === 'adequado' && currentStage === 'encontrado'
            ? 'qualificado'
            : currentStage;

        updatedLead = {
          ...l,
          proposalStatus: nextStage,
          qualification,
          history: [...(l.history || []), qualEvent],
        };
        return updatedLead;
      })
    );
    if (user) {
      const targetLead = updatedLead || leadsRef.current.find((l) => l.id === leadId);
      runCloudWrite(async () => {
        if (targetLead) {
          await upsertLeadIncremental(user.uid, targetLead);
          await appendLeadEventToCloud(user.uid, leadId, qualEvent);
        }
        if (updatedCriteria && updatedCriteria.length > 0) {
          await saveQualificationCriteriaToCloud(user.uid, updatedCriteria);
        }
      });
    }
    showToast('Qualificação salva com sucesso.', 'success');
  };

  const handleRecordOutreachEvent = (
    leadId: string,
    entry: Omit<LeadHistoryEntry, 'id' | 'date'>,
    moveToContacted: boolean = false
  ) => {
    const newEntry: LeadHistoryEntry = {
      id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date: new Date().toISOString(),
      ...entry,
    };
    let updatedLead: Lead | null = null;
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        const currentStage = normalizePipelineStage(l.proposalStatus);
        const nextStage =
          moveToContacted && (currentStage === 'encontrado' || currentStage === 'qualificado')
            ? 'contato_realizado'
            : currentStage;
        updatedLead = {
          ...l,
          proposalStatus: nextStage,
          history: [...(l.history || []), newEntry],
        };
        return updatedLead;
      })
    );
    if (user) {
      const target = updatedLead || leadsRef.current.find((l) => l.id === leadId);
      runCloudWrite(async () => {
        if (target) await upsertLeadIncremental(user.uid, target);
        await appendLeadEventToCloud(user.uid, leadId, newEntry);
      });
    }
    if (moveToContacted) {
      showToast('Contato confirmado e registrado no funil.', 'success');
    }
  };

  const handleUpdateLeadCRM = (
    leadId: string,
    updates: Partial<Lead>,
    historyEntry?: Omit<LeadHistoryEntry, 'id' | 'date'>
  ) => {
    const newEntry: LeadHistoryEntry | null = historyEntry
      ? {
          id: `hist_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          date: new Date().toISOString(),
          ...historyEntry,
        }
      : null;

    let updatedLead: Lead | null = null;
    setLeads((prev) =>
      prev.map((l) => {
        if (l.id !== leadId) return l;
        updatedLead = {
          ...l,
          ...updates,
          history: newEntry ? [...(l.history || []), newEntry] : l.history,
        };
        return updatedLead;
      })
    );

    if (user) {
      const existing = leadsRef.current.find((l) => l.id === leadId);
      const target = updatedLead || (existing ? { ...existing, ...updates } : null);
      if (target) {
        runCloudWrite(async () => {
          await upsertLeadIncremental(user.uid, target);
          if (newEntry) await appendLeadEventToCloud(user.uid, leadId, newEntry);
        });
      }
    }
  };

  const handleToggleDoNotContact = (lead: Lead) => {
    const currentStage = normalizePipelineStage(lead.proposalStatus);
    const key = buildDoNotContactKey(lead);

    if (currentStage === 'nao_contatar') {
      setDoNotContactRegistry((prev) => prev.filter((item) => item.key !== key && item.placeId !== lead.placeId));
      handleUpdateLeadCRM(
        lead.id,
        { proposalStatus: 'encontrado' },
        { type: 'status', summary: 'Removido da lista "Não Contatar".' }
      );
      if (user) {
        runCloudWrite(() => deleteDoNotContactEntry(user.uid, key));
      }
      showToast(`${lead.title} removido de "Não Contatar".`, 'info');
    } else {
      const entry: DoNotContactEntry = {
        key,
        placeId: lead.placeId,
        title: lead.title,
        address: lead.address,
        markedAt: new Date().toISOString(),
      };
      setDoNotContactRegistry((prev) => [...prev.filter((i) => i.key !== key), entry]);
      handleUpdateLeadCRM(
        lead.id,
        { proposalStatus: 'nao_contatar' },
        { type: 'status', summary: 'Marcado como "Não Contatar" (preservado para buscas futuras).' }
      );
      if (user) {
        runCloudWrite(() => upsertDoNotContactEntry(user.uid, entry));
      }
      showToast(`${lead.title} marcado como "Não Contatar".`, 'info');
    }
  };

  const handleAddCostRecord = (cost: Omit<CostRecord, 'id'>) => {
    const newRecord: CostRecord = {
      ...cost,
      id: `cost_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    setCostRecords((prev) => [newRecord, ...prev]);
    if (user) {
      runCloudWrite(() => upsertCostRecord(user.uid, newRecord));
    }
    showToast('Custo registrado.', 'success');
  };

  const handleDeleteCostRecord = (costId: string) => {
    setCostRecords((prev) => prev.filter((c) => c.id !== costId));
    if (user) {
      runCloudWrite(() => deleteCostRecordFromCloud(user.uid, costId));
    }
  };

  const handleExportCSV = (
    mode: 'round' | 'selected' | 'consolidated' = 'consolidated',
    subsetLeads?: Lead[],
    round?: SearchRound | null
  ): ExportedFileResult | null => {
    const dataToExport =
      Array.isArray(subsetLeads) && subsetLeads.length > 0
        ? subsetLeads
        : mode === 'selected'
        ? leads.filter((l) => l.id === selectedLeadId)
        : leads;

    if (dataToExport.length === 0) {
      showToast('Nenhum dado para exportar.', 'info');
      return null;
    }

    try {
      const exported = exportLeadsToCSV(dataToExport, {
        mode,
        round: round || null,
      });
      if (exported) {
        setLastCsvExport(exported);
        showToast(
          `CSV (${exported.filename}) preparado com ${exported.rowCount} registro(s).`,
          'success'
        );
      }
      return exported;
    } catch (err: any) {
      console.error('CSV export error:', err);
      showToast(err?.message || 'Erro ao gerar arquivo CSV.', 'error');
      return null;
    }
  };

  // Non-destructive clear view: keeps persisted leads, rounds, placeIdIndex, audits, and DNC intact
  const handleClearView = () => {
    setActiveRoundId('none');
    setSelectedLeadId(null);
    setSearchEmptyMessage(null);
    setSearchError(null);
    showToast(
      'Visualização limpa. Histórico de rodadas, dados comerciais e bloqueios ("Não Contatar") foram preservados.',
      'info'
    );
  };

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || leads[0] || null;
  const auditedLeads = leads.filter((l) => Boolean(l.auditResult));
  const proposalLead = leads.find((l) => l.id === proposalLeadId) || null;
  const qualificationLead = leads.find((l) => l.id === qualificationLeadId) || null;

  const opportunitiesScopeLeads = useMemo(() => {
    if (!activeRoundId || activeRoundId === 'all' || activeRoundId === 'none') return leads;
    return leads.filter(
      (l) =>
        (Array.isArray(l.roundIds) && l.roundIds.includes(activeRoundId)) ||
        l.sourceBatchId === activeRoundId
    );
  }, [leads, activeRoundId]);

  const topOpportunitiesCount = useMemo(
    () => buildOpportunityAssessments(opportunitiesScopeLeads, qualificationCriteria).top10Opportunities.length,
    [opportunitiesScopeLeads, qualificationCriteria]
  );

  if (isPreviewMode) {
    return (
      <StandaloneMobilePreview
        initialLeadTitle={previewLeadTitle || selectedLead?.title}
        initialModelKey={previewModelKey}
        onExit={() => {
          setIsPreviewMode(false);
          const url = new URL(window.location.href);
          url.searchParams.delete('preview');
          url.searchParams.delete('lead');
          url.searchParams.delete('model');
          window.history.replaceState({}, '', url.toString());
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[60] max-w-md space-y-2">
          <div
            className={`px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border ${
              toastMessage.type === 'success'
                ? 'bg-emerald-900/95 text-emerald-200 border-emerald-500/40'
                : toastMessage.type === 'error'
                ? 'bg-rose-900/95 text-rose-200 border-rose-500/40'
                : 'bg-slate-900 text-slate-200 border-slate-700'
            }`}
          >
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {lastCsvExport && !batchAuditState.isOpen && (
        <div className="fixed bottom-5 left-5 z-[60] max-w-md bg-slate-900/95 border border-emerald-500/40 rounded-2xl px-4 py-3 shadow-2xl text-xs text-slate-200 flex flex-wrap items-center gap-2.5">
          <span>
            CSV pronto: <strong className="text-emerald-300">{lastCsvExport.filename}</strong> ({lastCsvExport.rowCount})
          </span>
          <a
            href={lastCsvExport.blobUrl}
            download={lastCsvExport.filename}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
          >
            Baixar arquivo
          </a>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(lastCsvExport.content);
              showToast('Conteúdo CSV copiado para a área de transferência.', 'success');
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
          >
            Copiar CSV
          </button>
          <button
            type="button"
            onClick={() => setLastCsvExport(null)}
            className="text-slate-400 hover:text-white ml-auto cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        totalLeadsCount={leads.length}
        auditedLeadsCount={auditedLeads.length}
        topOpportunitiesCount={topOpportunitiesCount}
        generatedLPsCount={leads.filter((l) => Boolean(l.generatedLandingPages)).length}
        onExportCSV={() => handleExportCSV('consolidated', leads)}
        selectedLeadTitle={selectedLead?.title}
        userEmail={user?.email}
        syncStatus={syncStatus}
        onOpenCloudAndBackup={() => setIsCloudModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {cloudInitialLoading && (
          <div className="mb-4 p-3 rounded-xl bg-slate-900 border border-emerald-500/30 flex items-center gap-2 text-xs text-emerald-300">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Carregando workspace privado do Firestore... sua cópia local permanece intacta.</span>
          </div>
        )}

        {user && !cloudInitialLoading && (syncStatus === 'error' || syncStatus === 'offline_pending') && syncError && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5 text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-bold text-rose-100">
                  Falha ao gravar alterações na nuvem Firestore (dados da sessão preservados na tela)
                </div>
                <div className="text-[11px] text-rose-200/90 break-words font-mono">{syncError}</div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isRetryingCloudSync}
                onClick={handleRetryCloudSync}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {isRetryingCloudSync ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Tentar sincronizar agora</span>
              </button>
              <button
                type="button"
                onClick={() => setIsCloudModalOpen(true)}
                className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 font-bold border border-slate-700 cursor-pointer"
              >
                Conta &amp; Backup
              </button>
            </div>
          </div>
        )}

        {user && !cloudInitialLoading && localSnapshot.leads.length > 0 && totalRemoteLeads === 0 && leads.length === 0 && (
          <div className="mb-4 p-3.5 rounded-xl bg-amber-950/35 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="text-amber-200">
              <strong>Base local detectada no navegador:</strong> {localSnapshot.leads.length} lead(s),{' '}
              {localSnapshot.searchRounds.length} rodada(s) e{' '}
              {countWorkspaceStats(localSnapshot).auditsTotal} auditoria(s) ainda estão apenas neste navegador.
            </div>
            <button
              type="button"
              onClick={() => setIsCloudModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Migrar meus dados locais para esta conta</span>
            </button>
          </div>
        )}
        {activeTab === 'miner' && (
          <LeadSearchSection
            leads={leads}
            searchRounds={searchRounds}
            activeRoundId={activeRoundId}
            onSelectRound={(roundId) => setActiveRoundId(roundId)}
            isSearching={isSearching}
            lastSearchBatch={lastSearchBatch}
            searchError={searchError}
            searchEmptyMessage={searchEmptyMessage}
            qualificationCriteria={qualificationCriteria}
            onSearch={handleSearchLeads}
            onExportCSV={handleExportCSV}
            onSelectLeadForAudit={(lead) => {
              setSelectedLeadId(lead.id);
              handleRunAudit(lead);
            }}
            onSelectLeadForLandingPages={(lead) => {
              setSelectedLeadId(lead.id);
              if (lead.generatedLandingPages) {
                setActiveTab('landing_pages');
              } else {
                handleGenerateLandingPages(lead, ['model1']);
              }
            }}
            onOpenProposalModal={handleOpenProposalModal}
            onOpenQualification={(lead) => setQualificationLeadId(lead.id)}
            onMarkDoNotContact={handleToggleDoNotContact}
            onRecordOutreachEvent={handleRecordOutreachEvent}
            selectedLeadId={selectedLeadId}
            onSelectLead={(id) => setSelectedLeadId(id)}
            onOpenBatchAudit={handleOpenBatchAudit}
            onClearView={handleClearView}
          />
        )}

        {activeTab === 'pagespeed' && (
          <PageSpeedAuditSection
            selectedLead={selectedLead}
            allAuditedLeads={auditedLeads}
            onRunAudit={handleRunAudit}
            isAuditing={isAuditing}
            onGenerateLandingPages={(lead, models) => handleGenerateLandingPages(lead, models || ['model1'])}
            onOpenProposalModal={handleOpenProposalModal}
            onSelectLead={(lead) => setSelectedLeadId(lead.id)}
            onBackToLeads={() => setActiveTab('miner')}
          />
        )}

        {activeTab === 'opportunities' && (
          <OpportunitiesSection
            leads={leads}
            searchRounds={searchRounds}
            activeRoundId={activeRoundId === 'none' ? 'all' : activeRoundId}
            onChangeActiveRound={(roundId) => setActiveRoundId(roundId)}
            qualificationCriteria={qualificationCriteria}
            onRunAudit={handleRunAudit}
            isAuditing={isAuditing}
            onOpenQualification={(lead) => setQualificationLeadId(lead.id)}
            onSelectLeadForLandingPages={(lead) => {
              setSelectedLeadId(lead.id);
              if (lead.generatedLandingPages) {
                setActiveTab('landing_pages');
              } else {
                handleGenerateLandingPages(lead, ['model1']);
              }
            }}
            onOpenProposalModal={handleOpenProposalModal}
            onMarkDoNotContact={handleToggleDoNotContact}
            onUpdateLeadCRM={handleUpdateLeadCRM}
          />
        )}

        {activeTab === 'landing_pages' && (
          <UAULandingPagesSection
            selectedLead={selectedLead}
            generatedPages={selectedLead?.generatedLandingPages || null}
            isGenerating={isGeneratingLP}
            isMeasuringDemo={isMeasuringDemo}
            onGenerateLandingPages={handleGenerateLandingPages}
            onSavePublishedDemoUrl={handleSavePublishedDemoUrl}
            onMeasurePublishedDemo={handleMeasurePublishedDemo}
            onOpenProposalModal={handleOpenProposalModal}
            onBackToLeads={() => setActiveTab('miner')}
          />
        )}

        {activeTab === 'proposals' && (
          <ProposalsKanbanSection
            leads={leads}
            searchRounds={searchRounds}
            costRecords={costRecords}
            onOpenProposalModal={handleOpenProposalModal}
            onOpenQualification={(lead) => setQualificationLeadId(lead.id)}
            onSelectLeadForAudit={(lead) => {
              setSelectedLeadId(lead.id);
              handleRunAudit(lead);
            }}
            onSelectLeadForLandingPages={(lead) => {
              setSelectedLeadId(lead.id);
              if (lead.generatedLandingPages) {
                setActiveTab('landing_pages');
              } else {
                handleGenerateLandingPages(lead, ['model1']);
              }
            }}
            onUpdateLeadCRM={handleUpdateLeadCRM}
            onToggleDoNotContact={handleToggleDoNotContact}
            onAddCostRecord={handleAddCostRecord}
            onDeleteCostRecord={handleDeleteCostRecord}
            onExportCSV={(subsetLeads) => handleExportCSV('consolidated', subsetLeads || leads)}
            onBackToLeads={() => setActiveTab('miner')}
          />
        )}

        {user && hasMoreLeads && (
          <div className="mt-6 p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-slate-300 flex items-center gap-2">
              <Cloud className="w-4 h-4 text-emerald-400" />
              <span>
                Exibindo <strong>{leads.length}</strong> de <strong>{totalRemoteLeads}</strong> leads salvos na nuvem.
              </span>
            </div>
            <button
              type="button"
              disabled={isLoadingMoreLeads}
              onClick={handleLoadMoreLeads}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              {isLoadingMoreLeads ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ArrowDownCircle className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>Carregar mais leads (+100)</span>
            </button>
          </div>
        )}
      </main>

      {proposalLead && (
        <ProposalPitchModal
          lead={proposalLead}
          proposal={proposalData}
          isLoading={isProposalLoading}
          savedDrafts={leadDraftsByLeadId[proposalLead.id]}
          onClose={() => {
            setProposalLeadId(null);
            setProposalData(null);
          }}
          onRecordOutreachEvent={handleRecordOutreachEvent}
          onSaveDraft={handleSaveDraft}
        />
      )}

      <QualificationModal
        isOpen={Boolean(qualificationLead)}
        lead={qualificationLead}
        criteria={qualificationCriteria}
        onClose={() => setQualificationLeadId(null)}
        onSaveQualification={handleSaveQualification}
      />

      <BatchAuditModal
        isOpen={batchAuditState.isOpen}
        scopeLabel={batchAuditState.scopeLabel}
        targetLeads={batchAuditState.targetLeads}
        allLeads={leads}
        onClose={() =>
          setBatchAuditState({ isOpen: false, targetLeads: [], scopeLabel: '', round: null })
        }
        onApplyAuditResult={handleApplyBatchAuditResult}
        onApplyAuditFailure={handleApplyBatchAuditFailure}
        onExportScopeCSV={() => {
          const updatedTargetIds = new Set(batchAuditState.targetLeads.map((t) => t.id));
          const latestTargets = leads.filter((l) => updatedTargetIds.has(l.id));
          return handleExportCSV(
            batchAuditState.round ? 'round' : 'selected',
            latestTargets.length > 0 ? latestTargets : batchAuditState.targetLeads,
            batchAuditState.round || null
          );
        }}
      />

      <MigrationAndBackupModal
        isOpen={isCloudModalOpen}
        onClose={() => setIsCloudModalOpen(false)}
        firebaseConfigured={firebaseConfigured}
        authReady={authReady}
        user={user}
        authError={authError}
        syncStatus={syncStatus}
        syncError={syncError}
        lastSyncedAt={lastSyncedAt}
        localSnapshot={localSnapshot}
        activeWorkspace={{
          leads,
          searchRounds,
          placeIdIndex,
          doNotContactRegistry,
          qualificationCriteria,
          costRecords,
        }}
        totalRemoteLeads={totalRemoteLeads}
        onGoogleLogin={handleGoogleLogin}
        onGoogleLogout={handleGoogleLogout}
        onRunMigration={handleRunMigration}
        onConfirmBackupImport={handleConfirmBackupImport}
        onRetryCloudSync={handleRetryCloudSync}
        isRetryingCloudSync={isRetryingCloudSync}
      />

      <footer className="bg-slate-900/90 border-t border-slate-800/80 py-3 px-4 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <div>
          <strong className="text-slate-300">TechFlow</strong> • Summit Digital Holdings LLC •{' '}
          {user
            ? `Nuvem Firestore privada (${user.email}) — cópia local preservada`
            : 'Modo local no navegador (localStorage) — faça login Google para sincronizar na nuvem'}
        </div>
        <div className="text-[11px] text-slate-400">
          Dados obtidos via Google Places API e PageSpeed Insights v5 — respeite atribuição e limites de retenção/uso de cada provedor.
        </div>
      </footer>
    </div>
  );
}
