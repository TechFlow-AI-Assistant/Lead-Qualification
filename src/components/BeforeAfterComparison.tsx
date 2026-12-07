import React, { useState } from 'react';
import { Sliders, Columns, AlertTriangle, Zap, ArrowRight } from 'lucide-react';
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

  const hasAudit = lead.auditStatus === 'completed' && Boolean(lead.auditResult);
  const currentSpeed = hasAudit ? lead.auditResult?.coreWebVitals?.lcp?.value || 'N/A' : 'Ainda não medido';
  const currentScore = hasAudit ? lead.auditResult?.scores?.performance ?? null : null;
  const seoScore = hasAudit ? lead.auditResult?.scores?.seo ?? null : null;

  const measuredDemo = lead.demoMeasurements?.[modelKey];
  const demoSpeed = measuredDemo ? measuredDemo.coreWebVitals?.lcp?.value || 'N/A' : 'Ainda não medido';
  const demoScore = measuredDemo ? measuredDemo.scores?.performance : null;
  const realReviewsCount = Array.isArray(lead.reviews) ? lead.reviews.length : 0;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 border border-amber-500/30 text-amber-300">
              Comparativo Visual
            </span>
            <h3 className="text-lg font-bold text-white">Site Atual vs. Conceito Visual Gerado</h3>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Apenas medições reais executadas via Google PageSpeed Insights são exibidas abaixo; páginas sem URL publicada medida aparecem como &ldquo;Ainda não medido&rdquo;.
          </p>
        </div>

        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setViewMode('split')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              viewMode === 'split' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>Lado a Lado</span>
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

      {/* Measured Technical Scorecard (zero fabricated metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">LCP Site Atual vs. Prévia</span>
          <div className="flex items-center justify-between gap-2 mt-1">
            <span className={`font-mono font-bold text-xs ${hasAudit ? 'text-amber-300' : 'text-slate-500'}`}>
              {currentSpeed}
            </span>
            <ArrowRight className="w-3 h-3 text-slate-600 shrink-0" />
            <span className={`font-mono font-bold text-xs ${measuredDemo ? 'text-emerald-400' : 'text-slate-400'}`}>
              {demoSpeed}
            </span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            {measuredDemo ? `Medido em ${measuredDemo.strategy}` : 'Prévia ainda não publicada/medida'}
          </span>
        </div>

        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">Nota Performance</span>
          <div className="flex items-center justify-between gap-2 mt-1">
            <span className={`font-mono font-bold text-xs ${currentScore !== null ? 'text-amber-300' : 'text-slate-500'}`}>
              {currentScore !== null ? `${currentScore}/100` : 'Não auditado'}
            </span>
            <ArrowRight className="w-3 h-3 text-slate-600 shrink-0" />
            <span className={`font-mono font-bold text-xs ${demoScore !== null && demoScore !== undefined ? 'text-emerald-400' : 'text-slate-400'}`}>
              {demoScore !== null && demoScore !== undefined ? `${demoScore}/100` : 'Ainda não medido'}
            </span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">Google PageSpeed Insights</span>
        </div>

        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">SEO Técnico (Site Atual)</span>
          <div className="mt-1">
            <span className={`font-mono font-black text-base ${seoScore !== null ? 'text-amber-300' : 'text-slate-500'}`}>
              {seoScore !== null ? `${seoScore}/100` : 'Ainda não medido'}
            </span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">
            {hasAudit ? lead.auditResult?.measurementSource : 'Execute auditoria na aba PageSpeed'}
          </span>
        </div>

        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 flex flex-col justify-between">
          <span className="text-[10px] text-slate-400 font-semibold uppercase">Dados Reais da Fonte</span>
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-amber-400 font-bold text-sm">
              {lead.rating > 0 ? `★ ${lead.rating.toFixed(1)}` : 'Sem nota'}
            </span>
            <span className="text-[11px] text-slate-300 font-mono">({lead.reviewCount || 0} avaliações)</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">{realReviewsCount} trechos públicos capturados</span>
        </div>
      </div>

      {viewMode === 'split' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <strong className="text-xs text-slate-200 font-bold uppercase tracking-wider">
                  Site Atual ({lead.website ? 'URL Informada na Fonte' : 'Website não informado na fonte'})
                </strong>
              </div>
              <span className="text-[11px] text-slate-300 font-mono font-bold bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                {hasAudit ? `${currentSpeed} • Nota ${currentScore}/100` : 'Auditoria pendente'}
              </span>
            </div>

            <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden max-h-[650px] overflow-y-auto relative shadow-inner">
              {lead.website ? (
                <div className="relative">
                  <div className="bg-slate-900 text-slate-300 text-[11px] p-2 text-center border-b border-slate-800 flex items-center justify-center gap-2 font-semibold sticky top-0 z-10">
                    <span>
                      {hasAudit
                        ? `LCP Medido (${lead.auditResult?.strategy}): ${currentSpeed} • Nota ${currentScore}/100`
                        : `URL na fonte: ${lead.website}`}
                    </span>
                  </div>
                  <iframe
                    src={lead.website}
                    title="Site Atual do Prospect"
                    className="w-full h-[600px] border-none bg-white"
                    sandbox="allow-scripts allow-same-origin"
                  />
                </div>
              ) : (
                <div className="p-12 text-center space-y-3 bg-slate-950 text-slate-400">
                  <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Website não informado na fonte</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Confirme manualmente se a empresa possui domínio próprio antes de assumir ausência de website.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
                <strong className="text-xs text-indigo-300 font-bold uppercase tracking-wider">
                  Conceito Visual ({model.name})
                </strong>
              </div>
              <span className="text-[11px] text-slate-300 font-mono font-bold bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                {measuredDemo ? `Medido: ${measuredDemo.scores.performance}/100` : 'Desempenho: Ainda não medido'}
              </span>
            </div>

            <div className="bg-slate-950 border border-indigo-500/40 rounded-2xl overflow-hidden max-h-[650px] overflow-y-auto relative shadow-2xl">
              <div className="bg-indigo-950/90 text-indigo-200 text-[11px] p-2 text-center border-b border-indigo-500/30 flex items-center justify-center gap-2 font-semibold sticky top-0 z-10 backdrop-blur-sm">
                <Zap className="w-3.5 h-3.5 shrink-0 text-indigo-300" />
                <span>HTML Estático Local • Conteúdo Editável • {measuredDemo ? `URL medida: ${measuredDemo.url}` : 'Sem medição PageSpeed ainda'}</span>
              </div>
              <LivePageRenderer model={model} lead={lead} />
            </div>
          </div>
        </div>
      )}

      {viewMode === 'slider' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="text-slate-300 font-bold">← Site Atual ({100 - sliderPos}%)</span>
            <span className="text-slate-300 font-mono font-bold bg-slate-950 px-3 py-1 rounded-lg border border-slate-800">
              Comparativo: {sliderPos}%
            </span>
            <span className="text-indigo-300 font-bold">Conceito Visual ({sliderPos}%) →</span>
          </div>

          <div className="relative rounded-3xl overflow-hidden border-2 border-indigo-500/30 bg-slate-950 h-[620px] shadow-2xl">
            <div className="absolute inset-0 w-full h-full overflow-hidden bg-slate-950">
              {lead.website ? (
                <iframe
                  src={lead.website}
                  title="Site Original"
                  className="w-full h-full border-none opacity-85"
                  sandbox="allow-scripts allow-same-origin"
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <AlertTriangle className="w-12 h-12 text-amber-400 mb-2" />
                  <p className="font-bold text-white">Website não informado na fonte</p>
                </div>
              )}
              <div className="absolute top-4 left-4 bg-slate-900/90 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold backdrop-blur-md">
                Site Atual: {hasAudit ? `${currentSpeed} (${currentScore}/100)` : 'Ainda não medido'}
              </div>
            </div>

            <div
              className="absolute inset-0 h-full overflow-y-auto bg-slate-950 border-r-2 border-indigo-400 transition-all"
              style={{ width: `${sliderPos}%` }}
            >
              <div className="min-w-[700px] w-full">
                <LivePageRenderer model={model} lead={lead} />
              </div>
              <div className="absolute top-4 left-4 bg-indigo-900/90 text-indigo-200 border border-indigo-500/40 px-3 py-1.5 rounded-xl text-xs font-bold backdrop-blur-md z-20">
                Conceito Visual ({measuredDemo ? `${measuredDemo.scores.performance}/100` : 'Ainda não medido'})
              </div>
            </div>

            <div
              className="absolute top-0 bottom-0 w-1 bg-gradient-to-b from-amber-400 via-indigo-400 to-indigo-600 cursor-ew-resize z-30"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-slate-900 border-2 border-white shadow-2xl flex items-center justify-center text-amber-300">
                <Sliders className="w-4 h-4" />
              </div>
            </div>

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
