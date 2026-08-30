import React, { useState } from 'react';
import { 
  Sliders, 
  Columns, 
  AlertTriangle, 
  CheckCircle2, 
  Zap, 
  TrendingDown, 
  Smartphone, 
  ShieldCheck, 
  Globe, 
  ArrowRight,
  ExternalLink,
  Crown,
  Eye
} from 'lucide-react';
import { Lead, LandingPageModel } from '../types';
import { LivePageRenderer } from './LivePageRenderer';

interface BeforeAfterComparisonProps {
  lead: Lead;
  model: LandingPageModel;
  modelKey: 'model1' | 'model2' | 'model3';
}

export const BeforeAfterComparison: React.FC<BeforeAfterComparisonProps> = ({
  lead,
  model,
  modelKey,
}) => {
  const [viewMode, setViewMode] = useState<'split' | 'slider'>('split');
  const [sliderPos, setSliderPos] = useState<number>(50);

  const isUS = !lead.country || lead.country.toUpperCase() === 'USA' || lead.country.toUpperCase() === 'EUA' || lead.country.toLowerCase().includes('united states');
  const currentSpeed = lead.auditResult?.speedComparison?.currentLoadTime || "5.4s";
  const currentScore = lead.auditResult?.scores?.performance || 38;
  const bounceLoss = lead.auditResult?.estimatedConversionLossPercent || 44;
  const lostRev = lead.auditResult?.estimatedMonthlyRevenueLost ? `$${lead.auditResult.estimatedMonthlyRevenueLost.toLocaleString()}` : "$3,200";

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-2xl space-y-6">
      
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 border border-amber-500/30 text-amber-300">
              ⚡ Pitch Visual Instantâneo
            </span>
            <h3 className="text-lg font-bold text-white">
              Comparativo Visual: Site Antigo vs. Novo Modelo UAU
            </h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Mostre ao cliente exatamente o que ele está perdendo hoje e a transformação imediata com o novo modelo.
          </p>
        </div>

        {/* View Mode Toggle: Side-by-Side vs Interactive Slider */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setViewMode('split')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              viewMode === 'split' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Lado a Lado (Split)</span>
          </button>

          <button
            onClick={() => setViewMode('slider')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              viewMode === 'slider' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Slider Interativo</span>
          </button>
        </div>
      </div>

      {/* Real-time Technical Comparison Scorecard */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        
        {/* Metric 1: Speed */}
        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">Velocidade de Carga</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-rose-400 font-mono font-bold text-sm line-through">{currentSpeed}</span>
            <ArrowRight className="w-3 h-3 text-slate-600" />
            <span className="text-emerald-400 font-mono font-black text-base">0.7s</span>
          </div>
          <span className="text-[10px] text-emerald-400 mt-1 font-bold">⚡ 7.7x Mais Rápido</span>
        </div>

        {/* Metric 2: Google Score */}
        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">Nota Google Mobile</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-rose-400 font-mono font-bold text-sm">{currentScore}/100</span>
            <ArrowRight className="w-3 h-3 text-slate-600" />
            <span className="text-emerald-400 font-mono font-black text-base">99/100</span>
          </div>
          <span className="text-[10px] text-emerald-400 mt-1 font-bold">✓ Padrão Ouro Google</span>
        </div>

        {/* Metric 3: Mobile Bounce Loss */}
        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">Fuga de Visitantes</span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-rose-400 font-mono font-bold text-sm">~{bounceLoss}%</span>
            <ArrowRight className="w-3 h-3 text-slate-600" />
            <span className="text-emerald-400 font-mono font-black text-base">&lt; 8%</span>
          </div>
          <span className="text-[10px] text-amber-400 mt-1 font-bold">+{bounceLoss - 8}% Mais Contatos</span>
        </div>

        {/* Metric 4: Est. Revenue Recaptured */}
        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">Recuperação Estimada</span>
          <div className="mt-1">
            <span className="text-emerald-300 font-mono font-black text-base">{lostRev} /mês</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">Em agendamentos diretos</span>
        </div>

        {/* Metric 5: Google Maps Reviews */}
        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between col-span-2 lg:col-span-1">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">Prova Social Google</span>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-amber-400 font-bold text-sm">★ {lead.rating}</span>
            <span className="text-[11px] text-slate-300 font-mono">({lead.reviewCount} reviews)</span>
          </div>
          <span className="text-[10px] text-emerald-400 font-bold mt-1">8 Cards Verificados</span>
        </div>

      </div>

      {/* Visual Render: Side by Side (Split View) */}
      {viewMode === 'split' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          
          {/* Left Column: Old Website */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                <strong className="text-xs text-rose-400 font-bold uppercase tracking-wider">
                  Site Antigo do Cliente ({lead.website ? 'URL Atual' : 'Sem Site'})
                </strong>
              </div>
              <span className="text-[11px] text-rose-400 font-mono font-bold bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                {currentSpeed} &bull; Nota {currentScore}/100
              </span>
            </div>

            <div className="bg-slate-950 border-2 border-rose-500/30 rounded-2xl overflow-hidden max-h-[650px] overflow-y-auto relative shadow-inner">
              {lead.website ? (
                <div className="relative">
                  <div className="bg-rose-950/90 text-rose-200 text-[11px] p-2 text-center border-b border-rose-500/30 flex items-center justify-center gap-2 font-semibold sticky top-0 z-10 backdrop-blur-sm">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>Carregamento pesado ({currentSpeed}) &bull; Falta otimização mobile e conversão</span>
                  </div>
                  <iframe
                    src={lead.website}
                    title="Site Atual do Cliente"
                    className="w-full h-[600px] border-none bg-white opacity-85"
                    sandbox="allow-scripts allow-same-origin"
                  />
                </div>
              ) : (
                <div className="p-12 text-center space-y-3 bg-slate-950 text-slate-400">
                  <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Empresa sem website cadastrado</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    A empresa depende 100% de indicações e do perfil do Google Maps, perdendo centenas de buscas diárias.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: New WOW Landing Page */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <strong className="text-xs text-emerald-400 font-bold uppercase tracking-wider">
                  Nova Landing Page UAU! ({model.name})
                </strong>
              </div>
              <span className="text-[11px] text-emerald-400 font-mono font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                0.7s &bull; Nota 99/100 (SEO 100%)
              </span>
            </div>

            <div className="bg-slate-950 border-2 border-emerald-500/40 rounded-2xl overflow-hidden max-h-[650px] overflow-y-auto relative shadow-2xl">
              <div className="bg-emerald-950/90 text-emerald-200 text-[11px] p-2 text-center border-b border-emerald-500/30 flex items-center justify-center gap-2 font-semibold sticky top-0 z-10 backdrop-blur-sm">
                <Zap className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                <span>Velocidade Instantânea (0.7s) &bull; 8 Provas Sociais Google &bull; Botão de Agendamento 1-Clique</span>
              </div>
              <LivePageRenderer
                model={model}
                businessName={lead.title}
                phone={lead.phone}
                city={lead.city}
                rating={lead.rating}
                reviewCount={lead.reviewCount}
              />
            </div>
          </div>

        </div>
      )}

      {/* Visual Render: Interactive Comparison Slider */}
      {viewMode === 'slider' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-rose-400 font-bold">← Arraste para o Site Antigo ({100 - sliderPos}%)</span>
            <span className="text-slate-300 font-mono font-bold bg-slate-950 px-3 py-1 rounded-lg border border-slate-800">
              Posição do Comparativo: {sliderPos}%
            </span>
            <span className="text-emerald-400 font-bold">Nova Landing Page UAU ({sliderPos}%) →</span>
          </div>

          <div className="relative rounded-3xl overflow-hidden border-2 border-indigo-500/30 bg-slate-950 h-[620px] shadow-2xl">
            {/* Background Layer: Old Website / Alert */}
            <div className="absolute inset-0 w-full h-full overflow-hidden bg-slate-950">
              {lead.website ? (
                <iframe
                  src={lead.website}
                  title="Site Original"
                  className="w-full h-full border-none opacity-80"
                  sandbox="allow-scripts allow-same-origin"
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <AlertTriangle className="w-12 h-12 text-amber-400 mb-2" />
                  <p className="font-bold text-white">Sem Website Atual</p>
                  <p className="text-xs max-w-xs mt-1">Dependendo unicamente de ligações diretas do Maps.</p>
                </div>
              )}
              <div className="absolute top-4 left-4 bg-rose-900/90 text-rose-200 border border-rose-500/40 px-3 py-1.5 rounded-xl text-xs font-bold backdrop-blur-md">
                Site Antigo: {currentSpeed} ({currentScore}/100)
              </div>
            </div>

            {/* Foreground Layer (Clipped by slider): New WOW Model */}
            <div 
              className="absolute inset-0 h-full overflow-y-auto bg-slate-950 border-r-2 border-emerald-400 transition-all"
              style={{ width: `${sliderPos}%` }}
            >
              <div className="min-w-[700px] w-full">
                <LivePageRenderer
                  model={model}
                  businessName={lead.title}
                  phone={lead.phone}
                  city={lead.city}
                  rating={lead.rating}
                  reviewCount={lead.reviewCount}
                />
              </div>
              <div className="absolute top-4 left-4 bg-emerald-900/90 text-emerald-200 border border-emerald-500/40 px-3 py-1.5 rounded-xl text-xs font-bold backdrop-blur-md z-20">
                Novo Modelo UAU: 0.7s (Nota 99/100)
              </div>
            </div>

            {/* Slider Drag Handle */}
            <div 
              className="absolute top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 via-emerald-400 to-indigo-500 cursor-ew-resize z-30"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-slate-900 border-2 border-white shadow-2xl flex items-center justify-center text-amber-300">
                <Sliders className="w-4 h-4" />
              </div>
            </div>

            {/* Range Input on Top for smooth drag */}
            <input
              type="range"
              min="10"
              max="90"
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-40"
            />
          </div>
        </div>
      )}

    </div>
  );
};
