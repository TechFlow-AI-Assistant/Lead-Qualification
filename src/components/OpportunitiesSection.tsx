import React, { useMemo, useState } from 'react';
import {
  Sparkles,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Download,
  RefreshCw,
  Briefcase,
  MessageSquare,
  LayoutTemplate,
  Ban,
  Globe,
  Filter,
  ArrowUpDown,
  ShieldCheck,
  ExternalLink,
  Award,
} from 'lucide-react';
import {
  Lead,
  LeadHistoryEntry,
  QualificationCriterion,
  SearchRound,
} from '../types';
import {
  buildOpportunityAssessments,
  PerformanceBand,
} from '../utils/auditQueue';
import {
  PIPELINE_STAGES,
  createDefaultQualification,
  getStageMeta,
  normalizePipelineStage,
} from '../utils/qualification';
import { exportLeadsToCSV } from '../lib/csvExport';

interface OpportunitiesSectionProps {
  leads: Lead[];
  searchRounds: SearchRound[];
  activeRoundId: string;
  onChangeActiveRound: (roundId: string) => void;
  qualificationCriteria: QualificationCriterion[];
  onRunAudit: (lead: Lead, strategy?: 'mobile' | 'desktop') => Promise<void>;
  isAuditing: boolean;
  onOpenQualification: (lead: Lead) => void;
  onSelectLeadForLandingPages: (lead: Lead) => void;
  onOpenProposalModal: (lead: Lead) => void;
  onMarkDoNotContact: (lead: Lead) => void;
  onUpdateLeadCRM: (
    leadId: string,
    updates: Partial<Lead>,
    historyEntry?: Omit<LeadHistoryEntry, 'id' | 'date'>
  ) => void;
}

