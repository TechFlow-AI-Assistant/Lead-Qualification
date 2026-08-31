import React, { useState } from 'react';
import { 
  Search, 
  MapPin, 
  Filter, 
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
  Sparkles, 
  ShieldCheck, 
  AlertCircle,
  Building,
  CheckCircle2,
  SlidersHorizontal,
  Table as TableIcon,
  LayoutGrid,
  Trash2,
  Smartphone,
  PhoneCall,
  MessageCircle,
  Info
} from 'lucide-react';
import { Lead, SearchFilters } from '../types';
import { analyzePhoneNumber, generateWhatsAppPitchMessage, triggerHushedAction } from '../utils/phoneValidator';
import { PhoneDetailsModal } from './PhoneDetailsModal';
import { HushedActionModal } from './HushedActionModal';
import confetti from 'canvas-confetti';

interface LeadSearchSectionProps {
  leads: Lead[];
  isSearching: boolean;
  onSearch: (filters: SearchFilters, count: number) => Promise<void>;
  onExportCSV: (selectedOnly?: boolean) => void;
  onSelectLeadForAudit: (lead: Lead) => void;
  onSelectLeadForLandingPages: (lead: Lead) => void;
  onOpenProposalModal: (lead: Lead) => void;
  selectedLeadId: string | null;
  onSelectLead?: (leadId: string) => void;
  onBatchAudit: (leadsToAudit: Lead[]) => void;
  onClearLeads: () => void;
}

const PRESET_CATEGORIES_BR = [
  "Climatização, Ar Condicionado & HVAC",
  "Clínica Odontológica & Ortodontia",
  "Escritório de Advocacia",
  "Imobiliária & Corretores",
  "Clínica de Estética & Dermatologia",
  "Construção Civil & Reformas",
  "Encanador & Desentupidora",
  "Restaurante & Gastronomia",
  "Academia & Studio Fitness",
  "Hospital Veterinário & Pet Shop",
  "Contabilidade & Gestão Financeira",
  "Auto Center & Mecânica"
];

const PRESET_CATEGORIES_US = [
  "HVAC & Home Services",
  "Dental Clinic & Orthodontics",
  "Law Firm & Attorneys",
  "Real Estate Agency & Realtors",
  "Cosmetic Clinic & Med Spa",
  "Roofing & Construction",
  "Plumbing & Drain Services",
  "Fine Dining & Restaurants",
  "Fitness Center & Crossfit",
  "Veterinary Hospital & Pet Care",
  "Accounting & Wealth Advisory",
  "Auto Repair & Body Shop"
];

const PRESET_CITIES_BR = [
  { city: "São Paulo", state: "SP", neighborhood: "Moema" },
  { city: "Rio de Janeiro", state: "RJ", neighborhood: "Barra da Tijuca" },
  { city: "Belo Horizonte", state: "MG", neighborhood: "Savassi" },
  { city: "Curitiba", state: "PR", neighborhood: "Batel" },
  { city: "Porto Alegre", state: "RS", neighborhood: "Moinhos de Vento" },
  { city: "Brasília", state: "DF", neighborhood: "Asa Sul" },
  { city: "Salvador", state: "BA", neighborhood: "Pituba" },
  { city: "Fortaleza", state: "CE", neighborhood: "Aldeota" },
  { city: "Recife", state: "PE", neighborhood: "Boa Viagem" },
  { city: "Goiânia", state: "GO", neighborhood: "Setor Bueno" },
  { city: "Campinas", state: "SP", neighborhood: "Cambuí" },
  { city: "Florianópolis", state: "SC", neighborhood: "Jurerê" }
];

const PRESET_CITIES_US = [
  { city: "Miami", state: "FL", neighborhood: "Brickell" },
  { city: "New York", state: "NY", neighborhood: "Manhattan" },
  { city: "Los Angeles", state: "CA", neighborhood: "Beverly Hills" },
  { city: "Austin", state: "TX", neighborhood: "Downtown" },
  { city: "Dallas", state: "TX", neighborhood: "Uptown" },
  { city: "Houston", state: "TX", neighborhood: "The Heights" },
  { city: "Chicago", state: "IL", neighborhood: "Lincoln Park" },
  { city: "Orlando", state: "FL", neighborhood: "Winter Park" },
  { city: "San Francisco", state: "CA", neighborhood: "SOMA" },
  { city: "San Diego", state: "CA", neighborhood: "La Jolla" },
  { city: "Atlanta", state: "GA", neighborhood: "Buckhead" },
  { city: "Phoenix", state: "AZ", neighborhood: "Scottsdale" },
  { city: "Seattle", state: "WA", neighborhood: "Bellevue" },
  { city: "Denver", state: "CO", neighborhood: "Cherry Creek" },
  { city: "Boston", state: "MA", neighborhood: "Back Bay" },
  { city: "Las Vegas", state: "NV", neighborhood: "Summerlin" }
];

