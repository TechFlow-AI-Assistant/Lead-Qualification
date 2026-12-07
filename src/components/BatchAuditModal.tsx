import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Zap,
  Smartphone,
  Monitor,
  Play,
  Square as StopIcon,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Download,
  Database,
} from 'lucide-react';
import { AuditStatus, Lead, PageSpeedAudit } from '../types';
import { getAuthHeaders } from '../firebase';
import type { ExportedFileResult } from '../lib/csvExport';
import {
  BatchAuditTask,
  DEFAULT_AUDIT_CACHE_DAYS,
  buildBatchAuditPlan,
  getAuditStatusLabel,
  mapErrorCodeToAuditStatus,
} from '../utils/auditQueue';

interface TaskExecutionState {
  taskKey: string;
  status: 'pending' | 'running' | 'cached' | 'completed' | 'cancelled' | 'failed';
  auditStatus?: AuditStatus;
  error?: string;
  performanceScore?: number | null;
}

interface BatchAuditModalProps {
  isOpen: boolean;
  scopeLabel: string;
  targetLeads: Lead[];
  allLeads: Lead[];
  onClose: () => void;
  onApplyAuditResult: (
    leadIds: string[],
    audit: PageSpeedAudit,
    reusedFromCache: boolean
  ) => void;
  onApplyAuditFailure: (
    leadIds: string[],
    auditStatus: AuditStatus,
    errorMessage: string,
    errorCode?: string
  ) => void;
  onExportScopeCSV: () => ExportedFileResult | null;
}

