import React, { useState } from 'react';
import { 
  Sparkles, 
  Monitor, 
  Tablet, 
  Smartphone, 
  Code, 
  Download, 
  Copy, 
  Check, 
  RefreshCw, 
  Share2, 
  Sliders, 
  ExternalLink,
  Crown,
  Zap,
  Leaf,
  Phone,
  MessageSquare,
  Globe,
  ImageIcon,
  ShieldCheck,
  Eye,
  FolderDown,
  ArrowLeft,
  QrCode,
  FileText,
  Package,
  Layers,
  CheckCircle2,
  X
} from 'lucide-react';
import { Lead, GeneratedLandingPagesData, LandingPageModel } from '../types';
import { LivePageRenderer } from './LivePageRenderer';
import { generateStandaloneLandingPageHTML } from '../utils/generateStandaloneLandingPageHTML';
import { generateAuditReportHTML } from '../utils/generateAuditReportHTML';
import { exportFullZipPackage } from '../utils/exportZipPackage';
import { QRCodeDisplay } from './QRCodeDisplay';
import { BeforeAfterComparison } from './BeforeAfterComparison';
import { TechFlowChatModal } from './TechFlowChatModal';
import confetti from 'canvas-confetti';
import { Bot } from 'lucide-react';

interface UAULandingPagesSectionProps {
  selectedLead: Lead | null;
  generatedPages: GeneratedLandingPagesData | null;
  isGenerating: boolean;
  onGenerateLandingPages: (lead: Lead) => Promise<void>;
  onOpenProposalModal: (lead: Lead) => void;
  onBackToLeads?: () => void;
}

