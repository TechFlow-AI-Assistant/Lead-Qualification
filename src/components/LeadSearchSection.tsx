import React, { useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  RefreshCw,
  Download,
  Globe,
  Phone,
  Star,
  ExternalLink,
  Zap,
  LayoutTemplate,
  MessageSquare,
  CheckSquare,
  Square,
  ShieldCheck,
  AlertCircle,
  Building,
  SlidersHorizontal,
  Table as TableIcon,
  LayoutGrid,
  EyeOff,
  Smartphone,
  PhoneCall,
  MessageCircle,
  Info,
  AlertTriangle,
  Briefcase,
  Ban,
  GitBranch,
  History,
  Layers,
} from 'lucide-react';
import {
  Lead,
  LeadHistoryEntry,
  QualificationCriterion,
  SearchBatchMetadata,
  SearchFilters,
  SearchRound,
} from '../types';
import { analyzePhoneNumber, generateOutreachDrafts, triggerHushedAction } from '../utils/phoneValidator';
import {
  computeTransparentFitScore,
  getStageMeta,
  getWebsiteDisplayInfo,
  normalizePipelineStage,
} from '../utils/qualification';
import { classifyPerformanceBand, isAuditFailureStatus } from '../utils/auditQueue';
import { PhoneDetailsModal } from './PhoneDetailsModal';
import { HushedActionModal } from './HushedActionModal';

interface LeadSearchSectionProps {
  leads: Lead[];
  searchRounds: SearchRound[];
  activeRoundId: string; // 'all' | 'none' | batchId
  onSelectRound: (roundId: string) => void;
  isSearching: boolean;
  lastSearchBatch: SearchBatchMetadata | null;
  searchError: string | null;
  searchEmptyMessage: string | null;
  qualificationCriteria: QualificationCriterion[];
  onSearch: (filters: SearchFilters, count: number) => Promise<void>;
  onExportCSV: (
    mode: 'round' | 'selected' | 'consolidated',
    subsetLeads?: Lead[],
    round?: SearchRound | null
  ) => void;
  onSelectLeadForAudit: (lead: Lead) => void;
  onSelectLeadForLandingPages: (lead: Lead) => void;
  onOpenProposalModal: (lead: Lead) => void;
  onOpenQualification: (lead: Lead) => void;
  onMarkDoNotContact: (lead: Lead) => void;
  onRecordOutreachEvent: (
    leadId: string,
    entry: Omit<LeadHistoryEntry, 'id' | 'date'>,
    moveToContacted?: boolean
  ) => void;
  selectedLeadId: string | null;
  onSelectLead?: (leadId: string) => void;
  onOpenBatchAudit: (targets: Lead[], scopeLabel: string) => void;
  onClearView: () => void;
}

const PRESET_CATEGORIES = [
  'Roofing',
  'HVAC',
  'Plumbing',
  'Electrical',
  'Pool Service',
  'Painting',
  'Landscaping',
  'Tile & Flooring',
  'General Contractor',
  'Pressure Washing',
  'Pest Control',
  'Appliance Repair',
  'Handyman',
];

const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
];

const PRESET_CITIES = [
  { city: 'Miami', state: 'FL', neighborhood: 'Brickell' },
  { city: 'Orlando', state: 'FL', neighborhood: 'Winter Park' },
  { city: 'Tampa', state: 'FL', neighborhood: 'Hyde Park' },
  { city: 'Austin', state: 'TX', neighborhood: 'Downtown' },
  { city: 'Dallas', state: 'TX', neighborhood: 'Uptown' },
  { city: 'Houston', state: 'TX', neighborhood: 'The Heights' },
  { city: 'Phoenix', state: 'AZ', neighborhood: 'Scottsdale' },
  { city: 'Los Angeles', state: 'CA', neighborhood: 'Beverly Hills' },
  { city: 'San Diego', state: 'CA', neighborhood: 'La Jolla' },
  { city: 'Atlanta', state: 'GA', neighborhood: 'Buckhead' },
  { city: 'Charlotte', state: 'NC', neighborhood: 'South End' },
  { city: 'Chicago', state: 'IL', neighborhood: 'Lincoln Park' },
  { city: 'New York', state: 'NY', neighborhood: 'Manhattan' },
  { city: 'Seattle', state: 'WA', neighborhood: 'Bellevue' },
  { city: 'Denver', state: 'CO', neighborhood: 'Cherry Creek' },
];

