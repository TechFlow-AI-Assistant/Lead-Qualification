import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Monitor,
  Tablet,
  Smartphone,
  Copy,
  Check,
  RefreshCw,
  Sliders,
  Crown,
  Zap,
  Leaf,
  MessageSquare,
  Globe,
  ImageIcon,
  ShieldCheck,
  Eye,
  ArrowLeft,
  QrCode,
  FileText,
  Package,
  X,
  Bot,
  Link2,
  Activity,
  Info,
} from 'lucide-react';
import { Lead, GeneratedLandingPagesData, LandingPageModel } from '../types';
import { LivePageRenderer } from './LivePageRenderer';
import { generateStandaloneLandingPageHTML } from '../utils/generateStandaloneLandingPageHTML';
import { generateAuditReportHTML } from '../utils/generateAuditReportHTML';
import { exportFullZipPackage } from '../utils/exportZipPackage';
import { QRCodeDisplay } from './QRCodeDisplay';
import { BeforeAfterComparison } from './BeforeAfterComparison';
import { TechFlowChatModal } from './TechFlowChatModal';

interface UAULandingPagesSectionProps {
  selectedLead: Lead | null;
  generatedPages: GeneratedLandingPagesData | null;
  isGenerating: boolean;
  isMeasuringDemo?: boolean;
  onGenerateLandingPages: (lead: Lead, requestedModels?: Array<'model1' | 'model2' | 'model3'>) => Promise<void>;
  onSavePublishedDemoUrl?: (leadId: string, url: string) => void;
  onMeasurePublishedDemo?: (
    lead: Lead,
    modelKey: 'model1' | 'model2' | 'model3',
    url: string,
    strategy: 'mobile' | 'desktop'
  ) => Promise<void>;
  onOpenProposalModal: (lead: Lead) => void;
  onBackToLeads?: () => void;
}

