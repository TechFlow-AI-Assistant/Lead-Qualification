import React, { useState, useRef, useEffect } from 'react';
import {
  Zap,
  Globe,
  AlertTriangle,
  Clock,
  Sparkles,
  ArrowLeft,
  RefreshCw,
  FileText,
  ExternalLink,
  Smartphone,
  Monitor,
  Check,
  Download,
  Eye,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { Lead, PageSpeedAudit } from '../types';
import { generateAuditReportHTML } from '../utils/generateAuditReportHTML';
import { generateOutreachDrafts } from '../utils/phoneValidator';
import { getWebsiteDisplayInfo } from '../utils/qualification';
import { getAllLeadAudits, getAuditStatusLabel, isAuditFailureStatus } from '../utils/auditQueue';
import { escapeCsvCell, triggerBrowserFileDownload } from '../lib/csvExport';

interface PageSpeedAuditSectionProps {
  selectedLead: Lead | null;
  allAuditedLeads: Lead[];
  onRunAudit: (lead: Lead, strategy?: 'mobile' | 'desktop') => Promise<void>;
  isAuditing: boolean;
  onGenerateLandingPages: (lead: Lead, requestedModels?: Array<'model1' | 'model2' | 'model3'>) => void;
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

  const isTier1 =
    !selectedLead?.country ||
    selectedLead.country.toUpperCase() === 'USA' ||
    selectedLead.country.toUpperCase() === 'EUA' ||
    selectedLead.country.toLowerCase().includes('united states');

  const [reportLang, setReportLang] = useState<'en' | 'pt'>(isTier1 ? 'en' : 'pt');
  const [strategy, setStrategy] = useState<'mobile' | 'desktop'>(
    selectedLead?.auditResult?.strategy || 'mobile'
  );
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);
  const [csvExportNotice, setCsvExportNotice] = useState<{
    filename: string;
    blobUrl: string;
    content: string;
    count: number;
  } | null>(null);
  const [copiedCsvFallback, setCopiedCsvFallback] = useState<boolean>(false);

  useEffect(() => {
    if (selectedLead?.auditResult?.strategy) {
      setStrategy(selectedLead.auditResult.strategy);
    }
  }, [selectedLead?.id, selectedLead?.auditResult?.strategy]);

  const audit: PageSpeedAudit | undefined = selectedLead?.auditResult;
  const isEnglish = reportLang === 'en';
  const websiteInfo = selectedLead ? getWebsiteDisplayInfo(selectedLead) : null;

  const handleViewAudit = (item: Lead) => {
    onSelectLead(item);
    if (!item.auditResult && item.hasWebsite) {
      onRunAudit(item, strategy);
    }
    setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 40);
  };

  const handleCopyReport = () => {
    if (!selectedLead || !audit) return;

    const fieldSummary = audit.fieldData?.available
      ? `CrUX Real-User Field Data: Overall ${audit.fieldData.overallCategory || 'Measured'} | LCP p75: ${audit.fieldData.metrics?.lcp?.percentile ?? 'N/A'} ms`
      : `CrUX Real-User Field Data: Unavailable (${audit.fieldData?.reasonIfUnavailable || 'insufficient Chrome UX Report traffic'})`;

    const formatNullableScore = (s?: number | null) => (typeof s === 'number' ? `${s}/100` : 'N/A');

    const text = isEnglish
      ? `Google PageSpeed Insights — Verified Audit Summary\n` +
        `Company: ${selectedLead.title}\n` +
        `Tested URL: ${audit.url}\n` +
        `Measured At: ${new Date(audit.analyzedAt).toLocaleString('en-US')}\n` +
        `Device Strategy: ${audit.strategy}\n` +
        `Source: ${audit.measurementSource}\n\n` +
        `Lighthouse Lab Scores (0-100):\n` +
        `- Performance: ${formatNullableScore(audit.scores?.performance)}\n` +
        `- SEO: ${formatNullableScore(audit.scores?.seo)}\n` +
        `- Accessibility: ${formatNullableScore(audit.scores?.accessibility)}\n` +
        `- Best Practices: ${formatNullableScore(audit.scores?.bestPractices)}\n\n` +
        `Lab Core Web Vitals:\n` +
        `- LCP: ${audit.coreWebVitals?.lcp?.value || 'N/A'}\n` +
        `- FCP: ${audit.coreWebVitals?.fcp?.value || 'N/A'}\n` +
        `- TBT (Lab): ${audit.coreWebVitals?.tbt?.value || 'N/A'}\n` +
        `- CLS: ${audit.coreWebVitals?.cls?.value || 'N/A'}\n` +
        `- TTFB: ${audit.coreWebVitals?.ttfb?.value || 'N/A'}\n\n` +
        `${fieldSummary}`
      : `Google PageSpeed Insights — Resumo Verificado\n` +
        `Empresa: ${selectedLead.title}\n` +
        `URL Testada: ${audit.url}\n` +
        `Data/Hora: ${new Date(audit.analyzedAt).toLocaleString('pt-BR')}\n` +
        `Dispositivo: ${audit.strategy}\n` +
        `Origem: ${audit.measurementSource}\n\n` +
        `Notas de Laboratório (Lighthouse 0-100):\n` +
        `- Performance: ${formatNullableScore(audit.scores?.performance)}\n` +
        `- SEO: ${formatNullableScore(audit.scores?.seo)}\n` +
        `- Acessibilidade: ${formatNullableScore(audit.scores?.accessibility)}\n` +
        `- Boas Práticas: ${formatNullableScore(audit.scores?.bestPractices)}\n\n` +
        `Métricas Lab:\n` +
        `- LCP: ${audit.coreWebVitals?.lcp?.value || 'N/A'} | FCP: ${audit.coreWebVitals?.fcp?.value || 'N/A'} | TBT (Lab): ${audit.coreWebVitals?.tbt?.value || 'N/A'} | CLS: ${audit.coreWebVitals?.cls?.value || 'N/A'}\n\n` +
        `${
          audit.fieldData?.available
            ? `Dados de Campo Reais (CrUX): ${audit.fieldData.overallCategory || 'Disponível'}`
            : `Dados de Campo Reais (CrUX): Indisponíveis (${audit.fieldData?.reasonIfUnavailable || 'tráfego insuficiente no Chrome UX Report'})`
        }`;

    navigator.clipboard.writeText(text);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2500);
  };

  const handleCopyClientPitch = () => {
    if (!selectedLead || !audit) return;
    const drafts = generateOutreachDrafts({
      lead: selectedLead,
      audit,
      language: reportLang,
      publishedDemoUrl: selectedLead.publishedDemoUrl,
    });
    navigator.clipboard.writeText(drafts.emailPitch.body);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  const handleExportHtmlReport = (targetLead: Lead | null = selectedLead) => {
    if (!targetLead || !targetLead.auditResult) return;
    const html = generateAuditReportHTML(targetLead, targetLead.auditResult, targetLead.generatedLandingPages);
    const slug = targetLead.title.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'Website';
    triggerBrowserFileDownload(html, `${slug}_PageSpeed_Audit_Report.html`, 'text/html;charset=utf-8');
  };

  const handleExportCsvReport = (targets: Lead[], filenamePrefix: string) => {
    const auditedTargets = targets.filter((t) => Boolean(t.auditResult));
    if (auditedTargets.length === 0) return;

    const headers = [
      'Business Name',
      'Category',
      'Tested URL',
      'Final URL',
      'Strategy',
      'Measurement Source',
      'Measured At',
      'City',
      'State',
      'Phone',
      'Lab Performance (0-100)',
      'Lab SEO (0-100)',
      'Lab Accessibility (0-100)',
      'Lab Best Practices (0-100)',
      'Lab LCP',
      'Lab FCP',
      'Lab TBT (Lab only)',
      'Lab CLS',
      'Lab Speed Index',
      'Lab TTFB',
      'CrUX Field Data Available',
      'CrUX Field Status / Reason',
      'Key Diagnostics (with Evidence)',
    ];

    const rows = auditedTargets.map((item) => {
      const a = item.auditResult!;
      const bottlenecks = (a.diagnostics || [])
        .map((d) => `${d.title} (${d.impact}${d.evidence ? ` - ${d.evidence}` : ''})`)
        .join('; ');
      return [
        item.title,
        item.category,
        a.url || item.website || '',
        a.finalUrl || a.url || '',
        a.strategy || 'mobile',
        a.measurementSource || 'Google PageSpeed Insights API v5',
        a.analyzedAt || '',
        item.city,
        item.state || '',
        item.phone || '',
        typeof a.scores?.performance === 'number' ? a.scores.performance : 'N/A',
        typeof a.scores?.seo === 'number' ? a.scores.seo : 'N/A',
        typeof a.scores?.accessibility === 'number' ? a.scores.accessibility : 'N/A',
        typeof a.scores?.bestPractices === 'number' ? a.scores.bestPractices : 'N/A',
        a.coreWebVitals?.lcp?.value || 'N/A',
        a.coreWebVitals?.fcp?.value || 'N/A',
        a.coreWebVitals?.tbt?.value || 'N/A',
        a.coreWebVitals?.cls?.value || 'N/A',
        a.coreWebVitals?.speedIndex?.value || 'N/A',
        a.coreWebVitals?.ttfb?.value || 'N/A',
        a.fieldData?.available ? 'Yes' : 'No',
        a.fieldData?.available
          ? a.fieldData.overallCategory || 'Available'
          : a.fieldData?.reasonIfUnavailable || 'Insufficient traffic',
        bottlenecks,
      ]
        .map(escapeCsvCell)
        .join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
    const filename = `${filenamePrefix}_${new Date().toISOString().split('T')[0]}.csv`;
    const blobUrl = triggerBrowserFileDownload(csvContent, filename, 'text/csv;charset=utf-8;');
    setCopiedCsvFallback(false);
    setCsvExportNotice({
      filename,
      blobUrl,
      content: csvContent,
      count: auditedTargets.length,
    });
  };

  const getScoreColor = (score: number | null | undefined) => {
    if (typeof score !== 'number') {
      return { bg: 'bg-slate-800/40', text: 'text-slate-400', border: 'border-slate-700', stroke: '#64748B' };
    }
    if (score >= 90)
      return { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/30', stroke: '#10B981' };
    if (score >= 50)
      return { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/30', stroke: '#F59E0B' };
    return { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/30', stroke: '#EF4444' };
  };

  const selectedLeadAudits = selectedLead ? getAllLeadAudits(selectedLead) : [];

  return (
    <div ref={topRef} className="space-y-6 relative">
      {onBackToLeads && (
        <div className="fixed bottom-6 left-6 z-50">
          <button
            onClick={onBackToLeads}
            className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-slate-900/95 hover:bg-slate-800 text-amber-300 hover:text-white border-2 border-amber-500/50 shadow-2xl backdrop-blur-md font-bold text-xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-amber-400" />
            <span>Voltar aos Leads</span>
          </button>
        </div>
      )}

      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-2xl p-3 sm:px-5 shadow-lg">
        {onBackToLeads ? (
          <button
            onClick={onBackToLeads}
            className="flex items-center gap-2 text-xs font-bold text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 rounded-xl border border-amber-500/30 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar à Lista de Prospects</span>
          </button>
        ) : (
          <div className="text-xs font-bold text-slate-400">Auditoria PageSpeed</div>
        )}

        {selectedLead && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 hidden sm:inline">Prospect em Análise:</span>
            <span className="font-bold text-white bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">
              {selectedLead.title}
            </span>
          </div>
        )}
      </div>

      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Auditoria PageSpeed Insights (Verificável)
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  Google PageSpeed Insights API v5
                </span>
              </div>
              <p className="text-sm text-slate-400">
                Separa testes de laboratório (Lighthouse) de dados reais de usuários (CrUX), sem estimar perdas financeiras.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Device Strategy Selector */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setStrategy('mobile')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  strategy === 'mobile' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>
              <button
                type="button"
                onClick={() => setStrategy('desktop')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  strategy === 'desktop' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Desktop</span>
              </button>
            </div>

            {/* Report Language Toggle */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setReportLang('en')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  reportLang === 'en' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                EN (US)
              </button>
              <button
                type="button"
                onClick={() => setReportLang('pt')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  reportLang === 'pt' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                PT-BR
              </button>
            </div>

            {selectedLead && audit && (
              <>
                <button
                  type="button"
                  onClick={() => handleExportHtmlReport(selectedLead)}
                  className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const slug = selectedLead.title.trim().replace(/[^a-zA-Z0-9_-]/g, '_') || 'Website';
                    handleExportCsvReport([selectedLead], `${slug}_PageSpeed`);
                  }}
                  className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-bold text-xs px-3.5 py-2 rounded-xl shadow transition cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>CSV</span>
                </button>
              </>
            )}

            {selectedLead && (
              <button
                type="button"
                onClick={() => onRunAudit(selectedLead, strategy)}
                disabled={isAuditing || !selectedLead.hasWebsite}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 rounded-xl shadow transition cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isAuditing ? 'animate-spin' : ''}`} />
                <span>
                  {isAuditing
                    ? 'Consultando PageSpeed...'
                    : audit
                    ? `Reauditar (${strategy})`
                    : `Medir no PageSpeed (${strategy})`}
                </span>
              </button>
            )}
          </div>
        </div>

        {csvExportNotice && (
          <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
            <span>
              CSV gerado (<strong>{csvExportNotice.filename}</strong> • {csvExportNotice.count} registro(s)). Caso o navegador bloqueie o download automático:
            </span>
            <div className="flex items-center gap-2">
              <a
                href={csvExportNotice.blobUrl}
                download={csvExportNotice.filename}
                className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
              >
                Baixar arquivo CSV
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(csvExportNotice.content);
                  setCopiedCsvFallback(true);
                  setTimeout(() => setCopiedCsvFallback(false), 2500);
                }}
                className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                {copiedCsvFallback ? 'CSV copiado!' : 'Copiar CSV'}
              </button>
              <button
                type="button"
                onClick={() => setCsvExportNotice(null)}
                className="px-2 py-1 text-slate-400 hover:text-white cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        )}

        {/* Selected Lead Website Bar */}
        {selectedLead && (
          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800/90 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <strong className="text-sm text-white font-bold">{selectedLead.title}</strong>
                  <span className="text-xs text-amber-400">({selectedLead.category})</span>
                  <span className="text-xs text-slate-400">
                    • {selectedLead.city}, {selectedLead.state || ''} {selectedLead.country || 'USA'}
                  </span>
                </div>
                {websiteInfo && (
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Status do website: <span className="text-slate-200">{websiteInfo.verifiedLabel}</span>
                  </div>
                )}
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
                <span className="text-xs text-amber-300 font-semibold bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                  Website não informado na fonte
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* No Lead Selected */}
      {!selectedLead && (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-10 text-center max-w-xl mx-auto space-y-3">
          <Globe className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">Nenhum prospect selecionado</h3>
          <p className="text-xs text-slate-400">
            Selecione uma empresa na aba <strong>1. Busca &amp; Qualificação</strong> para auditar seu website real no Google PageSpeed Insights.
          </p>
        </div>
      )}

      {/* Missing website in source */}
      {selectedLead && !selectedLead.hasWebsite && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center max-w-2xl mx-auto space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Website não informado na fonte</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-lg mx-auto leading-relaxed">
              O perfil de <strong>{selectedLead.title}</strong> na fonte consultada não informa um website. Isso <strong>não</strong> comprova automaticamente que a empresa não possua site ou seja um bom cliente — confirme primeiro na etapa de Qualificação antes de abordar ou gerar prévias.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => onGenerateLandingPages(selectedLead, ['model1'])}
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-3 rounded-xl shadow transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Gerar 1 Prévia Inicial ($0.00 USD)</span>
            </button>
          </div>
        </div>
      )}

      {/* Has Website but Audit Pending or Errored */}
      {selectedLead && selectedLead.hasWebsite && !audit && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center max-w-2xl mx-auto space-y-4">
          {isAuditFailureStatus(selectedLead.auditStatus) ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-bold text-rose-300">
                  Falha ao consultar Google PageSpeed Insights ({getAuditStatusLabel(selectedLead.auditStatus)})
                </h3>
                <p className="text-xs text-slate-300 mt-1 max-w-lg mx-auto">
                  {selectedLead.auditError || 'A API do PageSpeed não retornou medição para esta URL (timeout, bloqueio 403, limite 429 ou erro 5xx).'}
                </p>
                <p className="text-[11px] text-slate-400 mt-2">
                  Estado distinto de falha: nenhuma nota zero ou métrica simulada foi atribuída.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-14 h-14 rounded-2xl bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center mx-auto">
                <Clock className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Auditoria PageSpeed: Ainda não medido</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Clique em <strong>Medir no PageSpeed ({strategy})</strong> para executar uma medição real em <span className="font-mono text-slate-200">{selectedLead.website}</span>.
                </p>
              </div>
            </>
          )}

          <button
            type="button"
            onClick={() => onRunAudit(selectedLead, strategy)}
            disabled={isAuditing}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow transition cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${isAuditing ? 'animate-spin' : ''}`} />
            <span>{isAuditing ? 'Executando medição...' : `Executar Auditoria (${strategy})`}</span>
          </button>
        </div>
      )}

      {/* Main Verified PageSpeed Report */}
      {selectedLead && selectedLead.hasWebsite && audit && (
        <div className="space-y-6">
          {isAuditFailureStatus(selectedLead.auditStatus) && (
            <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <strong>Última tentativa de reauditoria falhou ({getAuditStatusLabel(selectedLead.auditStatus)}):</strong>{' '}
                {selectedLead.auditError || 'Sem resposta válida.'} A medição anterior abaixo foi preservada no histórico sem ser zerada.
              </div>
            </div>
          )}

          {/* Verification Provenance Banner */}
          <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] uppercase text-slate-400 block">URL Testada / Final</span>
              <strong className="text-indigo-300 font-mono break-all block">{audit.url}</strong>
              {audit.finalUrl && audit.finalUrl !== audit.url && (
                <span className="text-[10px] text-slate-400 font-mono break-all block mt-0.5">
                  Final: {audit.finalUrl}
                </span>
              )}
            </div>
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] uppercase text-slate-400 block">Data e Hora da Medição</span>
              <strong className="text-white">{new Date(audit.analyzedAt).toLocaleString('pt-BR')}</strong>
            </div>
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] uppercase text-slate-400 block">Dispositivo Utilizado</span>
              <strong className="text-emerald-300 uppercase">{audit.strategy}</strong>
            </div>
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
              <span className="text-[10px] uppercase text-slate-400 block">Origem da Medição</span>
              <strong className="text-slate-200">{audit.measurementSource}</strong>
            </div>
          </div>

          {/* 4 Lab Score Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: `Performance (${audit.strategy})`, score: audit.scores?.performance },
              { label: 'SEO (Lab)', score: audit.scores?.seo },
              { label: 'Acessibilidade (Lab)', score: audit.scores?.accessibility },
              { label: 'Boas Práticas (Lab)', score: audit.scores?.bestPractices },
            ].map((item, idx) => {
              const hasScore = typeof item.score === 'number';
              const numericScore = hasScore ? (item.score as number) : 0;
              const style = getScoreColor(item.score);
              return (
                <div
                  key={idx}
                  className={`bg-slate-900 border ${style.border} rounded-2xl p-4 flex flex-col items-center text-center shadow-lg`}
                >
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                    {item.label}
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
                      {hasScore && (
                        <path
                          stroke={style.stroke}
                          strokeDasharray={`${numericScore}, 100`}
                          strokeWidth="3.5"
                          strokeLinecap="round"
                          fill="none"
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        />
                      )}
                    </svg>
                    <span className={`absolute text-2xl font-extrabold ${style.text}`}>
                      {hasScore ? numericScore : 'N/A'}
                    </span>
                  </div>
                  <span className={`text-[11px] font-semibold mt-1 ${style.text}`}>
                    {!hasScore
                      ? 'Não retornado pela API'
                      : numericScore >= 90
                      ? 'Boa (90–100)'
                      : numericScore >= 50
                      ? 'Precisa melhorar (50–89)'
                      : 'Ruim (<50)'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Lab Data (Lighthouse) vs Real-User Field Data (CrUX) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Testes de Laboratório (Lighthouse — {audit.strategy})
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-semibold">
                  Ambiente Simulado (não substitui CrUX)
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">LCP (Lab)</span>
                  <strong className="font-mono text-white text-sm">{audit.coreWebVitals?.lcp?.value || 'N/A'}</strong>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">FCP (Lab)</span>
                  <strong className="font-mono text-white text-sm">{audit.coreWebVitals?.fcp?.value || 'N/A'}</strong>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">TBT (Lab — Lighthouse)</span>
                  <strong className="font-mono text-white text-sm">{audit.coreWebVitals?.tbt?.value || 'N/A'}</strong>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">CLS (Lab)</span>
                  <strong className="font-mono text-white text-sm">{audit.coreWebVitals?.cls?.value || 'N/A'}</strong>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">Speed Index</span>
                  <strong className="font-mono text-white text-sm">{audit.coreWebVitals?.speedIndex?.value || 'N/A'}</strong>
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <span className="text-[10px] text-slate-400 block">TTFB</span>
                  <strong className="font-mono text-white text-sm">{audit.coreWebVitals?.ttfb?.value || 'N/A'}</strong>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Dados Reais de Usuários (Chrome UX Report / CrUX)
                </h3>
                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold border ${
                  audit.fieldData?.available
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}>
                  {audit.fieldData?.available ? 'CrUX Disponível' : 'CrUX Indisponível'}
                </span>
              </div>

              {audit.fieldData?.available ? (
                <div className="space-y-2.5 text-xs">
                  <div className="text-slate-300">
                    Classificação geral CrUX:{' '}
                    <strong className="text-white">{audit.fieldData.overallCategory || 'Medida'}</strong>
                    {audit.fieldData.originFallback && (
                      <span className="ml-2 text-[11px] text-amber-300">(nível de origem/domínio)</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">LCP Campo (p75)</span>
                      <strong className="font-mono text-white">
                        {audit.fieldData.metrics?.lcp?.percentile !== undefined && audit.fieldData.metrics?.lcp?.percentile !== null
                          ? `${audit.fieldData.metrics.lcp.percentile} ms`
                          : 'N/A'}
                      </strong>
                    </div>
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">INP Campo (p75)</span>
                      <strong className="font-mono text-white">
                        {audit.fieldData.metrics?.inp?.percentile !== undefined && audit.fieldData.metrics?.inp?.percentile !== null
                          ? `${audit.fieldData.metrics.inp.percentile} ms`
                          : 'N/A'}
                      </strong>
                    </div>
                    <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                      <span className="text-[10px] text-slate-400 block">CLS Campo (p75)</span>
                      <strong className="font-mono text-white">
                        {audit.fieldData.metrics?.cls?.percentile !== undefined && audit.fieldData.metrics?.cls?.percentile !== null
                          ? (audit.fieldData.metrics.cls.percentile / 100).toFixed(2)
                          : 'N/A'}
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-950/30 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2">
                  <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>Dados reais de usuários ausentes:</strong>{' '}
                    {audit.fieldData?.reasonIfUnavailable ||
                      'Não há dados reais de usuários suficientes no Chrome UX Report (CrUX) para esta URL no período.'}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-400">
                Nota: Métricas do PageSpeed medem desempenho técnico e não estimam perda financeira mensal ou faturamento perdido.
              </p>
            </div>
          </div>

          {/* Actionable Diagnostics Checklist with Evidence */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl">
            <h3 className="text-base font-bold text-white mb-1">
              Recomendações Técnicas Baseadas em Evidências ({audit.diagnostics?.length || 0})
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Cada item abaixo aponta a evidência retornada pelo Lighthouse e sua consequência prática.
            </p>

            {(!audit.diagnostics || audit.diagnostics.length === 0) ? (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300">
                Nenhuma oportunidade crítica de otimização retornada pelo Lighthouse nesta execução.
              </div>
            ) : (
              <div className="space-y-3">
                {audit.diagnostics.map((diag, index) => (
                  <div
                    key={index}
                    className="p-4 bg-slate-950 rounded-xl border border-slate-800/90 flex flex-col md:flex-row md:items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                          diag.impact === 'critical'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : diag.impact === 'high'
                            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        <AlertTriangle className="w-4 h-4" />
                      </div>
                      <div className="space-y-1 text-[11px]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-bold text-white">{diag.title}</h4>
                          <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-800 text-slate-200">
                            {diag.impact}
                          </span>
                        </div>
                        <p className="text-slate-400">{diag.description}</p>
                        {diag.evidence && (
                          <p className="text-sky-300">
                            <strong>Evidência medida:</strong> {diag.evidence}
                          </p>
                        )}
                        {diag.practicalConsequence && (
                          <p className="text-amber-300">
                            <strong>Consequência prática:</strong> {diag.practicalConsequence}
                          </p>
                        )}
                        <p className="text-emerald-400 font-medium">
                          <strong>Ação recomendada:</strong> {diag.recommendation}
                        </p>
                      </div>
                    </div>

                    {diag.savings && (
                      <div className="text-right shrink-0 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
                        <span className="text-[9px] uppercase text-slate-400 block">Economia reportada (Lab)</span>
                        <span className="text-xs font-bold text-emerald-400">{diag.savings}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions Footer */}
          <div className="p-5 bg-slate-900 border border-indigo-500/30 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 shadow-xl">
            <div>
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Próximos Passos Verificáveis para {selectedLead.title}</span>
              </h4>
              <p className="text-xs text-slate-300 mt-0.5">
                Exporte o laudo real ou gere 1 prévia inicial antes de abrir o rascunho de abordagem.
              </p>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap">
              <button
                type="button"
                onClick={() => handleExportHtmlReport(selectedLead)}
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Exportar HTML</span>
              </button>

              <button
                type="button"
                onClick={handleCopyReport}
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold border border-slate-700 transition cursor-pointer"
              >
                {copiedReport ? <Check className="w-4 h-4 text-emerald-400" /> : <FileText className="w-4 h-4" />}
                <span>{copiedReport ? 'Copiado!' : 'Copiar Resumo Verificado'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyClientPitch}
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                {copiedSummary ? <Check className="w-4 h-4 text-white" /> : <Smartphone className="w-4 h-4" />}
                <span>{copiedSummary ? 'Rascunho Copiado!' : 'Copiar Rascunho E-mail'}</span>
              </button>

              <button
                type="button"
                onClick={() => onOpenProposalModal(selectedLead)}
                className="flex items-center gap-1.5 px-3.5 py-2.5 bg-pink-600 hover:bg-pink-500 text-white rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                <span>Abrir Rascunhos de Contato</span>
              </button>

              <button
                type="button"
                onClick={() => onGenerateLandingPages(selectedLead, ['model1'])}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold shadow-lg transition cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Gerar 1 Prévia Inicial</span>
              </button>
            </div>
          </div>
          {/* Per-lead Preserved Measurement History */}
          {selectedLeadAudits.length > 0 && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  Histórico de Medições deste Prospect ({selectedLeadAudits.length})
                </h3>
                <span className="text-[11px] text-slate-400">
                  Medições anteriores são preservadas mesmo ao reauditar ou alternar Mobile/Desktop.
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="p-2.5">Data/Hora</th>
                      <th className="p-2.5">Estratégia</th>
                      <th className="p-2.5">URL Testada</th>
                      <th className="p-2.5 text-center">Performance</th>
                      <th className="p-2.5 text-center">SEO</th>
                      <th className="p-2.5 text-center">LCP</th>
                      <th className="p-2.5 text-center">TBT (Lab)</th>
                      <th className="p-2.5">Origem / Cache</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {selectedLeadAudits.map((h, i) => (
                      <tr key={`${h.analyzedAt}_${h.strategy}_${i}`}>
                        <td className="p-2.5 font-mono text-slate-200">
                          {new Date(h.analyzedAt).toLocaleString('pt-BR')}
                        </td>
                        <td className="p-2.5 uppercase font-semibold text-emerald-300">{h.strategy}</td>
                        <td className="p-2.5 font-mono text-slate-400 max-w-[200px] truncate">{h.url}</td>
                        <td className="p-2.5 text-center font-bold">
                          {typeof h.scores?.performance === 'number' ? `${h.scores.performance}/100` : 'N/A'}
                        </td>
                        <td className="p-2.5 text-center">
                          {typeof h.scores?.seo === 'number' ? `${h.scores.seo}/100` : 'N/A'}
                        </td>
                        <td className="p-2.5 text-center font-mono">{h.coreWebVitals?.lcp?.value || 'N/A'}</td>
                        <td className="p-2.5 text-center font-mono">{h.coreWebVitals?.tbt?.value || 'N/A'}</td>
                        <td className="p-2.5 text-[11px] text-slate-400">
                          {h.reusedFromCache ? 'Reusado de medição recente' : h.measurementSource}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Consolidated History Table */}
      {allAuditedLeads.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">
                Domínios Auditados ({allAuditedLeads.length})
              </h3>
              <p className="text-xs text-slate-400">
                Histórico de medições PageSpeed salvas nesta base local.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleExportCsvReport(allAuditedLeads, 'All_PageSpeed_Audits')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Exportar Todas CSV ({allAuditedLeads.length})</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3 font-bold">Empresa</th>
                  <th className="p-3 font-bold">URL Testada</th>
                  <th className="p-3 font-bold text-center">Dispositivo</th>
                  <th className="p-3 font-bold text-center">Perf (Lab)</th>
                  <th className="p-3 font-bold text-center">SEO (Lab)</th>
                  <th className="p-3 font-bold text-center">LCP (Lab)</th>
                  <th className="p-3 font-bold text-center">CrUX Campo</th>
                  <th className="p-3 font-bold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {allAuditedLeads.map((item) => {
                  const a = item.auditResult!;
                  const pScore = a.scores?.performance;
                  const sScore = a.scores?.seo;
                  const lcp = a.coreWebVitals?.lcp?.value ?? 'N/A';
                  const isCurrent = selectedLead?.id === item.id;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleViewAudit(item)}
                      className={`cursor-pointer transition ${
                        isCurrent ? 'bg-amber-500/10 border-l-4 border-amber-500' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="p-3 font-bold text-white">
                        <div>{item.title}</div>
                        <div className="text-[10px] text-amber-400 font-normal">
                          {item.category} • {item.city}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-slate-400 max-w-[180px] truncate">{a.url}</td>
                      <td className="p-3 text-center uppercase text-[11px]">{a.strategy || 'mobile'}</td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded font-bold ${
                            typeof pScore !== 'number'
                              ? 'bg-slate-800 text-slate-300'
                              : pScore >= 90
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : pScore >= 50
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {typeof pScore === 'number' ? `${pScore}/100` : 'N/A'}
                        </span>
                      </td>
                      <td className="p-3 text-center font-bold text-slate-200">
                        {typeof sScore === 'number' ? `${sScore}/100` : 'N/A'}
                      </td>
                      <td className="p-3 text-center font-mono text-slate-200">{lcp}</td>
                      <td className="p-3 text-center text-[11px]">
                        {a.fieldData?.available ? (
                          <span className="text-emerald-400 font-semibold">{a.fieldData.overallCategory || 'Disponível'}</span>
                        ) : (
                          <span className="text-slate-400">Indisponível</span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExportHtmlReport(item);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-600/90 hover:bg-indigo-500 text-white transition cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>HTML</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewAudit(item);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