export const BatchAuditModal: React.FC<BatchAuditModalProps> = ({
  isOpen,
  scopeLabel,
  targetLeads,
  allLeads,
  onClose,
  onApplyAuditResult,
  onApplyAuditFailure,
  onExportScopeCSV,
}) => {
  const [includeMobile, setIncludeMobile] = useState<boolean>(true);
  const [includeDesktop, setIncludeDesktop] = useState<boolean>(false);
  const [useCache, setUseCache] = useState<boolean>(true);
  const [cacheTtlDays, setCacheTtlDays] = useState<number>(DEFAULT_AUDIT_CACHE_DAYS);
  const [concurrency, setConcurrency] = useState<number>(2);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasStarted, setHasStarted] = useState<boolean>(false);
  const [taskStates, setTaskStates] = useState<Record<string, TaskExecutionState>>({});
  const [csvFeedback, setCsvFeedback] = useState<ExportedFileResult | null>(null);
  const [copiedCsv, setCopiedCsv] = useState<boolean>(false);
  const cancelRequestedRef = useRef<boolean>(false);
  const abortControllersRef = useRef<Set<AbortController>>(new Set());

  const strategies: Array<'mobile' | 'desktop'> = useMemo(() => {
    const arr: Array<'mobile' | 'desktop'> = [];
    if (includeMobile) arr.push('mobile');
    if (includeDesktop) arr.push('desktop');
    return arr.length > 0 ? arr : ['mobile'];
  }, [includeMobile, includeDesktop]);

  const plan = useMemo(
    () =>
      buildBatchAuditPlan({
        targetLeads,
        allLeads,
        strategies,
        useCache,
        cacheTtlDays,
      }),
    [targetLeads, allLeads, strategies, useCache, cacheTtlDays]
  );

  // Reset modal queue view whenever opened fresh (while not running)
  useEffect(() => {
    if (isOpen && !isRunning) {
      setHasStarted(false);
      setTaskStates({});
      setCsvFeedback(null);
      setCopiedCsv(false);
      cancelRequestedRef.current = false;
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const updateTaskState = (taskKey: string, patch: Partial<TaskExecutionState>) => {
    setTaskStates((prev) => ({
      ...prev,
      [taskKey]: {
        ...(prev[taskKey] || { taskKey, status: 'pending' }),
        ...patch,
      },
    }));
  };

  const runTasks = async (tasksToRun: BatchAuditTask[]) => {
    if (tasksToRun.length === 0) return;
    setIsRunning(true);
    setHasStarted(true);
    cancelRequestedRef.current = false;

    const initialMap: Record<string, TaskExecutionState> = { ...taskStates };
    for (const t of tasksToRun) {
      initialMap[t.taskKey] = {
        taskKey: t.taskKey,
        status: t.cachedMatch && !t.needsApiCall ? 'cached' : 'pending',
      };
    }
    setTaskStates(initialMap);

    // 1. Immediately apply cached tasks without making API calls
    const apiTasks: BatchAuditTask[] = [];
    for (const task of tasksToRun) {
      if (task.cachedMatch && !task.needsApiCall) {
        const reusedAudit: PageSpeedAudit = {
          ...task.cachedMatch.audit,
          reusedFromCache: true,
        };
        onApplyAuditResult(task.leadIds, reusedAudit, true);
        updateTaskState(task.taskKey, {
          status: 'cached',
          auditStatus: 'completed',
          performanceScore: reusedAudit.scores.performance,
        });
      } else {
        apiTasks.push(task);
      }
    }

    // 2. Execute API queue with low concurrency (default 2)
    let cursor = 0;

    async function worker() {
      while (true) {
        if (cancelRequestedRef.current) break;
        const idx = cursor++;
        if (idx >= apiTasks.length) break;
        const task = apiTasks[idx];

        updateTaskState(task.taskKey, { status: 'running', error: undefined });
        const controller = new AbortController();
        abortControllersRef.current.add(controller);

        try {
          const authHeaders = await getAuthHeaders();
          const response = await fetch('/api/pagespeed/audit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...authHeaders,
            },
            body: JSON.stringify({
              url: task.normalizedUrl,
              strategy: task.strategy,
              businessName: task.leadTitles[0] || '',
            }),
            signal: controller.signal,
          });

          const rawText = await response.text();
          let data: any = null;
          try {
            data = rawText ? JSON.parse(rawText) : null;
          } catch {
            data = null;
          }

          if (!response.ok || !data?.success) {
            const errStatus = mapErrorCodeToAuditStatus(data?.errorCode, response.status);
            const errMsg = data?.error || `Falha na medição PageSpeed (HTTP ${response.status})`;
            onApplyAuditFailure(task.leadIds, errStatus, errMsg, data?.errorCode);
            updateTaskState(task.taskKey, {
              status: 'failed',
              auditStatus: errStatus,
              error: errMsg,
            });
            // Brief cooldown on 429/5xx to protect quota
            if (response.status === 429 || response.status >= 500) {
              await new Promise((r) => setTimeout(r, 2000));
            }
            continue;
          }

          const auditResult: PageSpeedAudit = {
            ...(data.audit || data),
            reusedFromCache: false,
          };
          onApplyAuditResult(task.leadIds, auditResult, false);
          updateTaskState(task.taskKey, {
            status: 'completed',
            auditStatus: 'completed',
            performanceScore: auditResult.scores?.performance ?? null,
          });
        } catch (err: any) {
          if (cancelRequestedRef.current || err?.name === 'AbortError') {
            updateTaskState(task.taskKey, {
              status: 'cancelled',
              error: 'Cancelado pelo operador antes da conclusão.',
            });
          } else {
            const msg = err?.message || 'Erro de conexão com PageSpeed';
            const errStatus = msg.toLowerCase().includes('timeout') ? 'timeout' : 'error';
            onApplyAuditFailure(task.leadIds, errStatus, msg, errStatus);
            updateTaskState(task.taskKey, {
              status: 'failed',
              auditStatus: errStatus,
              error: msg,
            });
          }
        } finally {
          abortControllersRef.current.delete(controller);
        }
      }
    }

    const workerCount = Math.min(concurrency, Math.max(1, apiTasks.length));
    if (apiTasks.length > 0) {
      await Promise.all(Array.from({ length: workerCount }, () => worker()));
    }

    // Mark remaining unstarted pending tasks as cancelled if user cancelled
    if (cancelRequestedRef.current) {
      setTaskStates((prev) => {
        const next = { ...prev };
        for (const t of apiTasks) {
          if (next[t.taskKey]?.status === 'pending') {
            next[t.taskKey] = {
              taskKey: t.taskKey,
              status: 'cancelled',
              error: 'Pendente cancelado pelo operador.',
            };
          }
        }
        return next;
      });
    }

    setIsRunning(false);
  };

  const handleCancelPending = () => {
    cancelRequestedRef.current = true;
    abortControllersRef.current.forEach((ctrl) => {
      try {
        ctrl.abort();
      } catch {
        // ignore
      }
    });
  };

  const stateList = Object.values(taskStates) as TaskExecutionState[];

  const handleRetryFailed = () => {
    const failedKeys = new Set(
      stateList
        .filter((s) => s.status === 'failed' || s.status === 'cancelled')
        .map((s) => s.taskKey)
    );
    const retryTasks = plan.tasks
      .filter((t) => failedKeys.has(t.taskKey))
      .map((t) => ({ ...t, needsApiCall: true, cachedMatch: null }));
    runTasks(retryTasks);
  };

  const completedCount = stateList.filter((s) => s.status === 'completed').length;
  const cachedDoneCount = stateList.filter((s) => s.status === 'cached').length;
  const failedCount = stateList.filter((s) => s.status === 'failed').length;
  const cancelledCount = stateList.filter((s) => s.status === 'cancelled').length;
  const finishedTotal = completedCount + cachedDoneCount + failedCount + cancelledCount;
  const totalTasksCount = plan.tasks.length;
  const progressPct = totalTasksCount > 0 ? Math.round((finishedTotal / totalTasksCount) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Auditoria PageSpeed em Lote — {scopeLabel}
              </h3>
              <p className="text-xs text-slate-400">
                Prévia operacional com fila de baixa concorrência, cache por URL + dispositivo e recuperação de falhas.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
          {/* Configuration & Preview */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
                  Estratégia / Dispositivo:
                </span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isRunning}
                      checked={includeMobile}
                      onChange={(e) => setIncludeMobile(e.target.checked)}
                    />
                    <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="font-semibold text-white">Mobile (Padrão)</span>
                  </label>
                  <label className="flex items-center gap-1.5 bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isRunning}
                      checked={includeDesktop}
                      onChange={(e) => setIncludeDesktop(e.target.checked)}
                    />
                    <Monitor className="w-3.5 h-3.5 text-sky-400" />
                    <span className="font-semibold text-white">Desktop</span>
                  </label>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
                  Reuso de Medição Recente:
                </span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      disabled={isRunning}
                      checked={useCache}
                      onChange={(e) => setUseCache(e.target.checked)}
                    />
                    <span className="text-white">Reusar até</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    disabled={isRunning || !useCache}
                    value={cacheTtlDays}
                    onChange={(e) => setCacheTtlDays(Math.max(1, Number(e.target.value) || 7))}
                    className="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-white font-mono text-center"
                  />
                  <span className="text-slate-400">dias</span>
                </div>
              </div>

              <div>
                <span className="text-[11px] font-bold text-slate-300 block mb-1.5">
                  Concorrência da Fila:
                </span>
                <select
                  disabled={isRunning}
                  value={concurrency}
                  onChange={(e) => setConcurrency(Number(e.target.value) || 2)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-white font-mono"
                >
                  <option value={1}>1 chamada por vez</option>
                  <option value={2}>2 chamadas paralelas (Padrão)</option>
                  <option value={3}>3 chamadas paralelas (Máx)</option>
                </select>
              </div>
            </div>

            {/* Preview Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-800">
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Empresas no Escopo</span>
                <strong className="text-sm font-mono text-white">{plan.totalLeadsInScope}</strong>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Sem Site (Pulados)</span>
                <strong className="text-sm font-mono text-amber-300">{plan.noWebsiteLeads.length}</strong>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">URLs + Dispositivo Únicos</span>
                <strong className="text-sm font-mono text-indigo-300">{plan.uniqueUrlStrategiesCount}</strong>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Reuso Cache ({cacheTtlDays}d)</span>
                <strong className="text-sm font-mono text-emerald-300">{plan.cachedReuseCount}</strong>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-emerald-500/30">
                <span className="text-[10px] text-emerald-400 block">Chamadas PageSpeed API</span>
                <strong className="text-sm font-mono text-emerald-300">{plan.plannedApiCallsCount}</strong>
              </div>
            </div>
          </div>

          {/* Progress Bar when started */}
          {hasStarted && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">
                  Progresso: {finishedTotal}/{totalTasksCount} ({progressPct}%)
                </span>
                <div className="flex items-center gap-3 text-[11px] font-mono">
                  <span className="text-emerald-400">{completedCount} API OK</span>
                  <span className="text-sky-400">{cachedDoneCount} cache</span>
                  {failedCount > 0 && <span className="text-rose-400">{failedCount} falha(s)</span>}
                  {cancelledCount > 0 && <span className="text-amber-300">{cancelledCount} cancelada(s)</span>}
                </div>
              </div>
              <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Task Queue List */}
          <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
            {plan.tasks.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-slate-950 border border-slate-800 text-slate-400">
                Nenhuma empresa com website informado neste escopo para auditar.
              </div>
            ) : (
              plan.tasks.map((task) => {
                const exec = taskStates[task.taskKey];
                return (
                  <div
                    key={task.taskKey}
                    className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-white truncate max-w-[340px]">{task.normalizedUrl}</span>
                        <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                          {task.strategy}
                        </span>
                        {task.leadIds.length > 1 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                            {task.leadIds.length} empresas compartilham URL
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">
                        {task.leadTitles.join(' • ')}
                      </div>
                      {exec?.error && (
                        <div className="text-[10px] text-rose-300 mt-0.5">{exec.error}</div>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      {!exec && task.cachedMatch && !task.needsApiCall && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px] font-semibold">
                          <Database className="w-3 h-3" />
                          Cache recente ({task.cachedMatch.audit.scores?.performance ?? 'N/A'}/100)
                        </span>
                      )}
                      {!exec && task.needsApiCall && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px]">
                          <Clock className="w-3 h-3" />
                          Aguardando início
                        </span>
                      )}
                      {exec?.status === 'pending' && (
                        <span className="text-[10px] text-slate-400">Na fila...</span>
                      )}
                      {exec?.status === 'running' && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 font-bold">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Medindo...
                        </span>
                      )}
                      {(exec?.status === 'completed' || exec?.status === 'cached') && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          {exec.status === 'cached' ? 'Cache' : 'OK'}:{' '}
                          {typeof exec.performanceScore === 'number' ? `${exec.performanceScore}/100` : 'N/A'}
                        </span>
                      )}
                      {exec?.status === 'failed' && (
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                          <AlertTriangle className="w-3 h-3" />
                          {getAuditStatusLabel(exec.auditStatus)}
                        </span>
                      )}
                      {exec?.status === 'cancelled' && (
                        <span className="text-[10px] text-amber-300 font-semibold">Cancelado</span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer Controls */}
        {csvFeedback && (
          <div className="px-4 py-2.5 bg-emerald-950/60 border-t border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
            <span>
              CSV gerado: <strong>{csvFeedback.filename}</strong> ({csvFeedback.rowCount} lead(s)).
            </span>
            <div className="flex items-center gap-2">
              <a
                href={csvFeedback.blobUrl}
                download={csvFeedback.filename}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Baixar arquivo CSV
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(csvFeedback.content);
                  setCopiedCsv(true);
                  setTimeout(() => setCopiedCsv(false), 2500);
                }}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                {copiedCsv ? 'CSV copiado!' : 'Copiar CSV'}
              </button>
            </div>
          </div>
        )}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-[11px] text-slate-400">
            Falhas nunca viram nota 0. Medições anteriores permanecem salvas no histórico.
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {!isRunning && targetLeads.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  const res = onExportScopeCSV();
                  if (res) {
                    setCopiedCsv(false);
                    setCsvFeedback(res);
                  }
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{hasStarted ? 'Baixar CSV Pós-Auditoria' : `Baixar CSV (${targetLeads.length})`}</span>
              </button>
            )}

            {hasStarted && !isRunning && (failedCount > 0 || cancelledCount > 0) && (
              <button
                type="button"
                onClick={handleRetryFailed}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reprocessar Falhas ({failedCount + cancelledCount})</span>
              </button>
            )}

            {isRunning ? (
              <button
                type="button"
                onClick={handleCancelPending}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                <StopIcon className="w-3.5 h-3.5" />
                <span>Cancelar Pendentes</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={plan.tasks.length === 0}
                onClick={() => runTasks(plan.tasks)}
                className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold shadow cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>
                  {hasStarted
                    ? 'Executar Novamente'
                    : `Iniciar Auditoria PageSpeed (${plan.plannedApiCallsCount} chamada${
                        plan.plannedApiCallsCount === 1 ? '' : 's'
                      })`}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
