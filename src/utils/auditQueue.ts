import {
  AuditStatus,
  Lead,
  PageSpeedAudit,
  QualificationCriterion,
} from '../types';
import {
  computeTransparentFitScore,
  createDefaultQualification,
  normalizePipelineStage,
} from './qualification';

export const DEFAULT_AUDIT_CACHE_DAYS = 7;

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'mc_cid',
  'mc_eid',
]);

/**
 * Normalizes a URL for PageSpeed caching/deduplication while strictly preserving
 * functional paths and functional query parameters.
 */
export function normalizeAuditUrl(rawUrl?: string | null): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    parsed.hostname = parsed.hostname.toLowerCase();
    parsed.hash = '';

    // Strip only non-functional marketing tracking params; preserve all functional params
    const keptParams = new URLSearchParams();
    parsed.searchParams.forEach((value, key) => {
      if (!TRACKING_PARAMS.has(key.toLowerCase())) {
        keptParams.append(key, value);
      }
    });
    const searchStr = keptParams.toString();
    const cleanPath = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
    const portPart = parsed.port ? `:${parsed.port}` : '';
    return `${parsed.protocol}//${parsed.hostname}${portPart}${cleanPath}${searchStr ? `?${searchStr}` : ''}`;
  } catch {
    return trimmed;
  }
}

export function isAuditFailureStatus(status?: AuditStatus): boolean {
  return (
    status === 'error' ||
    status === 'timeout' ||
    status === 'blocked_403' ||
    status === 'rate_limited_429' ||
    status === 'server_5xx'
  );
}

export function mapErrorCodeToAuditStatus(errorCode?: string | null, httpStatus?: number): AuditStatus {
  if (errorCode === 'timeout' || httpStatus === 504) return 'timeout';
  if (errorCode === 'blocked_403' || httpStatus === 403) return 'blocked_403';
  if (errorCode === 'rate_limited_429' || httpStatus === 429) return 'rate_limited_429';
  if (errorCode === 'server_5xx' || (typeof httpStatus === 'number' && httpStatus >= 500)) return 'server_5xx';
  return 'error';
}

export function getAuditStatusLabel(status?: AuditStatus): string {
  switch (status) {
    case 'completed':
      return 'Concluída';
    case 'scanning':
      return 'Em execução';
    case 'pending':
      return 'Pendente';
    case 'no_website':
      return 'Sem site informado';
    case 'timeout':
      return 'Timeout';
    case 'blocked_403':
      return 'Bloqueado (403)';
    case 'rate_limited_429':
      return 'Quota / 429';
    case 'server_5xx':
      return 'Erro servidor (5xx)';
    case 'error':
      return 'Falha';
    default:
      return 'Pendente';
  }
}

export function getAllLeadAudits(lead: Lead): PageSpeedAudit[] {
  const list: PageSpeedAudit[] = [];
  if (Array.isArray(lead.auditHistory)) {
    list.push(...lead.auditHistory);
  }
  if (lead.auditResult) {
    const exists = list.some(
      (a) => a.analyzedAt === lead.auditResult!.analyzedAt && a.strategy === lead.auditResult!.strategy && a.url === lead.auditResult!.url
    );
    if (!exists) list.push(lead.auditResult);
  }
  return list.sort((a, b) => new Date(b.analyzedAt).getTime() - new Date(a.analyzedAt).getTime());
}

/**
 * Looks up a recent valid PageSpeed measurement for the EXACT normalized URL + strategy
 * within `cacheTtlDays` (default 7 days).
 */
export function findCachedAudit(
  rawUrl: string,
  strategy: 'mobile' | 'desktop',
  allLeads: Lead[],
  cacheTtlDays: number = DEFAULT_AUDIT_CACHE_DAYS,
  nowMs: number = Date.now()
): { audit: PageSpeedAudit; sourceLeadTitle: string } | null {
  const targetNorm = normalizeAuditUrl(rawUrl);
  if (!targetNorm) return null;

  const maxAgeMs = Math.max(0, cacheTtlDays) * 24 * 60 * 60 * 1000;
  let newestMatch: { audit: PageSpeedAudit; sourceLeadTitle: string; ts: number } | null = null;

  for (const lead of allLeads) {
    const audits = getAllLeadAudits(lead);
    for (const audit of audits) {
      if (audit.strategy !== strategy) continue;
      if (audit.scores?.performance === null || audit.scores?.performance === undefined) continue;
      const candidateNorm = normalizeAuditUrl(audit.normalizedUrl || audit.url);
      if (candidateNorm !== targetNorm) continue;

      const ts = Date.parse(audit.analyzedAt);
      if (!Number.isFinite(ts)) continue;
      if (nowMs - ts > maxAgeMs) continue;

      if (!newestMatch || ts > newestMatch.ts) {
        newestMatch = { audit, sourceLeadTitle: lead.title, ts };
      }
    }
  }

  return newestMatch ? { audit: newestMatch.audit, sourceLeadTitle: newestMatch.sourceLeadTitle } : null;
}

