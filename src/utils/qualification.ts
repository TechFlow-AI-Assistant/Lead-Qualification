import {
  AnyLeadStatus,
  CurrencyCode,
  Lead,
  LeadFinancials,
  LeadQualification,
  PipelineStage,
  QualificationCriterion,
} from '../types';

export const PIPELINE_STAGES: Array<{
  id: PipelineStage;
  label: string;
  shortLabel: string;
  colorClass: string;
  badgeClass: string;
  description: string;
}> = [
  {
    id: 'encontrado',
    label: 'Encontrado',
    shortLabel: 'Encontrado',
    colorClass: 'border-slate-300 bg-slate-50',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    description: 'Empresa extraída da fonte, aguardando conferência e qualificação.',
  },
  {
    id: 'qualificado',
    label: 'Qualificado',
    shortLabel: 'Qualificado',
    colorClass: 'border-indigo-300 bg-indigo-50/60',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    description: 'Adequação ao TechFlow avaliada com problema e evidência registrados.',
  },
  {
    id: 'contato_realizado',
    label: 'Contato Realizado',
    shortLabel: 'Contato',
    colorClass: 'border-blue-300 bg-blue-50/60',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
    description: 'Envio ou ligação efetivamente confirmado pelo operador ou API.',
  },
  {
    id: 'respondeu',
    label: 'Respondeu',
    shortLabel: 'Respondeu',
    colorClass: 'border-cyan-300 bg-cyan-50/60',
    badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-300',
    description: 'Prospect retornou contato ou abriu conversa comercial.',
  },
  {
    id: 'demonstracao_solicitada',
    label: 'Demonstração Solicitada',
    shortLabel: 'Demo',
    colorClass: 'border-purple-300 bg-purple-50/60',
    badgeClass: 'bg-purple-100 text-purple-800 border-purple-300',
    description: 'Solicitou prévia, conceito visual ou demonstração publicada.',
  },
  {
    id: 'proposta_enviada',
    label: 'Proposta Enviada',
    shortLabel: 'Proposta',
    colorClass: 'border-amber-300 bg-amber-50/60',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Escopo e valores (implantação + mensalidade) apresentados.',
  },
  {
    id: 'ganhou',
    label: 'Ganhou',
    shortLabel: 'Ganhou',
    colorClass: 'border-emerald-300 bg-emerald-50/60',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'Contrato fechado com receita recebida registrada.',
  },
  {
    id: 'perdeu',
    label: 'Perdeu',
    shortLabel: 'Perdeu',
    colorClass: 'border-rose-300 bg-rose-50/60',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
    description: 'Oportunidade encerrada sem fechamento (registrar motivo).',
  },
  {
    id: 'nao_contatar',
    label: 'Não Contatar',
    shortLabel: 'Não Contatar',
    colorClass: 'border-gray-400 bg-gray-100/80',
    badgeClass: 'bg-gray-200 text-gray-800 border-gray-400',
    description: 'Bloqueado para abordagens futuras e preservado nas novas buscas.',
  },
];

export function normalizePipelineStage(status?: AnyLeadStatus): PipelineStage {
  switch (status) {
    case 'encontrado':
    case 'qualificado':
    case 'contato_realizado':
    case 'respondeu':
    case 'demonstracao_solicitada':
    case 'proposta_enviada':
    case 'ganhou':
    case 'perdeu':
    case 'nao_contatar':
      return status;
    case 'not_contacted':
      return 'encontrado';
    case 'analyzed':
      return 'qualificado';
    case 'pitch_ready':
      return 'proposta_enviada';
    case 'contacted':
      return 'contato_realizado';
    case 'closed':
      return 'ganhou';
    default:
      return 'encontrado';
  }
}

export function getStageMeta(status?: AnyLeadStatus) {
  const stage = normalizePipelineStage(status);
  return PIPELINE_STAGES.find((s) => s.id === stage) || PIPELINE_STAGES[0];
}

