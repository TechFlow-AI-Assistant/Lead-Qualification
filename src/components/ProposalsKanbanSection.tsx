import React from 'react';
import { 
  Building2, 
  CheckCircle2, 
  MessageSquare, 
  Sparkles, 
  Zap, 
  ArrowRight, 
  ArrowLeft,
  TrendingUp, 
  DollarSign, 
  Phone, 
  Globe, 
  Star, 
  FileSpreadsheet 
} from 'lucide-react';
import { Lead } from '../types';

interface ProposalsKanbanSectionProps {
  leads: Lead[];
  onOpenProposalModal: (lead: Lead) => void;
  onSelectLeadForAudit: (lead: Lead) => void;
  onSelectLeadForLandingPages: (lead: Lead) => void;
  onUpdateStatus: (leadId: string, status: Lead['proposalStatus']) => void;
  onExportCSV: () => void;
  onBackToLeads?: () => void;
}

export const ProposalsKanbanSection: React.FC<ProposalsKanbanSectionProps> = ({
  leads,
  onOpenProposalModal,
  onSelectLeadForAudit,
  onSelectLeadForLandingPages,
  onUpdateStatus,
  onExportCSV,
  onBackToLeads,
}) => {
  const notContacted = leads.filter(l => l.proposalStatus === 'not_contacted' && !l.auditResult && !l.generatedLandingPages);
  const analyzed = leads.filter(l => (l.auditResult || l.proposalStatus === 'analyzed') && l.proposalStatus !== 'contacted' && l.proposalStatus !== 'closed');
  const uauReady = leads.filter(l => l.generatedLandingPages && l.proposalStatus !== 'contacted' && l.proposalStatus !== 'closed');
  const contacted = leads.filter(l => l.proposalStatus === 'contacted');
  const closed = leads.filter(l => l.proposalStatus === 'closed');

  // Estimated pipeline value (in USD standard, e.g. $1,200 per project)
  const pipelineValue = (analyzed.length + uauReady.length + contacted.length) * 1200;
  const closedValue = closed.length * 1200;

  return (
    <div className="space-y-6">
      
      {/* Top Breadcrumb & Navigation Bar */}
      {onBackToLeads && (
        <div className="flex items-center justify-between bg-slate-900/60 border border-slate-800/80 rounded-xl px-4 py-2.5">
          <button
            onClick={onBackToLeads}
            className="flex items-center gap-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-750 px-3 py-1.5 rounded-lg border border-slate-700/60 transition shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>← Voltar à Lista Principal de Leads</span>
          </button>
          
          <div className="text-xs text-slate-400">
            Total no Pipeline: <strong className="text-slate-200">{leads.length} leads</strong>
          </div>
        </div>
      )}

      {/* Top Pipeline Stats Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Gestor Comercial &amp; Pipeline de Fechamento
              </h2>
              <p className="text-sm text-slate-400">
                Acompanhe o funil desde a mineração até o envio dos 3 modelos UAU no WhatsApp.
              </p>
            </div>
          </div>

          {/* Value Stats */}
          <div className="flex flex-wrap items-center gap-4">
            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-center min-w-[140px]">
              <span className="text-[10px] uppercase text-slate-400 block">Potencial em Negociação</span>
              <strong className="text-lg font-bold text-amber-400 font-mono">
                R$ {pipelineValue.toLocaleString('pt-BR')}
              </strong>
            </div>

            <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 text-center min-w-[140px]">
              <span className="text-[10px] uppercase text-emerald-400 block">Fechados &amp; Ganhos</span>
              <strong className="text-lg font-bold text-emerald-400 font-mono">
                R$ {closedValue.toLocaleString('pt-BR')}
              </strong>
            </div>

            <button
              onClick={onExportCSV}
              disabled={leads.length === 0}
              className="flex items-center gap-2 px-4 py-3 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow transition"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Exportar Pipeline CSV</span>
            </button>
          </div>

        </div>
      </div>

      {/* Kanban Pipeline Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Col 1: Minerados & Pendentes */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col h-full">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-500" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">1. Minerados ({notContacted.length})</h3>
            </div>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
            {notContacted.map(lead => (
              <div key={lead.id} className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-2 hover:border-slate-700 transition">
                <div className="font-bold text-white text-xs leading-tight">{lead.title}</div>
                <div className="text-[10px] text-amber-400">{lead.category} • {lead.city}</div>
                
                <div className="pt-2 flex items-center justify-between gap-1 text-xs">
                  {lead.hasWebsite ? (
                    <button
                      onClick={() => onSelectLeadForAudit(lead)}
                      className="text-[11px] font-semibold text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3" />
                      Auditar PageSpeed
                    </button>
                  ) : (
                    <span className="text-[10px] text-rose-400 italic">Sem site</span>
                  )}

                  <button
                    onClick={() => onSelectLeadForLandingPages(lead)}
                    className="text-[11px] font-semibold text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    Gerar UAU
                  </button>
                </div>
              </div>
            ))}
            {notContacted.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-500">Nenhum lead pendente</div>
            )}
          </div>
        </div>

        {/* Col 2: Diagnosticados & UAU Prontos */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col h-full">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">2. Diagnosticados ({analyzed.length})</h3>
            </div>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
            {analyzed.map(lead => (
              <div key={lead.id} className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80 space-y-2 hover:border-amber-500/40 transition">
                <div className="font-bold text-white text-xs leading-tight">{lead.title}</div>
                
                <div className="flex items-center gap-2 text-[10px]">
                  <span className="bg-rose-500/20 text-rose-300 font-bold px-1.5 py-0.5 rounded">
                    Score: {lead.auditResult?.scores?.performance || 45}/100
                  </span>
                  <span className="text-slate-400">LCP: {lead.auditResult?.coreWebVitals?.lcp?.value || '4.8s'}</span>
                </div>

                <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-800/60">
                  <button
                    onClick={() => onSelectLeadForLandingPages(lead)}
                    className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                  >
                    <Sparkles className="w-3 h-3" />
                    3 Modelos UAU
                  </button>

                  <button
                    onClick={() => onOpenProposalModal(lead)}
                    className="px-2 py-1 rounded bg-pink-600/80 hover:bg-pink-500 text-white font-bold text-[10px] transition"
                  >
                    WhatsApp Pitch
                  </button>
                </div>
              </div>
            ))}
            {analyzed.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-500">Faça auditorias para alimentar esta etapa</div>
            )}
          </div>
        </div>

        {/* Col 3: Proposta WhatsApp Enviada */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col h-full">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">3. Contatados ({contacted.length})</h3>
            </div>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
            {contacted.map(lead => (
              <div key={lead.id} className="bg-slate-950 p-3.5 rounded-xl border border-indigo-500/30 space-y-2.5">
                <div className="font-bold text-white text-xs">{lead.title}</div>
                <div className="text-[11px] text-slate-300 font-mono flex items-center gap-1">
                  <Phone className="w-3 h-3 text-emerald-400" />
                  {lead.phone}
                </div>

                <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-800">
                  <button
                    onClick={() => onOpenProposalModal(lead)}
                    className="text-[10px] text-slate-300 hover:text-white"
                  >
                    Ver Pitch
                  </button>

                  <button
                    onClick={() => onUpdateStatus(lead.id, 'closed')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] transition shadow"
                  >
                    ✓ Fechar Venda!
                  </button>
                </div>
              </div>
            ))}
            {contacted.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-500">Nenhum lead contatado ainda</div>
            )}
          </div>
        </div>

        {/* Col 4: Fechados & Ganhos */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 flex flex-col h-full">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">4. Clientes Fechados ({closed.length})</h3>
            </div>
          </div>

          <div className="space-y-3 flex-1 overflow-y-auto max-h-[600px] pr-1">
            {closed.map(lead => (
              <div key={lead.id} className="bg-emerald-950/20 border border-emerald-500/40 p-3.5 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-white text-xs">{lead.title}</div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-[11px] text-emerald-300 font-bold">Projeto Landing Page UAU Vendido!</div>
                <div className="text-[10px] text-slate-400">{lead.city} • {lead.phone}</div>
              </div>
            ))}
            {closed.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-500">Marque leads como fechados após aprovação</div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