export interface BatchAuditTask {
  taskKey: string;
  normalizedUrl: string;
  rawUrl: string;
  strategy: 'mobile' | 'desktop';
  leadIds: string[];
  leadTitles: string[];
  cachedMatch: { audit: PageSpeedAudit; sourceLeadTitle: string } | null;
  needsApiCall: boolean;
}

export interface BatchAuditPlan {
  totalLeadsInScope: number;
  noWebsiteLeads: Lead[];
  auditableLeads: Lead[];
  strategies: Array<'mobile' | 'desktop'>;
  cacheTtlDays: number;
  useCache: boolean;
  tasks: BatchAuditTask[];
  uniqueUrlStrategiesCount: number;
  cachedReuseCount: number;
  plannedApiCallsCount: number;
}

export function buildBatchAuditPlan(params: {
  targetLeads: Lead[];
  allLeads: Lead[];
  strategies?: Array<'mobile' | 'desktop'>;
  useCache?: boolean;
  cacheTtlDays?: number;
}): BatchAuditPlan {
  const {
    targetLeads,
    allLeads,
    strategies = ['mobile'],
    useCache = true,
    cacheTtlDays = DEFAULT_AUDIT_CACHE_DAYS,
  } = params;

  const activeStrategies: Array<'mobile' | 'desktop'> =
    strategies.length > 0 ? strategies : ['mobile'];

  const noWebsiteLeads = targetLeads.filter((l) => !l.website || !l.hasWebsite);
  const auditableLeads = targetLeads.filter((l) => Boolean(l.website && l.hasWebsite));

  const taskMap = new Map<string, BatchAuditTask>();

  for (const lead of auditableLeads) {
    const normUrl = normalizeAuditUrl(lead.website);
    if (!normUrl) continue;

    for (const strategy of activeStrategies) {
      const taskKey = `${normUrl}::${strategy}`;
      const existing = taskMap.get(taskKey);
      if (existing) {
        if (!existing.leadIds.includes(lead.id)) {
          existing.leadIds.push(lead.id);
          existing.leadTitles.push(lead.title);
        }
      } else {
        const cachedMatch = useCache
          ? findCachedAudit(normUrl, strategy, allLeads, cacheTtlDays)
          : null;
        taskMap.set(taskKey, {
          taskKey,
          normalizedUrl: normUrl,
          rawUrl: lead.website!,
          strategy,
          leadIds: [lead.id],
          leadTitles: [lead.title],
          cachedMatch,
          needsApiCall: !cachedMatch,
        });
      }
    }
  }

  const tasks = Array.from(taskMap.values());
  const cachedReuseCount = tasks.filter((t) => !t.needsApiCall).length;
  const plannedApiCallsCount = tasks.filter((t) => t.needsApiCall).length;

  return {
    totalLeadsInScope: targetLeads.length,
    noWebsiteLeads,
    auditableLeads,
    strategies: activeStrategies,
    cacheTtlDays,
    useCache,
    tasks,
    uniqueUrlStrategiesCount: tasks.length,
    cachedReuseCount,
    plannedApiCallsCount,
  };
}

export type PerformanceBand =
  | 'ruim'
  | 'precisa_melhorar'
  | 'boa'
  | 'nao_medido'
  | 'sem_site'
  | 'falha';

