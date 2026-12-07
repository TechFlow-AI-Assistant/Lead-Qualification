import React, { useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  X,
  Cloud,
  CloudOff,
  LogIn,
  LogOut,
  Upload,
  Download,
  FileJson,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Database,
  Loader2,
  Info,
} from 'lucide-react';
import { CloudSyncStatus, firebasePublicSummary } from '../firebase';
import { MigrationProgress } from '../lib/firestoreRepository';
import {
  BackupMergePreview,
  WorkspaceBackupPayload,
  WorkspaceSnapshot,
  countWorkspaceStats,
  downloadVersionedBackupJson,
  parseAndValidateBackupJson,
  previewBackupMerge,
} from '../lib/jsonBackup';

interface MigrationAndBackupModalProps {
  isOpen: boolean;
  onClose: () => void;
  firebaseConfigured: boolean;
  authReady: boolean;
  user: User | null;
  authError: string | null;
  syncStatus: CloudSyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  localSnapshot: WorkspaceSnapshot;
  activeWorkspace: WorkspaceSnapshot;
  totalRemoteLeads: number;
  onGoogleLogin: () => Promise<void>;
  onGoogleLogout: () => Promise<void>;
  onRunMigration: (onlyFailedKeys?: string[]) => Promise<MigrationProgress | null>;
  onConfirmBackupImport: (backup: WorkspaceBackupPayload) => Promise<void>;
  onRetryCloudSync?: () => Promise<void>;
  isRetryingCloudSync?: boolean;
}