export const DEFAULT_QUALIFICATION_CRITERIA: QualificationCriterion[] = [
  {
    id: 'techflow_fit',
    label: 'Adequação confirmada ao público do TechFlow (websites/recorrência)',
    weight: 25,
    enabled: true,
  },
  {
    id: 'website_checked',
    label: 'Website conferido manualmente ou por auditoria PageSpeed',
    weight: 20,
    enabled: true,
  },
  {
    id: 'concrete_problem',
    label: 'Problema concreto observado com evidência e data',
    weight: 25,
    enabled: true,
  },
  {
    id: 'commercial_contact',
    label: 'Contato comercial disponível registrado',
    weight: 15,
    enabled: true,
  },
  {
    id: 'decision_maker',
    label: 'Acesso ao decisor identificado',
    weight: 15,
    enabled: true,
  },
];

export function getWebsiteDisplayInfo(lead: Lead): {
  label: string;
  isMissingInSource: boolean;
  verifiedLabel: string;
} {
  const qStatus = lead.qualification?.websiteVerifiedStatus;
  if (!lead.hasWebsite || !lead.website) {
    if (qStatus === 'verified_working' && lead.qualification?.verifiedWebsiteUrl) {
      return {
        label: lead.qualification.verifiedWebsiteUrl,
        isMissingInSource: false,
        verifiedLabel: 'Confirmado fora da fonte (manual)',
      };
    }
    return {
      label: 'Website não informado na fonte',
      isMissingInSource: true,
      verifiedLabel: 'Ausente na fonte (requer confirmação independente)',
    };
  }

  switch (qStatus) {
    case 'verified_working':
      return {
        label: lead.website,
        isMissingInSource: false,
        verifiedLabel: 'Website conferido e ativo',
      };
    case 'verified_unreachable':
      return {
        label: lead.website,
        isMissingInSource: false,
        verifiedLabel: 'Website informado na fonte, mas inacessível na conferência',
      };
    case 'social_only':
      return {
        label: lead.website,
        isMissingInSource: false,
        verifiedLabel: 'Link na fonte aponta apenas para rede social/diretório',
      };
    default:
      return {
        label: lead.website,
        isMissingInSource: false,
        verifiedLabel:
          lead.auditStatus === 'completed'
            ? 'Verificado via PageSpeed API'
            : 'Informado na fonte (ainda não conferido)',
      };
  }
}

export function createDefaultQualification(lead: Lead): LeadQualification {
  const existing = lead.qualification;
  if (existing) return existing;

  const hasAudit = lead.auditStatus === 'completed' && lead.auditResult;
  const perf = hasAudit ? lead.auditResult?.scores?.performance : undefined;
  const topDiag = hasAudit ? lead.auditResult?.diagnostics?.[0] : undefined;

  return {
    techflowFit: 'indefinido',
    websiteVerifiedStatus: hasAudit
      ? 'verified_working'
      : lead.hasWebsite && lead.website
      ? 'pending_check'
      : 'not_informed',
    verifiedWebsiteUrl: lead.website || undefined,
    websiteCheckedAt: hasAudit ? lead.auditResult?.analyzedAt : undefined,
    observedProblem: topDiag
      ? `${topDiag.title}${topDiag.evidence ? ` (${topDiag.evidence})` : ''}`
      : hasAudit && typeof perf === 'number' && perf < 70
      ? `Desempenho mobile de ${perf}/100 no Google PageSpeed Insights`
      : '',
    evidence: hasAudit
      ? `Google PageSpeed Insights (${lead.auditResult?.strategy || 'mobile'}) em ${lead.auditResult?.url}: Performance ${perf}/100, LCP ${lead.auditResult?.coreWebVitals?.lcp?.value || 'N/A'}`
      : '',
    evidenceDate: hasAudit ? (lead.auditResult?.analyzedAt || '').slice(0, 10) : '',
    recommendedService: 'indefinido',
    commercialContactAvailable: lead.phone
      ? `Telefone listado na fonte (${lead.phoneFormatted || lead.phone}) — envio/canal não confirmado`
      : 'Não informado na fonte',
    decisionMakerAccess: 'desconhecido',
    decisionMakerName: '',
    commercialPriority: 'media',
    priorityJustification: '',
    manualOverride: false,
    manualFitScore: null,
  };
}