export const UAULandingPagesSection: React.FC<UAULandingPagesSectionProps> = ({
  selectedLead,
  generatedPages,
  isGenerating,
  isMeasuringDemo = false,
  onGenerateLandingPages,
  onSavePublishedDemoUrl,
  onMeasurePublishedDemo,
  onOpenProposalModal,
  onBackToLeads,
}) => {
  const [activeModelKey, setActiveModelKey] = useState<'model1' | 'model2' | 'model3'>('model1');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [downloadingZip, setDownloadingZip] = useState<boolean>(false);
  const [showQRCodeModal, setShowQRCodeModal] = useState<boolean>(false);
  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'preview' | 'before_after'>('preview');
  const [publishedUrlInput, setPublishedUrlInput] = useState<string>(selectedLead?.publishedDemoUrl || '');
  const [measureStrategy, setMeasureStrategy] = useState<'mobile' | 'desktop'>('mobile');

  const [techFlowSnippet, setTechFlowSnippet] = useState<string>(() => {
    try {
      return localStorage.getItem('techflow_chat_snippet') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    setPublishedUrlInput(selectedLead?.publishedDemoUrl || '');
  }, [selectedLead?.id, selectedLead?.publishedDemoUrl]);

  const handleSaveTechFlowSnippet = (newSnippet: string) => {
    setTechFlowSnippet(newSnippet);
    try {
      localStorage.setItem('techflow_chat_snippet', newSnippet);
    } catch {}
  };

  const currentModel: LandingPageModel | undefined = generatedPages?.models?.[activeModelKey];
  const currentBenchmark =
    selectedLead?.demoMeasurements?.[activeModelKey]
      ? {
          measured: true,
          testedUrl: selectedLead.demoMeasurements[activeModelKey]!.url,
          measuredAt: selectedLead.demoMeasurements[activeModelKey]!.analyzedAt,
          device: selectedLead.demoMeasurements[activeModelKey]!.strategy,
          measurementSource: selectedLead.demoMeasurements[activeModelKey]!.measurementSource,
          loadTime: selectedLead.demoMeasurements[activeModelKey]!.coreWebVitals.lcp.value,
          performanceScore: selectedLead.demoMeasurements[activeModelKey]!.scores.performance,
        }
      : generatedPages?.benchmarks?.[activeModelKey];

  const lifecycleStage =
    currentBenchmark?.measured
      ? 'pagina_medida'
      : selectedLead?.publishedDemoUrl
      ? 'pagina_publicada'
      : currentModel
      ? 'pagina_gerada'
      : 'conceito_visual';

  const hasModel2And3 = Boolean(generatedPages?.models?.model2 && generatedPages?.models?.model3);

  const handleCopyHTMLCode = () => {
    if (!currentModel || !selectedLead) return;
    const fullHtml = generateStandaloneLandingPageHTML(currentModel, selectedLead, activeModelKey, techFlowSnippet);
    navigator.clipboard.writeText(fullHtml);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadFullZip = async () => {
    if (!generatedPages?.models || !selectedLead) return;
    setDownloadingZip(true);
    try {
      await exportFullZipPackage(selectedLead, generatedPages, activeModelKey, techFlowSnippet);
    } catch (e: any) {
      console.error('Erro ao gerar pacote ZIP:', e);
    } finally {
      setDownloadingZip(false);
    }
  };

  const handleOpenAuditReport = () => {
    if (!selectedLead) return;
    const auditHtml = generateAuditReportHTML(selectedLead, selectedLead.auditResult, generatedPages || undefined);
    const blob = new Blob([auditHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const handleOpenInNewTab = () => {
    if (!currentModel || !selectedLead) return;
    const fullHtml = generateStandaloneLandingPageHTML(currentModel, selectedLead, activeModelKey, techFlowSnippet);
    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const localPreviewUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?preview=1&lead=${encodeURIComponent(selectedLead?.title || '')}&model=${activeModelKey}`
      : '';

  return (
    <div className="space-y-6 relative">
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
          <div className="text-xs font-bold text-slate-400">Prévia &amp; Modelos</div>
        )}

        {selectedLead && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 hidden sm:inline">Prospect em Foco:</span>
            <span className="font-bold text-white bg-slate-800 px-3 py-1 rounded-lg border border-slate-700">
              {selectedLead.title}
            </span>
          </div>
        )}
      </div>

      {/* Top Banner Control */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Prévia &amp; Modelos de Landing Page (TechFlow)
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">
                Gere primeiro 1 prévia inicial enxuta e só expanda para 3 modelos quando houver interesse comercial.
              </p>
            </div>
          </div>

          {selectedLead && (
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
                <button
                  onClick={() => setViewMode('preview')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    viewMode === 'preview' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Visualizador</span>
                </button>
                <button
                  onClick={() => setViewMode('before_after')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    viewMode === 'before_after' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Antes vs. Depois</span>
                </button>
              </div>

              <button
                onClick={() => onOpenProposalModal(selectedLead)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs shadow transition cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Rascunhos de Contato</span>
              </button>
            </div>
          )}
        </div>

        {/* Lifecycle & Honest Measurement Status Ribbon */}
        {selectedLead && (
          <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400">Estágio atual:</span>
              <span className="px-2.5 py-0.5 rounded-full font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {lifecycleStage === 'pagina_medida'
                  ? '4. Página Medida (PageSpeed)'
                  : lifecycleStage === 'pagina_publicada'
                  ? '3. Página Publicada (URL salva)'
                  : lifecycleStage === 'pagina_gerada'
                  ? '2. Página Gerada (Conceito Local HTML)'
                  : '1. Conceito Visual (Ainda não gerada)'}
              </span>

              {generatedPages?.detectedLanguageName && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-medium">
                  <Globe className="w-3 h-3 text-blue-400" />
                  Idioma: {generatedPages.detectedLanguageName}
                </span>
              )}

              {generatedPages?.extractedImagesCount !== undefined && generatedPages.extractedImagesCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-medium">
                  <ImageIcon className="w-3 h-3 text-emerald-400" />
                  {generatedPages.extractedImagesCount} imagens públicas extraídas
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`font-semibold px-2.5 py-0.5 rounded border ${
                  currentBenchmark?.measured
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-950 text-amber-300 border-slate-700'
                }`}
              >
                {currentBenchmark?.measured
                  ? `Medição real (${currentBenchmark.device}): ${currentBenchmark.performanceScore}/100 • LCP ${currentBenchmark.loadTime}`
                  : 'Desempenho da prévia: Ainda não medido'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* QR Modal */}
      {showQRCodeModal && selectedLead && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative">
            <button
              onClick={() => setShowQRCodeModal(false)}
              className="absolute -top-3 -right-3 z-10 p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-full border border-slate-700 shadow-xl cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <QRCodeDisplay
              url={selectedLead.publishedDemoUrl || localPreviewUrl}
              title={selectedLead.publishedDemoUrl ? `URL Publicada: ${selectedLead.title}` : `Prévia Local: ${selectedLead.title}`}
              subtitle={
                selectedLead.publishedDemoUrl
                  ? 'Aponte a câmera para abrir a URL publicada salva.'
                  : 'Prévia local neste navegador (publique o HTML externamente para compartilhar com o cliente).'
              }
              size={200}
            />
          </div>
        </div>
      )}

      {/* No lead selected */}
      {!selectedLead && (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center max-w-xl mx-auto space-y-3">
          <Crown className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">Selecione um prospect para gerar a prévia</h3>
          <p className="text-xs text-slate-400">
            Vá até a aba <strong>1. Busca &amp; Qualificação</strong> e selecione um prospect.
          </p>
        </div>
      )}

      {/* Cost & Production Disclosure BEFORE Generation */}
      {selectedLead && !generatedPages && !isGenerating && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-2xl mx-auto space-y-4 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Info className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">
                Transparência de Geração para {selectedLead.title}
              </h3>
              <p className="text-xs text-slate-400">
                Antes de gerar, confira o que será produzido, quantas chamadas externas serão feitas e a estimativa de custo.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-slate-950 p-4 rounded-xl border border-slate-800">
            <div>
              <span className="text-[10px] uppercase text-slate-400 block">O que será produzido</span>
              <strong className="text-white">1 Conceito Visual Editável (HTML estático — Modelo 1)</strong>
            </div>
            <div>
              <span className="text-[10px] uppercase text-slate-400 block">Chamadas previstas</span>
              <strong className="text-slate-200">
                0 chamadas pagas ao Gemini • {selectedLead.website ? 'Até 1 leitura HTTP pública do site' : '0 leituras externas'}
              </strong>
            </div>
            <div>
              <span className="text-[10px] uppercase text-slate-400 block">Estimativa de custo</span>
              <strong className="text-emerald-400">$0.00 USD (motor determinístico local)</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onGenerateLandingPages(selectedLead, ['model1'])}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm shadow-lg transition cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Gerar 1 Prévia Inicial (Modelo 1)</span>
            </button>

            <button
              type="button"
              onClick={() => onGenerateLandingPages(selectedLead, ['model1', 'model2', 'model3'])}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs border border-slate-700 transition cursor-pointer"
            >
              <span>Gerar todos os 3 Modelos agora</span>
            </button>
          </div>
        </div>
      )}

      {/* Loading state */}
      {isGenerating && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-16 text-center max-w-xl mx-auto space-y-4">
          <RefreshCw className="w-10 h-10 text-amber-400 animate-spin mx-auto" />
          <h3 className="text-base font-bold text-white">Gerando conceito visual editável...</h3>
          <p className="text-xs text-slate-400">
            Montando HTML sem métricas ou garantias inventadas para <strong>{selectedLead?.title}</strong>.
          </p>
        </div>
      )}

      {/* View Mode 2: Before vs After */}
      {selectedLead && generatedPages && !isGenerating && currentModel && viewMode === 'before_after' && (
        <BeforeAfterComparison lead={selectedLead} model={currentModel} modelKey={activeModelKey} />
      )}

      {/* View Mode 1: Interactive Preview */}
      {selectedLead && generatedPages && !isGenerating && viewMode === 'preview' && (
        <div className="space-y-4">
          {/* Cost Disclosure & Expand to 3 Models Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5">
              <div className="font-bold text-slate-200">
                {generatedPages.costDisclosure?.producedDescription || 'Prévia gerada localmente'}
              </div>
              <div className="text-slate-400">
                Custo: <strong className="text-emerald-400">{generatedPages.costDisclosure?.costEstimateLabel || '$0.00 USD (motor determinístico)'}</strong>
              </div>
            </div>
            {!hasModel2And3 && (
              <button
                type="button"
                onClick={() => onGenerateLandingPages(selectedLead, ['model1', 'model2', 'model3'])}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow transition cursor-pointer"
              >
                + Gerar Modelos 2 e 3 ($0.00 USD)
              </button>
            )}
          </div>

          {/* Publish URL & Measure PageSpeed Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-white flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-sky-400" />
                  <span>Publicar URL Real &amp; Medir Desempenho no PageSpeed</span>
                </h4>
                <p className="text-[11px] text-slate-400">
                  Exporte o HTML, publique em domínio/hospedagem real e informe a URL publicada para medir no Google PageSpeed Insights.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="url"
                  value={publishedUrlInput}
                  onChange={(e) => setPublishedUrlInput(e.target.value)}
                  placeholder="https://demo.seudominio.com/cliente"
                  className="w-64 sm:w-80 bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs font-mono outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => onSavePublishedDemoUrl?.(selectedLead.id, publishedUrlInput)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 cursor-pointer"
                >
                  Salvar URL Publicada
                </button>
                <select
                  value={measureStrategy}
                  onChange={(e) => setMeasureStrategy(e.target.value as 'mobile' | 'desktop')}
                  className="bg-slate-950 border border-slate-700 text-white rounded-xl px-2.5 py-2 text-xs"
                >
                  <option value="mobile">Mobile</option>
                  <option value="desktop">Desktop</option>
                </select>
                <button
                  type="button"
                  disabled={isMeasuringDemo || !publishedUrlInput.trim()}
                  onClick={() =>
                    onMeasurePublishedDemo?.(selectedLead, activeModelKey, publishedUrlInput.trim(), measureStrategy)
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>{isMeasuringDemo ? 'Medindo...' : 'Medir URL Publicada'}</span>
                </button>
              </div>
            </div>

            {currentBenchmark?.measured ? (
              <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block">URL Testada</span>
                  <strong className="text-indigo-300 font-mono break-all">{currentBenchmark.testedUrl}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Data/Hora</span>
                  <strong className="text-white">
                    {currentBenchmark.measuredAt ? new Date(currentBenchmark.measuredAt).toLocaleString('pt-BR') : 'N/A'}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Dispositivo</span>
                  <strong className="text-white uppercase">{currentBenchmark.device || 'mobile'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Origem</span>
                  <strong className="text-slate-200">{currentBenchmark.measurementSource || 'PageSpeed API'}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Métricas Retornadas</span>
                  <strong className="text-emerald-300">
                    {currentBenchmark.performanceScore}/100 • LCP {currentBenchmark.loadTime}
                  </strong>
                </div>
              </div>
            ) : (
              <div className="text-[11px] text-amber-300">
                Desempenho desta prévia: <strong>Ainda não medido</strong> (publique uma URL real e execute o teste PageSpeed acima).
              </div>
            )}
          </div>

          {/* Model Tabs + Controls */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
              <button
                onClick={() => setActiveModelKey('model1')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  activeModelKey === 'model1'
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>1. Authority Preview</span>
              </button>

              <button
                onClick={() => setActiveModelKey('model2')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  activeModelKey === 'model2'
                    ? 'bg-emerald-500 text-white shadow-md'
                    : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>2. Direct Conversion {!generatedPages.models?.model2 ? '(Não gerado)' : ''}</span>
              </button>

              <button
                onClick={() => setActiveModelKey('model3')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  activeModelKey === 'model3'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Leaf className="w-3.5 h-3.5" />
                <span>3. Minimalist Clean {!generatedPages.models?.model3 ? '(Não gerado)' : ''}</span>
              </button>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="flex items-center bg-slate-950 rounded-xl p-1 border border-slate-800">
                <button
                  onClick={() => setViewport('desktop')}
                  className={`p-1.5 px-2.5 rounded-lg text-xs flex items-center gap-1 font-semibold transition cursor-pointer ${
                    viewport === 'desktop' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">Desktop</span>
                </button>
                <button
                  onClick={() => setViewport('tablet')}
                  className={`p-1.5 px-2.5 rounded-lg text-xs flex items-center gap-1 font-semibold transition cursor-pointer ${
                    viewport === 'tablet' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Tablet className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">Tablet</span>
                </button>
                <button
                  onClick={() => setViewport('mobile')}
                  className={`p-1.5 px-2.5 rounded-lg text-xs flex items-center gap-1 font-semibold transition cursor-pointer ${
                    viewport === 'mobile' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">Mobile</span>
                </button>
              </div>

              <button
                onClick={() => setShowQRCodeModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold border border-slate-700 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">QR Code</span>
              </button>

              <button
                onClick={() => setShowChatModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 text-xs font-semibold border border-slate-700 cursor-pointer"
              >
                <Bot className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Chat TechFlow</span>
              </button>

              {currentModel && (
                <>
                  <button
                    onClick={handleOpenAuditReport}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold border border-slate-700 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Laudo HTML</span>
                  </button>

                  <button
                    onClick={handleCopyHTMLCode}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCode ? 'Copiado!' : 'Copiar HTML'}</span>
                  </button>

                  <button
                    onClick={handleDownloadFullZip}
                    disabled={downloadingZip}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold shadow-md cursor-pointer"
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>{downloadingZip ? 'Gerando .ZIP...' : 'Baixar .ZIP'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {!currentModel ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-3">
              <h4 className="text-sm font-bold text-white">Este modelo ainda não foi gerado</h4>
              <p className="text-xs text-slate-400">
                Para economizar chamadas, apenas o Modelo 1 foi gerado inicialmente.
              </p>
              <button
                type="button"
                onClick={() => onGenerateLandingPages(selectedLead, ['model1', 'model2', 'model3'])}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs cursor-pointer"
              >
                Gerar Modelos 2 e 3 agora ($0.00 USD)
              </button>
            </div>
          ) : (
            <>
              {/* Model Strip */}
              <div className="px-4 py-3 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-slate-400">
                <div>
                  <strong className="text-white">{currentModel.name}:</strong> {currentModel.styleTagline}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-950 text-amber-300 font-semibold border border-slate-700">
                    Desempenho: {currentBenchmark?.measured ? `${currentBenchmark.performanceScore}/100 (${currentBenchmark.loadTime})` : 'Ainda não medido'}
                  </span>
                </div>
              </div>

              {/* Device Frame */}
              <div className="bg-slate-950 border border-slate-800 rounded-3xl p-3 sm:p-6 overflow-hidden shadow-2xl flex justify-center items-center min-h-[600px]">
                {viewport === 'mobile' && (
                  <div className="relative w-full max-w-[395px] bg-[#1a1a1e] p-3 rounded-[54px] shadow-2xl border-[3px] border-[#38383e]">
                    <div className="relative w-full bg-slate-950 rounded-[44px] overflow-hidden border border-black/80 max-h-[780px] overflow-y-auto">
                      <LivePageRenderer model={currentModel} lead={selectedLead} customChatSnippet={techFlowSnippet} />
                    </div>
                  </div>
                )}

                {viewport === 'tablet' && (
                  <div className="relative w-full max-w-[768px] bg-[#1e1e22] p-4 rounded-[36px] shadow-2xl border-2 border-[#33333a]">
                    <div className="w-full bg-slate-950 rounded-[24px] overflow-hidden border border-black max-h-[780px] overflow-y-auto">
                      <LivePageRenderer model={currentModel} lead={selectedLead} customChatSnippet={techFlowSnippet} />
                    </div>
                  </div>
                )}

                {viewport === 'desktop' && (
                  <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
                    <div className="bg-slate-950 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                        <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                      </div>
                      <div className="bg-slate-900 border border-slate-800 rounded-lg px-4 py-1 text-[11px] text-slate-400 font-mono flex items-center gap-2 max-w-md w-full justify-center">
                        <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                        <span className="truncate">
                          {selectedLead.publishedDemoUrl || selectedLead.website || 'Conceito Visual Local (não publicado)'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {currentBenchmark?.measured ? `${currentBenchmark.performanceScore}/100` : 'Não medido'}
                      </div>
                    </div>

                    <div className="max-h-[800px] overflow-y-auto">
                      <LivePageRenderer model={currentModel} lead={selectedLead} customChatSnippet={techFlowSnippet} />
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  onClick={handleOpenInNewTab}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-sky-400" />
                  <span>Visualizar HTML Local em Nova Aba</span>
                </button>

                <button
                  onClick={() => onOpenProposalModal(selectedLead)}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs shadow-lg cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Preparar Rascunho de Contato</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <TechFlowChatModal
        isOpen={showChatModal}
        onClose={() => setShowChatModal(false)}
        snippet={techFlowSnippet}
        onSaveSnippet={handleSaveTechFlowSnippet}
        leadName={selectedLead?.title}
        leadCity={selectedLead?.city}
      />
    </div>
  );
};