export function classifyPerformanceBand(
  lead: Lead
): {
  band: PerformanceBand;
  label: string;
  score: number | null;
  strategy: 'mobile' | 'desktop' | null;
} {
  if (!lead.hasWebsite || !lead.website) {
    return { band: 'sem_site', label: 'Website não informado na fonte', score: null, strategy: null };
  }
  if (isAuditFailureStatus(lead.auditStatus) && !lead.auditResult) {
    return {
      band: 'falha',
      label: `Falha (${getAuditStatusLabel(lead.auditStatus)})`,
      score: null,
      strategy: null,
    };
  }
  const perf = lead.auditResult?.scores?.performance;
  if (lead.auditStatus === 'completed' && typeof perf === 'number') {
    if (perf < 50) {
      return { band: 'ruim', label: 'Ruim (<50)', score: perf, strategy: lead.auditResult?.strategy || 'mobile' };
    }
    if (perf <= 89) {
      return {
        band: 'precisa_melhorar',
        label: 'Precisa melhorar (50–89)',
        score: perf,
        strategy: lead.auditResult?.strategy || 'mobile',
      };
    }
    return { band: 'boa', label: 'Boa (90–100)', score: perf, strategy: lead.auditResult?.strategy || 'mobile' };
  }
  return { band: 'nao_medido', label: 'Ainda não medido', score: null, strategy: null };
}

export interface OpportunityAssessment {
  lead: Lead;
  perfBand: ReturnType<typeof classifyPerformanceBand>;
  commercialScore: number | null;
  knownCriteriaCount: number;
  hasContact: boolean;
  problemConfirmed: boolean;
  concreteReason: string;
  suggestedService: string;
  urlTested: string | null;
  measuredAt: string | null;
  device: 'mobile' | 'desktop' | null;
  priorityRankScore: number;
  rankExplanation: string[];
  eligibleForTop10: boolean;
  exclusionReason?: string;
}

const ALREADY_CONTACTED_OR_CLOSED = new Set([
  'contato_realizado',
  'respondeu',
  'demonstracao_solicitada',
  'proposta_enviada',
  'ganhou',
  'perdeu',
]);

export function suggestServiceTruthfully(lead: Lead): string {
  const q = lead.qualification;
  if (q?.recommendedService && q.recommendedService !== 'indefinido') {
    switch (q.recommendedService) {
      case 'landing_page':
        return 'Landing Page + Otimização';
      case 'website_completo':
        return 'Website Completo';
      case 'chatbot_techflow':
        return 'Chatbot / Captação TechFlow';
      case 'pacote_recorrente':
        return 'Website + Manutenção Recorrente';
    }
  }
  if (!lead.hasWebsite || !lead.website) {
    return 'Verificar ausência de site antes de ofertar criação';
  }
  if (lead.auditStatus === 'completed' && lead.auditResult) {
    const perf = lead.auditResult.scores?.performance;
    if (typeof perf === 'number' && perf < 50) {
      return 'Reconstrução / Landing Page de Alta Performance + Recorrência';
    }
    if (typeof perf === 'number' && perf < 90) {
      return 'Otimização Técnica / Nova Landing Page + Suporte Recorrente';
    }
    return 'Manutenção Recorrente / Captação (site já pontua bem em lab)';
  }
  return 'A definir após medição PageSpeed ou revisão manual';
}