export const OpportunitiesSection: React.FC<OpportunitiesSectionProps> = ({
  leads,
  searchRounds,
  activeRoundId,
  onChangeActiveRound,
  qualificationCriteria,
  onRunAudit,
  isAuditing,
  onOpenQualification,
  onSelectLeadForLandingPages,
  onOpenProposalModal,
  onMarkDoNotContact,
  onUpdateLeadCRM,
}) => {
  const [viewMode, setViewMode] = useState<'top10' | 'all_with_site' | 'no_website'>('top10');
  const [perfBandFilter, setPerfBandFilter] = useState<'all' | PerformanceBand>('all');
  const [contactFilter, setContactFilter] = useState<'all' | 'with_contact' | 'without_contact'>('all');
  const [confirmedFilter, setConfirmedFilter] = useState<'all' | 'confirmed'>('all');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [nicheLocationFilter, setNicheLocationFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<
    'rank' | 'perf_asc' | 'lcp_desc' | 'tbt_desc' | 'commercial_desc'
  >('rank');

  const activeRound = useMemo(
    () => searchRounds.find((r) => r.batchId === activeRoundId) || null,
    [searchRounds, activeRoundId]
  );

  const scopeLeads = useMemo(() => {
    if (!activeRoundId || activeRoundId === 'all') return leads;
    return leads.filter(
      (l) =>
        (Array.isArray(l.roundIds) && l.roundIds.includes(activeRoundId)) ||
        l.sourceBatchId === activeRoundId
    );
  }, [leads, activeRoundId]);

  const { websiteOpportunities, missingWebsiteLeads, top10Opportunities } = useMemo(
    () => buildOpportunityAssessments(scopeLeads, qualificationCriteria),
    [scopeLeads, qualificationCriteria]
  );

  const filteredWebsiteOpps = useMemo(() => {
    const query = nicheLocationFilter.trim().toLowerCase();
    const list = websiteOpportunities.filter((opp) => {
      if (perfBandFilter !== 'all' && opp.perfBand.band !== perfBandFilter) return false;
      if (contactFilter === 'with_contact' && !opp.hasContact) return false;
      if (contactFilter === 'without_contact' && opp.hasContact) return false;
      if (confirmedFilter === 'confirmed' && !opp.problemConfirmed) return false;
      if (stageFilter !== 'all' && normalizePipelineStage(opp.lead.proposalStatus) !== stageFilter) {
        return false;
      }
      if (query) {
        const hay = `${opp.lead.title} ${opp.lead.category} ${opp.lead.city} ${opp.lead.state || ''} ${
          opp.lead.neighborhood || ''
        }`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'perf_asc') {
        const pa = a.perfBand.score ?? 999;
        const pb = b.perfBand.score ?? 999;
        return pa - pb;
      }
      if (sortBy === 'lcp_desc') {
        const la = a.lead.auditResult?.coreWebVitals?.lcp?.numericValue ?? -1;
        const lb = b.lead.auditResult?.coreWebVitals?.lcp?.numericValue ?? -1;
        return lb - la;
      }
      if (sortBy === 'tbt_desc') {
        const ta = a.lead.auditResult?.coreWebVitals?.tbt?.numericValue ?? -1;
        const tb = b.lead.auditResult?.coreWebVitals?.tbt?.numericValue ?? -1;
        return tb - ta;
      }
      if (sortBy === 'commercial_desc') {
        const ca = a.commercialScore ?? -1;
        const cb = b.commercialScore ?? -1;
        return cb - ca;
      }
      return b.priorityRankScore - a.priorityRankScore;
    });
  }, [
    websiteOpportunities,
    perfBandFilter,
    contactFilter,
    confirmedFilter,
    stageFilter,
    nicheLocationFilter,
    sortBy,
  ]);

  const handleToggleManualConfirm = (lead: Lead) => {
    const current = createDefaultQualification(lead);
    const nextVal = !current.problemConfirmedManually;
    onUpdateLeadCRM(
      lead.id,
      {
        qualification: {
          ...current,
          problemConfirmedManually: nextVal,
          manualReviewedAt: new Date().toISOString(),
        },
      },
      {
        type: 'qualification',
        summary: nextVal
          ? 'Problema técnico/comercial confirmado manualmente na revisão de oportunidades.'
          : 'Confirmação manual removida na revisão de oportunidades.',
      }
    );
  };

  const perfBadgeStyle = (band: PerformanceBand) => {
    switch (band) {
      case 'ruim':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/35';
      case 'precisa_melhorar':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
      case 'boa':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
      case 'falha':
        return 'bg-rose-950/70 text-rose-300 border-rose-500/40';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  const displayedList = viewMode === 'top10' ? top10Opportunities : filteredWebsiteOpps;

  return (
    <div className="space-y-6 text-xs">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Lista de Oportunidades &amp; 10 Melhores da Rodada
              </h2>
              <p className="text-sm text-slate-400">
                Nota técnica PageSpeed (&lt;50 Ruim, 50–89 Precisa melhorar, &ge;90 Boa) mantida separada da pontuação comercial. Desempenho técnico é sinal operacional, não prova de perda financeira.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={activeRoundId}
              onChange={(e) => onChangeActiveRound(e.target.value)}
              className="bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-semibold outline-none"
            >
              <option value="all">Base Consolidada ({leads.length} empresas)</option>
              {searchRounds.map((r) => (
                <option key={r.batchId} value={r.batchId}>
                  {r.isLegacyRound
                    ? `Rodada Legada (${r.returnedCount})`
                    : `${r.filters.category} • ${r.filters.city}/${r.filters.state} (${
                        r.executedAt ? r.executedAt.slice(0, 10) : 's/data'
                      }) — ${r.leadIds?.length ?? r.returnedCount} leads`}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={displayedList.length === 0}
              onClick={() =>
                exportLeadsToCSV(
                  displayedList.map((o) => o.lead),
                  {
                    mode: activeRound ? 'round' : 'consolidated',
                    round: activeRound,
                    filename:
                      viewMode === 'top10'
                        ? `techflow-top10-${activeRound?.batchId || 'consolidado'}.csv`
                        : undefined,
                  }
                )
              }
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Exportar CSV ({displayedList.length})</span>
            </button>
          </div>
        </div>

        {/* Sub-view Switcher */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={() => setViewMode('top10')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'top10'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>10 Melhores Oportunidades ({top10Opportunities.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('all_with_site')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'all_with_site'
                ? 'bg-indigo-600 text-white shadow'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Todos com Website ({websiteOpportunities.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('no_website')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer ${
              viewMode === 'no_website'
                ? 'bg-sky-600 text-white shadow'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-700'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Sem Website na Fonte — Verificar ({missingWebsiteLeads.length})</span>
          </button>
        </div>
      </div>

      {/* Transparent Top-10 Rules Explanation */}
      {viewMode === 'top10' && (
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 space-y-1.5">
          <div className="font-bold text-amber-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Critérios Transparentes de Seleção — 10 Melhores Oportunidades</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            <strong>Exclusões automáticas:</strong> bloqueados em <em>Não Contatar</em>, falhas de auditoria PageSpeed (timeout/403/429/5xx), registros sem website na fonte (listados na aba separada) e leads já contatados/fechados.{' '}
            <strong>Ranqueamento:</strong> considera déficit técnico PageSpeed (&lt;90), métricas reais de laboratório (LCP &gt; 2.5s/4s, TBT &gt; 600ms), disponibilidade de contato, adequação confirmada ao TechFlow e confirmação manual. Avaliações do Google não contam como prova de orçamento ou receita.
          </p>
        </div>
      )}

      {/* Filters for "Todos com Website" */}
      {viewMode === 'all_with_site' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div>
            <label className="text-[10px] text-slate-400 block mb-1 flex items-center gap-1">
              <Filter className="w-3 h-3" /> Performance PageSpeed
            </label>
            <select
              value={perfBandFilter}
              onChange={(e) => setPerfBandFilter(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1.5"
            >
              <option value="all">Todas</option>
              <option value="ruim">Ruim (&lt;50)</option>
              <option value="precisa_melhorar">Precisa melhorar (50–89)</option>
              <option value="boa">Boa (&ge;90)</option>
              <option value="nao_medido">Ainda não medido</option>
              <option value="falha">Falha na auditoria</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Contato Disponível</label>
            <select
              value={contactFilter}
              onChange={(e) => setContactFilter(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1.5"
            >
              <option value="all">Todos</option>
              <option value="with_contact">Com telefone/email</option>
              <option value="without_contact">Sem contato listado</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Confirmação de Problema</label>
            <select
              value={confirmedFilter}
              onChange={(e) => setConfirmedFilter(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1.5"
            >
              <option value="all">Todos</option>
              <option value="confirmed">Problema evidenciado / confirmado</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Etapa do Funil</label>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1.5"
            >
              <option value="all">Todas etapas</option>
              {PIPELINE_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] text-slate-400 block mb-1">Nicho / Cidade / Empresa</label>
            <input
              type="text"
              value={nicheLocationFilter}
              onChange={(e) => setNicheLocationFilter(e.target.value)}
              placeholder="Filtrar texto..."
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1.5"
            />
          </div>

          <div>
            <label className="text-[10px] text-slate-400 block mb-1 flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3" /> Ordenar por
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-2.5 py-1.5"
            >
              <option value="rank">Critério Combinado (Top 10)</option>
              <option value="perf_asc">Menor Nota PageSpeed</option>
              <option value="lcp_desc">Maior LCP (Lab)</option>
              <option value="tbt_desc">Maior TBT (Lab)</option>
              <option value="commercial_desc">Maior Pontuação Comercial</option>
            </select>
          </div>
        </div>
      )}

      {/* VIEW 1 & 2: Top 10 or All Website Opportunities */}
      {viewMode !== 'no_website' && (
        <div className="space-y-3">
          {displayedList.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-2">
              <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" />
              <h3 className="text-sm font-bold text-white">
                {viewMode === 'top10'
                  ? 'Nenhuma oportunidade elegível ainda nesta rodada'
                  : 'Nenhum registro corresponde aos filtros'}
              </h3>
              <p className="text-slate-400 max-w-lg mx-auto">
                {viewMode === 'top10'
                  ? 'Execute a auditoria PageSpeed em lote (aba Busca ou Auditoria) em empresas ainda não contatadas com performance < 90 para preencher o Top 10 com evidências reais.'
                  : 'Ajuste os filtros acima para visualizar outros prospects.'}
              </p>
            </div>
          ) : (
            displayedList.map((opp, idx) => {
              const { lead } = opp;
              const stageMeta = getStageMeta(lead.proposalStatus);
              const q = lead.qualification || createDefaultQualification(lead);
              const latestReview =
                Array.isArray(lead.reviews) && lead.reviews.length > 0 ? lead.reviews[0] : null;

              return (
                <div
                  key={lead.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 md:p-5 space-y-3 hover:border-slate-700 transition"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {viewMode === 'top10' && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black text-[11px]">
                            #{idx + 1}
                          </span>
                        )}
                        <h3 className="text-base font-bold text-white">{lead.title}</h3>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${stageMeta.badgeClass}`}>
                          {stageMeta.label}
                        </span>
                        <span className="text-[11px] text-amber-400 font-semibold">
                          {lead.category} • {lead.city}{lead.state ? `, ${lead.state}` : ''}
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-300">
                        <strong>Motivo concreto:</strong> {opp.concreteReason}
                      </div>

                      {opp.urlTested && (
                        <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
                          <span>
                            <strong>URL testada:</strong>{' '}
                            <span className="font-mono text-indigo-300">{opp.urlTested}</span>
                          </span>
                          <span>
                            <strong>Dispositivo:</strong> {opp.device || 'mobile'}
                          </span>
                          <span>
                            <strong>Data:</strong>{' '}
                            {opp.measuredAt ? new Date(opp.measuredAt).toLocaleString('pt-BR') : 'N/A'}
                          </span>
                        </div>
                      )}

                      <div className="text-[11px] text-emerald-300">
                        <strong>Serviço sugerido:</strong> {opp.suggestedService}
                      </div>

                      {latestReview && (
                        <div className="text-[10px] text-slate-400 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800 inline-block">
                          Avaliação na fonte ({lead.sourceProvider || 'Google Places'} •{' '}
                          {latestReview.relativePublishTimeDescription || 'data não informada'}):{' '}
                          {latestReview.rating}★ — nota: avaliações não comprovam faturamento ou orçamento.
                        </div>
                      )}
                    </div>

                    {/* Separated Technical vs Commercial Scores */}
                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className={`px-3 py-2 rounded-xl border text-center ${perfBadgeStyle(opp.perfBand.band)}`}>
                        <span className="text-[9px] uppercase block opacity-80">
                          Nota Técnica ({opp.perfBand.strategy || 'Lab'})
                        </span>
                        <strong className="text-sm font-mono font-bold">
                          {opp.perfBand.score !== null ? `${opp.perfBand.score}/100` : opp.perfBand.label}
                        </strong>
                        {opp.perfBand.score !== null && (
                          <span className="block text-[9px]">{opp.perfBand.label}</span>
                        )}
                      </div>

                      <div className="px-3 py-2 rounded-xl border border-indigo-500/30 bg-indigo-950/30 text-center">
                        <span className="text-[9px] uppercase block text-indigo-300">
                          Pontuação Comercial
                        </span>
                        <strong className="text-sm font-mono font-bold text-white">
                          {opp.commercialScore === null ? 'Desconhecido' : `${opp.commercialScore}/100`}
                        </strong>
                        <span className="block text-[9px] text-slate-400">
                          {opp.knownCriteriaCount} critério(s) conhecido(s)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Rank breakdown + exclusion/warning */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      {opp.rankExplanation.map((r, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                          {r}
                        </span>
                      ))}
                      {opp.exclusionReason && viewMode !== 'top10' && (
                        <span className="px-2 py-0.5 rounded bg-amber-950/40 border border-amber-500/30 text-amber-300">
                          Fora do Top 10: {opp.exclusionReason}
                        </span>
                      )}
                    </div>

                    {/* Review & Action Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(q.problemConfirmedManually)}
                          onChange={() => handleToggleManualConfirm(lead)}
                        />
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        <span>Confirmado manualmente</span>
                      </label>

                      <button
                        type="button"
                        disabled={isAuditing}
                        onClick={() => onRunAudit(lead, opp.device || 'mobile')}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold cursor-pointer"
                        title="Confirmar problema com nova medição explícita no PageSpeed"
                      >
                        <RefreshCw className={`w-3 h-3 ${isAuditing ? 'animate-spin' : ''}`} />
                        <span>Confirmar via PageSpeed</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenQualification(lead)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold cursor-pointer"
                      >
                        <Briefcase className="w-3 h-3" />
                        <span>Qualificar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onSelectLeadForLandingPages(lead)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                      >
                        <LayoutTemplate className="w-3 h-3" />
                        <span>Prévia</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenProposalModal(lead)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-semibold cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Abordar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onMarkDoNotContact(lead)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border border-slate-700 cursor-pointer"
                        title="Marcar como Não Contatar"
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* VIEW 3: Separate list for Missing Website in Source */}
      {viewMode === 'no_website' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-sky-950/30 border border-sky-500/30 text-sky-200">
            <strong>Lista separada — Website não informado na fonte:</strong> A ausência de URL no Google Places <strong>não</strong> comprova que a empresa não possui site (pode ter site próprio não cadastrado ou apenas redes sociais). Faça conferência manual na etapa de Qualificação antes de ofertar criação de website.
          </div>

          {missingWebsiteLeads.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400">
              Nenhuma empresa sem website informado nesta seleção.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {missingWebsiteLeads.map((lead) => {
                const q = lead.qualification || createDefaultQualification(lead);
                return (
                  <div
                    key={lead.id}
                    className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-white text-sm">{lead.title}</h4>
                        <div className="text-[11px] text-amber-400">
                          {lead.category} • {lead.city}{lead.state ? `, ${lead.state}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{lead.address}</div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold shrink-0">
                        Website não informado
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-300">
                      Status conferência: <strong>{q.websiteVerifiedStatus}</strong>
                      {q.verifiedWebsiteUrl ? ` (${q.verifiedWebsiteUrl})` : ''}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-800 flex-wrap">
                      <a
                        href={lead.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                      >
                        <ExternalLink className="w-3 h-3 text-amber-400" />
                        <span>Abrir no Maps</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onOpenQualification(lead)}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                      >
                        <Briefcase className="w-3 h-3" />
                        <span>Verificar &amp; Qualificar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkDoNotContact(lead)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-300 cursor-pointer"
                      >
                        <Ban className="w-3 h-3" />
                        <span>Não Contatar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