export const LeadSearchSection: React.FC<LeadSearchSectionProps> = ({
  leads,
  searchRounds,
  activeRoundId,
  onSelectRound,
  isSearching,
  lastSearchBatch,
  searchError,
  searchEmptyMessage,
  qualificationCriteria,
  onSearch,
  onExportCSV,
  onSelectLeadForAudit,
  onSelectLeadForLandingPages,
  onOpenProposalModal,
  onOpenQualification,
  onMarkDoNotContact,
  onRecordOutreachEvent,
  selectedLeadId,
  onSelectLead,
  onOpenBatchAudit,
  onClearView,
}) => {
  const [category, setCategory] = useState<string>('Roofing');
  const [customCategory, setCustomCategory] = useState<string>('');
  const [cityPreset, setCityPreset] = useState<string>('Miami|FL');
  const [city, setCity] = useState<string>('Miami');
  const [neighborhood, setNeighborhood] = useState<string>('Brickell');
  const [state, setState] = useState<string>('FL');
  const [count, setCount] = useState<number>(20);
  const [websiteFilter, setWebsiteFilter] = useState<'all' | 'without_website' | 'with_website'>('all');
  const [minRating] = useState<number>(4.0);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [phoneTypeFilter, setPhoneTypeFilter] = useState<'all' | 'with_phone' | 'without_phone'>('all');
  const [roundFilterMode, setRoundFilterMode] = useState<
    'all' | 'new' | 'reencountered' | 'branches' | 'blocked'
  >('all');
  const [phoneModalLead, setPhoneModalLead] = useState<Lead | null>(null);
  const [hushedModalLead, setHushedModalLead] = useState<Lead | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  React.useEffect(() => {
    setSelectedLeadIds((prev) => {
      if (prev.size === 0) return prev;
      const validIds = new Set(leads.map((l) => l.id));
      const next = new Set(Array.from(prev).filter((id) => validIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [leads]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const activeCategory = category === 'OUTRO' ? customCategory.trim() : category;

  const currentFormFilters: SearchFilters = {
    country: 'USA',
    category: activeCategory || 'Roofing',
    city: city.trim() || 'Miami',
    state: state.trim() || 'FL',
    neighborhood: neighborhood.trim(),
    query: '',
    onlyWithWebsite: websiteFilter === 'with_website',
    onlyWithoutWebsite: websiteFilter === 'without_website',
    minRating,
    minReviews: 5,
    radiusKm: 15,
  };

  const activeRound: SearchRound | null = useMemo(() => {
    if (activeRoundId === 'all' || activeRoundId === 'none') return null;
    return searchRounds.find((r) => r.batchId === activeRoundId) || null;
  }, [searchRounds, activeRoundId]);

  const displayedRoundMeta = activeRound || lastSearchBatch;

  // Detect filter drift vs last executed search batch
  const hasFilterDrift = Boolean(
    displayedRoundMeta &&
      !displayedRoundMeta.isLegacyRound &&
      activeRoundId !== 'none' &&
      leads.length > 0 &&
      (displayedRoundMeta.filters.category !== currentFormFilters.category ||
        displayedRoundMeta.filters.city !== currentFormFilters.city ||
        displayedRoundMeta.filters.state !== currentFormFilters.state ||
        (displayedRoundMeta.filters.neighborhood || '') !== currentFormFilters.neighborhood ||
        displayedRoundMeta.filters.onlyWithWebsite !== currentFormFilters.onlyWithWebsite ||
        displayedRoundMeta.filters.onlyWithoutWebsite !== currentFormFilters.onlyWithoutWebsite)
  );

  // Leads belonging to active round view ('all', 'none', or specific batchId)
  const roundScopedLeads = useMemo(() => {
    if (activeRoundId === 'none') return [];
    if (activeRoundId === 'all') return leads;
    return leads.filter(
      (l) =>
        (Array.isArray(l.roundIds) && l.roundIds.includes(activeRoundId)) ||
        l.sourceBatchId === activeRoundId
    );
  }, [leads, activeRoundId]);

  const getStatusInActiveRound = (lead: Lead): 'new' | 'reencountered' | 'inconclusive_branch' | 'blocked_dnc' | 'legacy' => {
    const stage = normalizePipelineStage(lead.proposalStatus);
    if (stage === 'nao_contatar') return 'blocked_dnc';
    if (activeRound && Array.isArray(lead.roundParticipations)) {
      const match = lead.roundParticipations.find((p) => p.batchId === activeRound.batchId);
      if (match) return match.statusInRound;
    }
    if (lead.dedupeStatus === 'reencountered') return 'reencountered';
    if (lead.dedupeStatus === 'inconclusive_branch') return 'inconclusive_branch';
    if (lead.sourceBatchId === 'legacy_imported') return 'legacy';
    return 'new';
  };

  const displayedLeads = useMemo(() => {
    return roundScopedLeads.filter((lead) => {
      if (phoneTypeFilter === 'with_phone' && !(lead.phone && lead.phone.trim().length > 5)) {
        return false;
      }
      if (phoneTypeFilter === 'without_phone' && lead.phone && lead.phone.trim().length > 5) {
        return false;
      }
      if (roundFilterMode !== 'all') {
        const st = getStatusInActiveRound(lead);
        if (roundFilterMode === 'new' && st !== 'new') return false;
        if (roundFilterMode === 'reencountered' && st !== 'reencountered') return false;
        if (roundFilterMode === 'branches' && lead.dedupeStatus !== 'inconclusive_branch') return false;
        if (roundFilterMode === 'blocked' && normalizePipelineStage(lead.proposalStatus) !== 'nao_contatar') {
          return false;
        }
      }
      return true;
    });
  }, [roundScopedLeads, phoneTypeFilter, roundFilterMode, activeRound]);

  const withPhoneCount = roundScopedLeads.filter((l) => l.phone && l.phone.trim().length > 5).length;
  const withoutPhoneCount = roundScopedLeads.length - withPhoneCount;

  const newInScopeCount = roundScopedLeads.filter((l) => getStatusInActiveRound(l) === 'new').length;
  const reencounteredInScopeCount = roundScopedLeads.filter(
    (l) => getStatusInActiveRound(l) === 'reencountered'
  ).length;
  const branchesInScopeCount = roundScopedLeads.filter(
    (l) => l.dedupeStatus === 'inconclusive_branch'
  ).length;
  const blockedInScopeCount = roundScopedLeads.filter(
    (l) => normalizePipelineStage(l.proposalStatus) === 'nao_contatar'
  ).length;

  const getCleanGoogleMapsUrl = (lead: Lead) => {
    if (lead.googleMapsUrl && lead.googleMapsUrl.startsWith('http')) {
      return lead.googleMapsUrl;
    }
    const query = lead.title
      ? `${lead.title}, ${lead.city} ${lead.state || ''}`.trim()
      : `${lead.category || ''} in ${lead.city} ${lead.state || ''} ${lead.country || 'USA'}`.trim();
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  };

  const handleCityChange = (presetKey: string) => {
    setCityPreset(presetKey);
    if (presetKey === 'CUSTOM') {
      setCity('');
      setNeighborhood('');
      return;
    }
    const found = PRESET_CITIES.find((c) => `${c.city}|${c.state}` === presetKey);
    if (found) {
      setCity(found.city);
      setState(found.state);
      setNeighborhood(found.neighborhood);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(currentFormFilters, count);
  };

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    const visibleIds = displayedLeads.map((l) => l.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedLeadIds.has(id));
    if (allSelected) {
      setSelectedLeadIds(new Set());
    } else {
      setSelectedLeadIds(new Set(visibleIds));
    }
  };

  const handleBatchAuditClick = () => {
    const selectedTargets = displayedLeads.filter((l) => selectedLeadIds.has(l.id));
    if (selectedTargets.length > 0) {
      onOpenBatchAudit(selectedTargets, `${selectedTargets.length} selecionada(s)`);
      return;
    }
    if (roundScopedLeads.length > 0) {
      const label = activeRound
        ? `Rodada ${activeRound.filters.category} (${activeRound.filters.city})`
        : `Visualização atual (${roundScopedLeads.length} empresas)`;
      onOpenBatchAudit(roundScopedLeads, label);
      return;
    }
    showToast('Nenhuma empresa na visualização atual para auditar.');
  };

  const handleDirectWhatsApp = (lead: Lead) => {
    const analysis = analyzePhoneNumber(lead.phone, lead.country || 'USA');
    const draft = generateOutreachDrafts({ lead, language: 'en' }).whatsappPitch;
    const url = `https://api.whatsapp.com/send?phone=${analysis.e164Phone}&text=${encodeURIComponent(draft)}`;
    onRecordOutreachEvent(
      lead.id,
      {
        type: 'outreach_opened',
        channel: 'whatsapp',
        confirmedSent: false,
        summary: 'WhatsApp aberto com rascunho preparado (envio não confirmado automaticamente).',
      },
      false
    );
    showToast(`WhatsApp aberto para ${lead.title} (envio aguarda confirmação manual).`);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDirectHushed = (lead: Lead) => {
    const analysis = analyzePhoneNumber(lead.phone, lead.country || 'USA');
    const draft = generateOutreachDrafts({ lead, language: 'en' }).smsPitch;
    triggerHushedAction(lead.phone, draft);
    onRecordOutreachEvent(
      lead.id,
      {
        type: 'outreach_opened',
        channel: 'hushed',
        confirmedSent: false,
        summary: 'Modal Hushed/SMS aberto com rascunho preparado (envio não confirmado).',
      },
      false
    );
    showToast(`Número ${analysis.formatted} copiado. Confirme o envio apenas se concluir no app.`);
    setHushedModalLead(lead);
  };

  const websiteFilterLabel = (f: SearchFilters) =>
    f.onlyWithoutWebsite
      ? 'Sem website na fonte'
      : f.onlyWithWebsite
      ? 'Com website na fonte'
      : 'Todos (com e sem website)';

  return (
    <div className="space-y-6">
      {/* Search Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
              <Search className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Rodadas de Prospecção (Google Places API Oficial)
              </h2>
              <p className="text-sm text-slate-400">
                Solicite até 100 empresas por rodada (respeitando paginação e disponibilidade real da API), com histórico completo e deduplicação por <code className="text-amber-300">place_id</code>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3.5 py-2 rounded-xl">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Persistência local no navegador • Filiais preservadas</span>
          </div>
        </div>

        <form onSubmit={handleSearchSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Segment */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-amber-400" />
                <span>Segmento / Categoria</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500"
              >
                {PRESET_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="OUTRO">Outro segmento personalizado...</option>
              </select>
              {category === 'OUTRO' && (
                <input
                  type="text"
                  placeholder="Ex.: Solar Panel, Commercial Cleaning..."
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="mt-2 w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm outline-none"
                  required
                />
              )}
            </div>

            {/* City & State */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>Cidade e Estado (EUA)</span>
              </label>
              <select
                value={cityPreset}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {PRESET_CITIES.map((c) => (
                  <option key={`${c.city}|${c.state}`} value={`${c.city}|${c.state}`}>
                    {c.state} — {c.city}, {c.state}
                  </option>
                ))}
                <option value="CUSTOM">Outra Cidade e Estado...</option>
              </select>
              {cityPreset === 'CUSTOM' && (
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="col-span-2 bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm outline-none"
                    required
                  />
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="bg-slate-950 border border-slate-700 text-white rounded-xl px-2 py-2 text-sm outline-none"
                  >
                    {US_STATES.map((st) => (
                      <option key={st.code} value={st.code}>
                        {st.code}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Neighborhood */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                <span>Bairro / Região (Opcional)</span>
              </label>
              <input
                type="text"
                placeholder="Ex.: Brickell, Downtown..."
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-500"
              />
            </div>

            {/* Website Filter */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-amber-400" />
                <span>Filtro de Website na Fonte</span>
              </label>
              <select
                value={websiteFilter}
                onChange={(e) => setWebsiteFilter(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="all">Todos (com e sem website informado)</option>
                <option value="with_website">Somente com website informado na fonte</option>
                <option value="without_website">Somente sem website informado na fonte</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
            <div className="flex items-center gap-2.5 flex-wrap">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                <span>Até quantos na rodada:</span>
              </label>
              <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-700">
                {[10, 20, 50, 100].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCount(num)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      count === num ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-slate-400">
                (Google Places retorna até o limite de paginação disponível na região)
              </span>
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="w-full sm:w-auto flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-6 py-2.5 rounded-xl text-sm shadow-lg transition disabled:opacity-60 cursor-pointer"
            >
              {isSearching ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Consultando API Oficial ({count})...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Executar Rodada ({count})</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Round History Selector & Cards */}
      {searchRounds.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 md:p-5 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-amber-400" />
              <span>Histórico de Rodadas ({searchRounds.length})</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  onSelectRound('all');
                  setRoundFilterMode('all');
                }}
                className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 border cursor-pointer ${
                  activeRoundId === 'all'
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Base Consolidada ({leads.length})</span>
              </button>

              <button
                type="button"
                onClick={() => onExportCSV('consolidated', leads, null)}
                disabled={leads.length === 0}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV Consolidado</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
            {searchRounds.map((round) => {
              const isActive = activeRoundId === round.batchId;
              const roundLeadsCount = leads.filter(
                (l) =>
                  (Array.isArray(l.roundIds) && l.roundIds.includes(round.batchId)) ||
                  l.sourceBatchId === round.batchId
              ).length;

              return (
                <div
                  key={round.batchId}
                  onClick={() => {
                    onSelectRound(round.batchId);
                    setRoundFilterMode('all');
                  }}
                  className={`p-3 rounded-xl border cursor-pointer transition space-y-1.5 ${
                    isActive
                      ? 'bg-amber-500/10 border-amber-500/60 ring-1 ring-amber-500/30'
                      : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white truncate">
                      {round.isLegacyRound
                        ? 'Rodada Legada (Migração)'
                        : `${round.filters.category} — ${round.filters.city}${
                            round.filters.state ? '/' + round.filters.state : ''
                          }`}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase shrink-0 ${
                        round.executionStatus === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : round.executionStatus === 'partial'
                          ? 'bg-amber-500/15 text-amber-300'
                          : round.executionStatus === 'error'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {round.executionStatus}
                    </span>
                  </div>

                  <div className="text-[10px] text-slate-400 font-mono truncate">
                    {round.batchId} •{' '}
                    {round.executedAt
                      ? new Date(round.executedAt).toLocaleString('pt-BR')
                      : 'Data original não registrada'}
                  </div>

                  <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-800/80">
                    <span className="text-slate-300">
                      Sol: {round.requestedCount ?? '-'} • Ret: {round.returnedCount} • Base: {roundLeadsCount}
                    </span>
                    <span className="text-emerald-300 font-mono">
                      +{round.dedupeStats.newCount}n / {round.dedupeStats.reencounteredCount ?? 0}r /{' '}
                      {round.dedupeStats.doNotContactCount}bl
                    </span>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const rLeads = leads.filter(
                          (l) =>
                            (Array.isArray(l.roundIds) && l.roundIds.includes(round.batchId)) ||
                            l.sourceBatchId === round.batchId
                        );
                        onExportCSV('round', rLeads, round);
                      }}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>CSV Rodada</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Explicit Loading State */}
      {isSearching && (
        <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-6 flex items-center gap-3 text-sm text-amber-200">
          <RefreshCw className="w-5 h-5 animate-spin text-amber-400 shrink-0" />
          <span>Consultando Google Places API (New) com os filtros selecionados...</span>
        </div>
      )}

      {/* Explicit Integration Error State */}
      {searchError && !isSearching && (
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-200">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-sm text-rose-300 block">Falha na consulta da busca</strong>
            <p className="mt-0.5">{searchError}</p>
            <p className="text-rose-300/80 mt-1">
              Nenhum resultado demonstrativo ou fictício foi inserido para mascarar a falha.
            </p>
          </div>
        </div>
      )}

      {/* Filter Drift Warning */}
      {hasFilterDrift && displayedRoundMeta && (
        <div className="bg-amber-950/40 border border-amber-500/40 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-amber-300 block">Filtros alterados sem nova rodada executada</strong>
            <p className="mt-0.5">
              Os parâmetros acima foram modificados, mas os resultados exibidos pertencem à rodada{' '}
              <strong>{displayedRoundMeta.batchId}</strong>:{' '}
              <strong>
                {displayedRoundMeta.filters.category} em {displayedRoundMeta.filters.city},{' '}
                {displayedRoundMeta.filters.state}
                {displayedRoundMeta.filters.neighborhood ? ` (${displayedRoundMeta.filters.neighborhood})` : ''}
              </strong>{' '}
              ({websiteFilterLabel(displayedRoundMeta.filters)},{' '}
              {displayedRoundMeta.executedAt
                ? new Date(displayedRoundMeta.executedAt).toLocaleString('pt-BR')
                : 'sem data'}
              ).
            </p>
          </div>
        </div>
      )}

      {/* Active Round Metadata Banner */}
      {activeRound && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>
                Rodada Selecionada: <code className="text-amber-300">{activeRound.batchId}</code> •{' '}
                {activeRound.sourceProvider}
              </span>
            </div>
            <span className="text-slate-400 font-mono">
              {activeRound.executedAt
                ? `Data: ${new Date(activeRound.executedAt).toLocaleString('pt-BR')}`
                : 'Data original não registrada'}
            </span>
          </div>

          {activeRound.executionMessage && (
            <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-200">
              {activeRound.executionMessage}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Segmento</span>
              <strong className="text-slate-200">{activeRound.filters.category}</strong>
            </div>
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Cidade / Estado / Bairro</span>
              <strong className="text-slate-200">
                {activeRound.filters.city}
                {activeRound.filters.state ? `/${activeRound.filters.state}` : ''}
                {activeRound.filters.neighborhood ? ` (${activeRound.filters.neighborhood})` : ''}
              </strong>
            </div>
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Filtro de Website</span>
              <strong className="text-slate-200">{websiteFilterLabel(activeRound.filters)}</strong>
            </div>
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Solicitado / Retornado</span>
              <strong className="text-amber-300 font-mono">
                {activeRound.requestedCount ?? '-'} / {activeRound.returnedCount}
              </strong>
            </div>
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Novos / Reencontrados</span>
              <strong className="text-emerald-300 font-mono">
                {activeRound.dedupeStats.newCount} novos •{' '}
                {activeRound.dedupeStats.reencounteredCount ?? activeRound.dedupeStats.duplicateCount} reenc.
              </strong>
            </div>
            <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
              <span className="text-[10px] text-slate-400 block">Filiais / Bloqueados</span>
              <strong className="text-sky-300 font-mono">
                {activeRound.dedupeStats.inconclusiveCount} filiais • {activeRound.dedupeStats.doNotContactCount}{' '}
                bloq.
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Empty Search Result Banner */}
      {searchEmptyMessage && !isSearching && (
        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 text-center space-y-2 text-xs">
          <h3 className="text-sm font-bold text-white">Rodada concluída sem novos registros</h3>
          <p className="text-slate-400">{searchEmptyMessage}</p>
        </div>
      )}

      {/* Leads Toolbar */}
      {roundScopedLeads.length > 0 && (
        <div className="space-y-2.5">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={selectAllVisible}
                className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer"
              >
                {displayedLeads.length > 0 && displayedLeads.every((l) => selectedLeadIds.has(l.id)) ? (
                  <>
                    <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
                    Desmarcar Visíveis
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5 text-slate-400" />
                    Selecionar Visíveis ({displayedLeads.length})
                  </>
                )}
              </button>

              {selectedLeadIds.size > 0 && (
                <span className="text-xs text-amber-400 font-medium">{selectedLeadIds.size} selecionado(s)</span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleBatchAuditClick}
                className="flex items-center gap-1.5 text-xs font-semibold bg-emerald-600/90 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {selectedLeadIds.size > 0
                    ? `Auditar Selecionados (${selectedLeadIds.size})`
                    : `Auditar Visualização (${roundScopedLeads.length})`}
                </span>
              </button>

              {activeRound && (
                <button
                  type="button"
                  onClick={() => onExportCSV('round', roundScopedLeads, activeRound)}
                  className="flex items-center gap-1.5 text-xs font-semibold bg-amber-600/90 hover:bg-amber-500 text-white px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV Rodada ({roundScopedLeads.length})</span>
                </button>
              )}

              {selectedLeadIds.size > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onExportCSV(
                      'selected',
                      leads.filter((l) => selectedLeadIds.has(l.id)),
                      activeRound
                    )
                  }
                  className="flex items-center gap-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-lg transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV Selecionados ({selectedLeadIds.size})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onExportCSV('consolidated', leads, null)}
                className="flex items-center gap-1.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 px-3 py-1.5 rounded-lg transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV Consolidado ({leads.length})</span>
              </button>

              <div className="flex items-center bg-slate-950 rounded-lg p-0.5 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded cursor-pointer ${
                    viewMode === 'grid' ? 'bg-slate-800 text-amber-400' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded cursor-pointer ${
                    viewMode === 'table' ? 'bg-slate-800 text-amber-400' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <TableIcon className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedLeadIds(new Set());
                  onClearView();
                }}
                className="flex items-center gap-1 text-xs text-slate-300 hover:text-amber-300 bg-slate-950/80 border border-slate-800 px-2.5 py-1.5 rounded-lg transition cursor-pointer"
                title="Oculta a visualização atual sem apagar histórico de rodadas, leads ou bloqueios Não Contatar"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span>Limpar Visualização</span>
              </button>
            </div>
          </div>

          {/* Round Participation & Phone Filter Bars */}
          <div className="flex items-center justify-between flex-wrap gap-2 px-1 py-1 text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setRoundFilterMode('all')}
                className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer ${
                  roundFilterMode === 'all'
                    ? 'bg-slate-800 text-white border-slate-600'
                    : 'bg-slate-950/70 text-slate-400 border-slate-800'
                }`}
              >
                Todos ({roundScopedLeads.length})
              </button>
              <button
                type="button"
                onClick={() => setRoundFilterMode('new')}
                className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer ${
                  roundFilterMode === 'new'
                    ? 'bg-emerald-950 text-emerald-200 border-emerald-500'
                    : 'bg-slate-950/70 text-slate-400 border-slate-800'
                }`}
              >
                Novos ({newInScopeCount})
              </button>
              <button
                type="button"
                onClick={() => setRoundFilterMode('reencountered')}
                className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer ${
                  roundFilterMode === 'reencountered'
                    ? 'bg-sky-950 text-sky-200 border-sky-500'
                    : 'bg-slate-950/70 text-slate-400 border-slate-800'
                }`}
              >
                Reencontrados ({reencounteredInScopeCount})
              </button>
              <button
                type="button"
                onClick={() => setRoundFilterMode('branches')}
                className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer ${
                  roundFilterMode === 'branches'
                    ? 'bg-amber-950 text-amber-200 border-amber-500'
                    : 'bg-slate-950/70 text-slate-400 border-slate-800'
                }`}
              >
                Possíveis Filiais ({branchesInScopeCount})
              </button>
              <button
                type="button"
                onClick={() => setRoundFilterMode('blocked')}
                className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer ${
                  roundFilterMode === 'blocked'
                    ? 'bg-gray-800 text-white border-gray-500'
                    : 'bg-slate-950/70 text-slate-400 border-slate-800'
                }`}
              >
                Não Contatar ({blockedInScopeCount})
              </button>

              <span className="text-slate-600 mx-1">|</span>

              <button
                type="button"
                onClick={() => setPhoneTypeFilter('all')}
                className={`px-2 py-1 rounded-lg border cursor-pointer ${
                  phoneTypeFilter === 'all'
                    ? 'bg-slate-800 text-white border-slate-600'
                    : 'bg-slate-950 text-slate-400 border-slate-800'
                }`}
              >
                Tel: Todos
              </button>
              <button
                type="button"
                onClick={() => setPhoneTypeFilter('with_phone')}
                className={`px-2 py-1 rounded-lg border cursor-pointer ${
                  phoneTypeFilter === 'with_phone'
                    ? 'bg-emerald-950 text-emerald-200 border-emerald-500'
                    : 'bg-slate-950 text-slate-400 border-slate-800'
                }`}
              >
                Com Tel ({withPhoneCount})
              </button>
              <button
                type="button"
                onClick={() => setPhoneTypeFilter('without_phone')}
                className={`px-2 py-1 rounded-lg border cursor-pointer ${
                  phoneTypeFilter === 'without_phone'
                    ? 'bg-rose-950 text-rose-200 border-rose-500'
                    : 'bg-slate-950 text-slate-400 border-slate-800'
                }`}
              >
                Sem Tel ({withoutPhoneCount})
              </button>
            </div>

            <div className="text-[11px] text-slate-400">
              Exibindo <strong className="text-white">{displayedLeads.length}</strong> de{' '}
              <strong className="text-amber-400">{roundScopedLeads.length}</strong> nesta visualização (Total
              consolidado: {leads.length})
            </div>
          </div>
        </div>
      )}

      {/* Initial / Cleared View Empty State */}
      {roundScopedLeads.length === 0 && !isSearching && !searchEmptyMessage && !searchError && (
        <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-10 text-center max-w-xl mx-auto space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/20">
            <Search className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-white">
            {leads.length > 0
              ? 'Visualização limpa (seus dados e bloqueios estão preservados)'
              : 'Base limpa — aguardando sua primeira rodada'}
          </h3>
          <p className="text-xs text-slate-400">
            Nenhuma busca paga é disparada ao abrir ou recarregar o aplicativo.{' '}
            {leads.length > 0
              ? `Você possui ${leads.length} empresa(s) salva(s) em ${searchRounds.length} rodada(s). Selecione uma rodada acima ou clique em Base Consolidada.`
              : 'Escolha segmento, cidade e filtro de website acima e clique em Executar Rodada.'}
          </p>
          {leads.length > 0 && (
            <button
              type="button"
              onClick={() => onSelectRound('all')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Mostrar Base Consolidada ({leads.length})</span>
            </button>
          )}
        </div>
      )}

      {/* Grid View */}
      {displayedLeads.length > 0 && viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedLeads.map((lead) => {
            const isSelected = selectedLeadIds.has(lead.id);
            const isFocused = selectedLeadId === lead.id;
            const perfBand = classifyPerformanceBand(lead);
            const pAnalysis = analyzePhoneNumber(lead.phone, lead.country || 'USA');
            const websiteInfo = getWebsiteDisplayInfo(lead);
            const scoreInfo = computeTransparentFitScore(lead, qualificationCriteria);
            const stageMeta = getStageMeta(lead.proposalStatus);
            const statusInRound = getStatusInActiveRound(lead);
            const roundsCount = Array.isArray(lead.roundIds) ? lead.roundIds.length : 1;

            return (
              <div
                key={lead.id}
                id={`lead-card-${lead.id}`}
                onClick={() => onSelectLead?.(lead.id)}
                className={`bg-slate-900 border rounded-2xl p-5 transition-all flex flex-col justify-between relative ${
                  normalizePipelineStage(lead.proposalStatus) === 'nao_contatar'
                    ? 'border-gray-600 bg-slate-900/60 opacity-80'
                    : isSelected
                    ? 'border-amber-500 ring-2 ring-amber-500/30'
                    : isFocused
                    ? 'border-indigo-500/80 ring-1 ring-indigo-500/20'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div>
                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelectLead(lead.id);
                        }}
                        className="mt-0.5 p-1 -m-1 rounded-lg text-slate-500 hover:text-amber-400 cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-amber-400" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500" />
                        )}
                      </button>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${stageMeta.badgeClass}`}>
                            {stageMeta.shortLabel}
                          </span>
                          <span className="text-[11px] font-semibold text-amber-400 uppercase">
                            {lead.category}
                          </span>
                          {statusInRound === 'reencountered' && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 font-bold">
                              Reencontrado ({roundsCount} rod.)
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-white leading-tight mt-0.5">{lead.title}</h3>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-lg shrink-0"
                      title="Avaliação pública na fonte (não comprova faturamento nem orçamento)"
                    >
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className="text-xs font-bold text-amber-300">{lead.rating.toFixed(1)}</span>
                      <span className="text-[10px] text-slate-400">({lead.reviewCount})</span>
                    </div>
                  </div>

                  {/* Provenance & Dedupe Alerts */}
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                      Fonte: {lead.sourceProvider || 'Google Places API'}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 text-indigo-300 border border-slate-800">
                      Comercial: {scoreInfo.score === null ? 'Desconhecido' : `${scoreInfo.score}/100`}
                    </span>
                    {lead.dedupeStatus === 'inconclusive_branch' && (
                      <span
                        className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1"
                        title={lead.dedupeNote}
                      >
                        <GitBranch className="w-3 h-3" />
                        Possível Filial
                      </span>
                    )}
                  </div>

                  {lead.dedupeNote && (
                    <div className="mt-2 p-2 rounded-lg bg-amber-950/30 border border-amber-500/25 text-[10px] text-amber-200">
                      {lead.dedupeNote}
                    </div>
                  )}

                  {/* Address (Clickable -> Maps) */}
                  <div className="mt-3 text-xs">
                    <a
                      href={getCleanGoogleMapsUrl(lead)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-start gap-1.5 text-slate-400 hover:text-amber-300 transition"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2 hover:underline">{lead.address}</span>
                    </a>
                  </div>

                  {/* Honest Telecom Box */}
                  <div className="mt-2.5 p-2.5 rounded-xl bg-slate-950/80 border border-slate-800/90 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <PhoneCall className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        <span className="font-mono text-xs text-white font-semibold">{pAnalysis.formatted}</span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPhoneModalLead(lead);
                        }}
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-300 cursor-pointer"
                        title="Ver validação telefônica transparente"
                      >
                        <Info className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="text-[10px] text-slate-400">
                      {pAnalysis.formatValid
                        ? `${pAnalysis.isTollFree ? 'Toll-Free' : 'Formato válido'} • Nº não confirmado • SMS/WA desc.`
                        : 'Telefone ausente ou formato não padronizado'}
                    </div>

                    <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-900">
                      <button
                        type="button"
                        disabled={!pAnalysis.cleanDigits}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDirectHushed(lead);
                        }}
                        className="text-[10px] bg-sky-500/20 hover:bg-sky-500/35 disabled:opacity-40 text-sky-300 font-bold px-2 py-0.5 rounded border border-sky-500/40 flex items-center gap-1 cursor-pointer"
                      >
                        <Smartphone className="w-3 h-3" />
                        <span>Hushed</span>
                      </button>
                      <button
                        type="button"
                        disabled={!pAnalysis.cleanDigits}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDirectWhatsApp(lead);
                        }}
                        className="text-[10px] bg-emerald-500/15 hover:bg-emerald-500/30 disabled:opacity-40 text-emerald-300 font-medium px-1.5 py-0.5 rounded border border-emerald-500/25 flex items-center gap-1 cursor-pointer"
                      >
                        <MessageCircle className="w-2.5 h-2.5" />
                        <span>WhatsApp</span>
                      </button>
                      <a
                        href={pAnalysis.cleanDigits ? `tel:${pAnalysis.cleanDigits}` : undefined}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (pAnalysis.cleanDigits) {
                            onRecordOutreachEvent(
                              lead.id,
                              {
                                type: 'outreach_opened',
                                channel: 'call',
                                confirmedSent: false,
                                summary: `Discador aberto para ${pAnalysis.formatted} (ligação não confirmada).`,
                              },
                              false
                            );
                          }
                        }}
                        className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium px-1.5 py-0.5 rounded border border-slate-700 flex items-center gap-1"
                      >
                        <Phone className="w-2.5 h-2.5" />
                        <span>Ligar</span>
                      </a>
                    </div>
                  </div>

                  {/* Website Status */}
                  <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-1.5 truncate">
                      <Globe className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      {lead.website ? (
                        <a
                          href={lead.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-indigo-300 hover:underline truncate"
                        >
                          {lead.website.replace(/^https?:\/\//, '')}
                        </a>
                      ) : (
                        <span className="text-amber-300 text-[11px]">{websiteInfo.label}</span>
                      )}
                    </div>
                    <a
                      href={getCleanGoogleMapsUrl(lead)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-slate-400 hover:text-amber-400 flex items-center gap-1 text-[11px] shrink-0"
                    >
                      <span>Maps</span>
                      <ExternalLink className="w-3 h-3 text-amber-400" />
                    </a>
                  </div>

                  {/* Audit Result / Error */}
                  {lead.auditResult && lead.auditStatus === 'completed' && (
                    <div className="mt-2.5 p-2 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-400">
                        PageSpeed ({lead.auditResult.strategy}):
                      </span>
                      <span className="font-bold text-white">
                        {perfBand.score !== null ? `${perfBand.score}/100 (${perfBand.label})` : 'N/A'} • LCP{' '}
                        {lead.auditResult.coreWebVitals?.lcp?.value || 'N/A'}
                      </span>
                    </div>
                  )}
                  {isAuditFailureStatus(lead.auditStatus) && !lead.auditResult && (
                    <div className="mt-2.5 p-2 bg-rose-950/40 rounded-xl border border-rose-500/30 text-[11px] text-rose-300">
                      {perfBand.label}: {lead.auditError || 'Falha na medição'}
                    </div>
                  )}
                </div>

                {/* Bottom Action Buttons */}
                <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLead?.(lead.id);
                      onOpenQualification(lead);
                    }}
                    className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold transition cursor-pointer"
                  >
                    <Briefcase className="w-3.5 h-3.5" />
                    <span>Qualificar</span>
                  </button>

                  {lead.hasWebsite && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLead?.(lead.id);
                        onSelectLeadForAudit(lead);
                      }}
                      className="flex-1 flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-emerald-600 text-emerald-400 hover:text-white text-xs font-semibold transition cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      <span>Auditar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLead?.(lead.id);
                      onSelectLeadForLandingPages(lead);
                    }}
                    className="flex-1 flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    <LayoutTemplate className="w-3.5 h-3.5" />
                    <span>Prévia</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLead?.(lead.id);
                      onOpenProposalModal(lead);
                    }}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                    title="Rascunhos de contato"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onMarkDoNotContact(lead);
                    }}
                    className={`p-2 rounded-xl border transition cursor-pointer ${
                      normalizePipelineStage(lead.proposalStatus) === 'nao_contatar'
                        ? 'bg-gray-700 text-white border-gray-500'
                        : 'bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 border-slate-700'
                    }`}
                    title={
                      normalizePipelineStage(lead.proposalStatus) === 'nao_contatar'
                        ? 'Remover de Não Contatar'
                        : 'Marcar como Não Contatar'
                    }
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Table View */}
      {displayedLeads.length > 0 && viewMode === 'table' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3.5 w-10 text-center">
                    <button type="button" onClick={selectAllVisible} className="cursor-pointer">
                      {displayedLeads.length > 0 && displayedLeads.every((l) => selectedLeadIds.has(l.id)) ? (
                        <CheckSquare className="w-4 h-4 text-amber-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </th>
                  <th className="p-3.5 font-bold">Empresa &amp; Etapa</th>
                  <th className="p-3.5 font-bold">Endereço &amp; Maps</th>
                  <th className="p-3.5 font-bold">Telefone (Status)</th>
                  <th className="p-3.5 font-bold">Website na Fonte</th>
                  <th className="p-3.5 font-bold">Comercial</th>
                  <th className="p-3.5 font-bold">PageSpeed</th>
                  <th className="p-3.5 font-bold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {displayedLeads.map((lead) => {
                  const isSelected = selectedLeadIds.has(lead.id);
                  const perfBand = classifyPerformanceBand(lead);
                  const pAnalysis = analyzePhoneNumber(lead.phone, lead.country || 'USA');
                  const websiteInfo = getWebsiteDisplayInfo(lead);
                  const stageMeta = getStageMeta(lead.proposalStatus);
                  const scoreInfo = computeTransparentFitScore(lead, qualificationCriteria);

                  return (
                    <tr
                      key={lead.id}
                      onClick={() => onSelectLead?.(lead.id)}
                      className={`cursor-pointer transition ${
                        isSelected ? 'bg-amber-500/15' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="p-3.5 text-center">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectLead(lead.id);
                          }}
                          className="cursor-pointer"
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-amber-400" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500" />
                          )}
                        </button>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-white">{lead.title}</div>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className={`text-[10px] px-1.5 py-0.2 rounded border ${stageMeta.badgeClass}`}>
                            {stageMeta.shortLabel}
                          </span>
                          <span className="text-[10px] text-amber-400">{lead.category}</span>
                        </div>
                      </td>
                      <td className="p-3.5 max-w-[200px]">
                        <a
                          href={getCleanGoogleMapsUrl(lead)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-300 hover:text-amber-300 hover:underline"
                        >
                          <MapPin className="w-3 h-3 text-amber-400 shrink-0" />
                          <span className="truncate">{lead.address}</span>
                        </a>
                      </td>
                      <td className="p-3.5">
                        <div className="font-mono text-white">{pAnalysis.formatted}</div>
                        <div className="text-[10px] text-slate-400">
                          {pAnalysis.formatValid ? 'Formato válido • Não confirmado' : 'Não padronizado'}
                        </div>
                      </td>
                      <td className="p-3.5 max-w-[180px] truncate">
                        {lead.website ? (
                          <a
                            href={lead.website}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-indigo-400 hover:underline"
                          >
                            {lead.website.replace(/^https?:\/\//, '')}
                          </a>
                        ) : (
                          <span className="text-amber-300">{websiteInfo.label}</span>
                        )}
                      </td>
                      <td className="p-3.5 font-mono text-indigo-300">
                        {scoreInfo.score === null ? 'Desconhecido' : `${scoreInfo.score}/100`}
                      </td>
                      <td className="p-3.5">
                        {perfBand.score !== null ? (
                          <span className="font-bold text-white">{perfBand.score}/100</span>
                        ) : isAuditFailureStatus(lead.auditStatus) ? (
                          <span className="text-rose-400">{perfBand.label}</span>
                        ) : (
                          <span className="text-slate-500">Não medido</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenQualification(lead);
                          }}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold cursor-pointer"
                        >
                          Qualificar
                        </button>
                        {lead.hasWebsite && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectLeadForAudit(lead);
                            }}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-emerald-600 text-emerald-400 hover:text-white font-semibold cursor-pointer"
                          >
                            Auditar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectLeadForLandingPages(lead);
                          }}
                          className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                        >
                          Prévia
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-sky-500/50 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3">
          <Zap className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-200">{toastMsg}</span>
        </div>
      )}

      <PhoneDetailsModal
        isOpen={!!phoneModalLead}
        onClose={() => setPhoneModalLead(null)}
        lead={phoneModalLead}
        onRecordOutreachEvent={onRecordOutreachEvent}
      />

      <HushedActionModal
        isOpen={!!hushedModalLead}
        onClose={() => setHushedModalLead(null)}
        lead={hushedModalLead}
        onRecordOutreachEvent={onRecordOutreachEvent}
      />
    </div>
  );
};
