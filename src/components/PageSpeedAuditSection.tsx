import React, { useState, useRef } from 'react';
import { 
  Zap, 
  Gauge, 
  Globe, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  TrendingDown, 
  DollarSign, 
  Sparkles, 
  ArrowRight, 
  ArrowLeft,
  RefreshCw, 
  FileText, 
  ShieldAlert, 
  ExternalLink,
  ChevronRight,
  BarChart3,
  Smartphone,
  Check,
  Languages,
  Download,
  Eye,
  MapPin
} from 'lucide-react';
import { Lead, PageSpeedAudit } from '../types';

interface PageSpeedAuditSectionProps {
  selectedLead: Lead | null;
  allAuditedLeads: Lead[];
  onRunAudit: (lead: Lead) => Promise<void>;
  isAuditing: boolean;
  onGenerateLandingPages: (lead: Lead) => void;
  onOpenProposalModal: (lead: Lead) => void;
  onSelectLead: (lead: Lead) => void;
  onBackToLeads?: () => void;
}

export const PageSpeedAuditSection: React.FC<PageSpeedAuditSectionProps> = ({
  selectedLead,
  allAuditedLeads,
  onRunAudit,
  isAuditing,
  onGenerateLandingPages,
  onOpenProposalModal,
  onSelectLead,
  onBackToLeads,
}) => {
  const topRef = useRef<HTMLDivElement>(null);

  const isTier1 = !selectedLead?.country || 
    selectedLead?.country?.toUpperCase() === 'USA' || 
    selectedLead?.country?.toUpperCase() === 'EUA' || 
    selectedLead?.country?.toLowerCase().includes('united states') ||
    selectedLead?.country?.toLowerCase().includes('canada') ||
    selectedLead?.country?.toLowerCase().includes('uk') ||
    selectedLead?.country?.toLowerCase().includes('australia');

  const [reportLang, setReportLang] = useState<'en' | 'pt'>(isTier1 ? 'en' : 'pt');
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  const audit: PageSpeedAudit | undefined = selectedLead?.auditResult;

  const isEnglish = reportLang === 'en';

  const handleViewAudit = (item: Lead) => {
    onSelectLead(item);
    if (!item.auditResult && item.hasWebsite) {
      onRunAudit(item);
    }
    // Scroll smoothly to top audit report
    setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 40);
  };

  const handleCopyReport = () => {
    if (!selectedLead || !audit) return;

    let text = '';
    if (isEnglish) {
      text = `📊 *Google PageSpeed Insights — Executive Performance Audit*\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `🏢 *Target Company:* ${selectedLead.title}\n` +
        `🌐 *Audited Website:* ${selectedLead.website}\n` +
        `📍 *Market Location:* ${selectedLead.city}, ${selectedLead.state || ''} (${selectedLead.country || 'USA'})\n` +
        `⭐ *Google Maps Rating:* ${selectedLead.rating}★ (${selectedLead.reviewCount} verified reviews)\n\n` +
        `📈 *OFFICIAL GOOGLE SCORES (Mobile Device)*\n` +
        `• Mobile Performance Score: *${audit.scores?.performance || 0}/100* ${audit.scores?.performance || 0 < 50 ? '⚠️ (Critical Slowdown)' : '⚡'}\n` +
        `• Local SEO & Indexing: *${audit.scores?.seo || 0}/100*\n` +
        `• Mobile Accessibility & Tap Targets: *${audit.scores?.accessibility || 0}/100*\n` +
        `• Best Practices & Security: *${audit.scores?.bestPractices || 0}/100*\n\n` +
        `⏱️ *CORE WEB VITALS METRICS (Google Standard)*\n` +
        `• LCP (Largest Contentful Paint): *${audit.coreWebVitals?.lcp?.value || 'N/A'}* (Benchmark: < 1.0s)\n` +
        `• FCP (First Contentful Paint): *${audit.coreWebVitals?.fcp?.value || 'N/A'}*\n` +
        `• TBT (Total Blocking Time / JS Delay): *${audit.coreWebVitals?.tbt?.value || 'N/A'}*\n` +
        `• CLS (Cumulative Layout Shift): *${audit.coreWebVitals?.cls?.value || 'N/A'}*\n\n` +
        `📉 *COMMERCIAL IMPACT & REVENUE RISK*\n` +
        `• Estimated Mobile Bounce Loss: *${(audit.estimatedConversionLossPercent || 0)}%* of total mobile visitors\n` +
        `• Estimated Monthly Revenue Lost: *~$${(audit.estimatedMonthlyRevenueLost || 0)?.toLocaleString() || '3,200'} USD/mo*\n` +
        `• Current Page Load Time: *${audit.speedComparison?.currentLoadTime || 'N/A'}*\n\n` +
        `⚡ *PROPOSED SOLUTION — 3 BESPOKE "WOW" LANDING PAGES*\n` +
        `• Next-Gen Sub-Second Load Time: *0.8s* (${audit.speedComparison?.speedBoostMultiplier || 'N/A' || '5.2x faster'})\n` +
        `• Projected Google Mobile Score: *98-100/100*\n` +
        `• Conversion Lift: *+35% to +60% more phone calls & appointment bookings*\n\n` +
        `🔗 *Live Interactive Prototype Ready for Review.*`;
    } else {
      text = `📊 *Relatório de Auditoria Google PageSpeed Insights*\n` +
        `Empresa: *${selectedLead.title}*\n` +
        `Site: ${selectedLead.website}\n\n` +
        `📈 *Pontuações Google:*\n` +
        `• Desempenho Mobile: *${audit.scores?.performance || 0}/100*\n` +
        `• SEO & Visibilidade: *${audit.scores?.seo || 0}/100*\n` +
        `• Acessibilidade: *${audit.scores?.accessibility || 0}/100*\n` +
        `• Boas Práticas: *${audit.scores?.bestPractices || 0}/100*\n\n` +
        `⏱️ *Core Web Vitals:*\n` +
        `• LCP (Carregamento Principal): ${audit.coreWebVitals?.lcp?.value || 'N/A'}\n` +
        `• FCP (Primeira Pintura): ${audit.coreWebVitals?.fcp?.value || 'N/A'}\n` +
        `• TBT (Tempo de Bloqueio JS): ${audit.coreWebVitals?.tbt?.value || 'N/A'}\n` +
        `• CLS (Deslocamento Visual): ${audit.coreWebVitals?.cls?.value || 'N/A'}\n\n` +
        `⚠️ *Impacto no Negócio:*\n` +
        `• Perda estimada de até *${(audit.estimatedConversionLossPercent || 0)}%* dos visitantes mobile por lentidão.\n` +
        `• Perda mensal estimada: *$${(audit.estimatedMonthlyRevenueLost || 0) || 3200} USD/mês*\n` +
        `• Tempo de carregamento atual: ${audit.speedComparison?.currentLoadTime || 'N/A'} (Potencial com nova LP UAU: 0.8s - ${audit.speedComparison?.speedBoostMultiplier || 'N/A'})`;
    }

    navigator.clipboard.writeText(text);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2500);
  };

  const handleCopyClientPitch = () => {
    if (!selectedLead || !audit) return;
    const pitch = `Hi ${selectedLead.title} team,\n\nWe conducted a Google PageSpeed mobile audit on ${selectedLead.website}.\n\nWhile your business has an exceptional reputation on Google Maps (${selectedLead.rating}★), your mobile page speed is currently scoring ${audit.scores?.performance || 0}/100 with an LCP of ${audit.coreWebVitals?.lcp?.value || 'N/A'} (Google recommends under 1.0s).\n\nAccording to Google's official telemetry, this creates an estimated ~${(audit.estimatedConversionLossPercent || 0)}% bounce rate on mobile ad and search clicks.\n\nWe designed 3 custom 0.8s high-converting Landing Page prototypes for ${selectedLead.title} to capture these lost bookings. Would you like to review the live interactive preview link?\n\nBest regards,\nGrowth Team`;

    navigator.clipboard.writeText(pitch);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', stroke: '#10B981' };
    if (score >= 50) return { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', stroke: '#F59E0B' };
    return { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30', stroke: '#EF4444' };
  };

  return (
    <div ref={topRef} className="space-y-6 relative">
      
      {/* Omnipresent Floating Quick Return to Leads Button */}
      {onBackToLeads && (
        <div className="fixed bottom-6 left-6 z-50">
          <button
            onClick={onBackToLeads}
            className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-slate-900/95 hover:bg-slate-800 text-amber-300 hover:text-white border-2 border-amber-500/50 shadow-2xl backdrop-blur-md font-bold text-xs transition-all hover:scale-105 active:scale-95 cursor-pointer group"
            title="Voltar para a tabela principal de leads minerados"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400 group-hover:-translate-x-1 transition-transform" />
            <span>← Voltar aos Leads Minerados</span>
          </button>
        </div>
      )}

      {/* Top Breadcrumb & Navigation Bar */}
      <div className="flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 rounded-2xl p-3 sm:px-5 shadow-lg">
        {onBackToLeads ? (
          <button
            onClick={onBackToLeads}
            className="flex items-center gap-2 text-xs font-bold text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 rounded-xl border border-amber-500/30 transition shadow-sm cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>← Voltar à Lista de Leads (1. Minerador)</span>
          </button>
        ) : (
          <div className="text-xs font-bold text-slate-400">Auditoria PageSpeed</div>
        )}
        
        {selectedLead && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 hidden sm:inline">Lead em Análise:</span>
            <span className="font-bold text-white bg-slate-800/90 px-3 py-1 rounded-lg border border-slate-700">
              {selectedLead.title}
            </span>
          </div>
        )}
      </div>

      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  {isEnglish ? "PageSpeed & Core Web Vitals Audit" : "Auditoria PageSpeed & Core Web Vitals"}
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  Google API Official
                </span>
              </div>
              <p className="text-sm text-slate-400">
                {isEnglish 
                  ? "Objective mobile performance, Core Web Vitals diagnostics, and conversion loss analytics in USD."
                  : "Diagnóstico de desempenho, SEO, tempo de carregamento e perda de conversão por domínio."}
              </p>
            </div>
          </div>

          {/* Language & Actions Bar */}
          <div className="flex items-center gap-3">
            {/* Language Selector */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                onClick={() => setReportLang('en')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  reportLang === 'en' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🇺🇸 English (USD)</span>
              </button>
              <button
                onClick={() => setReportLang('pt')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  reportLang === 'pt' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🇧🇷 Português</span>
              </button>
            </div>

            {selectedLead && (
              <button
                onClick={() => onRunAudit(selectedLead)}
                disabled={isAuditing || !selectedLead.hasWebsite}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 rounded-xl shadow transition"
              >
                {isAuditing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{isEnglish ? "Auditing PageSpeed..." : "Testando PageSpeed..."}</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    <span>{audit ? (isEnglish ? "Re-Audit Website" : "Re-auditar Site") : (isEnglish ? "Audit This Website" : "Auditar Este Site")}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Selected Lead Website Bar */}
        {selectedLead && (
          <div className="mt-5 p-4 bg-slate-950/80 rounded-xl border border-slate-800/90 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <span className="text-xs text-slate-400">{isEnglish ? "Audited Lead & Market:" : "Lead Selecionado:"}</span>
                <div className="flex items-center gap-2">
                  <strong className="text-sm text-white font-bold">{selectedLead.title}</strong>
                  <span className="text-xs text-amber-400">({selectedLead.category})</span>
                  <span className="text-xs text-slate-400">&bull; {selectedLead.city}, {selectedLead.state || ''} {selectedLead.country || 'USA'}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {selectedLead.website ? (
                <a
                  href={selectedLead.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-indigo-400 hover:underline flex items-center gap-1 font-mono"
                >
                  <span>{selectedLead.website}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <span className="text-xs text-rose-400 font-semibold bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-lg">
                  {isEnglish ? "No website registered" : "Lead sem website cadastrado"}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* When no lead is selected or lead has no website */}
      {!selectedLead && (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-10 text-center max-w-xl mx-auto space-y-3">
          <Globe className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">
            {isEnglish ? "No lead selected for audit" : "Nenhum lead selecionado para auditoria"}
          </h3>
          <p className="text-xs text-slate-400">
            {isEnglish 
              ? "Open the Google Maps Miner tab and click 'Audit PageSpeed' on any business lead." 
              : "Acesse a aba 1. Minerador Maps e clique em 'Auditar PageSpeed' em qualquer empresa."}
          </p>
        </div>
      )}

      {selectedLead && !selectedLead.hasWebsite && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center max-w-2xl mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">
              {isEnglish ? "This Business Does Not Have a Website Yet" : "Este estabelecimento ainda não possui Website"}
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-lg mx-auto">
              {isEnglish 
                ? `${selectedLead.title} is a prime sales opportunity! They currently rely 100% on referrals and their Google Maps listing. Generate 3 bespoke WOW Landing Pages now to pitch them.`
                : `${selectedLead.title} é uma oportunidade de ouro para venda! Eles dependem 100% de indicações e do perfil do Google Maps. Crie agora 3 Landing Pages UAU personalizadas.`}
            </p>
          </div>
          <button
            onClick={() => onGenerateLandingPages(selectedLead)}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-indigo-600 hover:from-amber-400 hover:to-indigo-500 text-white font-bold text-xs px-5 py-3 rounded-xl shadow-lg transition"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>{isEnglish ? `Generate 3 WOW Models for ${selectedLead.title}` : `Gerar 3 Modelos UAU para ${selectedLead.title}`}</span>
          </button>
        </div>
      )}

      {/* Main PageSpeed Report View */}
      {selectedLead && selectedLead.hasWebsite && audit && (
        <div className="space-y-6">
          
          {/* 4 Main Score Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Performance Score */}
            {(() => {
              const style = getScoreColor(audit.scores?.performance || 0);
              return (
                <div className={`bg-slate-900 border ${style.border} rounded-2xl p-4 flex flex-col items-center text-center shadow-lg relative overflow-hidden`}>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {isEnglish ? "Mobile Performance" : "Performance Mobile"}
                  </div>
                  <div className="relative w-20 h-20 flex items-center justify-center my-1">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-slate-800"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        stroke={style.stroke}
                        strokeDasharray={`${audit.scores?.performance || 0}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className={`absolute text-2xl font-extrabold ${style.text}`}>
                      {audit.scores?.performance || 0}
                    </span>
                  </div>
                  <span className={`text-[11px] font-semibold mt-1 ${style.text}`}>
                    {audit.scores?.performance || 0 >= 90 ? (isEnglish ? 'Excellent' : 'Excelente') : audit.scores?.performance || 0 >= 50 ? (isEnglish ? 'Needs Improvement' : 'Precisa Melhorar') : (isEnglish ? 'Critical / Slow' : 'Crítico / Lento')}
                  </span>
                </div>
              );
            })()}

            {/* SEO Score */}
            {(() => {
              const style = getScoreColor(audit.scores?.seo || 0);
              return (
                <div className={`bg-slate-900 border ${style.border} rounded-2xl p-4 flex flex-col items-center text-center shadow-lg`}>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {isEnglish ? "SEO & Indexing" : "SEO & Indexação"}
                  </div>
                  <div className="relative w-20 h-20 flex items-center justify-center my-1">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-slate-800"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        stroke={style.stroke}
                        strokeDasharray={`${audit.scores?.seo || 0}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className={`absolute text-2xl font-extrabold ${style.text}`}>
                      {audit.scores?.seo || 0}
                    </span>
                  </div>
                  <span className={`text-[11px] font-semibold mt-1 ${style.text}`}>
                    {audit.scores?.seo || 0 >= 90 ? (isEnglish ? 'Optimized' : 'Otimizado') : (isEnglish ? 'Missing Local Tags' : 'Faltam tags locais')}
                  </span>
                </div>
              );
            })()}

            {/* Accessibility Score */}
            {(() => {
              const style = getScoreColor(audit.scores?.accessibility || 0);
              return (
                <div className={`bg-slate-900 border ${style.border} rounded-2xl p-4 flex flex-col items-center text-center shadow-lg`}>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {isEnglish ? "Mobile Accessibility" : "Acessibilidade Mobile"}
                  </div>
                  <div className="relative w-20 h-20 flex items-center justify-center my-1">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-slate-800"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        stroke={style.stroke}
                        strokeDasharray={`${audit.scores?.accessibility || 0}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className={`absolute text-2xl font-extrabold ${style.text}`}>
                      {audit.scores?.accessibility || 0}
                    </span>
                  </div>
                  <span className={`text-[11px] font-semibold mt-1 ${style.text}`}>
                    {audit.scores?.accessibility || 0 >= 90 ? (isEnglish ? 'Clear Touch Targets' : 'Boa legibilidade') : (isEnglish ? 'Small Tap Targets' : 'Botões pequenos')}
                  </span>
                </div>
              );
            })()}

            {/* Best Practices */}
            {(() => {
              const style = getScoreColor(audit.scores?.bestPractices || 0);
              return (
                <div className={`bg-slate-900 border ${style.border} rounded-2xl p-4 flex flex-col items-center text-center shadow-lg`}>
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {isEnglish ? "Best Practices & HTTPS" : "Boas Práticas & HTTPS"}
                  </div>
                  <div className="relative w-20 h-20 flex items-center justify-center my-1">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-slate-800"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        stroke={style.stroke}
                        strokeDasharray={`${audit.scores?.bestPractices || 0}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className={`absolute text-2xl font-extrabold ${style.text}`}>
                      {audit.scores?.bestPractices || 0}
                    </span>
                  </div>
                  <span className={`text-[11px] font-semibold mt-1 ${style.text}`}>
                    {audit.scores?.bestPractices || 0 >= 85 ? (isEnglish ? 'Modern Web Standard' : 'Padrão Moderno') : (isEnglish ? 'Legacy Libraries' : 'Bibliotecas antigas')}
                  </span>
                </div>
              );
            })()}

          </div>

          {/* Financial & Conversion Loss Callout Card (Tier 1 USD Format) */}
          <div className="bg-gradient-to-r from-rose-950/40 via-slate-900 to-amber-950/30 border border-rose-500/30 rounded-2xl p-5 md:p-6 shadow-xl">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider">
                  <TrendingDown className="w-4 h-4" />
                  {isEnglish ? "Commercial Impact of Mobile Slowness (Google Research Data)" : "Impacto Comercial da Lentidão (Google Research)"}
                </div>
                <h3 className="text-xl font-bold text-white">
                  {isEnglish ? (
                    <>The current website is losing an estimated <span className="text-rose-400">{(audit.estimatedConversionLossPercent || 0)}%</span> of mobile visitors.</>
                  ) : (
                    <>O site perde aproximadamente <span className="text-rose-400">{(audit.estimatedConversionLossPercent || 0)}%</span> dos clientes que chegam pelo celular.</>
                  )}
                </h3>
                <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
                  {isEnglish ? (
                    <>Official Google telemetry proves that every 1 second delay in mobile load time reduces conversion rates by 20%. With the current load time of <strong>{audit.speedComparison?.currentLoadTime || 'N/A'}</strong>, potential clients searching in {selectedLead.city} bounce before seeing contact information, costing an estimated <strong className="text-amber-300">~${(audit.estimatedMonthlyRevenueLost || 0)?.toLocaleString() || '3,200'} USD/month</strong> in lost bookings.</>
                  ) : (
                    <>Estudos do Google comprovam que cada 1 segundo extra de carregamento no mobile reduz a taxa de conversão em 20%. Com o carregamento atual de <strong>{audit.speedComparison?.currentLoadTime || 'N/A'}</strong>, a maioria dos usuários fecha a aba antes de ver o contato da empresa, gerando perda estimada de <strong>~${(audit.estimatedMonthlyRevenueLost || 0) || 3200} USD/mês</strong>.</>
                  )}
                </p>
              </div>

              {/* Speed comparison stat */}
              <div className="bg-slate-950/90 border border-slate-800 p-4 rounded-xl shrink-0 flex items-center gap-5">
                <div>
                  <div className="text-[10px] uppercase text-slate-400">{isEnglish ? "Current Load" : "Tempo Atual"}</div>
                  <div className="text-xl font-mono font-bold text-rose-400">{audit.speedComparison?.currentLoadTime || 'N/A'}</div>
                  <div className="text-[10px] text-rose-400 font-semibold">{audit.scores?.performance || 0}/100 Score</div>
                </div>
                <ArrowRight className="w-5 h-5 text-slate-600" />
                <div>
                  <div className="text-[10px] uppercase text-emerald-400">{isEnglish ? "With WOW Landing Page" : "Com Landing Page UAU"}</div>
                  <div className="text-xl font-mono font-bold text-emerald-400">{audit.speedComparison?.potentialLoadTime || 'N/A'}</div>
                  <div className="text-[10px] text-amber-400 font-semibold">{audit.speedComparison?.speedBoostMultiplier || 'N/A'}</div>
                </div>
              </div>

            </div>
          </div>

          {/* Core Web Vitals Detailed Breakdown */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  {isEnglish ? "Google Core Web Vitals Diagnostic" : "Métricas Vitais do Google (Core Web Vitals)"}
                </h3>
                <p className="text-xs text-slate-400">
                  {isEnglish ? "Core ranking and user experience criteria evaluated by Google's search and ad algorithm." : "Critérios fundamentais que definem a experiência do usuário e o ranking no Google."}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                {isEnglish ? "Strategy: Mobile (4G Fast - US)" : "Estratégia: Mobile (4G Fast)"}
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              
              {/* LCP */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                <div className="text-[10px] font-bold text-slate-400">{isEnglish ? "LCP (Main Content)" : "LCP (Conteúdo Principal)"}</div>
                <div className="text-lg font-bold text-white font-mono mt-1">{audit.coreWebVitals?.lcp?.value || 'N/A'}</div>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded inline-block mt-1 ${
                  audit.coreWebVitals?.lcp?.status || 'poor' as string === 'good' ? 'bg-emerald-500/20 text-emerald-300' :
                  audit.coreWebVitals?.lcp?.status || 'poor' as string === 'needs-improvement' ? 'bg-amber-500/20 text-amber-300' :
                  'bg-rose-500/20 text-rose-300'
                }`}>
                  {audit.coreWebVitals?.lcp?.status || 'poor' as string === 'good' ? (isEnglish ? 'Good (<2.5s)' : 'Bom (<2.5s)') : (isEnglish ? 'Slow (>3.5s)' : 'Lento (>4s)')}
                </span>
              </div>

              {/* FCP */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                <div className="text-[10px] font-bold text-slate-400">{isEnglish ? "FCP (First Paint)" : "FCP (Primeira Pintura)"}</div>
                <div className="text-lg font-bold text-white font-mono mt-1">{audit.coreWebVitals?.fcp?.value || 'N/A'}</div>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded inline-block mt-1 ${
                  audit.coreWebVitals?.fcp?.status || 'poor' as string === 'good' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}>
                  {audit.coreWebVitals?.fcp?.status || 'poor' as string === 'good' ? (isEnglish ? 'Fast (<1.8s)' : 'Rápido') : (isEnglish ? 'Moderate' : 'Moderado')}
                </span>
              </div>

              {/* TBT */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                <div className="text-[10px] font-bold text-slate-400">{isEnglish ? "TBT (JS Thread Block)" : "TBT (Bloqueio Total JS)"}</div>
                <div className="text-lg font-bold text-white font-mono mt-1">{audit.coreWebVitals?.tbt?.value || 'N/A'}</div>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded inline-block mt-1 ${
                  audit.coreWebVitals?.tbt?.status || 'poor' as string === 'good' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                }`}>
                  {audit.coreWebVitals?.tbt?.status || 'poor' as string === 'good' ? (isEnglish ? 'Smooth (<200ms)' : 'Fluido') : (isEnglish ? 'Thread Lag (>500ms)' : 'Trava a tela')}
                </span>
              </div>

              {/* CLS */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                <div className="text-[10px] font-bold text-slate-400">{isEnglish ? "CLS (Visual Stability)" : "CLS (Estabilidade Visual)"}</div>
                <div className="text-lg font-bold text-white font-mono mt-1">{audit.coreWebVitals?.cls?.value || 'N/A'}</div>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded inline-block mt-1 ${
                  audit.coreWebVitals?.cls?.status || 'poor' as string === 'good' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}>
                  {audit.coreWebVitals?.cls?.status || 'poor' as string === 'good' ? (isEnglish ? 'Stable (<0.1)' : 'Estável (<0.1)') : (isEnglish ? 'Layout Shifts' : 'Elementos pulando')}
                </span>
              </div>

              {/* Speed Index */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                <div className="text-[10px] font-bold text-slate-400">{isEnglish ? "Speed Index" : "Speed Index"}</div>
                <div className="text-lg font-bold text-white font-mono mt-1">{audit.coreWebVitals?.speedIndex?.value || 'N/A'}</div>
                <span className="text-[10px] font-semibold text-slate-400 px-1.5 py-0.5 rounded inline-block mt-1 bg-slate-900">
                  {isEnglish ? "Visual rendering" : "Percepção visual"}
                </span>
              </div>

              {/* TTFB */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800/80">
                <div className="text-[10px] font-bold text-slate-400">{isEnglish ? "TTFB (Server Response)" : "TTFB (Resposta Servidor)"}</div>
                <div className="text-lg font-bold text-white font-mono mt-1">{audit.coreWebVitals?.ttfb?.value || 'N/A'}</div>
                <span className="text-[10px] font-semibold text-slate-400 px-1.5 py-0.5 rounded inline-block mt-1 bg-slate-900">
                  {isEnglish ? "Host Infrastructure" : "Hospedagem"}
                </span>
              </div>

            </div>
          </div>

          {/* Actionable Diagnostics Checklist */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white">
                  {isEnglish ? "Critical Performance Bottlenecks Identified" : "Gargalos Críticos Detectados no Site Atual"}
                </h3>
                <p className="text-xs text-slate-400">
                  {isEnglish 
                    ? `Technical defects directly impacting client acquisition for ${selectedLead.title}.`
                    : `Problemas que estão prejudicando a captação de clientes da ${selectedLead.title}.`}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              { (audit.diagnostics || []).map((diag, index) => (
                <div key={index} className="p-4 bg-slate-950 rounded-xl border border-slate-800/90 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                      diag.impact === 'critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                      diag.impact === 'high' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                      'bg-slate-800 text-slate-300'
                    }`}>
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-xs font-bold text-white">{diag.title}</h4>
                        <span className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded ${
                          diag.impact === 'critical' ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                        }`}>
                          {diag.impact}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{diag.description}</p>
                      <p className="text-[11px] text-emerald-400 mt-1 font-medium">
                        💡 <strong>{isEnglish ? "Implemented Fix in WOW Model:" : "Solução Aplicada na Nova LP:"}</strong> {diag.recommendation}
                      </p>
                    </div>
                  </div>

                  {diag.savings && (
                    <div className="text-right shrink-0 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
                      <span className="text-[9px] uppercase text-slate-400 block">{isEnglish ? "Est. Gain" : "Ganho Estimado"}</span>
                      <span className="text-xs font-bold text-emerald-400">{diag.savings}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions Footer for Audited Lead */}
          <div className="p-5 bg-gradient-to-r from-indigo-950/60 via-slate-900 to-emerald-950/60 border border-indigo-500/30 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>{isEnglish ? `Next Step: Present Solution to ${selectedLead.title}` : `Próximo Passo: Apresentar Solução para ${selectedLead.title}`}</span>
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                {isEnglish 
                  ? "Copy the executive English audit report or launch the 3 bespoke WOW Landing Pages."
                  : "Gere os 3 modelos de Landing Pages UAU ultra-rápidos e envie o script de abordagem pronto."}
              </p>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap">
              <button
                onClick={handleCopyReport}
                className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold border border-slate-700 transition shadow"
              >
                {copiedReport ? <Check className="w-4 h-4 text-emerald-400" /> : <FileText className="w-4 h-4" />}
                <span>{copiedReport ? (isEnglish ? "Audit Report Copied!" : "Relatório Copiado!") : (isEnglish ? "Copy Executive Audit (EN)" : "Copiar Relatório")}</span>
              </button>

              <button
                onClick={handleCopyClientPitch}
                className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold shadow transition"
              >
                {copiedSummary ? <Check className="w-4 h-4 text-white" /> : <Smartphone className="w-4 h-4" />}
                <span>{copiedSummary ? "Cold Pitch Copied!" : (isEnglish ? "Copy Client Pitch" : "Copiar Pitch")}</span>
              </button>

              <button
                onClick={() => onOpenProposalModal(selectedLead)}
                className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-pink-600 hover:bg-pink-500 text-white rounded-xl text-xs font-semibold shadow transition"
              >
                <span>{isTier1 ? "SMS / Outreach Script" : "Pitch WhatsApp"}</span>
              </button>

              <button
                onClick={() => onGenerateLandingPages(selectedLead)}
                className="flex-1 md:flex-initial flex items-center justify-center gap-1.5 px-4 py-2.5 bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 rounded-xl text-xs font-bold shadow-lg transition"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isEnglish ? "Generate 3 WOW Landing Pages!" : "Gerar 3 Landing Pages UAU!"}</span>
              </button>
            </div>
          </div>

        </div>
      )}

      {/* Consolidated History Table of all Audited Leads */}
      {allAuditedLeads.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">
                {isEnglish ? `Consolidated Audited Domains Summary (${allAuditedLeads.length})` : `Relatório Consolidado de Domínios Auditados (${allAuditedLeads.length})`}
              </h3>
              <p className="text-xs text-slate-400">
                {isEnglish ? "Session history of all Google PageSpeed evaluations." : "Histórico de todas as análises realizadas nesta sessão."}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3 font-bold">{isEnglish ? "Business" : "Empresa"}</th>
                  <th className="p-3 font-bold">{isEnglish ? "Domain" : "Domínio"}</th>
                  <th className="p-3 font-bold text-center">{isEnglish ? "Mobile Perf" : "Performance"}</th>
                  <th className="p-3 font-bold text-center">SEO</th>
                  <th className="p-3 font-bold text-center">LCP</th>
                  <th className="p-3 font-bold text-center">{isEnglish ? "Est. Bounce" : "Perda Est."}</th>
                  <th className="p-3 font-bold text-right">{isEnglish ? "Action" : "Ação"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {allAuditedLeads.map((item) => {
                  const pScore = item.auditResult?.scores?.performance ?? 0;
                  const sScore = item.auditResult?.scores?.seo ?? 0;
                  const lcp = item.auditResult?.coreWebVitals?.lcp?.value ?? 'N/A';
                  const loss = item.auditResult?.estimatedConversionLossPercent ?? 0;
                  const isCurrent = selectedLead?.id === item.id;

                  return (
                    <tr 
                      key={item.id} 
                      onClick={() => handleViewAudit(item)}
                      className={`cursor-pointer transition ${
                        isCurrent 
                          ? 'bg-amber-500/10 border-l-4 border-amber-500' 
                          : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="p-3 font-bold text-white">
                        <div className="flex items-center gap-2">
                          <span>{item.title}</span>
                          {isCurrent && (
                            <span className="text-[9px] bg-amber-500 text-slate-950 px-1.5 py-0.2 rounded font-extrabold uppercase">
                              {isEnglish ? "Active" : "Visualizando"}
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-amber-400 font-normal">{item.category} • {item.city}</div>
                      </td>
                      <td className="p-3 font-mono text-slate-400">
                        {item.website?.replace(/^https?:\/\//, '')}
                      </td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded font-bold ${
                          pScore >= 90 ? 'bg-emerald-500/20 text-emerald-300' :
                          pScore >= 50 ? 'bg-amber-500/20 text-amber-300' :
                          'bg-rose-500/20 text-rose-300'
                        }`}>
                          {pScore}/100
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className="font-bold text-slate-200">{sScore}/100</span>
                      </td>
                      <td className="p-3 text-center font-mono text-slate-200">{lcp}</td>
                      <td className="p-3 text-center font-bold text-rose-400">{loss}%</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewAudit(item);
                          }}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition shadow ${
                            isCurrent
                              ? 'bg-amber-500 text-slate-950 ring-2 ring-amber-400/40'
                              : 'bg-slate-800 hover:bg-slate-700 text-amber-400 hover:text-amber-300 border border-slate-700'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isEnglish ? "View Audit" : "Ver Diagnóstico"}</span>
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

      {/* Bottom Navigation Bar */}
      {onBackToLeads && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            onClick={onBackToLeads}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-amber-200 border border-slate-700 font-bold text-xs transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>← Voltar à Lista Principal de Leads (1. Minerador)</span>
          </button>

          {selectedLead && (
            <button
              onClick={() => onGenerateLandingPages(selectedLead)}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs shadow-lg transition"
            >
              <Sparkles className="w-4 h-4" />
              <span>Gerar 3 Landing Pages UAU para este Lead →</span>
            </button>
          )}
        </div>
      )}

    </div>
  );
};