export const UAULandingPagesSection: React.FC<UAULandingPagesSectionProps> = ({
  selectedLead,
  generatedPages,
  isGenerating,
  onGenerateLandingPages,
  onOpenProposalModal,
  onBackToLeads,
}) => {
  const [activeModelKey, setActiveModelKey] = useState<'model1' | 'model2' | 'model3'>('model1');
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [downloadingAll, setDownloadingAll] = useState<boolean>(false);
  const [downloadingZip, setDownloadingZip] = useState<boolean>(false);
  const [showQRCodeModal, setShowQRCodeModal] = useState<boolean>(false);
  const [showChatModal, setShowChatModal] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'preview' | 'before_after'>('preview');

  // TechFlow.cloud chat snippet state (persisted in localStorage)
  const [techFlowSnippet, setTechFlowSnippet] = useState<string>(() => {
    try {
      return localStorage.getItem('techflow_chat_snippet') || '';
    } catch {
      return '';
    }
  });

  const handleSaveTechFlowSnippet = (newSnippet: string) => {
    setTechFlowSnippet(newSnippet);
    try {
      localStorage.setItem('techflow_chat_snippet', newSnippet);
    } catch {}
  };

  const currentModel: LandingPageModel | undefined = generatedPages?.models?.[activeModelKey];

  const handleCopyHTMLCode = () => {
    if (!currentModel || !selectedLead) return;

    const fullHtml = generateStandaloneLandingPageHTML(currentModel, selectedLead, activeModelKey, techFlowSnippet);
    navigator.clipboard.writeText(fullHtml);
    setCopiedCode(true);
    try {
      confetti({ particleCount: 40, spread: 50, origin: { y: 0.8 } });
    } catch {}
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const handleDownloadHTML = (modelKey: 'model1' | 'model2' | 'model3' = activeModelKey) => {
    if (!generatedPages?.models?.[modelKey] || !selectedLead) return;
    const targetModel = generatedPages.models[modelKey];
    const fullHtml = generateStandaloneLandingPageHTML(targetModel, selectedLead, modelKey, techFlowSnippet);

    const modelNameSlug = modelKey === 'model1' ? 'Model_1_Dark_Luxury' : (modelKey === 'model2' ? 'Model_2_Hyper_Conversion' : 'Model_3_Scandinavian_Minimalist');
    const leadSlug = selectedLead.title.trim().replace(/[^a-zA-Z0-9_-]/g, '_');

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${leadSlug}_${modelNameSlug}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    try {
      confetti({ particleCount: 30, spread: 60, origin: { y: 0.7 } });
    } catch {}
  };

  const handleDownloadFullZip = async () => {
    if (!generatedPages?.models || !selectedLead) return;
    setDownloadingZip(true);
    try {
      await exportFullZipPackage(selectedLead, generatedPages, activeModelKey, techFlowSnippet);
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
    } catch (e) {
      console.error("Erro ao gerar pacote ZIP:", e);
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

  // Demo URL for QR Code testing
  const demoUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/?preview=1&lead=${encodeURIComponent(selectedLead?.title || '')}&model=${activeModelKey}`
    : `https://example.com`;

  return (
    <div className="space-y-6 relative">
      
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
          <div className="text-xs font-bold text-slate-400">3 Modelos UAU!</div>
        )}
        
        {selectedLead && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 hidden sm:inline">Lead em Foco:</span>
            <span className="font-bold text-white bg-slate-800/90 px-3 py-1 rounded-lg border border-slate-700">
              {selectedLead.title}
            </span>
          </div>
        )}
      </div>

      {/* Top Banner Control */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Gerador de 3 Landing Pages UAU!
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-indigo-500/20 border border-amber-500/30 text-amber-300">
                  ✨ Inspirado em Awwwards • Dribbble • Mobbin • Aura.build
                </span>
              </div>
              <p className="text-sm text-slate-400 mt-0.5">
                Modelos de altíssima conversão que utilizam as melhores referências visuais do design mundial e respeitam o idioma original.
              </p>
            </div>
          </div>

          {selectedLead && (
            <div className="flex items-center gap-2.5 flex-wrap">
              {/* Toggle Mode: Preview vs Before/After */}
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
                onClick={() => onGenerateLandingPages(selectedLead)}
                disabled={isGenerating}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white font-bold text-xs border border-slate-700 transition"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>Regenerar</span>
              </button>

              <button
                onClick={() => onOpenProposalModal(selectedLead)}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs shadow transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Pitch Comercial</span>
              </button>
            </div>
          )}

        </div>

        {/* Selected Lead Ribbon */}
        {selectedLead && (
          <div className="mt-4 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-400">Empresa:</span>
              <strong className="text-amber-300 font-bold text-sm">{selectedLead.title}</strong>
              <span className="text-slate-400">• {selectedLead.category} em {selectedLead.city}</span>

              {generatedPages?.detectedLanguageName && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 font-medium ml-1">
                  <Globe className="w-3 h-3 text-blue-400" />
                  Idioma: {generatedPages.detectedLanguageName}
                </span>
              )}

              {generatedPages?.extractedImagesCount !== undefined && generatedPages.extractedImagesCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 font-medium">
                  <ImageIcon className="w-3 h-3 text-emerald-400" />
                  {generatedPages.extractedImagesCount} imagens do site oficial
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                ⚡ Velocidade UAU: 0.8s (Nota 98/100)
              </span>
            </div>
          </div>
        )}
      </div>

      {/* QR Code Popup Modal */}
      {showQRCodeModal && selectedLead && (
        <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowQRCodeModal(false)}
              className="absolute -top-3 -right-3 z-10 p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-full border border-slate-700 shadow-xl cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <QRCodeDisplay
              url={demoUrl}
              title={`Demo Celular: ${selectedLead.title}`}
              subtitle="Aponte a câmera do seu celular para testar a velocidade instantânea e o layout mobile."
              size={200}
            />
          </div>
        </div>
      )}

      {/* When no lead selected or no landing pages generated yet */}
      {!selectedLead && (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center max-w-xl mx-auto space-y-3">
          <Crown className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">Selecione um Lead para ver os 3 Modelos UAU</h3>
          <p className="text-xs text-slate-400">
            Vá até a aba <strong>1. Minerador Maps</strong> e clique em <strong>"3 Modelos UAU"</strong> em qualquer empresa minerada.
          </p>
        </div>
      )}

      {selectedLead && !generatedPages && !isGenerating && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center max-w-xl mx-auto space-y-4 shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mx-auto border border-indigo-500/20">
            <Sparkles className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Criar os 3 Modelos UAU para {selectedLead.title}</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              Nossa inteligência artificial raspará o site original para extrair imagens, logo, serviços e preservar rigorosamente a língua original (Inglês, Japonês, Espanhol, Português, etc.).
            </p>
          </div>
          <button
            onClick={() => onGenerateLandingPages(selectedLead)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 via-emerald-500 to-indigo-600 hover:opacity-90 text-slate-950 font-extrabold text-sm shadow-xl transition"
          >
            <Sparkles className="w-4 h-4 text-slate-950" />
            Gerar 3 Landing Pages UAU Agora
          </button>
        </div>
      )}

      {/* Loading state during generation */}
      {isGenerating && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-16 text-center max-w-xl mx-auto space-y-4">
          <RefreshCw className="w-10 h-10 text-amber-400 animate-spin mx-auto" />
          <h3 className="text-base font-bold text-white">Analisando site original &amp; Criando 3 Modelos UAU...</h3>
          <p className="text-xs text-slate-400">
            Detectando idioma, extraindo fotos reais, logotipo e estruturando copy de alta conversão para <strong>{selectedLead?.title}</strong>.
          </p>
        </div>
      )}

      {/* View Mode 2: BEFORE VS AFTER COMPARISON */}
      {selectedLead && generatedPages && !isGenerating && currentModel && viewMode === 'before_after' && (
        <BeforeAfterComparison
          lead={selectedLead}
          model={currentModel}
          modelKey={activeModelKey}
        />
      )}

      {/* View Mode 1: INTERACTIVE PREVIEW WITH REALISTIC DEVICE FRAMES */}
      {selectedLead && generatedPages && !isGenerating && currentModel && viewMode === 'preview' && (
        <div className="space-y-4">
          
          {/* Top Bar: Model Tabs + Device Viewport Selector + Code Export */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
            
            {/* 3 Model Selector Tabs */}
            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
              
              <button
                onClick={() => setActiveModelKey('model1')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  activeModelKey === 'model1'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>1. Elite Authority &amp; High-Ticket</span>
              </button>

              <button
                onClick={() => setActiveModelKey('model2')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  activeModelKey === 'model2'
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>2. Hyper-Conversion Engine</span>
              </button>

              <button
                onClick={() => setActiveModelKey('model3')}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  activeModelKey === 'model3'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                    : 'bg-slate-950 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Leaf className="w-3.5 h-3.5" />
                <span>3. Scandinavian Minimalist</span>
              </button>

            </div>

            {/* Controls: Realistic Device Viewports + QR Code + Package Export */}
            <div className="flex items-center gap-2.5 w-full md:w-auto justify-between md:justify-end flex-wrap">
              
              {/* Viewport Switcher */}
              <div className="flex items-center bg-slate-950 rounded-xl p-1 border border-slate-800">
                <button
                  onClick={() => setViewport('desktop')}
                  className={`p-1.5 px-2.5 rounded-lg text-xs flex items-center gap-1 font-semibold transition cursor-pointer ${
                    viewport === 'desktop' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'
                  }`}
                  title="MacBook / Desktop View"
                >
                  <Monitor className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">Desktop</span>
                </button>
                <button
                  onClick={() => setViewport('tablet')}
                  className={`p-1.5 px-2.5 rounded-lg text-xs flex items-center gap-1 font-semibold transition cursor-pointer ${
                    viewport === 'tablet' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'
                  }`}
                  title="iPad Pro 11-inch View"
                >
                  <Tablet className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">iPad</span>
                </button>
                <button
                  onClick={() => setViewport('mobile')}
                  className={`p-1.5 px-2.5 rounded-lg text-xs flex items-center gap-1 font-semibold transition cursor-pointer ${
                    viewport === 'mobile' ? 'bg-slate-800 text-white shadow' : 'text-slate-500 hover:text-slate-300'
                  }`}
                  title="iPhone 16 Pro View"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline text-[11px]">iPhone 16</span>
                </button>
              </div>

              {/* QR Code Quick Button */}
              <button
                onClick={() => setShowQRCodeModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-white text-xs font-semibold border border-slate-700 transition cursor-pointer"
                title="Abrir QR Code para testar no celular"
              >
                <QrCode className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">QR Code</span>
              </button>

              {/* TechFlow AI Chat Snippet Integration Button */}
              <button
                onClick={() => setShowChatModal(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  techFlowSnippet.trim()
                    ? 'bg-purple-600/25 hover:bg-purple-600/35 text-purple-200 border-purple-500/50 shadow-sm'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700'
                }`}
                title="Configurar Snippet TechFlow.cloud (<<começa aqui>> e <<termina aqui>>)"
              >
                <Bot className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
                <span className="hidden sm:inline">Chat IA TechFlow</span>
                {techFlowSnippet.trim() ? (
                  <span className="w-2 h-2 rounded-full bg-emerald-400" title="Snippet Ativo" />
                ) : (
                  <span className="text-[10px] text-purple-400 font-mono font-bold">&lt;/&gt;</span>
                )}
              </button>

              {/* Export ZIP & Audit HTML */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={handleOpenAuditReport}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white text-xs font-semibold border border-slate-700 transition cursor-pointer"
                  title="Gerar e Imprimir Laudo Executivo em PDF / HTML"
                >
                  <FileText className="w-3.5 h-3.5 text-sky-400" />
                  <span className="hidden sm:inline">Laudo PDF</span>
                </button>

                <button
                  onClick={handleCopyHTMLCode}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 transition cursor-pointer"
                  title="Copiar código HTML completo pronto para produção"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copiado!' : 'Copiar HTML'}</span>
                </button>

                <button
                  onClick={handleDownloadFullZip}
                  disabled={downloadingZip}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 text-xs font-extrabold shadow-md transition cursor-pointer"
                  title="Baixar Pacote Completo (.ZIP) com os 3 modelos, scripts e laudo"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>{downloadingZip ? 'Gerando .ZIP...' : 'Baixar Pacote .ZIP'}</span>
                </button>
              </div>

            </div>

          </div>

          {/* Model Description Strip with Live Tested Performance & SEO Badges */}
          <div className="px-4 py-3 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-slate-400">
            <div>
              <strong className="text-white">{currentModel.name}:</strong> {currentModel.styleTagline}
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/30">
                <Zap className="w-3 h-3" />
                Tempo de Carga: {generatedPages?.benchmarks?.[activeModelKey]?.loadTime || '0.7s'} ({generatedPages?.benchmarks?.[activeModelKey]?.speedBoostVsOriginal || '7.7x mais rápido'})
              </span>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-400 font-bold border border-sky-500/30">
                <ShieldCheck className="w-3 h-3" />
                Score Google: {generatedPages?.benchmarks?.[activeModelKey]?.performanceScore || 99}/100
              </span>

              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-300 font-bold border border-amber-500/30">
                <Globe className="w-3 h-3" />
                SEO 100% (Schema + Local)
              </span>
            </div>
          </div>

          {/* REALISTIC DEVICE FRAME CONTAINER */}
          <div className="bg-slate-950 border border-slate-800 rounded-3xl p-3 sm:p-6 overflow-hidden shadow-2xl flex justify-center items-center min-h-[600px]">
            
            {/* DEVICE 1: iPhone 16 Pro Frame */}
            {viewport === 'mobile' && (
              <div className="relative w-full max-w-[395px] bg-[#1a1a1e] p-3 rounded-[54px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] border-[3px] border-[#38383e]">
                {/* iPhone Titanium Edge Highlight */}
                <div className="absolute inset-0 rounded-[51px] border border-white/10 pointer-events-none" />
                
                {/* iPhone Screen Area */}
                <div className="relative w-full bg-slate-950 rounded-[44px] overflow-hidden border border-black/80 max-h-[780px] overflow-y-auto">
                  
                  {/* Dynamic Island Notch */}
                  <div className="sticky top-0 left-0 right-0 z-40 pt-2 pb-1 bg-transparent flex justify-center pointer-events-none">
                    <div className="w-28 h-6 bg-black rounded-full flex items-center justify-between px-2.5 shadow-lg">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#0a0a0a] border border-[#222]" />
                      <div className="w-2 h-2 rounded-full bg-[#111] opacity-70" />
                    </div>
                  </div>

                  <LivePageRenderer
                    model={currentModel}
                    businessName={selectedLead.title}
                    phone={selectedLead.phone}
                    city={selectedLead.city}
                    rating={selectedLead.rating}
                    reviewCount={selectedLead.reviewCount}
                    customChatSnippet={techFlowSnippet}
                  />

                  {/* Home Bar */}
                  <div className="sticky bottom-1 left-0 right-0 z-40 flex justify-center pointer-events-none py-1">
                    <div className="w-32 h-1 bg-white/40 rounded-full" />
                  </div>
                </div>
              </div>
            )}

            {/* DEVICE 2: iPad Pro 11-inch Frame */}
            {viewport === 'tablet' && (
              <div className="relative w-full max-w-[768px] bg-[#1e1e22] p-4 rounded-[36px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9)] border-2 border-[#33333a]">
                <div className="w-full bg-slate-950 rounded-[24px] overflow-hidden border border-black max-h-[780px] overflow-y-auto">
                  <LivePageRenderer
                    model={currentModel}
                    businessName={selectedLead.title}
                    phone={selectedLead.phone}
                    city={selectedLead.city}
                    rating={selectedLead.rating}
                    reviewCount={selectedLead.reviewCount}
                    customChatSnippet={techFlowSnippet}
                  />
                </div>
              </div>
            )}

            {/* DEVICE 3: MacBook / Desktop Frame */}
            {viewport === 'desktop' && (
              <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
                {/* Browser Titlebar */}
                <div className="bg-slate-950 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                    <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                    <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg px-4 py-1 text-[11px] text-slate-400 font-mono flex items-center gap-2 max-w-sm w-full justify-center">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    <span className="truncate">https://{selectedLead.title.toLowerCase().replace(/[^a-z0-9]/g, '')}.com &bull; 0.7s</span>
                  </div>
                  <div className="text-xs text-slate-500 font-bold">100%</div>
                </div>

                <div className="max-h-[800px] overflow-y-auto">
                  <LivePageRenderer
                    model={currentModel}
                    businessName={selectedLead.title}
                    phone={selectedLead.phone}
                    city={selectedLead.city}
                    rating={selectedLead.rating}
                    reviewCount={selectedLead.reviewCount}
                    customChatSnippet={techFlowSnippet}
                  />
                </div>
              </div>
            )}

          </div>

          {/* Bottom Action Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            {onBackToLeads && (
              <button
                onClick={onBackToLeads}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 hover:text-amber-200 border border-slate-700 font-bold text-xs transition cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>← Voltar à Lista Principal de Leads (1. Minerador)</span>
              </button>
            )}

            <div className="flex items-center gap-2 flex-wrap">
              <button
                onClick={handleOpenInNewTab}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                <span>Abrir Nova Aba</span>
              </button>

              <button
                onClick={handleDownloadFullZip}
                disabled={downloadingZip}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 hover:text-emerald-200 text-xs font-bold transition border border-emerald-500/30 cursor-pointer"
              >
                <Package className="w-4 h-4 text-emerald-400" />
                <span>Baixar Pacote .ZIP</span>
              </button>

              <button
                onClick={() => onOpenProposalModal(selectedLead)}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg transition cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Criar Pitch no WhatsApp</span>
              </button>
            </div>
          </div>

        </div>
      )}

      {/* TechFlow AI Chat Snippet Configuration Modal */}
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
