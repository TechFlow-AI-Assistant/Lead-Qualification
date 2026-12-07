import React, { useState } from 'react';
import {
  Building2,
  Zap,
  ArrowLeft,
  Phone,
  FileSpreadsheet,
  Plus,
  Trash2,
  Ban,
  MessageSquare,
  Calendar,
  DollarSign,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Clock,
  Send,
} from 'lucide-react';
import {
  CostRecord,
  CurrencyCode,
  Lead,
  LeadFinancials,
  LeadHistoryEntry,
  PipelineStage,
  SearchRound,
} from '../types';
import {
  PIPELINE_STAGES,
  createDefaultFinancials,
  formatMoney,
  getStageMeta,
  normalizePipelineStage,
} from '../utils/qualification';

interface ProposalsKanbanSectionProps {
  leads: Lead[];
  searchRounds: SearchRound[];
  costRecords: CostRecord[];
  onOpenProposalModal: (lead: Lead) => void;
  onOpenQualification: (lead: Lead) => void;
  onSelectLeadForAudit: (lead: Lead) => void;
  onSelectLeadForLandingPages: (lead: Lead) => void;
  onUpdateLeadCRM: (
    leadId: string,
    updates: Partial<Lead>,
    historyEntry?: Omit<LeadHistoryEntry, 'id' | 'date'>
  ) => void;
  onToggleDoNotContact: (lead: Lead) => void;
  onAddCostRecord: (cost: Omit<CostRecord, 'id'>) => void;
  onDeleteCostRecord: (costId: string) => void;
  onExportCSV: (subsetLeads?: Lead[]) => void;
  onBackToLeads?: () => void;
}

const formatRate = (num: number, den: number): string => {
  if (den <= 0) return '0/0 (dados insuficientes)';
  const pct = ((num / den) * 100).toFixed(1);
  return `${num}/${den} (${pct}%)`;
};

