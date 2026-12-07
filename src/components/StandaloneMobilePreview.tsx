import React, { useState, useEffect } from 'react';
import { Lead, LandingPageModel } from '../types';
import { getAuthHeaders } from '../firebase';
import { LivePageRenderer } from './LivePageRenderer';
import { Sparkles, Crown, Zap, Leaf, Check, Share2, ArrowLeft } from 'lucide-react';

interface StandaloneMobilePreviewProps {
  initialLeadTitle?: string;
  initialModelKey?: 'model1' | 'model2' | 'model3';
  onExit?: () => void;
}

const STORAGE_KEY = 'techflow_workspace_v2';
const LEGACY_STORAGE_KEY = 'maps_leads_uau_data_v1';

export const StandaloneMobilePreview: React.FC<StandaloneMobilePreviewProps> = ({
  initialLeadTitle,
  initialModelKey = 'model1',
  onExit,
}) => {
  const [activeModelKey, setActiveModelKey] = useState<'model1' | 'model2' | 'model3'>(initialModelKey);
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    async function loadLeadData() {
      setLoading(true);
      try {
        let parsedLeads: Lead[] = [];
        const savedV2 = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
        if (savedV2) {
          const parsedObj = JSON.parse(savedV2);
          if (Array.isArray(parsedObj?.leads)) {
            parsedLeads = parsedObj.leads;
          }
        }
        if (parsedLeads.length === 0) {
          const legacy = sessionStorage.getItem(LEGACY_STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
          if (legacy) {
            const parsedLegacy = JSON.parse(legacy);
            if (Array.isArray(parsedLegacy)) parsedLeads = parsedLegacy;
          }
        }

        if (parsedLeads.length > 0) {
          const found = initialLeadTitle
            ? parsedLeads.find((l) => l.title.toLowerCase().trim() === initialLeadTitle.toLowerCase().trim())
            : parsedLeads[0];

          if (found && found.generatedLandingPages?.models) {
            setLead(found);
            setLoading(false);
            return;
          } else if (found) {
            await generateForLead(found);
            return;
          }
        }
        setLoading(false);
      } catch (e) {
        console.error('Preview load error:', e);
        setLoading(false);
      }
    }

    async function generateForLead(targetLead: Lead) {
      try {
        const authHeaders = await getAuthHeaders();
        const res = await fetch('/api/landing-pages/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
          },
          body: JSON.stringify({ lead: targetLead, requestedModels: [initialModelKey] }),
        });
        if (res.ok) {
          const data = await res.json();
          setLead({
            ...targetLead,
            generatedLandingPages: data,
          });
        }
      } catch (err) {
        console.error('Generate error in preview:', err);
      } finally {
        setLoading(false);
      }
    }

    loadLeadData();
  }, [initialLeadTitle, initialModelKey]);

  const availableModels = lead?.generatedLandingPages?.models || {};
  const currentModel: LandingPageModel | undefined =
    availableModels[activeModelKey] || availableModels.model1 || availableModels.model2 || availableModels.model3;
  const rawLang = (currentModel?.language || 'en').toLowerCase().trim();
  const isPT = rawLang.startsWith('pt');
  const isES = rawLang.startsWith('es');

  const modelLabels = {
    model1: isPT ? '1. Editorial' : isES ? '1. Editorial' : '1. Editorial',
    model2: isPT ? '2. Modular' : isES ? '2. Modular' : '2. Modular',
    model3: isPT ? '3. Minimalista' : isES ? '3. Minimalista' : '3. Minimalist',
  };

  const handleShare = () => {
    const shareTitle = `${lead?.title} - ${isPT ? 'Conceito Visual' : 'Visual Concept'}`;
    const shareText = isPT
      ? `Conceito visual de página preparado para ${lead?.title}`
      : `Visual website concept prepared for ${lead?.title}`;

    if (navigator.share) {
      navigator
        .share({
          title: shareTitle,
          text: shareText,
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mb-4 animate-pulse">
          <Sparkles className="w-8 h-8 text-amber-400 animate-spin" />
        </div>
        <h2 className="text-lg font-black text-white tracking-tight">
          {isPT ? 'Carregando Prévia Visual...' : 'Loading Visual Preview...'}
        </h2>
        <p className="text-xs text-slate-400 mt-1 max-w-xs">
          {isPT
            ? 'Conceito visual local — o desempenho PageSpeed só pode ser medido após publicação em URL pública.'
            : 'Local visual concept — PageSpeed performance is only measured after publishing to a public URL.'}
        </p>
      </div>
    );
  }

  if (!lead || !currentModel) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl max-w-xs space-y-3">
          <p className="text-sm font-bold text-white">
            {isPT ? 'Não foi possível carregar a prévia local' : 'Unable to load local preview'}
          </p>
          <p className="text-xs text-slate-400">
            {isPT ? 'Abra o painel principal e gere a prévia para este prospect.' : 'Open the dashboard and generate the preview for this prospect.'}
          </p>
          {onExit && (
            <button onClick={onExit} className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-bold text-xs">
              {isPT ? 'Abrir Painel Completo' : 'Open Full Dashboard'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <div className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 px-3 py-2 flex items-center justify-between gap-2 shadow-lg">
        {onExit && (
          <button
            onClick={onExit}
            className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1 border border-slate-800"
            title={isPT ? 'Voltar ao Painel' : 'Back to Dashboard'}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          {availableModels.model1 && (
            <button
              onClick={() => setActiveModelKey('model1')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shrink-0 ${
                activeModelKey === 'model1' ? 'bg-amber-500 text-slate-950 shadow' : 'bg-slate-900 text-slate-400'
              }`}
            >
              <Crown className="w-3 h-3" />
              <span>{modelLabels.model1}</span>
            </button>
          )}

          {availableModels.model2 && (
            <button
              onClick={() => setActiveModelKey('model2')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shrink-0 ${
                activeModelKey === 'model2' ? 'bg-emerald-500 text-white shadow' : 'bg-slate-900 text-slate-400'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>{modelLabels.model2}</span>
            </button>
          )}

          {availableModels.model3 && (
            <button
              onClick={() => setActiveModelKey('model3')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shrink-0 ${
                activeModelKey === 'model3' ? 'bg-indigo-600 text-white shadow' : 'bg-slate-900 text-slate-400'
              }`}
            >
              <Leaf className="w-3 h-3" />
              <span>{modelLabels.model3}</span>
            </button>
          )}
        </div>

        <button
          onClick={handleShare}
          className="p-1.5 bg-slate-900 hover:bg-slate-800 text-amber-300 rounded-lg text-xs border border-slate-800 shrink-0"
          title={isPT ? 'Compartilhar Link' : 'Share Link'}
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
        </button>
      </div>

      <main className="flex-1 w-full max-w-lg mx-auto bg-slate-950">
        <LivePageRenderer model={currentModel} lead={lead} />
      </main>
    </div>
  );
};
