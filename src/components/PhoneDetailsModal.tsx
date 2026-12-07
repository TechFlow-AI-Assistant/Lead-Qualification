import React, { useState, useEffect } from 'react';
import {
  Phone,
  Smartphone,
  PhoneCall,
  MessageCircle,
  Copy,
  ExternalLink,
  X,
  Info,
  ShieldCheck,
  Check,
  CheckCircle2,
  MessageSquare,
} from 'lucide-react';
import { Lead, LeadHistoryEntry, OutreachLanguage } from '../types';
import {
  analyzePhoneNumber,
  copyToClipboardRobust,
  generateOutreachDrafts,
  triggerHushedAction,
} from '../utils/phoneValidator';

interface PhoneDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onRecordOutreachEvent?: (
    leadId: string,
    entry: Omit<LeadHistoryEntry, 'id' | 'date'>,
    moveToContacted?: boolean
  ) => void;
}

export const PhoneDetailsModal: React.FC<PhoneDetailsModalProps> = ({
  isOpen,
  onClose,
  lead,
  onRecordOutreachEvent,
}) => {
  const [copied, setCopied] = useState<string | null>(null);
  const [language, setLanguage] = useState<OutreachLanguage>('en');
  const [customMsg, setCustomMsg] = useState<string>('');
  const [channelOpened, setChannelOpened] = useState<string | null>(null);

  useEffect(() => {
    if (lead) {
      const draft = generateOutreachDrafts({ lead, language }).whatsappPitch;
      setCustomMsg(draft);
    }
    setChannelOpened(null);
  }, [lead, language, isOpen]);

  if (!isOpen || !lead) return null;

  const analysis = analyzePhoneNumber(lead.phone, lead.country || 'USA');

  const handleCopy = (text: string, label: string) => {
    copyToClipboardRobust(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2500);
  };

  const handleOpenChannel = (
    channel: LeadHistoryEntry['channel'],
    url: string,
    openInNewTab: boolean
  ) => {
    setChannelOpened(channel || 'whatsapp');
    onRecordOutreachEvent?.(
      lead.id,
      {
        type: 'outreach_opened',
        channel,
        confirmedSent: false,
        summary: `Canal ${channel} aberto com rascunho preparado (envio real NÃO confirmado automaticamente).`,
      },
      false
    );
    if (openInNewTab) {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      window.location.href = url;
    }
  };

  const handleConfirmContacted = () => {
    onRecordOutreachEvent?.(
      lead.id,
      {
        type: 'outreach_confirmed',
        channel: (channelOpened as LeadHistoryEntry['channel']) || 'sms',
        confirmedSent: true,
        summary: `Operador confirmou que o contato com ${lead.title} foi efetivamente realizado.`,
      },
      true
    );
    onClose();
  };

  const hushedData = triggerHushedAction(lead.phone, customMsg);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl border bg-amber-500/10 text-amber-400 border-amber-500/20">
              {analysis.isTollFree ? <Phone className="w-5 h-5" /> : <PhoneCall className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Validação Telefônica &amp; Rascunho de Contato
              </h3>
              <p className="text-xs text-slate-400 truncate max-w-sm">{lead.title}</p>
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
          {/* Honest Telecom Matrix */}
          <div className="p-4 rounded-xl border bg-slate-950 border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-slate-400 font-semibold">Número na fonte:</span>
              <span className="font-mono font-bold text-white text-sm">{analysis.formatted}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800/80">
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Formato Válido (NANP)</span>
                <strong className={analysis.formatValid ? 'text-emerald-400' : 'text-rose-400'}>
                  {analysis.formatValid ? 'Sim (formato válido)' : 'Não / fora do padrão'}
                </strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Número Confirmado em Linha</span>
                <strong className="text-amber-300">
                  {analysis.numberConfirmed ? 'Confirmado' : 'Não confirmado (sem Carrier Lookup)'}
                </strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Tipo de Linha</span>
                <strong className="text-slate-200">{analysis.lineTypeLabel}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Capacidade de Receber SMS</span>
                <strong className="text-amber-300">{analysis.smsCapabilityLabel}</strong>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 sm:col-span-2">
                <span className="text-[10px] text-slate-400 block">Presença no WhatsApp</span>
                <strong className="text-amber-300">{analysis.whatsappPresenceLabel}</strong>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-amber-950/35 border border-amber-500/30 text-amber-200/90 text-[11px] flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{analysis.explanation}</span>
            </div>
          </div>

          {/* Copy Tools */}
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-200">Formatações para discagem</span>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCopy(analysis.cleanDigits, 'Dígitos')}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-left transition cursor-pointer"
              >
                <span className="font-mono text-slate-200">{analysis.cleanDigits || 'N/A'}</span>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              </button>
              <button
                type="button"
                onClick={() => handleCopy(`+${analysis.e164Phone}`, 'E.164')}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-left transition cursor-pointer"
              >
                <span className="font-mono text-emerald-400">+{analysis.e164Phone || 'N/A'}</span>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
            {copied && (
              <div className="text-[11px] text-emerald-400 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                <span>Copiado: {copied}</span>
              </div>
            )}
          </div>

          {/* Editable Draft Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <label className="font-bold text-slate-200 flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>Rascunho Editável (apenas dados verificados):</span>
              </label>
              <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                {(['en', 'pt', 'es'] as OutreachLanguage[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => setLanguage(l)}
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                      language === l ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              value={customMsg}
              onChange={(e) => setCustomMsg(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 text-slate-200 rounded-xl p-3 text-xs focus:ring-2 focus:ring-emerald-500 outline-none resize-y"
            />

            <p className="text-[11px] text-slate-400">
              Abrir um aplicativo externo apenas prepara a conversa e registra <strong>abertura de canal</strong>. O contato só entra no funil como enviado após confirmação manual.
            </p>

            {/* Open Channels (NEVER mark as sent automatically) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  handleOpenChannel(
                    'whatsapp',
                    `https://api.whatsapp.com/send?phone=${analysis.e164Phone}&text=${encodeURIComponent(customMsg)}`,
                    true
                  )
                }
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition text-xs cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Abrir WhatsApp (sem confirmar envio)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => handleOpenChannel('hushed', hushedData.androidIntentUrl, false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold transition text-xs cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>Abrir Hushed (copia número)</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenChannel('sms', hushedData.smsScheme, false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition text-xs cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-sky-400" />
                <span>Abrir SMS Nativo</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenChannel('call', `tel:${analysis.cleanDigits}`, false)}
                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold transition text-xs cursor-pointer"
              >
                <Phone className="w-4 h-4 text-purple-400" />
                <span>Abrir Discador ({analysis.formatted})</span>
              </button>
            </div>

            {channelOpened && (
              <div className="p-3 rounded-xl bg-indigo-950/50 border border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-indigo-200">
                  Canal <strong>{channelOpened}</strong> aberto. Confirme abaixo apenas se você realmente enviou ou falou com a empresa.
                </span>
                <button
                  type="button"
                  onClick={handleConfirmContacted}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirmar Contato Realizado</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <span className="text-[11px] text-slate-400">
            E.164: <strong className="text-emerald-400 font-mono">+{analysis.e164Phone}</strong>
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