export interface TransparentScoreBreakdown {
  score: number | null;
  maxPossibleWithKnownData: number;
  knownCriteriaCount: number;
  unknownCriteriaCount: number;
  totalCriteriaCount: number;
  isManual: boolean;
  items: Array<{
    id: string;
    label: string;
    weight: number;
    status: 'met' | 'not_met' | 'unknown';
    earned: number;
    reason: string;
  }>;
  disclaimer: string;
}

/**
 * Transparent, editable rubric based strictly on verified/recorded qualification data.
 * Never treats missing data as positive points or reviewCount as budget/buying proof.
 */
export function computeTransparentFitScore(
  lead: Lead,
  criteria: QualificationCriterion[] = DEFAULT_QUALIFICATION_CRITERIA
): TransparentScoreBreakdown {
  const q = lead.qualification || createDefaultQualification(lead);
  const enabledCriteria = criteria.filter((c) => c.enabled && c.weight > 0);
  const totalWeight = enabledCriteria.reduce((acc, c) => acc + c.weight, 0) || 100;

  const items = enabledCriteria.map((criterion) => {
    let status: 'met' | 'not_met' | 'unknown' = 'unknown';
    let reason = 'Desconhecido — não preenchido/verificado.';

    switch (criterion.id) {
      case 'techflow_fit': {
        if (q.techflowFit === 'adequado') {
          status = 'met';
          reason = 'Marcado como adequado ao público do TechFlow.';
        } else if (q.techflowFit === 'parcial') {
          status = 'met';
          reason = 'Adequação parcial ao TechFlow (pontuação proporcional).';
        } else if (q.techflowFit === 'nao_adequado') {
          status = 'not_met';
          reason = 'Marcado como não adequado.';
        } else {
          status = 'unknown';
          reason = 'Adequação ao TechFlow ainda não avaliada (Desconhecido).';
        }
        break;
      }
      case 'website_checked': {
        if (
          q.websiteVerifiedStatus === 'verified_working' ||
          q.websiteVerifiedStatus === 'verified_unreachable' ||
          q.websiteVerifiedStatus === 'social_only' ||
          lead.auditStatus === 'completed'
        ) {
          status = 'met';
          reason = 'Presença ou ausência de website foi conferida.';
        } else {
          status = 'unknown';
          reason =
            !lead.hasWebsite || !lead.website
              ? 'Website não informado na fonte — requer confirmação independente (não pontua automaticamente).'
              : 'Website listado na fonte ainda não conferido.';
        }
        break;
      }
      case 'concrete_problem': {
        if (q.observedProblem.trim() && q.evidence.trim()) {
          status = 'met';
          reason = `Problema e evidência registrados${q.evidenceDate ? ` em ${q.evidenceDate}` : ''}.`;
        } else if (lead.auditStatus === 'completed' && lead.auditResult) {
          status = 'met';
          reason = `Auditoria PageSpeed executada (${lead.auditResult.scores.performance}/100).`;
        } else {
          status = 'unknown';
          reason = 'Nenhum problema concreto com evidência foi registrado ainda.';
        }
        break;
      }
      case 'commercial_contact': {
        if (
          q.commercialContactAvailable.trim() &&
          !q.commercialContactAvailable.toLowerCase().includes('não informado')
        ) {
          status = 'met';
          reason = q.commercialContactAvailable;
        } else if (lead.phone && lead.phone.trim()) {
          status = 'met';
          reason = 'Telefone informado na fonte (disponibilidade comercial).';
        } else {
          status = 'not_met';
          reason = 'Sem contato comercial disponível na fonte.';
        }
        break;
      }
      case 'decision_maker': {
        if (
          q.decisionMakerAccess === 'decisor_identificado' ||
          q.decisionMakerAccess === 'contato_direto_decisor'
        ) {
          status = 'met';
          reason = q.decisionMakerName
            ? `Decisor identificado: ${q.decisionMakerName}`
            : 'Decisor identificado.';
        } else if (
          q.decisionMakerAccess === 'gatekeeper' ||
          q.decisionMakerAccess === 'nao_identificado'
        ) {
          status = 'not_met';
          reason = 'Acesso atual apenas a recepção/sem decisor identificado.';
        } else {
          status = 'unknown';
          reason = 'Acesso ao decisor desconhecido.';
        }
        break;
      }
      default: {
        status = 'unknown';
        reason = 'Critério customizado sem dado verificado.';
      }
    }

    let multiplier = 0;
    if (status === 'met') {
      multiplier = criterion.id === 'techflow_fit' && q.techflowFit === 'parcial' ? 0.5 : 1;
    }

    const normalizedWeight = Math.round((criterion.weight / totalWeight) * 100);
    const earned = Math.round(normalizedWeight * multiplier);

    return {
      id: criterion.id,
      label: criterion.label,
      weight: normalizedWeight,
      status,
      earned,
      reason,
    };
  });

  const knownItems = items.filter((i) => i.status !== 'unknown');
  const unknownItems = items.filter((i) => i.status === 'unknown');
  const earnedTotal = items.reduce((acc, i) => acc + i.earned, 0);
  const maxPossibleWithKnownData = knownItems.reduce((acc, i) => acc + i.weight, 0);

  if (q.manualOverride && typeof q.manualFitScore === 'number') {
    return {
      score: Math.max(0, Math.min(100, Math.round(q.manualFitScore))),
      maxPossibleWithKnownData,
      knownCriteriaCount: knownItems.length,
      unknownCriteriaCount: unknownItems.length,
      totalCriteriaCount: items.length,
      isManual: true,
      items,
      disclaimer:
        'Classificação ajustada manualmente pelo operador. Não representa probabilidade comprovada de fechamento.',
    };
  }

  return {
    score: knownItems.length === 0 ? null : Math.min(100, earnedTotal),
    maxPossibleWithKnownData,
    knownCriteriaCount: knownItems.length,
    unknownCriteriaCount: unknownItems.length,
    totalCriteriaCount: items.length,
    isManual: false,
    items,
    disclaimer:
      'Pontuação de triagem transparente baseada apenas nos critérios conhecidos acima (dados ausentes permanecem como Desconhecido e não comprovam probabilidade de venda).',
  };
}

export function getDefaultCurrencyForLead(
  lead?: Partial<Lead> | null,
  fallback: CurrencyCode = 'USD'
): CurrencyCode {
  const country = (lead?.country || '').toUpperCase();
  if (country.includes('BR') || country.includes('BRAZIL') || country.includes('BRASIL')) {
    return 'BRL';
  }
  if (country.includes('US') || country.includes('USA') || country.includes('UNITED STATES')) {
    return 'USD';
  }
  return fallback;
}

export function createDefaultFinancials(
  lead?: Partial<Lead> | null,
  fallbackCurrency: CurrencyCode = 'USD'
): LeadFinancials {
  if (lead?.financials) {
    return lead.financials;
  }
  return {
    currency: getDefaultCurrencyForLead(lead, fallbackCurrency),
    setupFee: 0,
    monthlyFee: 0,
    addonsFee: 0,
    proposedValue: 0,
    receivedValue: 0,
  };
}

export function formatMoney(amount: number, currency: CurrencyCode = 'USD'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(currency === 'BRL' ? 'pt-BR' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}