export const LeadSearchSection: React.FC<LeadSearchSectionProps> = ({
  leads,
  isSearching,
  onSearch,
  onExportCSV,
  onSelectLeadForAudit,
  onSelectLeadForLandingPages,
  onOpenProposalModal,
  selectedLeadId,
  onSelectLead,
  onBatchAudit,
  onClearLeads,
}) => {
  const [country, setCountry] = useState<'USA' | 'Brasil'>('USA');
  const [category, setCategory] = useState<string>("Dental Clinic & Orthodontics");
  const [customCategory, setCustomCategory] = useState<string>("");
  const [city, setCity] = useState<string>("Miami");
  const [neighborhood, setNeighborhood] = useState<string>("Brickell");
  const [state, setState] = useState<string>("FL");
  const [queryTerm, setQueryTerm] = useState<string>("");
  const [count, setCount] = useState<number>(20);
  const [websiteFilter, setWebsiteFilter] = useState<'all' | 'without_website' | 'with_website'>('all');
  const [minRating, setMinRating] = useState<number>(4.0);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);
  const [phoneTypeFilter, setPhoneTypeFilter] = useState<'all' | 'with_phone' | 'without_phone' | 'br_mobile'>('all');
  const [phoneModalLead, setPhoneModalLead] = useState<Lead | null>(null);
  const [hushedModalLead, setHushedModalLead] = useState<Lead | null>(null);

  const getCleanGoogleMapsUrl = (lead: Lead) => {
    if (lead.googleMapsUrl && lead.googleMapsUrl.startsWith('http')) {
      return lead.googleMapsUrl;
    }
    const cleanTitle = lead.title ? lead.title.trim() : '';
    const cleanCity = lead.city ? lead.city.trim() : '';
    const cleanState = lead.state ? lead.state.trim() : '';
    const cleanCountry = lead.country ? lead.country.trim() : '';
    
    // Construct highest-accuracy query that Google Maps can resolve immediately to the exact place
    const query = cleanTitle 
      ? `${cleanTitle}, ${cleanCity} ${cleanState}`.trim()
      : `${lead.category || ''} in ${cleanCity} ${cleanState} ${cleanCountry}`.trim();

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  };

  const isUS = country === 'USA';
  const categoriesList = isUS ? PRESET_CATEGORIES_US : PRESET_CATEGORIES_BR;
  const citiesList = isUS ? PRESET_CITIES_US : PRESET_CITIES_BR;

  const handleCountryChange = (newCountry: 'USA' | 'Brasil') => {
    setCountry(newCountry);
    if (newCountry === 'USA') {
      setCategory("Dental Clinic & Orthodontics");
      setCity("Miami");
      setState("FL");
      setNeighborhood("Brickell");
    } else {
      setCategory("Clínica Odontológica");
      setCity("São Paulo");
      setState("SP");
      setNeighborhood("Moema");
    }
  };

  const handleCityChange = (cityName: string) => {
    setCity(cityName);
    const found = citiesList.find(c => c.city === cityName);
    if (found) {
      setState(found.state);
      setNeighborhood(found.neighborhood);
    }
  };

  const activeCategory = category === "OUTRO" ? customCategory : category;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const onlyWithWebsite = websiteFilter === 'with_website';
    const onlyWithoutWebsite = websiteFilter === 'without_website';

    const filters: SearchFilters = {
      country: isUS ? 'USA' : 'Brasil',
      category: activeCategory || (isUS ? "Dental Clinic" : "Clínica Odontológica"),
      city: city || (isUS ? "Miami" : "São Paulo"),
      state: state || (isUS ? "FL" : "SP"),
      neighborhood: neighborhood.trim(),
      query: queryTerm.trim(),
      onlyWithWebsite,
      onlyWithoutWebsite,
      minRating,
      minReviews: 5,
      radiusKm: 15
    };
    onSearch(filters, count);
  };

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAll = () => {
    if (selectedLeadIds.size === leads.length) {
      setSelectedLeadIds(new Set());
    } else {
      setSelectedLeadIds(new Set(leads.map(l => l.id)));
    }
  };

  const handleBatchAuditClick = () => {
    const targets = leads.filter(l => selectedLeadIds.has(l.id) && l.hasWebsite);
    if (targets.length === 0) {
      alert("Selecione ao menos um lead que possua website para auditar no PageSpeed.");
      return;
    }
    onBatchAudit(targets);
  };

  const handleExportSelected = () => {
    if (selectedLeadIds.size === 0) {
      onExportCSV(false);
    } else {
      onExportCSV(true);
    }
  };

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleDirectWhatsApp = (lead: Lead) => {
    const analysis = analyzePhoneNumber(lead.phone, lead.country);
    const pitch = generateWhatsAppPitchMessage({
      title: lead.title,
      city: lead.city,
      category: lead.category,
      website: lead.website,
      perfScore: lead.auditResult?.scores?.performance
    });
    const encodedText = encodeURIComponent(pitch);
    const url = `https://api.whatsapp.com/send?phone=${analysis.e164Phone}&text=${encodedText}`;
    
    showToast(`💬 Abrindo WhatsApp para ${lead.title} (+${analysis.e164Phone})...`);
    
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win || win.closed || typeof win.closed === 'undefined') {
      window.location.href = url;
    }
  };

  const handleDirectHushed = (lead: Lead) => {
    const analysis = analyzePhoneNumber(lead.phone, 'USA');
    const pitch = `Hi team at ${lead.title}, noticed your Google Maps profile has an impressive ${lead.rating}★ rating, but mobile speed is losing clients. Can I text you the tested fast preview?`;
    const result = triggerHushedAction(lead.phone, pitch);
    
    showToast(`📱 Telefone copiado (${analysis.formatted})! Abrindo opções do Hushed...`);
    setHushedModalLead(lead);

    // Tenta disparar o intent diretamente no navegador Android
    try {
      window.location.href = result.androidIntentUrl;
    } catch (e) {
      console.warn('Intent redirect attempted:', e);
    }
  };

  const withPhoneCount = leads.filter(l => l.phone && l.phone.trim().length > 5).length;
  const withoutPhoneCount = leads.length - withPhoneCount;
  const brMobileCount = leads.filter(l => analyzePhoneNumber(l.phone, l.country).isMobile).length;

  const displayedLeads = leads.filter(lead => {
    if (phoneTypeFilter === 'all') return true;
    const hasPhone = Boolean(lead.phone && lead.phone.trim().length > 5);
    if (phoneTypeFilter === 'with_phone') return hasPhone;
    if (phoneTypeFilter === 'without_phone') return !hasPhone;
    if (phoneTypeFilter === 'br_mobile') return analyzePhoneNumber(lead.phone, lead.country).isMobile;
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Search & Mining Control Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl relative overflow-hidden">
        
        {/* Decorative background glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
                <Search className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-xl font-bold text-white tracking-tight">
                  {isUS ? "Google Maps Lead Miner (USA & Global)" : "Minerador de Leads no Google Maps"}
                </h2>
                <p className="text-sm text-slate-400">
                  {isUS 
                    ? "Mine fresh, verified business leads across US states with anti-duplication guarantee."
                    : "Busque empresas por categoria, cidade e bairro com garantia anti-repetição de dados."}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Country Selector Switcher */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-700 shadow-inner">
              <button
                type="button"
                onClick={() => handleCountryChange('USA')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  isUS 
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-base">🇺🇸</span>
                <span>USA (EUA)</span>
              </button>

              <button
                type="button"
                onClick={() => handleCountryChange('Brasil')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  !isUS 
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span className="text-base">🇧🇷</span>
                <span>Brasil</span>
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3.5 py-2 rounded-xl">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Anti-Duplicação Ativo</span>
            </div>
          </div>
        </div>

        {/* Search Form */}
        <form onSubmit={handleSearchSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Category */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Building className="w-3.5 h-3.5 text-amber-400" />
                {isUS ? "Business Category / Niche" : "Categoria / Nicho"}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none transition"
              >
                {categoriesList.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
                <option value="OUTRO">{isUS ? "Custom niche..." : "Outro nicho personalizado..."}</option>
              </select>
              {category === "OUTRO" && (
                <input
                  type="text"
                  placeholder={isUS ? "e.g. Cosmetic Dentistry, Roofing Contractors..." : "Ex: Clínicas de Fisioterapia, Escolas de Idiomas..."}
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  className="mt-2 w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                  required
                />
              )}
            </div>

            {/* City */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                {isUS ? "Target City & State" : "Cidade Principal"}
              </label>
              <select
                value={city}
                onChange={(e) => handleCityChange(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition"
              >
                {citiesList.map(c => (
                  <option key={c.city} value={c.city}>{c.city}, {c.state}</option>
                ))}
              </select>
            </div>

            {/* Neighborhood / Bairro */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-indigo-400" />
                {isUS ? "Area / District (Optional)" : "Bairro / Região (Opcional)"}
              </label>
              <input
                type="text"
                placeholder={isUS ? "e.g. Brickell, Downtown, Manhattan..." : "Ex: Moema, Jardins, Batel, Barra..."}
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition placeholder:text-slate-500"
              />
            </div>

            {/* Website Filter Selector (Direct & Prominent) */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-amber-400" />
                  {isUS ? "Website Status Filter" : "Filtro de Website"}
                </span>
                {websiteFilter === 'without_website' && (
                  <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/30 px-1.5 py-0.2 rounded font-bold">
                    Sem Site (Oportunidade)
                  </span>
                )}
              </label>
              <select
                value={websiteFilter}
                onChange={(e) => setWebsiteFilter(e.target.value as any)}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-amber-500 focus:border-transparent outline-none transition font-medium"
              >
                <option value="all">🌐 {isUS ? "All Leads (With & Without Site)" : "Todos (Com e Sem Site)"}</option>
                <option value="without_website">🚫 {isUS ? "Only WITHOUT Website (Best Pitch)" : "Apenas SEM Site (Alvo Ouro)"}</option>
                <option value="with_website">⚡ {isUS ? "Only WITH Website (For PageSpeed)" : "Apenas COM Site (Para PageSpeed)"}</option>
              </select>
            </div>

          </div>

          {/* Quantity Selector & Action Button Row */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
            
            <div className="flex items-center gap-2.5 w-full sm:w-auto flex-wrap">
              <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
                <span>{isUS ? "Quantity per Mining Run:" : "Quantidade por Mineração:"}</span>
              </label>

              <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-700">
                {[10, 20, 50, 100].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCount(num)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      count === num 
                        ? 'bg-amber-500 text-slate-950 shadow-md scale-105' 
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {num === 100 ? '⚡ 100 (Max)' : num}
                  </button>
                ))}
              </div>

              <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-slate-400 bg-slate-950/80 px-2.5 py-1.5 rounded-lg border border-slate-800">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>Até <strong>100 leads</strong> com verificação de dados</span>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                type="submit"
                disabled={isSearching}
                className="w-full sm:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 via-amber-600 to-emerald-600 hover:from-amber-400 hover:to-emerald-500 text-slate-950 font-bold px-6 py-2.5 rounded-xl text-sm shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none"
              >
                {isSearching ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                    <span>{isUS ? `Mining ${count} Leads on Maps...` : `Minerando ${count} Leads no Maps...`}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-slate-950" />
                    <span>{isUS ? `Mine ${count} Google Maps Leads` : `Minerar ${count} Leads no Maps`}</span>
                  </>
                )}
              </button>
            </div>

          </div>

          {/* Toggle Advanced Filters */}
          <div className="flex items-center justify-between pt-1 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Filtro Ativo:</span>
              <span className={`px-2 py-0.5 rounded-md font-semibold ${
                websiteFilter === 'without_website' 
                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' 
                  : websiteFilter === 'with_website'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-300'
              }`}>
                {websiteFilter === 'without_website' ? '🚫 Apenas Sem Site' : websiteFilter === 'with_website' ? '⚡ Apenas Com Site' : '🌐 Todos os Leads'}
              </span>
            </div>

            {leads.length > 0 && (
              <span className="text-slate-400">
                Total minerado nesta sessão: <strong className="text-amber-400 font-mono text-sm">{leads.length} leads</strong>
              </span>
            )}
          </div>
        </form>

      </div>

      {/* Leads Management Toolbar */}
      {leads.length > 0 && (
        <div className="space-y-2.5">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-md">
            
            <div className="flex items-center gap-3">
              <button
                onClick={selectAll}
                className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg border border-slate-700 transition"
              >
                {selectedLeadIds.size === leads.length ? (
                  <>
                    <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
                    Desmarcar Todos
                  </>
                ) : (
                  <>
                    <Square className="w-3.5 h-3.5 text-slate-400" />
                    Selecionar Todos ({leads.length})
                  </>
                )}
              </button>

              {selectedLeadIds.size > 0 && (
                <span className="text-xs text-amber-400 font-medium">
                  {selectedLeadIds.size} selecionado(s)
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {/* Batch actions */}
              <button
                onClick={handleBatchAuditClick}
                disabled={selectedLeadIds.size === 0}
                className="flex items-center gap-1.5 text-xs font-semibold bg-emerald-600/90 hover:bg-emerald-500 disabled:opacity-40 text-white px-3 py-1.5 rounded-lg transition"
              >
                <Zap className="w-3.5 h-3.5" />
                Auditar PageSpeed em Lote
              </button>

              <button
                onClick={handleExportSelected}
                className="flex items-center gap-1.5 text-xs font-semibold bg-amber-600/90 hover:bg-amber-500 text-white px-3 py-1.5 rounded-lg transition"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar CSV ({selectedLeadIds.size > 0 ? selectedLeadIds.size : 'Todos'})
              </button>

              {/* View toggle */}
              <div className="flex items-center bg-slate-950 rounded-lg p-0.5 border border-slate-800">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded ${viewMode === 'grid' ? 'bg-slate-800 text-amber-400' : 'text-slate-500 hover:text-slate-300'}`}
                  title="Visualização em Cards"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded ${viewMode === 'table' ? 'bg-slate-800 text-amber-400' : 'text-slate-500 hover:text-slate-300'}`}
                  title="Visualização em Tabela"
                >
                  <TableIcon className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => {
                  setSelectedLeadIds(new Set());
                  onClearLeads();
                }}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-rose-400 bg-slate-950/80 hover:bg-rose-500/10 border border-slate-800 hover:border-rose-500/30 px-2.5 py-1.5 rounded-lg transition"
                title="Limpar todos os leads minerados desta sessão"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Limpar</span>
              </button>
            </div>

          </div>

          {/* Phone Type Filter Bar */}
          <div className="flex items-center justify-between flex-wrap gap-2 px-1 py-1 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-400 font-medium flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>Filtrar por Telefone:</span>
              </span>

              <button
                type="button"
                onClick={() => setPhoneTypeFilter('all')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                  phoneTypeFilter === 'all'
                    ? 'bg-slate-800 text-white border-slate-600 shadow'
                    : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                <span>Todos ({leads.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setPhoneTypeFilter('with_phone')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                  phoneTypeFilter === 'with_phone'
                    ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500 shadow-md shadow-emerald-950/50'
                    : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-emerald-300'
                }`}
              >
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400" />
                <span>Com Telefone ({withPhoneCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setPhoneTypeFilter('without_phone')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                  phoneTypeFilter === 'without_phone'
                    ? 'bg-rose-950/90 text-rose-200 border-rose-500 shadow-md shadow-rose-950/50'
                    : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-rose-300'
                }`}
              >
                <span>Sem Telefone ({withoutPhoneCount})</span>
              </button>

              {brMobileCount > 0 && (
                <button
                  type="button"
                  onClick={() => setPhoneTypeFilter('br_mobile')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                    phoneTypeFilter === 'br_mobile'
                      ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500 shadow-md'
                      : 'bg-slate-950/70 text-slate-400 border-slate-800 hover:text-emerald-300'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>📱 Celular BR ANATEL ({brMobileCount})</span>
                </button>
              )}
            </div>

            <div className="text-[11px] text-slate-400">
              Exibindo <strong className="text-white">{displayedLeads.length}</strong> de <strong className="text-amber-400">{leads.length}</strong> leads
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {leads.length === 0 && !isSearching && (
        <div className="bg-slate-900/50 border border-slate-800/80 rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/20">
            <Search className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Nenhum lead minerado ainda</h3>
            <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
              Selecione uma categoria e cidade acima e clique em <strong>"Minerar Leads Maps"</strong> para extrair dados completos do Google Maps.
            </p>
          </div>
          <button
            onClick={() => onSearch({
              category: "Clínica Odontológica",
              city: "São Paulo",
              state: "SP",
              neighborhood: "Moema",
              query: "",
              onlyWithWebsite: false,
              onlyWithoutWebsite: false,
              minRating: 4.0,
              minReviews: 10,
              radiusKm: 15
            }, 12)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition shadow-lg shadow-amber-500/10"
          >
            <Sparkles className="w-4 h-4" />
            Exemplo Rápido: Clínicas em Moema / SP
          </button>
        </div>
      )}

      {/* Grid View */}
      {displayedLeads.length > 0 && viewMode === 'grid' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedLeads.map((lead) => {
            const isSelected = selectedLeadIds.has(lead.id);
            const isFocused = selectedLeadId === lead.id;
            const perfScore = lead.auditResult?.scores?.performance;
            const pAnalysis = analyzePhoneNumber(lead.phone, lead.country);
            const isLeadUS = pAnalysis.country === 'US' || (lead.country && (
              lead.country.toUpperCase() === 'USA' ||
              lead.country.toUpperCase() === 'EUA' ||
              lead.country.toLowerCase().includes('united') ||
              lead.country.toLowerCase().includes('states') ||
              lead.country.toLowerCase().includes('us')
            )) || (lead.phone && lead.phone.startsWith('+1'));

            return (
              <div
                key={lead.id}
                id={`lead-card-${lead.id}`}
                onClick={() => {
                  onSelectLead?.(lead.id);
                }}
                className={`bg-slate-900 border rounded-2xl p-5 transition-all flex flex-col justify-between relative group select-none ${
                  isSelected
                    ? 'border-amber-500 ring-2 ring-amber-500/30 bg-slate-900/95 shadow-xl shadow-amber-500/10'
                    : isFocused
                    ? 'border-indigo-500/80 ring-1 ring-indigo-500/20 bg-slate-900/90'
                    : 'border-slate-800 hover:border-slate-700 hover:bg-slate-900/80'
                }`}
              >
                {/* Top Lead Info */}
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelectLead(lead.id);
                        }}
                        className="mt-0.5 p-1 -m-1 rounded-lg text-slate-500 hover:text-amber-400 hover:bg-slate-800 transition cursor-pointer"
                        title={isSelected ? "Desmarcar este lead" : "Marcar este lead para ações em lote"}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-amber-400 fill-amber-400/10" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500 hover:text-slate-300" />
                        )}
                      </button>
                      <div>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                            isLeadUS 
                              ? 'bg-blue-950/80 text-blue-300 border-blue-800/60' 
                              : 'bg-emerald-950/80 text-emerald-300 border-emerald-800/60'
                          }`}>
                            {isLeadUS ? '🇺🇸 USA' : '🇧🇷 Brasil'}
                          </span>
                          <span className="text-[11px] font-semibold tracking-wider text-amber-400 uppercase">
                            {lead.category}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-white leading-tight mt-0.5 group-hover:text-amber-200 transition">
                          {lead.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-lg shrink-0">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className="text-xs font-bold text-amber-300">{lead.rating.toFixed(1)}</span>
                      <span className="text-[10px] text-slate-400">({lead.reviewCount})</span>
                    </div>
                  </div>

                  {/* Address & Neighborhood */}
                  <div className="mt-3 text-xs text-slate-400 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                    <span className="line-clamp-2">{lead.address}</span>
                  </div>

                  {/* Phone & Verification Box */}
                  <div className="mt-2.5 p-2 rounded-xl bg-slate-950/80 border border-slate-800/90 flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        {pAnalysis.isMobile ? (
                          <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        ) : isLeadUS ? (
                          <PhoneCall className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        ) : (
                          <PhoneCall className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        )}
                        <span className="font-mono text-xs text-white font-semibold">{pAnalysis.formatted}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border flex items-center gap-1 ${
                          pAnalysis.type === 'mobile'
                            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                            : pAnalysis.type === 'landline'
                            ? 'bg-blue-950/80 text-blue-300 border-blue-700/60'
                            : pAnalysis.type === 'toll_free'
                            ? 'bg-amber-950/80 text-amber-300 border-amber-700/60'
                            : isLeadUS
                            ? 'bg-sky-950/80 text-sky-300 border-sky-700/60'
                            : 'bg-slate-900 text-slate-300 border-slate-700'
                        }`}>
                          {pAnalysis.type === 'mobile' 
                            ? '📱 Celular BR' 
                            : pAnalysis.type === 'landline' 
                            ? '☎️ Fixo BR' 
                            : pAnalysis.type === 'toll_free' 
                            ? '📞 Toll-Free' 
                            : isLeadUS 
                            ? '🇺🇸 Tel EUA' 
                            : '📞 Telefone'}
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPhoneModalLead(lead);
                          }}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-300 transition"
                          title="Ver detalhes de validação da linha"
                        >
                          <Info className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Quick Phone Actions */}
                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-900">
                      <span className="text-[10px] text-slate-500 truncate max-w-[130px]">
                        {pAnalysis.type === 'mobile' 
                          ? 'WhatsApp BR' 
                          : isLeadUS 
                          ? 'SMS / Hushed / Voz' 
                          : pAnalysis.type === 'landline'
                          ? 'Recepção / Escritório'
                          : 'Telefone Comercial'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {isLeadUS ? (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDirectHushed(lead);
                              }}
                              className="text-[10px] bg-sky-500/20 hover:bg-sky-500/35 text-sky-300 font-bold px-2 py-0.5 rounded border border-sky-500/40 transition flex items-center gap-1 cursor-pointer active:scale-95"
                              title="Abre o aplicativo Hushed para SMS ou ligação nos EUA"
                            >
                              <Smartphone className="w-3 h-3 text-sky-400" />
                              <span>Hushed (SMS)</span>
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDirectWhatsApp(lead);
                              }}
                              className="text-[10px] bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 font-medium px-1.5 py-0.5 rounded border border-emerald-500/25 transition flex items-center gap-1 cursor-pointer"
                              title="Tentar abrir WhatsApp"
                            >
                              <MessageCircle className="w-2.5 h-2.5 text-emerald-400" />
                              <span>Zap</span>
                            </button>

                            <a
                              href={`tel:${pAnalysis.cleanDigits}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium px-1.5 py-0.5 rounded border border-slate-700 transition flex items-center gap-1"
                              title="Ligar diretamente"
                            >
                              <Phone className="w-2.5 h-2.5" />
                              <span>Ligar</span>
                            </a>
                          </>
                        ) : pAnalysis.isMobile ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDirectWhatsApp(lead);
                              }}
                              className="text-[10px] bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 font-bold px-2 py-0.5 rounded border border-emerald-500/30 transition flex items-center gap-1 cursor-pointer active:scale-95"
                              title="Abrir WhatsApp com mensagem pronta"
                            >
                              <MessageCircle className="w-3 h-3 text-emerald-400" />
                              <span>WhatsApp</span>
                            </button>

                            <a
                              href={`tel:${pAnalysis.cleanDigits}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700 transition"
                              title="Ligar"
                            >
                              Ligar
                            </a>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <a
                              href={`tel:${pAnalysis.cleanDigits}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-[10px] bg-blue-500/15 hover:bg-blue-500/30 text-blue-300 font-bold px-2 py-0.5 rounded border border-blue-500/30 transition flex items-center gap-1"
                              title="Ligar para linha fixa"
                            >
                              <Phone className="w-3 h-3 text-blue-400" />
                              <span>Ligar Fixo</span>
                            </a>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDirectWhatsApp(lead);
                              }}
                              className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-emerald-300 px-1.5 py-0.5 rounded border border-slate-700 transition"
                              title="Tentar WhatsApp"
                            >
                              Zap
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Website & Maps Indicator */}
                  <div className="mt-2.5 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 truncate max-w-[200px]">
                      <Globe className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      {lead.website ? (
                        <a
                          href={lead.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-indigo-300 hover:text-indigo-200 truncate hover:underline"
                        >
                          {lead.website.replace(/^https?:\/\//, '')}
                        </a>
                      ) : (
                        <span className="text-rose-400 italic">Sem website cadastrado</span>
                      )}
                    </div>

                    <a
                      href={getCleanGoogleMapsUrl(lead)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="text-slate-400 hover:text-amber-400 flex items-center gap-1 text-[11px] font-medium transition"
                      title="Abrir perfil verificado no Google Maps"
                    >
                      <span>Maps</span>
                      <ExternalLink className="w-3 h-3 text-amber-400" />
                    </a>
                  </div>

                  {/* Audit Badge if available */}
                  {lead.auditResult && (
                    <div className="mt-3 p-2.5 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-400">PageSpeed Mobile:</span>
                        <span className={`font-bold px-1.5 py-0.5 rounded text-[11px] ${
                          (perfScore ?? 0) >= 90 ? 'bg-emerald-500/20 text-emerald-300' :
                          (perfScore ?? 0) >= 50 ? 'bg-amber-500/20 text-amber-300' :
                          'bg-rose-500/20 text-rose-300'
                        }`}>
                          {perfScore}/100
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        LCP: <strong className="text-white">{lead.auditResult.coreWebVitals?.lcp?.value || 'N/A'}</strong>
                      </div>
                    </div>
                  )}

                </div>

                {/* Bottom Action Buttons */}
                <div className="mt-4 pt-3 border-t border-slate-800 flex items-center gap-2">
                  {lead.hasWebsite ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLead?.(lead.id);
                        onSelectLeadForAudit(lead);
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-slate-800 hover:bg-emerald-600 hover:text-white text-emerald-400 text-xs font-semibold transition"
                      title="Verificar métricas do Google PageSpeed Insights"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      Auditar PageSpeed
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLead?.(lead.id);
                        onSelectLeadForLandingPages(lead);
                      }}
                      className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500 hover:text-slate-950 text-amber-300 text-xs font-semibold transition"
                    >
                      <LayoutTemplate className="w-3.5 h-3.5" />
                      Criar Site UAU!
                    </button>
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLead?.(lead.id);
                      onSelectLeadForLandingPages(lead);
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition shadow-sm"
                    title="Gerar 3 Landing Pages personalizadas com IA"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    3 Modelos UAU
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLead?.(lead.id);
                      onOpenProposalModal(lead);
                    }}
                    className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
                    title="Gerar Proposta Comercial / WhatsApp Pitch"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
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
                    <button onClick={selectAll}>
                      {selectedLeadIds.size === leads.length ? <CheckSquare className="w-4 h-4 text-amber-400" /> : <Square className="w-4 h-4" />}
                    </button>
                  </th>
                  <th className="p-3.5 font-bold">Empresa & Categoria</th>
                  <th className="p-3.5 font-bold">Localização</th>
                  <th className="p-3.5 font-bold">Telefone & Linha</th>
                  <th className="p-3.5 font-bold">Website & Maps</th>
                  <th className="p-3.5 font-bold">Google Rating</th>
                  <th className="p-3.5 font-bold">PageSpeed</th>
                  <th className="p-3.5 font-bold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {displayedLeads.map((lead) => {
                  const isSelected = selectedLeadIds.has(lead.id);
                  const isFocused = selectedLeadId === lead.id;
                  const perfScore = lead.auditResult?.scores?.performance;
                  const pAnalysis = analyzePhoneNumber(lead.phone, lead.country);
                  const isLeadUS = pAnalysis.country === 'US' || (lead.country && (
                    lead.country.toUpperCase() === 'USA' ||
                    lead.country.toUpperCase() === 'EUA' ||
                    lead.country.toLowerCase().includes('united') ||
                    lead.country.toLowerCase().includes('states') ||
                    lead.country.toLowerCase().includes('us')
                  )) || (lead.phone && lead.phone.startsWith('+1'));

                  return (
                    <tr 
                      key={lead.id} 
                      onClick={() => {
                        onSelectLead?.(lead.id);
                      }}
                      className={`cursor-pointer transition select-none ${
                        isSelected 
                          ? 'bg-amber-500/15 border-l-4 border-amber-500' 
                          : isFocused
                          ? 'bg-indigo-500/10 border-l-4 border-indigo-500'
                          : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="p-3.5 text-center">
                        <button 
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSelectLead(lead.id);
                          }}
                          className="p-1 -m-1 rounded-lg hover:bg-slate-800 transition text-slate-500 hover:text-amber-400"
                          title={isSelected ? "Desmarcar este lead" : "Marcar este lead para ações em lote"}
                        >
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-amber-400 fill-amber-400/10" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-500 hover:text-slate-300" />
                          )}
                        </button>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-white text-sm">{lead.title}</div>
                        <div className="text-[11px] text-amber-400">{lead.category}</div>
                      </td>
                      <td className="p-3.5 max-w-[200px] truncate" title={lead.address}>
                        <div>{lead.neighborhood || lead.city}</div>
                        <div className="text-[10px] text-slate-500 truncate">{lead.address}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs text-white font-medium">{pAnalysis.formatted}</span>
                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                              pAnalysis.type === 'mobile'
                                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                                : pAnalysis.type === 'landline'
                                ? 'bg-blue-950/80 text-blue-300 border-blue-700/60'
                                : pAnalysis.type === 'toll_free'
                                ? 'bg-amber-950/80 text-amber-300 border-amber-700/60'
                                : isLeadUS
                                ? 'bg-sky-950/80 text-sky-300 border-sky-700/60'
                                : 'bg-slate-900 text-slate-300 border-slate-700'
                            }`}>
                              {pAnalysis.type === 'mobile' 
                                ? '📱 Celular BR' 
                                : pAnalysis.type === 'landline' 
                                ? '☎️ Fixo BR' 
                                : pAnalysis.type === 'toll_free' 
                                ? '📞 Toll-Free' 
                                : isLeadUS 
                                ? '🇺🇸 Tel EUA' 
                                : '📞 Telefone'}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            {isLeadUS ? (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDirectHushed(lead);
                                  }}
                                  className="text-[9px] bg-sky-500/25 hover:bg-sky-500/40 text-sky-300 font-bold px-1.5 py-0.5 rounded border border-sky-500/40 transition flex items-center gap-0.5 cursor-pointer active:scale-95"
                                  title="Abre Hushed para SMS/Ligação"
                                >
                                  <Smartphone className="w-2.5 h-2.5 text-sky-400" />
                                  <span>Hushed</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDirectWhatsApp(lead);
                                  }}
                                  className="text-[9px] bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 font-medium px-1.5 py-0.5 rounded border border-emerald-500/30 transition flex items-center gap-0.5 cursor-pointer"
                                  title="Tentar WhatsApp"
                                >
                                  <MessageCircle className="w-2.5 h-2.5 text-emerald-400" />
                                  <span>Zap</span>
                                </button>

                                <a
                                  href={`tel:${pAnalysis.cleanDigits}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium px-1.5 py-0.5 rounded border border-slate-700 transition flex items-center gap-0.5"
                                  title="Ligar"
                                >
                                  <Phone className="w-2.5 h-2.5" />
                                  <span>Ligar</span>
                                </a>
                              </>
                            ) : pAnalysis.isMobile ? (
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDirectWhatsApp(lead);
                                  }}
                                  className="text-[9px] bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-300 font-bold px-2 py-0.5 rounded border border-emerald-500/30 transition flex items-center gap-1 cursor-pointer active:scale-95"
                                  title="Abrir WhatsApp agora com pitch"
                                >
                                  <MessageCircle className="w-2.5 h-2.5 text-emerald-400" />
                                  <span>Zap</span>
                                </button>
                                
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPhoneModalLead(lead);
                                  }}
                                  className="text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-1 py-0.5 rounded transition cursor-pointer"
                                  title="Detalhes técnicos e opções de texto"
                                >
                                  Info
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-0.5">
                                <a
                                  href={`tel:${pAnalysis.cleanDigits}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-[9px] bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 font-bold px-1.5 py-0.5 rounded border border-blue-500/30 transition flex items-center gap-0.5"
                                  title="Ligar"
                                >
                                  <Phone className="w-2.5 h-2.5" />
                                  <span>Ligar</span>
                                </a>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPhoneModalLead(lead);
                                  }}
                                  className="text-[9px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-1 py-0.5 rounded transition cursor-pointer"
                                  title="Detalhes técnicos da linha"
                                >
                                  Info
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          {lead.website ? (
                            <a 
                              href={lead.website} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              onClick={(e) => e.stopPropagation()}
                              className="text-indigo-400 hover:underline flex items-center gap-1"
                            >
                              <Globe className="w-3 h-3" />
                              {lead.website.replace(/^https?:\/\//, '').substring(0, 16)}...
                            </a>
                          ) : (
                            <span className="text-rose-400 italic">Sem site</span>
                          )}
                          <a
                            href={getCleanGoogleMapsUrl(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="text-slate-400 hover:text-amber-400 inline-flex items-center gap-0.5 text-[11px] font-medium"
                            title="Abrir no Google Maps"
                          >
                            <span>Maps</span>
                            <ExternalLink className="w-2.5 h-2.5 text-amber-400" />
                          </a>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span className="font-bold text-white">{lead.rating}</span>
                          <span className="text-slate-500">({lead.reviewCount})</span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        {lead.auditResult ? (
                          <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            (perfScore ?? 0) >= 90 ? 'bg-emerald-500/20 text-emerald-300' :
                            (perfScore ?? 0) >= 50 ? 'bg-amber-500/20 text-amber-300' :
                            'bg-rose-500/20 text-rose-300'
                          }`}>
                            {perfScore}/100
                          </span>
                        ) : (
                          <span className="text-slate-600">Não auditado</span>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-1.5">
                        {lead.hasWebsite && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectLead?.(lead.id);
                              onSelectLeadForAudit(lead);
                            }}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-600 hover:text-white text-emerald-400 transition"
                            title="Auditar no PageSpeed"
                          >
                            <Zap className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectLead?.(lead.id);
                            onSelectLeadForLandingPages(lead);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-[11px] transition inline-flex items-center gap-1"
                        >
                          <Sparkles className="w-3 h-3 text-amber-300" />
                          3 Modelos UAU
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectLead?.(lead.id);
                            onOpenProposalModal(lead);
                          }}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition inline-flex items-center"
                          title="Proposta Comercial"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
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

      {/* Toast Notification Flutuante */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-sky-500/50 text-white px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-5">
          <Zap className="w-5 h-5 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-200">{toastMsg}</span>
        </div>
      )}

      {/* Modal de Detalhes e Disparo de Telefone / WhatsApp */}
      <PhoneDetailsModal
        isOpen={!!phoneModalLead}
        onClose={() => setPhoneModalLead(null)}
        lead={phoneModalLead}
      />

      {/* Modal de Ação do Hushed & SMS EUA */}
      <HushedActionModal
        isOpen={!!hushedModalLead}
        onClose={() => setHushedModalLead(null)}
        lead={hushedModalLead}
      />

    </div>
  );
};