export const MigrationAndBackupModal: React.FC<MigrationAndBackupModalProps> = ({
  isOpen,
  onClose,
  firebaseConfigured,
  authReady,
  user,
  authError,
  syncStatus,
  syncError,
  lastSyncedAt,
  localSnapshot,
  activeWorkspace,
  totalRemoteLeads,
  onGoogleLogin,
  onGoogleLogout,
  onRunMigration,
  onConfirmBackupImport,
  onRetryCloudSync,
  isRetryingCloudSync = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationProgress, setMigrationProgress] = useState<MigrationProgress | null>(null);
  const [migrationError, setMigrationError] = useState<string | null>(null);

  const [parsedBackup, setParsedBackup] = useState<WorkspaceBackupPayload | null>(null);
  const [backupPreview, setBackupPreview] = useState<BackupMergePreview | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupSuccess, setBackupSuccess] = useState<string | null>(null);
  const [isImportingBackup, setIsImportingBackup] = useState(false);

  if (!isOpen) return null;

  const localStats = countWorkspaceStats(localSnapshot);
  const activeStats = countWorkspaceStats(activeWorkspace);

  const handleLoginClick = async () => {
    setIsLoggingIn(true);
    try {
      await onGoogleLogin();
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleStartMigration = async (onlyFailedKeys?: string[]) => {
    setIsMigrating(true);
    setMigrationError(null);
    try {
      const result = await onRunMigration(onlyFailedKeys);
      if (result) setMigrationProgress(result);
    } catch (err: any) {
      setMigrationError(err?.message || 'Erro durante a migração para a nuvem.');
    } finally {
      setIsMigrating(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setBackupError(null);
    setBackupSuccess(null);
    setParsedBackup(null);
    setBackupPreview(null);
    if (!file) return;

    try {
      const text = await file.text();
      const validated = parseAndValidateBackupJson(text, file.size);
      const preview = previewBackupMerge(activeWorkspace, validated);
      setParsedBackup(validated);
      setBackupPreview(preview);
    } catch (err: any) {
      setBackupError(err?.message || 'Falha ao validar arquivo JSON de backup.');
    } finally {
      e.target.value = '';
    }
  };

  const handleConfirmMerge = async () => {
    if (!parsedBackup) return;
    setIsImportingBackup(true);
    setBackupError(null);
    try {
      await onConfirmBackupImport(parsedBackup);
      setBackupSuccess(
        `Backup "${parsedBackup.exportedAt ? new Date(parsedBackup.exportedAt).toLocaleString('pt-BR') : 'sem data'}" mesclado com segurança (${backupPreview?.newLeadsCount || 0} novo(s), ${backupPreview?.mergedLeadsCount || 0} consolidado(s)).`
      );
      setParsedBackup(null);
      setBackupPreview(null);
    } catch (err: any) {
      setBackupError(err?.message || 'Erro ao mesclar backup JSON.');
    } finally {
      setIsImportingBackup(false);
    }
  };

  const statusBadge =
    syncStatus === 'synced'
      ? { label: 'Salvo na nuvem', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' }
      : syncStatus === 'saving'
      ? { label: 'Salvando na nuvem...', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' }
      : syncStatus === 'offline_pending'
      ? { label: 'Offline / pendente', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' }
      : syncStatus === 'error'
      ? { label: 'Erro de sincronização', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30' }
      : syncStatus === 'auth_loading'
      ? { label: 'Verificando sessão...', cls: 'bg-slate-800 text-slate-300 border-slate-700' }
      : { label: 'Modo local (sem nuvem)', cls: 'bg-slate-800 text-slate-300 border-slate-700' };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              {user ? <Cloud className="w-5 h-5" /> : <CloudOff className="w-5 h-5 text-amber-400" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Conta Google, Nuvem Firestore &amp; Backup JSON
              </h3>
              <p className="text-xs text-slate-400">
                Persistência privada por proprietário (UID), migração reversível e cópia de segurança versionada.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
          {/* 1. Google Account & Sync Status */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-white">Autenticação Google &amp; Isolamento por Conta</span>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusBadge.cls}`}>
                {statusBadge.label}
              </span>
            </div>

            <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
              <span>Projeto Firebase: <strong className="text-slate-200 font-mono">{firebasePublicSummary.projectId}</strong></span>
              <span>Banco Firestore: <strong className="text-slate-200 font-mono">{firebasePublicSummary.firestoreDatabaseId}</strong></span>
              {lastSyncedAt && (
                <span>Última confirmação servidor: <strong className="text-emerald-300">{new Date(lastSyncedAt).toLocaleString('pt-BR')}</strong></span>
              )}
            </div>

            {!firebaseConfigured ? (
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-200">
                Firebase não configurado neste ambiente. O aplicativo segue operando normalmente em <strong>Modo Local (navegador)</strong>.
              </div>
            ) : !authReady ? (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2 text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Verificando sessão Google autenticada (dados locais preservados)...</span>
              </div>
            ) : user ? (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-white font-bold">{user.displayName || user.email}</div>
                  <div className="text-[11px] text-slate-400">
                    {user.email} • UID privado: <span className="font-mono text-slate-300">{user.uid}</span>
                  </div>
                  <div className="text-[11px] text-emerald-400 mt-1">
                    Leads na nuvem desta conta: <strong>{totalRemoteLeads}</strong> (exibidos na sessão: {activeStats.leads})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onGoogleLogout}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold flex items-center gap-1.5 border border-slate-700 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sair (Logout)</span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-slate-300">
                  Entre com sua conta Google para sincronizar rodadas, auditorias, prévias e funil no Firestore entre navegadores e dispositivos.
                </div>
                <button
                  type="button"
                  disabled={isLoggingIn}
                  onClick={handleLoginClick}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold flex items-center gap-2 cursor-pointer shrink-0 shadow"
                >
                  {isLoggingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
                  <span>Entrar com Google</span>
                </button>
              </div>
            )}

            {(authError || syncError) && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span className="break-words">{authError || syncError}</span>
                </div>
                {user && syncError && onRetryCloudSync && activeStats.leads > 0 && (
                  <button
                    type="button"
                    disabled={isRetryingCloudSync}
                    onClick={onRetryCloudSync}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {isRetryingCloudSync ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>Tentar sincronizar sessão agora</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* 2. Reversible Local -> Cloud Migration */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Database className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-white">Migração Reversível da Base Local (Navegador → Nuvem)</span>
              </div>
              <span className="text-[11px] text-slate-400">
                Cópia local preservada intacta
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Leads Locais</span>
                <strong className="text-sm font-mono text-white">{localStats.leads}</strong>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Rodadas Locais</span>
                <strong className="text-sm font-mono text-white">{localStats.searchRounds}</strong>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Auditorias Locais</span>
                <strong className="text-sm font-mono text-emerald-300">{localStats.auditsTotal}</strong>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Prévias Locais</span>
                <strong className="text-sm font-mono text-indigo-300">{localStats.previewsTotal}</strong>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              A migração usa IDs estáveis, nunca duplica registros se executada novamente, não sobrescreve documentos remotos mais novos e nunca é disparada automaticamente ao trocar de conta ou fazer logout.
            </p>

            {user ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isMigrating || localStats.leads === 0}
                  onClick={() => handleStartMigration()}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-extrabold flex items-center gap-2 cursor-pointer"
                >
                  {isMigrating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  <span>Migrar meus dados locais para esta conta</span>
                </button>

                {migrationProgress && migrationProgress.failedItems.length > 0 && !isMigrating && (
                  <button
                    type="button"
                    onClick={() =>
                      handleStartMigration(migrationProgress.failedItems.map((f) => f.itemKey))
                    }
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retomar falhas ({migrationProgress.failedItems.length})</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-amber-300">
                Faça login com Google acima para habilitar a migração da sua base local para sua conta privada.
              </div>
            )}

            {migrationProgress && (
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-white">
                    Progresso: {migrationProgress.completedItems}/{migrationProgress.totalItems}
                  </span>
                  <span className="text-emerald-400 font-mono">
                    {migrationProgress.succeededCount} confirmado(s) no servidor
                    {migrationProgress.skippedRemoteNewerCount > 0 &&
                      ` • ${migrationProgress.skippedRemoteNewerCount} já salvo(s)/preservado(s) sem regravação`}
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-emerald-500 transition-all"
                    style={{
                      width: `${
                        migrationProgress.totalItems > 0
                          ? Math.round((migrationProgress.completedItems / migrationProgress.totalItems) * 100)
                          : 0
                      }%`,
                    }}
                  />
                </div>
                {migrationProgress.failedItems.length > 0 && (
                  <div className="text-[11px] text-rose-300 space-y-1 max-h-24 overflow-y-auto">
                    {migrationProgress.failedItems.map((item) => (
                      <div key={item.itemKey}>
                        • {item.label}: {item.error}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {migrationError && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200">
                {migrationError}
              </div>
            )}
          </div>

          {/* 3. Versioned JSON Backup Export & Import */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <FileJson className="w-4 h-4 text-sky-400" />
                <span className="font-bold text-white">Backup Completo JSON Versionado (Independente do CSV)</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">schema: techflow_backup_v1</span>
            </div>

            <div className="p-2.5 rounded-lg bg-sky-950/30 border border-sky-500/30 text-sky-200 text-[11px] flex items-start gap-2">
              <Info className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
              <span>
                <strong>Sincronização na nuvem não substitui backup exportado de histórico.</strong> Exporte periodicamente um arquivo JSON versionado contendo leads, rodadas, índice Place ID, auditorias, prévias, funil, custos e lista &quot;Não Contatar&quot;.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const exported = downloadVersionedBackupJson(activeWorkspace);
                  setBackupSuccess(
                    `Backup JSON exportado (${exported.counts.leads} lead(s), ${exported.counts.searchRounds} rodada(s), ${exported.counts.auditsTotal} auditoria(s)).`
                  );
                  setBackupError(null);
                }}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Exportar Backup JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Importar Backup JSON...</span>
              </button>
            </div>

            {backupPreview && parsedBackup && (
              <div className="p-3.5 rounded-xl bg-slate-900 border border-amber-500/40 space-y-2.5">
                <div className="font-bold text-amber-300">
                  Prévia antes de confirmar a mesclagem idempotente:
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block">Leads no arquivo</span>
                    <strong className="text-white">{backupPreview.incomingLeadsCount}</strong>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block">Novos a adicionar</span>
                    <strong className="text-emerald-300">{backupPreview.newLeadsCount}</strong>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block">Existentes a mesclar</span>
                    <strong className="text-sky-300">{backupPreview.mergedLeadsCount}</strong>
                  </div>
                  <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                    <span className="text-slate-400 block">Mais novos mantidos</span>
                    <strong className="text-amber-300">{backupPreview.remoteOrCurrentNewerKeptCount}</strong>
                  </div>
                </div>
                <div className="text-[11px] text-slate-400">
                  Rodadas novas: <strong>{backupPreview.newRoundsCount}</strong> • Bloqueios DNC novos:{' '}
                  <strong>{backupPreview.newDncCount}</strong> • Custos novos: <strong>{backupPreview.newCostsCount}</strong>.
                  A base atual não será apagada.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isImportingBackup}
                    onClick={handleConfirmMerge}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isImportingBackup ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>Confirmar Mesclagem Segura</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setParsedBackup(null);
                      setBackupPreview(null);
                    }}
                    className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {backupError && (
              <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{backupError}</span>
              </div>
            )}

            {backupSuccess && (
              <div className="p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{backupSuccess}</span>
              </div>
            )}
          </div>

          {/* 4. Conflict Policy */}
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
            <div className="font-bold text-slate-300">Política de Resolução de Conflitos (Multi-Dispositivo):</div>
            <div>1. Documentos granulares por entidade (`leads`, `rounds`, `placeIndex`, `doNotContact`, `costs`) e escritas incrementais (`updateDoc`).</div>
            <div>2. Subcoleções `events` e `audits` são append-only com IDs determinísticos, preservando todo histórico entre dispositivos.</div>
            <div>3. O bloqueio &quot;Não Contatar&quot; possui prioridade monotônica: nunca é rebaixado por um snapshot antigo.</div>
            <div>4. Em conflito de edição no mesmo lead, prevalece o registro com timestamp mais recente (`clientUpdatedAt`), mantendo união de rodadas.</div>
          </div>
        </div>
      </div>
    </div>
  );
};
