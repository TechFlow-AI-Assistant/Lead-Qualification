import React, { useState, useEffect } from 'react';
import {
  Smartphone,
  Copy,
  Check,
  ExternalLink,
  X,
  MessageSquare,
  Globe,
  PhoneForwarded,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { Lead, LeadHistoryEntry, OutreachLanguage } from '../types';
import {
  analyzePhoneNumber,
  copyToClipboardRobust,
  generateOutreachDrafts,
  triggerHushedAction,
} from '../utils/phoneValidator';

interface HushedActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onRecordOutreachEvent?: (
    leadId: string,
    entry: Omit<LeadHistoryEntry, 'id' | 'date'>,
    moveToContacted?: boolean
  ) => void;
}

export const HushedActionModal: React.FC<HushedActionModalProps> = ({
  isOpen,
  onClose,
  lead,
  onRecordOutreachEvent,
}) => {
  const [copiedType, setCopiedType] = useState<string | null>(null);
  const [language, setLanguage] = useState<OutreachLanguage>('en');
  const [draftText, setDraftText] = useState<string>('');
  const [openedApp, setOpenedApp] = useState<boolean>(false);

  useEffect(() => {
    if (lead) {
      const drafts = generateOutreachDrafts({ lead, language });
      setDraftText(drafts.smsPitch);
    }
    setOpenedApp(false);
  }, [lead, language, isOpen]);

  if (!isOpen || !lead) return null;

  const phoneAnalysis = analyzePhoneNumber(lead.phone, lead.country || 'USA');
  const hushedData = triggerHushedAction(lead.phone, draftText);

  const handleCopy = (text: string, label: string) => {
    copyToClipboardRobust(text);
    setCopiedType(label);
    setTimeout(() => setCopiedType(null), 2500);
  };

  const logChannelOpened = (channel: LeadHistoryEntry['channel'], label: string) => {
    setOpenedApp(true);
    onRecordOutreachEvent?.(
      lead.id,
      {
        type: 'outreach_opened',
        channel,
        confirmedSent: false,
        summary: `Aplicativo ${label} aberto com rascunho preparado (sem envio automático).`,
      },
      false
    );
  };

  const handleConfirmSent = () => {
    onRecordOutreachEvent?.(
      lead.id,
      {
        type: 'outreach_confirmed',
        channel: 'hushed',
        confirmedSent: true,
        summary: `Operador confirmou envio manual via Hushed/SMS para ${phoneAnalysis.formatted}.`,
      },
      true
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-sky-500/30 rounded-t-3xl sm:rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-800 bg-gradient-to-r from-sky-950/80 to-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/30">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Hushed &amp; SMS (Rascunho Manual)</h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-sky-950 text-sky-300 border border-sky-700/60">
                  EUA / NANP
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
          {/* Honest Telecom Capability Warning */}
          <div className="p-3 bg-amber-950/40 border border-amber-500/30 rounded-xl text-amber-200 text-[11px] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div><strong>Capacidade SMS:</strong> {phoneAnalysis.smsCapabilityLabel}</div>
              <div><strong>Linha confirmada:</strong> Não confirmada por operadora. Formato válido: {phoneAnalysis.formatValid ? 'Sim' : 'Não'}.</div>
            </div>
          </div>

          {/* Phone Quick Copy */}
          <div className="p-3 bg-sky-950/50 border border-sky-500/30 rounded-xl text-sky-200 text-xs flex items-center justify-between gap-2">
            <span>Número copiado: <strong className="font-mono">{phoneAnalysis.formatted}</strong></span>
            <button
              type="button"
              onClick={() => handleCopy(phoneAnalysis.formatted, 'number')}
              className="text-[11px] bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 px-2 py-1 rounded font-bold transition flex items-center gap-1 cursor-pointer"
            >
              {copiedType === 'number' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedType === 'number' ? 'Copiado!' : 'Copiar'}</span>
            </button>
          </div>

          {/* Open Channel Options */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">
              Abrir aplicativo externo (não envia automaticamente):
            </label>

            <a
              href={hushedData.androidIntentUrl}
              onClick={() => logChannelOpened('hushed', 'Hushed Android')}
              className="flex items-center justify-between p-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4" />
                <span>Abrir Hushed (Android)</span>
              </div>
              <ExternalLink className="w-4 h-4" />
            </a>

            <a
              href={hushedData.hushedScheme}
              onClick={() => logChannelOpened('hushed', 'Hushed iOS')}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <PhoneForwarded className="w-4 h-4 text-sky-400" />
                <span>Abrir Hushed (iOS)</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>

            <a
              href={hushedData.smsScheme}
              onClick={() => logChannelOpened('sms', 'SMS Nativo')}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>Abrir SMS Nativo do Dispositivo</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>

            <a
              href={hushedData.hushedWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => logChannelOpened('hushed', 'Hushed Web')}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-semibold transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-amber-400" />
                <span>Abrir Hushed Web</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>

          {/* Editable Draft */}
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="text-slate-300 font-bold">Rascunho Editável (apenas fatos verificados):</span>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5 bg-slate-900 p-0.5 rounded border border-slate-700">
                  {(['en', 'pt', 'es'] as OutreachLanguage[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLanguage(l)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                        language === l ? 'bg-indigo-600 text-white' : 'text-slate-400'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(draftText, 'pitch')}
                  className="text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 py-1 rounded font-bold transition flex items-center gap-1 cursor-pointer"
                >
                  {copiedType === 'pitch' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedType === 'pitch' ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              className="w-full text-slate-200 text-xs leading-relaxed bg-slate-900 p-2.5 rounded-lg border border-slate-800 outline-none focus:ring-1 focus:ring-sky-500 resize-y"
            />
          </div>

          {openedApp && (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 flex items-center justify-between gap-2">
              <span className="text-emerald-200 text-[11px]">
                Aplicativo aberto. Se enviou a mensagem, confirme para registrar no funil:
              </span>
              <button
                type="button"
                onClick={handleConfirmSent}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirmar Envio</span>
              </button>
            </div>
          )}

          <div className="text-[11px] text-slate-500 flex items-start gap-1.5">
            <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>
              Nenhuma mensagem é disparada automaticamente ao clicar nos botões acima.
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
