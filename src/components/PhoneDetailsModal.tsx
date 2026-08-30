import React, { useState } from 'react';
import { 
  Phone, 
  Smartphone, 
  PhoneCall, 
  MessageCircle, 
  CheckCircle2, 
  Copy, 
  ExternalLink, 
  X, 
  Send, 
  Info,
  ShieldCheck,
  Check,
  Zap,
  MessageSquare
} from 'lucide-react';
import { Lead } from '../types';
import { analyzePhoneNumber, generateWhatsAppPitchMessage, triggerHushedAction } from '../utils/phoneValidator';

interface PhoneDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
}

export const PhoneDetailsModal: React.FC<PhoneDetailsModalProps> = ({
  isOpen,
  onClose,
  lead,
}) => {
  const [copied, setCopied] = useState<string | null>(null);
  const [customMsg, setCustomMsg] = useState<string>('');
  const [hushedFeedback, setHushedFeedback] = useState<string | null>(null);

  if (!isOpen || !lead) return null;

  const analysis = analyzePhoneNumber(lead.phone, lead.country);
  const isUS = analysis.country === 'US' || (lead.country && (
    lead.country.toUpperCase() === 'USA' ||
    lead.country.toUpperCase() === 'EUA' ||
    lead.country.toLowerCase().includes('united') ||
    lead.country.toLowerCase().includes('states') ||
    lead.country.toLowerCase().includes('us')
  )) || (lead.phone && lead.phone.startsWith('+1')) || (lead.state && ['FL', 'TX', 'CA', 'NY', 'IL', 'GA', 'WA', 'NV', 'AZ', 'NC', 'CO', 'NJ', 'PA', 'OH', 'MA'].includes(lead.state || ''));

  const defaultPitch = generateWhatsAppPitchMessage({
    title: lead.title,
    city: lead.city,
    category: lead.category,
    website: lead.website,
    perfScore: lead.auditResult?.scores?.performance
  });

  const activeMessage = customMsg || defaultPitch;

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2500);
  };

  const handleOpenWhatsApp = () => {
    const encodedText = encodeURIComponent(activeMessage);
    const targetUrl = `https://api.whatsapp.com/send?phone=${analysis.e164Phone}&text=${encodedText}`;
    
    // Tenta abrir direto
    const win = window.open(targetUrl, '_blank', 'noopener,noreferrer');
    if (!win || win.closed || typeof win.closed === 'undefined') {
      window.location.href = targetUrl;
    }
  };

  const hushedData = triggerHushedAction(lead.phone, activeMessage);

  const handleLaunchHushed = () => {
    setHushedFeedback(`📱 Número ${hushedData.copiedPhone} copiado! Abrindo aplicativo Hushed...`);
    
    // Tenta disparar o Android Intent do app Hushed
    window.location.href = hushedData.androidIntentUrl;

    setTimeout(() => {
      setHushedFeedback(null);
    }, 4500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${
              analysis.isMobile 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                : analysis.isLandline 
                ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            }`}>
              {analysis.isMobile ? <Smartphone className="w-5 h-5" /> : <PhoneCall className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Verificação de Linha &amp; Telefone</span>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold border ${
                  analysis.isMobile
                    ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700/60'
                    : analysis.isLandline
                    ? 'bg-blue-950/80 text-blue-300 border-blue-700/60'
                    : 'bg-amber-950/80 text-amber-300 border-amber-700/60'
                }`}>
                  {analysis.label}
                </span>
              </h3>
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

        {/* Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
          
          {/* Feedback Toast */}
          {hushedFeedback && (
            <div className="p-3 bg-sky-950 border border-sky-500/40 rounded-xl text-sky-200 text-xs flex items-center gap-2 animate-in fade-in">
              <Zap className="w-4 h-4 text-sky-400 shrink-0" />
              <span>{hushedFeedback}</span>
            </div>
          )}

          {/* Analysis Card */}
          <div className={`p-4 rounded-xl border space-y-2.5 ${
            analysis.isMobile
              ? 'bg-emerald-950/20 border-emerald-500/30'
              : analysis.isLandline
              ? 'bg-blue-950/20 border-blue-500/30'
              : 'bg-slate-950 border-slate-800'
          }`}>
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-medium">Classificação Telefônica:</span>
              <span className={`font-bold flex items-center gap-1.5 ${
                analysis.isMobile ? 'text-emerald-400' : analysis.isLandline ? 'text-blue-400' : 'text-amber-400'
              }`}>
                {analysis.isMobile ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Celular BR (Padrão ANATEL 11 dígitos)</span>
                  </>
                ) : analysis.isLandline ? (
                  <>
                    <Phone className="w-4 h-4" />
                    <span>Linha Fixa BR (Padrão ANATEL)</span>
                  </>
                ) : isUS ? (
                  <>
                    <Smartphone className="w-4 h-4 text-sky-400" />
                    <span className="text-sky-300">Telefone Comercial EUA (NANP)</span>
                  </>
                ) : (
                  <>
                    <Info className="w-4 h-4" />
                    <span>Linha Comercial / Especial</span>
                  </>
                )}
              </span>
            </div>

            <div className="text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-lg border border-slate-800/80">
              <p className="font-medium text-slate-200">{analysis.explanation}</p>
            </div>

            {/* Transparent Telecom Notice for US & WhatsApp */}
            {isUS && (
              <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-500/30 text-amber-200/90 text-[11px] flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Transparência Telecom:</strong> Nos EUA (+1), fixo e celular compartilham o mesmo formato de 10 dígitos. O Google Maps não informa o tipo de operadora. Para mensagens com alta taxa de entrega nos EUA, utilize SMS/Hushed ou ligação direta.
                </span>
              </div>
            )}

            {/* Quick Data Grid */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/60">
              <div>
                <span className="text-slate-500 block text-[11px]">Número Formatado</span>
                <span className="font-mono font-bold text-white text-sm">{analysis.formatted}</span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">DDI / DDD / Região</span>
                <span className="font-mono font-bold text-amber-300 text-sm">
                  {analysis.countryCode === '55' ? `+55 DDD ${analysis.ddd || '11'}` : `+1 (US NANP ${analysis.areaCode || ''})`}
                </span>
              </div>
            </div>
          </div>

          {/* Copy Tools for Automation */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2.5">
            <h4 className="font-bold text-slate-200 text-xs flex items-center justify-between">
              <span>Formatos para Automação (n8n, Z-API, Typebot, Hushed)</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCopy(analysis.cleanDigits, 'raw')}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-left transition cursor-pointer"
              >
                <div>
                  <div className="text-[10px] text-slate-400">Dígitos Limpos</div>
                  <div className="font-mono font-semibold text-slate-200 truncate">{analysis.cleanDigits}</div>
                </div>
                <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => handleCopy(analysis.e164Phone, 'e164')}
                className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-left transition cursor-pointer"
              >
                <div>
                  <div className="text-[10px] text-slate-400">Padrão E.164 (c/ DDI)</div>
                  <div className="font-mono font-semibold text-emerald-400 truncate">
                    +{analysis.e164Phone}
                  </div>
                </div>
                <Copy className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            </div>

            {copied && (
              <div className="text-center text-[11px] text-emerald-400 font-semibold animate-in fade-in flex items-center justify-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>Copiado para a área de transferência: {copied}</span>
              </div>
            )}
          </div>

          {/* Quick Outreach Action Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-200 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>Mensagem de Prospecção Pronta:</span>
              </label>
              <button
                type="button"
                onClick={() => setCustomMsg(defaultPitch)}
                className="text-[10px] text-slate-400 hover:text-amber-400 underline cursor-pointer"
              >
                Restaurar Mensagem
              </button>
            </div>

            <textarea
              rows={4}
              value={activeMessage}
              onChange={(e) => setCustomMsg(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition font-sans resize-none"
              placeholder="Escreva sua mensagem de abordagem..."
            />

            {/* Action Buttons Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              
              {/* WhatsApp Button (Works on Web and Mobile App) */}
              <button
                type="button"
                onClick={handleOpenWhatsApp}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition shadow-lg shadow-emerald-600/20 text-xs cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Abrir no WhatsApp</span>
                <ExternalLink className="w-3.5 h-3.5 text-emerald-200" />
              </button>

              {/* Hushed Mobile App Trigger */}
              {isUS ? (
                <div className="col-span-1 sm:col-span-2 space-y-2 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <a
                      href={hushedData.androidIntentUrl}
                      onClick={() => handleLaunchHushed()}
                      className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white font-bold transition shadow-lg shadow-sky-600/20 text-xs cursor-pointer active:scale-95"
                      title="Abre o aplicativo oficial Hushed instalado no celular"
                    >
                      <Smartphone className="w-4 h-4" />
                      <span>Abrir App Hushed (Android)</span>
                    </a>

                    <a
                      href={hushedData.smsScheme}
                      className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition text-xs cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4 text-emerald-400" />
                      <span>SMS Nativo do Celular</span>
                    </a>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                    <span>Hushed no Navegador:</span>
                    <a
                      href={hushedData.hushedWebUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-400 hover:text-sky-300 underline flex items-center gap-1"
                    >
                      <span>Entrar no app.hushed.com</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ) : (
                <a
                  href={`sms:+${analysis.e164Phone}?body=${encodeURIComponent(activeMessage)}`}
                  className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition text-xs cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-sky-400" />
                  <span>SMS Nativo do Celular</span>
                </a>
              )}

            </div>

            {/* Landline Direct Calling Option */}
            {analysis.isLandline && (
              <div className="pt-2">
                <a
                  href={`tel:${analysis.cleanDigits}`}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition text-xs"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Ligar para Recepção / Linha Fixa ({analysis.formatted})</span>
                </a>
              </div>
            )}

          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            DDI Internacional: <strong className="text-emerald-400 font-mono">+{analysis.e164Phone}</strong>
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
