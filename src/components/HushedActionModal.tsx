import React, { useState } from 'react';
import { 
  Smartphone, 
  Copy, 
  Check, 
  ExternalLink, 
  X, 
  MessageSquare, 
  Zap, 
  Globe, 
  PhoneForwarded,
  ShieldCheck
} from 'lucide-react';
import { Lead } from '../types';
import { analyzePhoneNumber, copyToClipboardRobust, triggerHushedAction } from '../utils/phoneValidator';

interface HushedActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
}

export const HushedActionModal: React.FC<HushedActionModalProps> = ({
  isOpen,
  onClose,
  lead
}) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);

  if (!isOpen || !lead) return null;

  const phoneAnalysis = analyzePhoneNumber(lead.phone, 'USA');
  const pitchText = `Hi team at ${lead.title}, noticed your Google Maps listing has an impressive ${lead.rating}★ rating, but mobile speed is losing potential customers. We built a sub-second high conversion preview for you. Can I text you the link?`;
  
  const hushedData = triggerHushedAction(lead.phone, pitchText);

  const handleCopy = (text: string, label: string) => {
    copyToClipboardRobust(text);
    setCopiedType(label);
    setTimeout(() => setCopiedType(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-sky-500/30 rounded-t-3xl sm:rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in slide-in-from-bottom-6">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-gradient-to-r from-sky-950/80 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Disparo via Hushed &amp; SMS</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-sky-950 text-sky-300 border border-sky-700/60">
                  EUA / Canadá
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate max-w-xs">{lead.title}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Quick Notice */}
          <div className="p-3 bg-sky-950/50 border border-sky-500/30 rounded-xl text-sky-200 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-sky-400 shrink-0" />
              <span>Número <strong>{phoneAnalysis.formatted}</strong> já copiado para colar!</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(phoneAnalysis.formatted, 'number')}
              className="text-[11px] bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 px-2 py-1 rounded font-bold transition flex items-center gap-1 cursor-pointer"
            >
              {copiedType === 'number' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'number' ? 'Copiado!' : 'Copiar'}</span>
            </button>
          </div>

          {/* Primary Action Buttons for Mobile Chrome & Apps */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
              Escolha como deseja enviar:
            </label>

            {/* 1. Direct App Intent for Android */}
            <a
              href={hushedData.androidIntentUrl}
              className="flex items-center justify-between p-3.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white font-bold transition shadow-lg shadow-sky-600/20 active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/10 rounded-lg">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <div className="text-sm font-bold">1. Abrir Aplicativo Hushed</div>
                  <div className="text-[11px] text-sky-100 font-normal">
                    Inicia o app oficial instalado no Android / celular
                  </div>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-sky-200" />
            </a>

            {/* 2. iOS Custom Scheme Fallback */}
            <a
              href={hushedData.hushedScheme}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold transition text-xs active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <PhoneForwarded className="w-4 h-4 text-sky-400" />
                <span>Abrir Hushed via Protocolo Direto (iOS / iPhone)</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>

            {/* 3. Native Device SMS */}
            <a
              href={hushedData.smsScheme}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold transition text-xs active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>Abrir no SMS Padrão do Celular (Mensagens)</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>

            {/* 4. Hushed Web Version */}
            <a
              href={hushedData.hushedWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold transition text-xs active:scale-[0.98] cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-amber-400" />
                <span>Abrir Hushed Web (Login no Navegador)</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>

          {/* Ready-to-use SMS Text Box */}
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                <span>Mensagem de SMS Personalizada:</span>
              </span>
              <button
                type="button"
                onClick={() => handleCopy(pitchText, 'pitch')}
                className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded font-bold transition flex items-center gap-1 cursor-pointer"
              >
                {copiedType === 'pitch' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedType === 'pitch' ? 'Texto Copiado!' : 'Copiar Texto'}</span>
              </button>
            </div>
            
            <p className="text-slate-300 text-xs leading-relaxed bg-slate-900/90 p-2.5 rounded-lg border border-slate-800 font-mono select-all">
              {pitchText}
            </p>
          </div>

          {/* Troubleshooting hint */}
          <div className="text-[11px] text-slate-500 flex items-start gap-1.5 pt-1">
            <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>
              Se o app Hushed não abrir de imediato, clique em <strong>Abrir Aplicativo Hushed</strong> ou copie o número e cole na caixa de texto do Hushed.
            </span>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            Número: <strong className="text-sky-300 font-mono">{phoneAnalysis.formatted}</strong>
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold transition text-xs cursor-pointer"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