export const ProposalsKanbanSection: React.FC<ProposalsKanbanSectionProps> = ({
  leads,
  searchRounds,
  costRecords,
  onOpenProposalModal,
  onOpenQualification,
  onSelectLeadForAudit,
  onSelectLeadForLandingPages,
  onUpdateLeadCRM,
  onToggleDoNotContact,
  onAddCostRecord,
  onDeleteCostRecord,
  onExportCSV,
  onBackToLeads,
}) => {
  const [viewSection, setViewSection] = useState<'pipeline' | 'analytics'>('pipeline');
  const [stageFilter, setStageFilter] = useState<'all' | PipelineStage>('all');
  const [roundFilter, setRoundFilter] = useState<string>('all');
  const [nicheFilter, setNicheFilter] = useState<string>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [selectedCrmLeadId, setSelectedCrmLeadId] = useState<string | null>(leads[0]?.id || null);
  const [manualNote, setManualNote] = useState<string>('');

  // Cost record form
  const [costForm, setCostForm] = useState<{
    date: string;
    category: CostRecord['category'];
    description: string;
    amount: string;
    currency: CurrencyCode;
    batchId: string;
    segment: string;
    region: string;
    origin: string;
  }>({
    date: new Date().toISOString().slice(0, 10),
    category: 'api_maps',
    description: '',
    amount: '',
    currency: 'USD',
    batchId: '',
    segment: '',
    region: '',
    origin: 'Google Places API (New)',
  });

  const availableNiches = Array.from(
    new Set<string>(leads.map((l) => l.category).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const availableCities = Array.from(
    new Set<string>(leads.map((l) => `${l.city || ''}${l.state ? `, ${l.state}` : ''}`).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  const scopedRawLeads = leads.filter((l) => {
    if (roundFilter !== 'all') {
      const inRound =
        (Array.isArray(l.roundIds) && l.roundIds.includes(roundFilter)) ||
        l.sourceBatchId === roundFilter;
      if (!inRound) return false;
    }
    if (nicheFilter !== 'all' && l.category !== nicheFilter) return false;
    const cityLabel = `${l.city || ''}${l.state ? `, ${l.state}` : ''}`;
    if (cityFilter !== 'all' && cityLabel !== cityFilter) return false;
    return true;
  });

  const scopedCostRecords = costRecords.filter((c) => {
    if (roundFilter !== 'all' && c.batchId && c.batchId !== roundFilter) return false;
    if (roundFilter !== 'all' && !c.batchId) return false;
    if (nicheFilter !== 'all' && c.segment && c.segment !== nicheFilter) return false;
    if (cityFilter !== 'all' && c.region && c.region !== cityFilter) return false;
    return true;
  });

  const normalizedLeads = scopedRawLeads.map((l) => ({
    ...l,
    normalizedStage: normalizePipelineStage(l.proposalStatus),
    safeFinancials: createDefaultFinancials(l, 'USD'),
  }));

  const selectedLead =
    normalizedLeads.find((l) => l.id === selectedCrmLeadId) || normalizedLeads[0] || null;

  // Revenue totals strictly separated by currency AND proposed vs received
  const sumFinancials = (currency: CurrencyCode) => {
    const matching = normalizedLeads.filter((l) => l.safeFinancials.currency === currency);
    const proposed = matching
      .filter((l) => l.normalizedStage !== 'perdeu' && l.normalizedStage !== 'nao_contatar')
      .reduce((acc, l) => acc + (l.safeFinancials.proposedValue || 0), 0);
    const received = matching.reduce((acc, l) => acc + (l.safeFinancials.receivedValue || 0), 0);
    const monthlyRecurring = matching
      .filter((l) => l.normalizedStage === 'ganhou')
      .reduce((acc, l) => acc + (l.safeFinancials.monthlyFee || 0), 0);
    return { proposed, received, monthlyRecurring, count: matching.length };
  };

  const usdStats = sumFinancials('USD');
  const brlStats = sumFinancials('BRL');

  const qualifiedCount = normalizedLeads.filter((l) =>
    ['qualificado', 'contato_realizado', 'respondeu', 'demonstracao_solicitada', 'proposta_enviada', 'ganhou'].includes(
      l.normalizedStage
    )
  ).length;
  const contactedCount = normalizedLeads.filter((l) =>
    ['contato_realizado', 'respondeu', 'demonstracao_solicitada', 'proposta_enviada', 'ganhou'].includes(
      l.normalizedStage
    )
  ).length;
  const repliedCount = normalizedLeads.filter((l) =>
    ['respondeu', 'demonstracao_solicitada', 'proposta_enviada', 'ganhou'].includes(l.normalizedStage)
  ).length;
  const proposalCount = normalizedLeads.filter((l) =>
    ['proposta_enviada', 'ganhou'].includes(l.normalizedStage)
  ).length;
  const wonCount = normalizedLeads.filter((l) => l.normalizedStage === 'ganhou').length;

  const handleUpdateFinancialField = (
    lead: Lead,
    field: keyof LeadFinancials,
    value: number | CurrencyCode
  ) => {
    const current = createDefaultFinancials(lead, 'USD');
    const updated: LeadFinancials = {
      ...current,
      [field]: value,
      updatedAt: new Date().toISOString(),
    };
    if (field === 'setupFee' || field === 'monthlyFee' || field === 'addonsFee') {
      updated.proposedValue =
        (updated.setupFee || 0) + (updated.monthlyFee || 0) + (updated.addonsFee || 0);
    }
    onUpdateLeadCRM(
      lead.id,
      { financials: updated },
      {
        type: 'financial',
        summary: `Financeiro atualizado (${updated.currency}): Proposto ${formatMoney(
          updated.proposedValue,
          updated.currency
        )} | Recebido ${formatMoney(updated.receivedValue, updated.currency)}.`,
      }
    );
  };

  const handleAddNote = (lead: Lead, markReplied: boolean = false) => {
    if (!manualNote.trim() && !markReplied) return;
    const text =
      manualNote.trim() || 'Prospect respondeu à abordagem comercial.';
    onUpdateLeadCRM(
      lead.id,
      markReplied ? { proposalStatus: 'respondeu' } : {},
      {
        type: markReplied ? 'reply' : 'note',
        summary: text,
      }
    );
    setManualNote('');
  };

  const handleCostSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(costForm.amount);
    if (!costForm.description.trim() || !Number.isFinite(numericAmount) || numericAmount < 0) {
      return;
    }
    onAddCostRecord({
      date: costForm.date,
      category: costForm.category,
      description: costForm.description.trim(),
      amount: numericAmount,
      currency: costForm.currency,
      batchId: costForm.batchId || undefined,
      segment: costForm.segment.trim() || undefined,
      region: costForm.region.trim() || undefined,
      origin: costForm.origin.trim() || undefined,
    });
    setCostForm((prev) => ({ ...prev, description: '', amount: '' }));
  };

  // Breakdown aggregator by segment, region, origin
  const buildBreakdownRows = (dimension: 'segment' | 'region' | 'origin') => {
    const groups = new Map<
      string,
      {
        label: string;
        total: number;
        qualified: number;
        contacted: number;
        replied: number;
        proposals: number;
        won: number;
        receivedUsd: number;
        receivedBrl: number;
        proposedUsd: number;
        proposedBrl: number;
        costUsd: number;
        costBrl: number;
      }
    >();

    const ensureGroup = (label: string) => {
      if (!groups.has(label)) {
        groups.set(label, {
          label,
          total: 0,
          qualified: 0,
          contacted: 0,
          replied: 0,
          proposals: 0,
          won: 0,
          receivedUsd: 0,
          receivedBrl: 0,
          proposedUsd: 0,
          proposedBrl: 0,
          costUsd: 0,
          costBrl: 0,
        });
      }
      return groups.get(label)!;
    };

    for (const lead of normalizedLeads) {
      const label =
        dimension === 'segment'
          ? lead.category || 'Não informado'
          : dimension === 'region'
          ? `${lead.city || 'N/A'}${lead.state ? `, ${lead.state}` : ''}`
          : lead.sourceProvider || 'Google Places API (New)';

      const g = ensureGroup(label);
      g.total += 1;
      const st = lead.normalizedStage;
      if (['qualificado', 'contato_realizado', 'respondeu', 'demonstracao_solicitada', 'proposta_enviada', 'ganhou'].includes(st)) {
        g.qualified += 1;
      }
      if (['contato_realizado', 'respondeu', 'demonstracao_solicitada', 'proposta_enviada', 'ganhou'].includes(st)) {
        g.contacted += 1;
      }
      if (['respondeu', 'demonstracao_solicitada', 'proposta_enviada', 'ganhou'].includes(st)) {
        g.replied += 1;
      }
      if (['proposta_enviada', 'ganhou'].includes(st)) {
        g.proposals += 1;
      }
      if (st === 'ganhou') {
        g.won += 1;
      }

      if (lead.safeFinancials.currency === 'BRL') {
        g.receivedBrl += lead.safeFinancials.receivedValue || 0;
        if (st !== 'perdeu' && st !== 'nao_contatar') {
          g.proposedBrl += lead.safeFinancials.proposedValue || 0;
        }
      } else {
        g.receivedUsd += lead.safeFinancials.receivedValue || 0;
        if (st !== 'perdeu' && st !== 'nao_contatar') {
          g.proposedUsd += lead.safeFinancials.proposedValue || 0;
        }
      }
    }

    for (const c of scopedCostRecords) {
      const label =
        dimension === 'segment'
          ? c.segment || 'Geral / Não atribuído'
          : dimension === 'region'
          ? c.region || 'Geral / Não atribuído'
          : c.origin || 'Geral / Não atribuído';
      const g = ensureGroup(label);
      if (c.currency === 'BRL') g.costBrl += c.amount;
      else g.costUsd += c.amount;
    }

    return Array.from(groups.values());
  };

  const totalCostUsd = scopedCostRecords.filter((c) => c.currency === 'USD').reduce((a, b) => a + b.amount, 0);
  const totalCostBrl = scopedCostRecords.filter((c) => c.currency === 'BRL').reduce((a, b) => a + b.amount, 0);
  const wonUsd = normalizedLeads.filter((l) => l.normalizedStage === 'ganhou' && l.safeFinancials.currency === 'USD').length;
  const wonBrl = normalizedLeads.filter((l) => l.normalizedStage === 'ganhou' && l.safeFinancials.currency === 'BRL').length;

  const globalCacUsd = totalCostUsd > 0 && wonUsd > 0 ? formatMoney(totalCostUsd / wonUsd, 'USD') : 'Dados insuficientes';
  const globalCacBrl = totalCostBrl > 0 && wonBrl > 0 ? formatMoney(totalCostBrl / wonBrl, 'BRL') : 'Dados insuficientes';

  const visibleStages =
    stageFilter === 'all' ? PIPELINE_STAGES : PIPELINE_STAGES.filter((s) => s.id === stageFilter);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb */}
      {onBackToLeads && (
        <div className="flex items-center justify-between bg-slate-900/60 border border-slate-800/80 rounded-xl px-4 py-2.5">
          <button
            onClick={onBackToLeads}
            className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>Voltar à Busca</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewSection('pipeline')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                viewSection === 'pipeline' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Funil Comercial (9 Etapas)
            </button>
            <button
              type="button"
              onClick={() => setViewSection('analytics')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                viewSection === 'analytics' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Custos, Taxas &amp; CAC</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Financial & Pipeline Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Funil Comercial, Receita &amp; Custos — TechFlow
              </h2>
              <p className="text-sm text-slate-400">
                Receita prevista e receita efetivamente recebida mantidas estritamente separadas por moeda (sem chamar receita de lucro).
              </p>
            </div>
          </div>

          <button
            onClick={() => onExportCSV(scopedRawLeads)}
            disabled={scopedRawLeads.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow transition cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Exportar CSV ({scopedRawLeads.length})</span>
          </button>
        </div>

        {/* Round, Niche & City Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs pt-2 border-t border-slate-800">
          <div>
            <label className="text-[10px] uppercase text-slate-400 block mb-1">Filtrar por Rodada</label>
            <select
              value={roundFilter}
              onChange={(e) => setRoundFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none"
            >
              <option value="all">Todas as rodadas ({leads.length} leads)</option>
              {searchRounds.map((r) => (
                <option key={r.batchId} value={r.batchId}>
                  {r.isLegacyRound
                    ? `Rodada Legada (${r.returnedCount})`
                    : `${r.filters.category} • ${r.filters.city} (${r.returnedCount})`}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] uppercase text-slate-400 block mb-1">Filtrar por Nicho</label>
            <select
              value={nicheFilter}
              onChange={(e) => setNicheFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none"
            >
              <option value="all">Todos os nichos</option>
              {availableNiches.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] uppercase text-slate-400 block mb-1">Filtrar por Cidade</label>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none"
            >
              <option value="all">Todas as cidades</option>
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            {(roundFilter !== 'all' || nicheFilter !== 'all' || cityFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setRoundFilter('all');
                  setNicheFilter('all');
                  setCityFilter('all');
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold border border-slate-700 cursor-pointer"
              >
                Limpar Filtros ({scopedRawLeads.length}/{leads.length})
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Qualificados+</span>
            <strong className="text-lg font-mono text-indigo-300">{qualifiedCount}</strong>
            <span className="text-[10px] text-slate-500 block">Base: {normalizedLeads.length}</span>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Contatos / Respostas</span>
            <strong className="text-lg font-mono text-sky-300">
              {contactedCount} / {repliedCount}
            </strong>
            <span className="text-[10px] text-slate-400 block">
              Resp/Cont: {formatRate(repliedCount, contactedCount)}
            </span>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">Propostas / Ganhos</span>
            <strong className="text-lg font-mono text-amber-300">
              {proposalCount} / {wonCount}
            </strong>
            <span className="text-[10px] text-slate-400 block">
              Ganho/Prop: {formatRate(wonCount, proposalCount)}
            </span>
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase text-amber-400 block">Receita Prevista (Propostas)</span>
            <strong className="text-sm font-mono text-amber-300 block">
              {formatMoney(usdStats.proposed, 'USD')}
            </strong>
            {brlStats.proposed > 0 && (
              <span className="text-[11px] font-mono text-amber-200">{formatMoney(brlStats.proposed, 'BRL')}</span>
            )}
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-emerald-500/30">
            <span className="text-[10px] uppercase text-emerald-400 block">Receita Recebida (Real)</span>
            <strong className="text-sm font-mono text-emerald-400 block">
              {formatMoney(usdStats.received, 'USD')}
            </strong>
            {brlStats.received > 0 && (
              <span className="text-[11px] font-mono text-emerald-300">{formatMoney(brlStats.received, 'BRL')}</span>
            )}
          </div>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
            <span className="text-[10px] uppercase text-slate-400 block">CAC (USD)</span>
            <strong className="text-sm font-mono text-white block">{globalCacUsd}</strong>
            {totalCostBrl > 0 && <span className="text-[11px] font-mono text-slate-300">BRL: {globalCacBrl}</span>}
          </div>
        </div>
      </div>

      {/* SECTION 1: PIPELINE & CRM EDITOR */}
      {viewSection === 'pipeline' && (
        <div className="space-y-6">
          {/* Stage Filter Strip */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                stageFilter === 'all'
                  ? 'bg-slate-800 text-white border-slate-600'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              Todas as 9 etapas ({normalizedLeads.length})
            </button>
            {PIPELINE_STAGES.map((st) => {
              const count = normalizedLeads.filter((l) => l.normalizedStage === st.id).length;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStageFilter(st.id)}
                  className={`px-2.5 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                    stageFilter === st.id
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {st.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {/* Pipeline Columns + Selected CRM Drawer Split */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Columns */}
            <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleStages.map((stage) => {
                const items = normalizedLeads.filter((l) => l.normalizedStage === stage.id);
                return (
                  <div
                    key={stage.id}
                    className="bg-slate-900/70 border border-slate-800 rounded-2xl p-3.5 flex flex-col max-h-[540px]"
                  >
                    <div className="pb-2.5 mb-2.5 border-b border-slate-800">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{stage.label}</span>
                        <span className="text-[11px] font-mono bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full">
                          {items.length}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">{stage.description}</p>
                    </div>

                    <div className="space-y-2.5 overflow-y-auto flex-1 pr-1">
                      {items.map((lead) => {
                        const isSelected = selectedLead?.id === lead.id;
                        return (
                          <div
                            key={lead.id}
                            onClick={() => setSelectedCrmLeadId(lead.id)}
                            className={`p-3 rounded-xl border cursor-pointer transition space-y-1.5 text-xs ${
                              isSelected
                                ? 'bg-indigo-950/50 border-indigo-500'
                                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            <div className="font-bold text-white leading-tight">{lead.title}</div>
                            <div className="text-[10px] text-amber-400">
                              {lead.category} • {lead.city}{lead.state ? `, ${lead.state}` : ''}
                            </div>
                            {lead.nextAction && (
                              <div className="text-[10px] text-sky-300 flex items-center gap-1">
                                <Clock className="w-3 h-3 shrink-0" />
                                <span className="truncate">
                                  {lead.nextAction} {lead.nextActionDate ? `(${lead.nextActionDate})` : ''}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[10px] font-mono">
                              <span className="text-amber-300">
                                Prev: {formatMoney(lead.safeFinancials.proposedValue, lead.safeFinancials.currency)}
                              </span>
                              <span className="text-emerald-400">
                                Rec: {formatMoney(lead.safeFinancials.receivedValue, lead.safeFinancials.currency)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                      {items.length === 0 && (
                        <div className="text-center py-6 text-[11px] text-slate-500">Vazio nesta etapa</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Selected Lead CRM & Financial Inspector */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 text-xs h-fit sticky top-20">
              {!selectedLead ? (
                <div className="text-center py-10 text-slate-400">
                  Selecione um prospect ao lado para gerenciar etapas, histórico, próxima ação e valores.
                </div>
              ) : (
                <>
                  <div className="border-b border-slate-800 pb-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">{selectedLead.title}</h3>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          getStageMeta(selectedLead.normalizedStage).badgeClass
                        }`}
                      >
                        {getStageMeta(selectedLead.normalizedStage).label}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      {selectedLead.category} • {selectedLead.city}{selectedLead.state ? `, ${selectedLead.state}` : ''} •{' '}
                      {selectedLead.phone || 'Sem telefone'}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-2">
                      <button
                        type="button"
                        onClick={() => onOpenQualification(selectedLead)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Briefcase className="w-3 h-3" />
                        <span>Qualificar</span>
                      </button>
                      {selectedLead.hasWebsite && (
                        <button
                          type="button"
                          onClick={() => onSelectLeadForAudit(selectedLead)}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-emerald-600 text-emerald-400 hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Zap className="w-3 h-3" />
                          <span>PageSpeed</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectLeadForLandingPages(selectedLead)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                      >
                        Prévia
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProposalModal(selectedLead)}
                        className="px-2.5 py-1 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        <span>Contato</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleDoNotContact(selectedLead)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-rose-950 text-rose-300 font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Ban className="w-3 h-3" />
                        <span>
                          {selectedLead.normalizedStage === 'nao_contatar' ? 'Reativar' : 'Não Contatar'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Stage & Next Action */}
                  <div className="space-y-3">
                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Etapa do Funil</label>
                      <select
                        value={selectedLead.normalizedStage}
                        onChange={(e) => {
                          const newStage = e.target.value as PipelineStage;
                          onUpdateLeadCRM(
                            selectedLead.id,
                            { proposalStatus: newStage },
                            {
                              type: 'status',
                              summary: `Etapa alterada para "${getStageMeta(newStage).label}".`,
                            }
                          );
                        }}
                        className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 outline-none"
                      >
                        {PIPELINE_STAGES.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold text-slate-300 mb-1">Próxima Ação</label>
                        <input
                          type="text"
                          value={selectedLead.nextAction || ''}
                          onChange={(e) => onUpdateLeadCRM(selectedLead.id, { nextAction: e.target.value })}
                          placeholder="Ex.: Enviar follow-up"
                          className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-2.5 py-1.5 outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-sky-400" />
                          <span>Data</span>
                        </label>
                        <input
                          type="date"
                          value={selectedLead.nextActionDate || ''}
                          onChange={(e) => onUpdateLeadCRM(selectedLead.id, { nextActionDate: e.target.value })}
                          className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-2.5 py-1.5 outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-300 mb-1">Objeções Registradas</label>
                      <input
                        type="text"
                        value={selectedLead.objections || ''}
                        onChange={(e) => onUpdateLeadCRM(selectedLead.id, { objections: e.target.value })}
                        placeholder="Ex.: Orçamento no próximo trimestre..."
                        className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-2.5 py-1.5 outline-none"
                      />
                    </div>

                    {selectedLead.normalizedStage === 'perdeu' && (
                      <div>
                        <label className="block font-semibold text-rose-300 mb-1">Motivo da Perda</label>
                        <input
                          type="text"
                          value={selectedLead.lossReason || ''}
                          onChange={(e) => onUpdateLeadCRM(selectedLead.id, { lossReason: e.target.value })}
                          placeholder="Registre o motivo real da perda..."
                          className="w-full bg-slate-950 border border-rose-500/40 text-white rounded-xl px-2.5 py-1.5 outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Separated Financials */}
                  <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        <DollarSign className="w-4 h-4 text-emerald-400" />
                        <span>Valores Comerciais</span>
                      </span>
                      <select
                        value={selectedLead.safeFinancials.currency}
                        onChange={(e) =>
                          handleUpdateFinancialField(selectedLead, 'currency', e.target.value as CurrencyCode)
                        }
                        className="bg-slate-900 border border-slate-700 text-amber-300 font-bold rounded-lg px-2 py-1 text-[11px]"
                      >
                        <option value="USD">USD ($)</option>
                        <option value="BRL">BRL (R$)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400 block">Implantação</label>
                        <input
                          type="number"
                          min={0}
                          value={selectedLead.safeFinancials.setupFee}
                          onChange={(e) =>
                            handleUpdateFinancialField(selectedLead, 'setupFee', Number(e.target.value) || 0)
                          }
                          className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2 py-1 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Mensalidade</label>
                        <input
                          type="number"
                          min={0}
                          value={selectedLead.safeFinancials.monthlyFee}
                          onChange={(e) =>
                            handleUpdateFinancialField(selectedLead, 'monthlyFee', Number(e.target.value) || 0)
                          }
                          className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2 py-1 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400 block">Adicionais</label>
                        <input
                          type="number"
                          min={0}
                          value={selectedLead.safeFinancials.addonsFee}
                          onChange={(e) =>
                            handleUpdateFinancialField(selectedLead, 'addonsFee', Number(e.target.value) || 0)
                          }
                          className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-2 py-1 font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label className="text-[10px] text-amber-300 block">Valor Proposto (Previsto)</label>
                        <input
                          type="number"
                          min={0}
                          value={selectedLead.safeFinancials.proposedValue}
                          onChange={(e) =>
                            handleUpdateFinancialField(selectedLead, 'proposedValue', Number(e.target.value) || 0)
                          }
                          className="w-full bg-slate-900 border border-amber-500/40 text-amber-300 rounded-lg px-2 py-1 font-mono font-bold"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-emerald-400 block">Valor Recebido (Pago)</label>
                        <input
                          type="number"
                          min={0}
                          value={selectedLead.safeFinancials.receivedValue}
                          onChange={(e) =>
                            handleUpdateFinancialField(selectedLead, 'receivedValue', Number(e.target.value) || 0)
                          }
                          className="w-full bg-slate-900 border border-emerald-500/40 text-emerald-400 rounded-lg px-2 py-1 font-mono font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Interaction History */}
                  <div className="space-y-2">
                    <div className="font-bold text-slate-200">Histórico de Interações</div>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={manualNote}
                        onChange={(e) => setManualNote(e.target.value)}
                        placeholder="Registrar interação ou resposta..."
                        className="flex-1 bg-slate-950 border border-slate-700 text-white rounded-xl px-2.5 py-1.5 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddNote(selectedLead, false)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
                      >
                        Nota
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddNote(selectedLead, true)}
                        className="px-2.5 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold cursor-pointer"
                        title="Registrar resposta real e mover etapa para Respondeu"
                      >
                        Respondeu
                      </button>
                    </div>

                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {(selectedLead.history || []).length === 0 ? (
                        <div className="text-[11px] text-slate-500">Sem interações registradas ainda.</div>
                      ) : (
                        [...(selectedLead.history || [])].reverse().map((h) => (
                          <div key={h.id} className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px]">
                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                              <span className="uppercase font-bold text-indigo-300">{h.type}</span>
                              <span>{new Date(h.date).toLocaleString('pt-BR')}</span>
                            </div>
                            <div className="text-slate-200 mt-0.5">{h.summary}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: ANALYTICS, COSTS & CAC */}
      {viewSection === 'analytics' && (
        <div className="space-y-6 text-xs">
          {/* Register Real Cost Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-bold text-white">Registrar Custo Operacional / Aquisição</h3>
            <form onSubmit={handleCostSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="date"
                value={costForm.date}
                onChange={(e) => setCostForm({ ...costForm, date: e.target.value })}
                className="bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2"
                required
              />
              <select
                value={costForm.category}
                onChange={(e) => setCostForm({ ...costForm, category: e.target.value as CostRecord['category'] })}
                className="bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2"
              >
                <option value="api_maps">Google Places API</option>
                <option value="api_pagespeed">PageSpeed Insights</option>
                <option value="api_gemini">Gemini API</option>
                <option value="telefonia_twilio">Twilio / Telefonia</option>
                <option value="ferramentas">Ferramentas / Domínios</option>
                <option value="outro">Outro</option>
              </select>
              <input
                type="text"
                placeholder="Descrição do custo"
                value={costForm.description}
                onChange={(e) => setCostForm({ ...costForm, description: e.target.value })}
                className="bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2"
                required
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="Valor"
                  value={costForm.amount}
                  onChange={(e) => setCostForm({ ...costForm, amount: e.target.value })}
                  className="flex-1 bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 font-mono"
                  required
                />
                <select
                  value={costForm.currency}
                  onChange={(e) => setCostForm({ ...costForm, currency: e.target.value as CurrencyCode })}
                  className="bg-slate-950 border border-slate-700 text-amber-300 font-bold rounded-xl px-2 py-2"
                >
                  <option value="USD">USD</option>
                  <option value="BRL">BRL</option>
                </select>
              </div>
              <select
                value={costForm.batchId}
                onChange={(e) => setCostForm({ ...costForm, batchId: e.target.value })}
                className="bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2"
              >
                <option value="">Rodada associada (opcional)</option>
                {searchRounds.map((r) => (
                  <option key={r.batchId} value={r.batchId}>
                    {r.isLegacyRound
                      ? 'Rodada Legada'
                      : `${r.filters.category} • ${r.filters.city} (${r.batchId.slice(-8)})`}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Segmento atribuído (opcional)"
                value={costForm.segment}
                onChange={(e) => setCostForm({ ...costForm, segment: e.target.value })}
                className="bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2"
              />
              <input
                type="text"
                placeholder="Região atribuída (ex.: Miami, FL)"
                value={costForm.region}
                onChange={(e) => setCostForm({ ...costForm, region: e.target.value })}
                className="bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2"
              />
              <input
                type="text"
                placeholder="Origem (ex.: Google Places API (New))"
                value={costForm.origin}
                onChange={(e) => setCostForm({ ...costForm, origin: e.target.value })}
                className="bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2"
              />
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl px-4 py-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar Custo</span>
              </button>
            </form>

            {scopedCostRecords.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800 max-h-48 overflow-y-auto">
                {scopedCostRecords.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800"
                  >
                    <div>
                      <span className="font-bold text-white">{c.description}</span>
                      <span className="text-slate-400 ml-2">
                        ({c.date} • {c.category}
                        {c.batchId ? ` • Rodada ${c.batchId.slice(-8)}` : ''}
                        {c.segment ? ` • ${c.segment}` : ''}
                        {c.region ? ` • ${c.region}` : ''})
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <strong className="font-mono text-amber-300">{formatMoney(c.amount, c.currency)}</strong>
                      <button
                        type="button"
                        onClick={() => onDeleteCostRecord(c.id)}
                        className="text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Breakdown Tables by Segment, Region, Origin */}
          {(['segment', 'region', 'origin'] as const).map((dim) => {
            const rows = buildBreakdownRows(dim);
            const title =
              dim === 'segment'
                ? 'Resultados por Segmento'
                : dim === 'region'
                ? 'Resultados por Região'
                : 'Resultados por Origem';

            return (
              <div key={dim} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">{title}</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-300">
                    <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                      <tr>
                        <th className="p-2.5">{dim === 'segment' ? 'Segmento' : dim === 'region' ? 'Região' : 'Origem'}</th>
                        <th className="p-2.5 text-center">Qualificados</th>
                        <th className="p-2.5 text-center">Contatos</th>
                        <th className="p-2.5 text-center">Respostas</th>
                        <th className="p-2.5 text-center">Propostas</th>
                        <th className="p-2.5 text-center">Ganhos</th>
                        <th className="p-2.5 text-center">Taxa Resp/Contato</th>
                        <th className="p-2.5 text-center">Taxa Ganho/Prop</th>
                        <th className="p-2.5 text-right">Custos</th>
                        <th className="p-2.5 text-right">Receita Recebida</th>
                        <th className="p-2.5 text-right">CAC</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {rows.map((r) => {
                        const cacUsd =
                          r.costUsd > 0 && r.won > 0 ? formatMoney(r.costUsd / r.won, 'USD') : 'Dados insuficientes';
                        return (
                          <tr key={r.label}>
                            <td className="p-2.5 font-bold text-white">{r.label}</td>
                            <td className="p-2.5 text-center font-mono">{r.qualified}</td>
                            <td className="p-2.5 text-center font-mono">{r.contacted}</td>
                            <td className="p-2.5 text-center font-mono">{r.replied}</td>
                            <td className="p-2.5 text-center font-mono">{r.proposals}</td>
                            <td className="p-2.5 text-center font-mono text-emerald-400 font-bold">{r.won}</td>
                            <td className="p-2.5 text-center font-mono">{formatRate(r.replied, r.contacted)}</td>
                            <td className="p-2.5 text-center font-mono">{formatRate(r.won, r.proposals)}</td>
                            <td className="p-2.5 text-right font-mono text-amber-300">
                              {formatMoney(r.costUsd, 'USD')}
                              {r.costBrl > 0 ? ` / ${formatMoney(r.costBrl, 'BRL')}` : ''}
                            </td>
                            <td className="p-2.5 text-right font-mono text-emerald-400">
                              {formatMoney(r.receivedUsd, 'USD')}
                              {r.receivedBrl > 0 ? ` / ${formatMoney(r.receivedBrl, 'BRL')}` : ''}
                            </td>
                            <td className="p-2.5 text-right font-mono text-slate-200">{cacUsd}</td>
                          </tr>
                        );
                      })}
                      {rows.length === 0 && (
                        <tr>
                          <td colSpan={11} className="p-4 text-center text-slate-500">
                            Nenhum prospect ou custo registrado ainda.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
