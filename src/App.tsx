import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { LeadSearchSection } from './components/LeadSearchSection';
import { PageSpeedAuditSection } from './components/PageSpeedAuditSection';
import { UAULandingPagesSection } from './components/UAULandingPagesSection';
import { ProposalsKanbanSection } from './components/ProposalsKanbanSection';
import { ProposalPitchModal } from './components/ProposalPitchModal';
import { StandaloneMobilePreview } from './components/StandaloneMobilePreview';
import { Lead, SearchFilters, GeneratedLandingPagesData, PitchProposal, PageSpeedAudit } from './types';
import { exportLeadsToCSV } from './lib/csvExport';
import confetti from 'canvas-confetti';

const STORAGE_KEY = 'maps_leads_uau_data_v1';

export default function App() {
  const [isPreviewMode, setIsPreviewMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('preview') === '1' || params.has('model') || params.has('lead');
    }
    return false;
  });

  const [previewLeadTitle, setPreviewLeadTitle] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('lead') || '';
    }
    return '';
  });

  const [previewModelKey, setPreviewModelKey] = useState<'model1' | 'model2' | 'model3'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const m = params.get('model');
      if (m === 'model2' || m === 'model3') return m;
    }
    return 'model1';
  });

  const [activeTab, setActiveTab] = useState<'miner' | 'pagespeed' | 'landing_pages' | 'proposals'>('miner');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  
  // Loading states
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [isGeneratingLP, setIsGeneratingLP] = useState<boolean>(false);
  const [isProposalLoading, setIsProposalLoading] = useState<boolean>(false);

  // Proposal modal state
  const [proposalLead, setProposalLead] = useState<Lead | null>(null);
  const [proposalData, setProposalData] = useState<PitchProposal | null>(null);

  // Notification / Toast message
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load persisted leads or trigger initial search on first turn
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setLeads(parsed);
          setSelectedLeadId(parsed[0].id);
          return;
        }
      }
    } catch (e) {
      console.warn("Local storage parse error:", e);
    }

    // Default initial seed fetch
    fetchInitialSeedLeads();
  }, []);

  // Sync to localStorage
  useEffect(() => {
    try {
      if (leads.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (e) {
      console.warn("Local storage write error:", e);
    }
  }, [leads]);

  const fetchInitialSeedLeads = async () => {
    setIsSearching(true);
    try {
      const res = await fetch('/api/leads/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filters: {
            country: "USA",
            category: "HVAC & Home Services",
            city: "Dallas",
            state: "TX",
            neighborhood: "",
            query: "",
            onlyWithWebsite: false,
            onlyWithoutWebsite: false,
            minRating: 4.0,
            minReviews: 10,
            radiusKm: 15,
            language: "en"
          },
          count: 10,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.leads && data.leads.length > 0) {
          setLeads(data.leads);
          setSelectedLeadId(data.leads[0].id);
        }
      }
    } catch (err) {
      console.error("Initial leads fetch error:", err);
    } finally {
      setIsSearching(false);
    }
  };

  // Search API Call
  const handleSearchLeads = async (filters: SearchFilters, count: number) => {
    setIsSearching(true);
    try {
      const res = await fetch('/api/leads/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters, count }),
      });

      if (!res.ok) {
        throw new Error('Falha ao minerar leads no Google Maps');
      }

      const data = await res.json();
      if (data.leads && Array.isArray(data.leads)) {
        setLeads(data.leads);
        if (data.leads.length > 0) {
          setSelectedLeadId(data.leads[0].id);
        }

        confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
        showToast(`⚡ ${data.leads.length} leads minerados com sucesso no Google Maps!`, 'success');
      }
    } catch (err: any) {
      console.error("Search error:", err);
      showToast(err.message || 'Erro na mineração de leads', 'error');
    } finally {
      setIsSearching(false);
    }
  };

  // PageSpeed Audit Call for single lead
  const handleRunAudit = async (lead: Lead) => {
    if (!lead.website) {
      showToast('Este lead não possui website para testar.', 'info');
      return;
    }

    setIsAuditing(true);
    try {
      const res = await fetch('/api/pagespeed/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: lead.website,
          businessName: lead.title,
          category: lead.category,
        }),
      });

      if (!res.ok) {
        throw new Error('Falha ao auditar no PageSpeed Insights');
      }

      const data = await res.json();
      const auditResult: PageSpeedAudit = data.audit || data;
      
      // Update lead in state
      setLeads(prev => prev.map(l => {
        if (l.id === lead.id) {
          return {
            ...l,
            auditResult,
            proposalStatus: l.proposalStatus === 'not_contacted' ? 'analyzed' : l.proposalStatus
          };
        }
        return l;
      }));

      setSelectedLeadId(lead.id);
      setActiveTab('pagespeed');
      showToast(`📊 Auditoria PageSpeed concluída para ${lead.title}!`, 'success');
    } catch (err: any) {
      console.error("Audit error:", err);
      showToast('Erro ao rodar PageSpeed Insights', 'error');
    } finally {
      setIsAuditing(false);
    }
  };

  // Batch Audit for multiple leads
  const handleBatchAudit = async (targets: Lead[]) => {
    setIsAuditing(true);
    showToast(`Iniciando auditoria em lote de ${targets.length} domínios...`, 'info');

    try {
      const payload = targets.map(t => ({
        url: t.website || '',
        businessName: t.title,
        category: t.category,
      }));

      const res = await fetch('/api/pagespeed/batch-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sites: payload }),
      });

      if (!res.ok) throw new Error('Erro na auditoria em lote');

      const data = await res.json();
      const resultsMap: Record<string, any> = {};
      data.results.forEach((r: any) => {
        resultsMap[r.businessName] = r.audit;
      });

      setLeads(prev => prev.map(l => {
        if (resultsMap[l.title]) {
          return {
            ...l,
            auditResult: resultsMap[l.title],
            proposalStatus: l.proposalStatus === 'not_contacted' ? 'analyzed' : l.proposalStatus
          };
        }
        return l;
      }));

      setActiveTab('pagespeed');
      showToast(`⚡ ${targets.length} domínios auditados com sucesso!`, 'success');
    } catch (err) {
      console.error("Batch audit error:", err);
      showToast('Falha na auditoria em lote', 'error');
    } finally {
      setIsAuditing(false);
    }
  };

  // Generate 3 UAU Landing Pages with Gemini
  const handleGenerateLandingPages = async (lead: Lead) => {
    setIsGeneratingLP(true);
    setSelectedLeadId(lead.id);
    setActiveTab('landing_pages');

    try {
      const res = await fetch('/api/landing-pages/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead }),
      });

      if (!res.ok) throw new Error('Falha ao gerar Landing Pages');

      const generatedData: GeneratedLandingPagesData = await res.json();

      setLeads(prev => prev.map(l => {
        if (l.id === lead.id) {
          return {
            ...l,
            generatedLandingPages: generatedData
          };
        }
        return l;
      }));

      confetti({ particleCount: 80, spread: 90, origin: { y: 0.5 } });
      showToast(`✨ 3 Modelos UAU gerados para ${lead.title}!`, 'success');
    } catch (err: any) {
      console.error("Generate LP error:", err);
      showToast('Erro na geração das páginas UAU', 'error');
    } finally {
      setIsGeneratingLP(false);
    }
  };

  // Open Proposal Modal & Fetch/Generate Pitch
  const handleOpenProposalModal = async (lead: Lead) => {
    setProposalLead(lead);
    setIsProposalLoading(true);

    try {
      const res = await fetch('/api/proposal/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lead,
          audit: lead.auditResult,
        }),
      });

      if (res.ok) {
        const proposal: PitchProposal = await res.json();
        setProposalData(proposal);
      }
    } catch (err) {
      console.error("Proposal error:", err);
    } finally {
      setIsProposalLoading(false);
    }
  };

  // Export CSV
  const handleExportCSV = (selectedOnly: boolean = false) => {
    const dataToExport = selectedOnly 
      ? leads.filter(l => l.id === selectedLeadId)
      : leads;
    
    if (dataToExport.length === 0) {
      showToast('Nenhum dado para exportar.', 'info');
      return;
    }

    const filename = `leads_maps_${new Date().toISOString().split('T')[0]}`;
    exportLeadsToCSV(dataToExport, filename);
    showToast(`Arquivo CSV exportado com ${dataToExport.length} registros!`, 'success');
  };

  const handleUpdateLeadStatus = (leadId: string, status: Lead['proposalStatus']) => {
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return { ...l, proposalStatus: status };
      }
      return l;
    }));
    showToast(`Status do lead atualizado para "${status}"`, 'success');
  };

  const handleClearLeads = () => {
    setLeads([]);
    setSelectedLeadId(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {
      console.warn("Storage removal error:", e);
    }
    showToast('Lista de leads limpa com sucesso.', 'info');
  };

  // Selected Lead object
  const selectedLead = leads.find(l => l.id === selectedLeadId) || leads[0] || null;
  const auditedLeads = leads.filter(l => Boolean(l.auditResult));

  // If opened in mobile demo mode (e.g. from QR code scan)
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
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-amber-500 selection:text-slate-950">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className={`px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border ${
            toastMessage.type === 'success' ? 'bg-emerald-900/90 text-emerald-200 border-emerald-500/40' :
            toastMessage.type === 'error' ? 'bg-rose-900/90 text-rose-200 border-rose-500/40' :
            'bg-slate-900 text-slate-200 border-slate-700'
          }`}>
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* Main Global Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        totalLeadsCount={leads.length}
        auditedLeadsCount={auditedLeads.length}
        generatedLPsCount={leads.filter(l => Boolean(l.generatedLandingPages)).length}
        onExportCSV={() => handleExportCSV(false)}
        selectedLeadTitle={selectedLead?.title}
      />

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* TAB 1: Lead Search / Maps Miner */}
        {activeTab === 'miner' && (
          <LeadSearchSection
            leads={leads}
            isSearching={isSearching}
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
                handleGenerateLandingPages(lead);
              }
            }}
            onOpenProposalModal={handleOpenProposalModal}
            selectedLeadId={selectedLeadId}
            onSelectLead={(id) => setSelectedLeadId(id)}
            onBatchAudit={handleBatchAudit}
            onClearLeads={handleClearLeads}
          />
        )}

        {/* TAB 2: PageSpeed Audit Dashboard */}
        {activeTab === 'pagespeed' && (
          <PageSpeedAuditSection
            selectedLead={selectedLead}
            allAuditedLeads={auditedLeads}
            onRunAudit={handleRunAudit}
            isAuditing={isAuditing}
            onGenerateLandingPages={handleGenerateLandingPages}
            onOpenProposalModal={handleOpenProposalModal}
            onSelectLead={(lead) => setSelectedLeadId(lead.id)}
            onBackToLeads={() => setActiveTab('miner')}
          />
        )}

        {/* TAB 3: UAU! Landing Page Models */}
        {activeTab === 'landing_pages' && (
          <UAULandingPagesSection
            selectedLead={selectedLead}
            generatedPages={selectedLead?.generatedLandingPages || null}
            isGenerating={isGeneratingLP}
            onGenerateLandingPages={handleGenerateLandingPages}
            onOpenProposalModal={handleOpenProposalModal}
            onBackToLeads={() => setActiveTab('miner')}
          />
        )}

        {/* TAB 4: Commercial Pipeline & CRM */}
        {activeTab === 'proposals' && (
          <ProposalsKanbanSection
            leads={leads}
            onOpenProposalModal={handleOpenProposalModal}
            onSelectLeadForAudit={(lead) => {
              setSelectedLeadId(lead.id);
              handleRunAudit(lead);
            }}
            onSelectLeadForLandingPages={(lead) => {
              setSelectedLeadId(lead.id);
              handleGenerateLandingPages(lead);
            }}
            onUpdateStatus={handleUpdateLeadStatus}
            onExportCSV={() => handleExportCSV(false)}
            onBackToLeads={() => setActiveTab('miner')}
          />
        )}

      </main>

      {/* Commercial Proposal Pitch Modal */}
      {proposalLead && (
        <ProposalPitchModal
          lead={proposalLead}
          proposal={proposalData}
          isLoading={isProposalLoading}
          onClose={() => {
            setProposalLead(null);
            setProposalData(null);
          }}
          onUpdateStatus={handleUpdateLeadStatus}
        />
      )}

      {/* Persistent Bottom Bar for Mobile Quick Jump */}
      <footer className="bg-slate-900/90 border-t border-slate-800/80 py-3 px-4 text-center text-xs text-slate-500 flex items-center justify-between">
        <div>
          <strong>Maps Lead Miner &amp; UAU Landing Page Builder</strong> • Motor de IA Gemini + PageSpeed Insights
        </div>
        <div className="text-[11px] text-slate-400">
          Dados Únicos Garantidos • Exportação CSV Ativa
        </div>
      </footer>

    </div>
  );
}