export function buildOpportunityAssessments(
  scopeLeads: Lead[],
  criteria: QualificationCriterion[]
): {
  websiteOpportunities: OpportunityAssessment[];
  missingWebsiteLeads: Lead[];
  top10Opportunities: OpportunityAssessment[];
} {
  const missingWebsiteLeads = scopeLeads.filter(
    (l) => (!l.hasWebsite || !l.website) && normalizePipelineStage(l.proposalStatus) !== 'nao_contatar'
  );

  const websiteCandidates = scopeLeads.filter((l) => Boolean(l.hasWebsite && l.website));

  const assessments: OpportunityAssessment[] = websiteCandidates.map((lead) => {
    const stage = normalizePipelineStage(lead.proposalStatus);
    const perfBand = classifyPerformanceBand(lead);
    const commercial = computeTransparentFitScore(lead, criteria);
    const q = lead.qualification || createDefaultQualification(lead);
    const hasContact = Boolean(lead.phone?.trim() || lead.email?.trim() || q.commercialContactAvailable?.trim());
    const hasValidAudit = lead.auditStatus === 'completed' && Boolean(lead.auditResult) && typeof perfBand.score === 'number';
    const problemConfirmed = Boolean(
      q.problemConfirmedManually ||
        (hasValidAudit && typeof perfBand.score === 'number' && perfBand.score < 90) ||
        (q.observedProblem.trim() && q.evidence.trim())
    );

    let exclusionReason: string | undefined;
    if (stage === 'nao_contatar') {
      exclusionReason = 'Bloqueado em "Não Contatar".';
    } else if (ALREADY_CONTACTED_OR_CLOSED.has(stage)) {
      exclusionReason = `Já abordado / em andamento (${stage}).`;
    } else if (isAuditFailureStatus(lead.auditStatus)) {
      exclusionReason = `Falha na auditoria (${getAuditStatusLabel(lead.auditStatus)}) — não entra como oportunidade confirmada.`;
    } else if (!hasValidAudit) {
      exclusionReason = 'Auditoria PageSpeed ainda não executada.';
    }

    const audit = lead.auditResult;
    const topDiag = audit?.diagnostics?.[0];
    const lcpVal = audit?.coreWebVitals?.lcp?.value;
    const tbtVal = audit?.coreWebVitals?.tbt?.value;

    const concreteReason = hasValidAudit && audit
      ? `PageSpeed (${audit.strategy}): ${perfBand.score}/100 (${perfBand.label})${
          lcpVal && lcpVal !== 'N/A' ? ` • LCP ${lcpVal}` : ''
        }${tbtVal && tbtVal !== 'N/A' ? ` • TBT ${tbtVal}` : ''}${
          topDiag ? ` • Diagnóstico: ${topDiag.title}` : ''
        }`
      : isAuditFailureStatus(lead.auditStatus)
      ? `Auditoria falhou (${getAuditStatusLabel(lead.auditStatus)}): ${lead.auditError || 'sem métrica retornada'}`
      : q.observedProblem.trim() || 'Aguardando auditoria PageSpeed ou revisão manual.';

    // Transparent ranking points strictly based on verified technical signals + contact + qualification (never reviewCount/revenue)
    const rankExplanation: string[] = [];
    let rankPoints = 0;

    if (hasValidAudit && typeof perfBand.score === 'number') {
      const perfDeficit = Math.max(0, 100 - perfBand.score);
      rankPoints += perfDeficit; // worst PageSpeed performance adds up to 100 pts
      rankExplanation.push(`Déficit técnico PageSpeed: +${perfDeficit} pts (${perfBand.score}/100)`);

      const lcpMs = audit?.coreWebVitals?.lcp?.numericValue || 0;
      if (lcpMs > 4000) {
        rankPoints += 15;
        rankExplanation.push('LCP > 4.0s (Lab): +15 pts');
      } else if (lcpMs > 2500) {
        rankPoints += 8;
        rankExplanation.push('LCP > 2.5s (Lab): +8 pts');
      }

      const tbtMs = audit?.coreWebVitals?.tbt?.numericValue || 0;
      if (tbtMs > 600) {
        rankPoints += 10;
        rankExplanation.push('TBT > 600ms (Lab): +10 pts');
      }
    }

    if (hasContact) {
      rankPoints += 15;
      rankExplanation.push('Contato disponível (telefone/email): +15 pts');
    }

    if (q.techflowFit === 'adequado') {
      rankPoints += 20;
      rankExplanation.push('Adequação confirmada ao TechFlow: +20 pts');
    } else if (q.techflowFit === 'parcial') {
      rankPoints += 10;
      rankExplanation.push('Adequação parcial ao TechFlow: +10 pts');
    }

    if (q.problemConfirmedManually) {
      rankPoints += 15;
      rankExplanation.push('Problema confirmado manualmente: +15 pts');
    }

    const eligibleForTop10 = !exclusionReason && hasValidAudit && (perfBand.score ?? 100) < 90;
    if (!exclusionReason && hasValidAudit && (perfBand.score ?? 100) >= 90 && !q.problemConfirmedManually) {
      exclusionReason = 'Performance >= 90/100 (boa) e sem outro problema confirmado manualmente.';
    }

    return {
      lead,
      perfBand,
      commercialScore: commercial.score,
      knownCriteriaCount: commercial.knownCriteriaCount,
      hasContact,
      problemConfirmed,
      concreteReason,
      suggestedService: suggestServiceTruthfully(lead),
      urlTested: audit?.url || null,
      measuredAt: audit?.analyzedAt || null,
      device: audit?.strategy || null,
      priorityRankScore: rankPoints,
      rankExplanation,
      eligibleForTop10,
      exclusionReason,
    };
  });

  const top10Opportunities = assessments
    .filter((a) => a.eligibleForTop10)
    .sort((a, b) => b.priorityRankScore - a.priorityRankScore)
    .slice(0, 10);

  return {
    websiteOpportunities: assessments,
    missingWebsiteLeads,
    top10Opportunities,
  };
}
