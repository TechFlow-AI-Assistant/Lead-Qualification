import React, { useState, useEffect } from 'react';
import { Lead, LandingPageModel } from '../types';
import { LivePageRenderer } from './LivePageRenderer';
import { Sparkles, Crown, Zap, Leaf, Smartphone, Check, Share2, ArrowLeft, RefreshCw } from 'lucide-react';

interface StandaloneMobilePreviewProps {
  initialLeadTitle?: string;
  initialModelKey?: 'model1' | 'model2' | 'model3';
  onExit?: () => void;
}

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
        // 1. Try to find lead in localStorage first
        const saved = localStorage.getItem('maps_leads_uau_data_v1');
        if (saved) {
          const parsed: Lead[] = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const found = initialLeadTitle 
              ? parsed.find(l => l.title.toLowerCase().trim() === initialLeadTitle.toLowerCase().trim())
              : parsed[0];
            
            if (found && found.generatedLandingPages?.models) {
              setLead(found);
              setLoading(false);
              return;
            } else if (found) {
              // Generate on the fly for this found lead
              await generateForLead(found);
              return;
            }
          }
        }

        // 2. If not found in localStorage or no models yet, fetch/generate via API
        const targetTitle = initialLeadTitle || "ProCare Heating & Air Conditioning";
        const dummyLead: Lead = {
          id: `preview_${Date.now()}`,
          title: targetTitle,
          category: "HVAC & Home Services",
          address: "123 Main St",
          neighborhood: "Downtown",
          city: "Dallas",
          state: "TX",
          country: "USA",
          phone: "+1 (214) 555-0199",
          website: "https://example-hvac-pros.com",
          hasWebsite: true,
          rating: 4.9,
          reviewCount: 248,
          googleMapsUrl: "https://maps.google.com",
          placeId: `place_${Date.now()}`,
          status: 'open_now',
          searchDate: new Date().toISOString(),
          auditStatus: 'completed',
          proposalStatus: 'analyzed'
        };

        await generateForLead(dummyLead);
      } catch (e) {
        console.error("Preview load error:", e);
        setLoading(false);
      }
    }

    async function generateForLead(targetLead: Lead) {
      try {
        const res = await fetch('/api/landing-pages/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ lead: targetLead })
        });
        if (res.ok) {
          const data = await res.json();
          setLead({
            ...targetLead,
            generatedLandingPages: data
          });
        }
      } catch (err) {
        console.error("Auto-generate error in preview:", err);
      } finally {
        setLoading(false);
      }
    }

    loadLeadData();
  }, [initialLeadTitle]);

  const currentModel: LandingPageModel | undefined = lead?.generatedLandingPages?.models?.[activeModelKey];
  const rawLang = (currentModel?.language || (lead?.country === 'BR' || lead?.country === 'Brasil' || lead?.country === 'Brazil' ? 'pt' : 'en')).toLowerCase().trim();
  const isPT = rawLang.startsWith('pt');
  const isES = rawLang.startsWith('es');
  const isJA = rawLang.startsWith('ja');
  const isEN = !isPT && !isES && !isJA;

  const modelLabels = {
    model1: isJA ? '1. ラグジュアリー' : isPT ? '1. Luxo' : isES ? '1. Lujo' : '1. Luxury',
    model2: isJA ? '2. 高CVR' : isPT ? '2. Conversão' : isES ? '2. Conversión' : '2. Conversion',
    model3: isJA ? '3. ミニマリスト' : isPT ? '3. Minimalista' : isES ? '3. Minimalista' : '3. Minimalist',
  };

  const handleShare = () => {
    const shareTitle = `${lead?.title} - ${isPT ? 'Demo Landing Page UAU' : isES ? 'Demo Landing Page' : 'High-Speed Landing Page Demo'}`;
    const shareText = isPT 
      ? `Veja o modelo de Landing Page ultrarrápido (0.7s) gerado para ${lead?.title}`
      : isES
      ? `Vea el modelo de Landing Page ultrarrápido (0.7s) generado para ${lead?.title}`
      : isJA
      ? `${lead?.title} 様専用の高速LPデモ（表示速度0.7秒）をご覧ください`
      : `Check out the ultra-fast (0.7s) Landing Page model generated for ${lead?.title}`;

    if (navigator.share) {
      navigator.share({
        title: shareTitle,
        text: shareText,
        url: window.location.href,
      }).catch(() => {});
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
          {isPT ? "Carregando Landing Page UAU..." : isES ? "Cargando Landing Page de Alta Velocidad..." : isJA ? "高速LPを読み込み中..." : "Loading High-Speed Landing Page..."}
        </h2>
        <p className="text-xs text-slate-400 mt-1 max-w-xs">
          {isPT ? "Otimizando recursos, fontes e carregando velocidade de 0.7s no seu celular." : isES ? "Optimizando recursos, tipografías y velocidad de carga de 0.7s en su móvil." : isJA ? "フォントやリソースを最適化し、0.7秒の高速表示を準備中..." : "Optimizing assets, fonts, and delivering ultra-fast 0.7s load speed on mobile."}
        </p>
      </div>
    );
  }

  if (!lead || !currentModel) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 text-center">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl max-w-xs space-y-3">
          <p className="text-sm font-bold text-white">
            {isPT ? "Não foi possível carregar a demonstração" : isES ? "No se pudo cargar la demostración" : isJA ? "デモを読み込めませんでした" : "Unable to load live demonstration"}
          </p>
          <p className="text-xs text-slate-400">
            {isPT ? "Verifique a conexão ou volte para o painel principal." : isES ? "Compruebe la conexión o vuelva al panel principal." : isJA ? "接続をご確認いただくか、ダッシュボードに戻ってください。" : "Check your connection or return to the main dashboard."}
          </p>
          {onExit && (
            <button
              onClick={onExit}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl font-bold text-xs"
            >
              {isPT ? "Abrir Painel Completo" : isES ? "Abrir Panel Completo" : isJA ? "ダッシュボードを開く" : "Open Full Dashboard"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Floating Mobile Bar to Switch between the 3 models */}
      <div className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-md border-b border-slate-800/80 px-3 py-2 flex items-center justify-between gap-2 shadow-lg">
        {onExit && (
          <button
            onClick={onExit}
            className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1 border border-slate-800"
            title={isPT ? "Voltar ao Painel" : isES ? "Volver al Panel" : isJA ? "戻る" : "Back to Dashboard"}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5">
          <button
            onClick={() => setActiveModelKey('model1')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shrink-0 ${
              activeModelKey === 'model1'
                ? 'bg-amber-500 text-slate-950 shadow'
                : 'bg-slate-900 text-slate-400'
            }`}
          >
            <Crown className="w-3 h-3" />
            <span>{modelLabels.model1}</span>
          </button>

          <button
            onClick={() => setActiveModelKey('model2')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shrink-0 ${
              activeModelKey === 'model2'
                ? 'bg-emerald-500 text-white shadow'
                : 'bg-slate-900 text-slate-400'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>{modelLabels.model2}</span>
          </button>

          <button
            onClick={() => setActiveModelKey('model3')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shrink-0 ${
              activeModelKey === 'model3'
                ? 'bg-indigo-600 text-white shadow'
                : 'bg-slate-900 text-slate-400'
            }`}
          >
            <Leaf className="w-3 h-3" />
            <span>{modelLabels.model3}</span>
          </button>
        </div>

        <button
          onClick={handleShare}
          className="p-1.5 bg-slate-900 hover:bg-slate-800 text-amber-300 rounded-lg text-xs border border-slate-800 shrink-0"
          title={isPT ? "Compartilhar Link" : isES ? "Compartir Enlace" : isJA ? "リンクを共有" : "Share Link"}
        >
          {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Live Mobile Render */}
      <main className="flex-1 w-full max-w-lg mx-auto bg-slate-950">
        <LivePageRenderer
          model={currentModel}
          businessName={lead.title}
          phone={lead.phone}
          city={lead.city}
          rating={lead.rating}
          reviewCount={lead.reviewCount}
        />
      </main>
    </div>
  );
};
