import React, { useState, useEffect } from 'react';
import {
  X,
  MessageSquare,
  Mail,
  Copy,
  Check,
  ExternalLink,
  Send,
  Phone,
  Zap,
  FileText,
  Smartphone,
  PhoneCall,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { Lead, LeadHistoryEntry, OutreachLanguage, PageSpeedAudit, PitchProposal } from '../types';
import { getAuthHeaders } from '../firebase';
import { LeadDraftDocument } from '../lib/firestoreRepository';
import { generateAuditReportHTML } from '../utils/generateAuditReportHTML';
import {
  analyzePhoneNumber,
  copyToClipboardRobust,
  generateOutreachDrafts,
  triggerHushedAction,
} from '../utils/phoneValidator';
import { getWebsiteDisplayInfo } from '../utils/qualification';

interface ProposalPitchModalProps {
  lead: Lead | null;
  proposal: PitchProposal | null;
  isLoading: boolean;
  savedDrafts?: Record<string, LeadDraftDocument>;
  onClose: () => void;
  onRecordOutreachEvent?: (
    leadId: string,
    entry: Omit<LeadHistoryEntry, 'id' | 'date'>,
    moveToContacted?: boolean
  ) => void;
  onSaveDraft?: (leadId: string, draft: LeadDraftDocument) => void;
}

export const ProposalPitchModal: React.FC<ProposalPitchModalProps> = ({
  lead,
  proposal,
  isLoading,
  savedDrafts,
  onClose,
  onRecordOutreachEvent,
  onSaveDraft,
}) => {
  const [activeChannel, setActiveChannel] = useState<'sms' | 'report' | 'whatsapp' | 'email' | 'call'>('sms');
  const [language, setLanguage] = useState<OutreachLanguage>('en');
  const [copied, setCopied] = useState<string | null>(null);

  // Editable draft states
  const [smsDraft, setSmsDraft] = useState<string>('');
  const [whatsappDraft, setWhatsappDraft] = useState<string>('');
  const [emailSubjectDraft, setEmailSubjectDraft] = useState<string>('');
  const [emailBodyDraft, setEmailBodyDraft] = useState<string>('');
  const [callScriptDraft, setCallScriptDraft] = useState<string>('');
  const [reportDraft, setReportDraft] = useState<string>('');
  const [evidenceLevel, setEvidenceLevel] = useState<PitchProposal['evidenceLevel']>('no_audit_intro');

  // Twilio Direct SMS State
  const [isSendingTwilio, setIsSendingTwilio] = useState<boolean>(false);
  const [twilioStatus, setTwilioStatus] = useState<{
    configured: boolean;
    fromNumber: string | null;
    carrierLookupSupported?: boolean;
  } | null>(null);
  const [twilioSuccessMessage, setTwilioSuccessMessage] = useState<string | null>(null);
  const [twilioError, setTwilioError] = useState<string | null>(null);
  const [channelOpened, setChannelOpened] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAuthHeaders()
      .then((headers) => fetch('/api/sms/twilio-status', { headers }))
      .then((res) => (res.ok ? res.json() : { configured: false, fromNumber: null }))
      .then((data) => {
        if (!active) return;
        setTwilioStatus({
          configured: Boolean(data.configured),
          fromNumber: data.fromNumber || null,
          carrierLookupSupported: Boolean(data.carrierLookupSupported),
        });
      })
      .catch(() => {
        if (!active) return;
        setTwilioStatus({ configured: false, fromNumber: null, carrierLookupSupported: false });
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!lead) return;
    const generated =
      proposal && proposal.language === language
        ? proposal
        : generateOutreachDrafts({
            lead,
            audit: lead.auditResult,
            language,
            publishedDemoUrl: lead.publishedDemoUrl,
          });
    setSmsDraft(
      savedDrafts?.sms?.language === language ? savedDrafts.sms.body : generated.smsPitch
    );
    setWhatsappDraft(
      savedDrafts?.whatsapp?.language === language
        ? savedDrafts.whatsapp.body
        : generated.whatsappPitch
    );
    setEmailSubjectDraft(
      savedDrafts?.email?.language === language && savedDrafts.email.subject
        ? savedDrafts.email.subject
        : generated.emailPitch.subject
    );
    setEmailBodyDraft(
      savedDrafts?.email?.language === language ? savedDrafts.email.body : generated.emailPitch.body
    );
    setCallScriptDraft(
      savedDrafts?.call?.language === language ? savedDrafts.call.body : generated.phoneCallScript
    );
    setReportDraft(
      savedDrafts?.report?.language === language
        ? savedDrafts.report.body
        : generated.detailedAuditReport
    );
    setEvidenceLevel(generated.evidenceLevel);
    setChannelOpened(null);
    setTwilioError(null);
    setTwilioSuccessMessage(null);
  }, [lead?.id, proposal, language]);

  if (!lead) return null;

  const phoneAnalysis = analyzePhoneNumber(lead.phone, lead.country || 'USA');
  const websiteInfo = getWebsiteDisplayInfo(lead);
  const hasRealAudit = Boolean(lead.auditStatus === 'completed' && lead.auditResult);
  const measuredDemo = Object.values(lead.demoMeasurements || {}).find(
    (m): m is PageSpeedAudit => Boolean(m)
  );

  const handleCopy = (
    text: string,
    label: string,
    outreachChannel?: LeadHistoryEntry['channel'] | 'report'
  ) => {
    copyToClipboardRobust(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2500);
    if (outreachChannel) {
      onRecordOutreachEvent?.(
        lead.id,
        {
          type: 'outreach_copied',
          channel: outreachChannel === 'report' ? undefined : outreachChannel,
          confirmedSent: false,
          summary: `Rascunho (${label}) copiado pelo operador — envio ainda não confirmado.`,
        },
        false
      );
    }
  };

  const logChannelOpened = (channel: LeadHistoryEntry['channel'], description: string) => {
    setChannelOpened(channel || 'whatsapp');
    onRecordOutreachEvent?.(
      lead.id,
      {
        type: 'outreach_opened',
        channel,
        confirmedSent: false,
        summary: description,
      },
      false
    );
  };

  const handleManualConfirmContact = () => {
    onRecordOutreachEvent?.(
      lead.id,
      {
        type: 'outreach_confirmed',
        channel: (channelOpened as LeadHistoryEntry['channel']) || 'sms',
        confirmedSent: true,
        summary: `Contato comercial confirmado manualmente pelo operador via ${channelOpened || activeChannel}.`,
      },
      true
    );
  };

  const handleSendTwilioSMS = async () => {
    setIsSendingTwilio(true);
    setTwilioError(null);
    setTwilioSuccessMessage(null);

    try {
      const authHeaders = await getAuthHeaders();
      const response = await fetch('/api/sms/send-twilio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          to: lead.phone,
          message: smsDraft,
          leadId: lead.id,
          businessName: lead.title,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Falha ao enviar SMS via Twilio');
      }

      setTwilioSuccessMessage(`SMS aceito pela Twilio para ${data.to} (SID: ${data.messageSid}).`);
      onRecordOutreachEvent?.(
        lead.id,
        {
          type: 'outreach_confirmed',
          channel: 'twilio_sms',
          confirmedSent: true,
          summary: `SMS enviado via Twilio API (SID: ${data.messageSid}) para ${data.to}.`,
        },
        true
      );
    } catch (err: any) {
      setTwilioError(err.message || 'Erro de envio na API Twilio');
    } finally {
      setIsSendingTwilio(false);
    }
  };

  const evidenceLabel =
    evidenceLevel === 'with_demo_link'
      ? 'Nível 3: Com Link Publicado Real'
      : evidenceLevel === 'with_audit_evidence'
      ? 'Nível 2: Com Evidência Medida no PageSpeed'
      : 'Nível 1: Abordagem de Apresentação (sem auditoria concluída)';

  const hushedData = triggerHushedAction(lead.phone, smsDraft);
  const directWhatsappUrl = `https://api.whatsapp.com/send?phone=${phoneAnalysis.e164Phone}&text=${encodeURIComponent(
    whatsappDraft
  )}`;
  const smsUrl = `sms:+${phoneAnalysis.e164Phone}?body=${encodeURIComponent(smsDraft)}`;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-white leading-tight">
                  Rascunhos de Contato TechFlow
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  Rascunho Editável — Nunca Enviado Automaticamente
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                <strong>{lead.title}</strong> • {lead.city}{lead.state ? `, ${lead.state}` : ''} • {phoneAnalysis.formatted}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800">
              {(['en', 'pt', 'es'] as OutreachLanguage[]).map((langOption) => (
                <button
                  key={langOption}
                  type="button"
                  onClick={() => setLanguage(langOption)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer ${
                    language === langOption
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {langOption === 'en' ? 'EN (Padrão EUA)' : langOption.toUpperCase()}
                </button>
              ))}
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 text-xs">
          {isLoading && (
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2 text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              <span>Montando rascunho com os fatos verificados do prospect...</span>
            </div>
          )}

          {/* Evidence & Telecom Honesty Summary */}
          <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{evidenceLabel}</span>
              </span>
              <span className="text-[11px] text-slate-400">
                Website: <strong className="text-slate-200">{websiteInfo.label}</strong>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Site Atual (PageSpeed)</span>
                <strong className="text-slate-200">
                  {hasRealAudit && lead.auditResult
                    ? `${
                        typeof lead.auditResult.scores?.performance === 'number'
                          ? `${lead.auditResult.scores.performance}/100`
                          : 'N/A'
                      } (${lead.auditResult.coreWebVitals?.lcp?.value || 'N/A'})`
                    : 'Ainda não medido'}
                </strong>
              </div>
              <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Demonstração Publicada</span>
                <strong className="text-slate-200 break-all">
                  {lead.publishedDemoUrl ? lead.publishedDemoUrl : 'Não publicada'}
                </strong>
              </div>
              <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Desempenho da Demo</span>
                <strong className="text-slate-200">
                  {measuredDemo
                    ? `${
                        typeof measuredDemo.scores?.performance === 'number'
                          ? `${measuredDemo.scores.performance}/100`
                          : 'N/A'
                      } (${measuredDemo.coreWebVitals?.lcp?.value || 'N/A'})`
                    : 'Ainda não medido'}
                </strong>
              </div>
              <div className="bg-slate-900 p-2 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Telefonia / SMS / WA</span>
                <strong className="text-amber-300">
                  {phoneAnalysis.formatValid ? 'Formato válido • SMS/WA desc.' : 'Formato inválido'}
                </strong>
              </div>
            </div>
          </div>

          {/* Channel Tabs */}
          <div className="grid grid-cols-5 gap-1 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            {[
              { id: 'sms', label: 'SMS / Hushed', icon: Smartphone },
              { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
              { id: 'email', label: 'E-mail', icon: Mail },
              { id: 'call', label: 'Ligação', icon: PhoneCall },
              { id: 'report', label: 'Resumo Factual', icon: FileText },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveChannel(tab.id as any)}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                    activeChannel === tab.id
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* SMS & Hushed */}
          {activeChannel === 'sms' && (
            <div className="space-y-3">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-white flex items-center gap-2">
                    <Zap className="w-4 h-4 text-sky-400" />
                    <span>Envio SMS via Twilio API</span>
                    {twilioStatus?.configured ? (
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                        Conectado ({twilioStatus.fromNumber})
                      </span>
                    ) : (
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/30">
                        Twilio não configurado no servidor
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Capacidade SMS do número: {phoneAnalysis.smsCapabilityLabel}.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSendTwilioSMS}
                  disabled={isSendingTwilio || !twilioStatus?.configured}
                  className="px-4 py-2 bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-extrabold rounded-xl flex items-center gap-1.5 cursor-pointer"
                >
                  {isSendingTwilio ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Enviar via Twilio</span>
                </button>
              </div>

              {twilioSuccessMessage && (
                <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{twilioSuccessMessage}</span>
                </div>
              )}

              {twilioError && (
                <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{twilioError}</span>
                </div>
              )}

              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-300">Texto SMS (Editável):</label>
                <button
                  type="button"
                  onClick={() => handleCopy(smsDraft, 'SMS', 'sms')}
                  className="text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copied === 'SMS' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied === 'SMS' ? 'Copiado!' : 'Copiar Texto'}</span>
                </button>
              </div>

              <textarea
                rows={4}
                value={smsDraft}
                onChange={(e) => setSmsDraft(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-slate-200 leading-relaxed outline-none focus:ring-2 focus:ring-sky-500 resize-y"
              />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <a
                  href={hushedData.androidIntentUrl}
                  onClick={() =>
                    logChannelOpened('hushed', 'Hushed aberto com rascunho de SMS (envio ainda não confirmado).')
                  }
                  className="flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold py-2.5 px-3 rounded-xl cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Abrir Hushed</span>
                </a>
                <a
                  href={smsUrl}
                  onClick={() =>
                    logChannelOpened('sms', 'App SMS nativo aberto com rascunho (envio ainda não confirmado).')
                  }
                  className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl border border-slate-700 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                  <span>Abrir SMS Nativo</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(phoneAnalysis.formatted, 'Telefone')}
                  className="flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold py-2.5 px-3 rounded-xl border border-slate-800 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{phoneAnalysis.formatted}</span>
                </button>
              </div>
            </div>
          )}

          {/* WhatsApp */}
          {activeChannel === 'whatsapp' && (
            <div className="space-y-3">
              <div className="p-2.5 rounded-xl bg-amber-950/35 border border-amber-500/30 text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Presença no WhatsApp: <strong>Desconhecida</strong>. Abrir o WhatsApp não comprova entrega nem registra envio automático.
                </span>
              </div>

              <div className="flex items-center justify-between">
                <label className="font-bold text-slate-300">Rascunho WhatsApp (Editável):</label>
                <button
                  type="button"
                  onClick={() => handleCopy(whatsappDraft, 'WhatsApp', 'whatsapp')}
                  className="text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copied === 'WhatsApp' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied === 'WhatsApp' ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>

              <textarea
                rows={6}
                value={whatsappDraft}
                onChange={(e) => setWhatsappDraft(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 text-xs text-slate-200 leading-relaxed outline-none focus:ring-2 focus:ring-emerald-500 resize-y"
              />

              <a
                href={directWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  logChannelOpened('whatsapp', 'WhatsApp aberto com rascunho preparado (envio não confirmado).')
                }
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl shadow cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Abrir WhatsApp (sem registrar envio)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Email */}
          {activeChannel === 'email' && (
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Assunto do E-mail (Editável):</label>
                <input
                  type="text"
                  value={emailSubjectDraft}
                  onChange={(e) => setEmailSubjectDraft(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-amber-300 outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Corpo do E-mail (Editável):</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(`${emailSubjectDraft}\n\n${emailBodyDraft}`, 'Email', 'email')}
                    className="text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {copied === 'Email' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied === 'Email' ? 'Copiado!' : 'Copiar E-mail Completo'}</span>
                  </button>
                </label>
                <textarea
                  rows={7}
                  value={emailBodyDraft}
                  onChange={(e) => setEmailBodyDraft(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3.5 text-xs text-slate-200 leading-relaxed outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                />
              </div>

              <a
                href={`mailto:?subject=${encodeURIComponent(emailSubjectDraft)}&body=${encodeURIComponent(
                  emailBodyDraft
                )}`}
                onClick={() =>
                  logChannelOpened('email', 'Cliente de e-mail aberto com rascunho preparado (envio não confirmado).')
                }
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3 rounded-xl shadow cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>Abrir no Aplicativo de E-mail</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Call Script */}
          {activeChannel === 'call' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-bold text-purple-300">Roteiro de Ligação (Editável):</label>
                <button
                  type="button"
                  onClick={() => handleCopy(callScriptDraft, 'Roteiro', 'call')}
                  className="text-purple-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {copied === 'Roteiro' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied === 'Roteiro' ? 'Copiado!' : 'Copiar Roteiro'}</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={callScriptDraft}
                onChange={(e) => setCallScriptDraft(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3.5 text-xs text-slate-200 leading-relaxed outline-none focus:ring-2 focus:ring-purple-500 resize-y"
              />
              <a
                href={`tel:${phoneAnalysis.cleanDigits}`}
                onClick={() =>
                  logChannelOpened('call', `Discador aberto para ${phoneAnalysis.formatted} (ligação ainda não confirmada).`)
                }
                className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-bold py-3 rounded-xl shadow cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                <span>Abrir Discador ({phoneAnalysis.formatted})</span>
              </a>
            </div>
          )}

          {/* Factual Audit Summary */}
          {activeChannel === 'report' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-300">Resumo Factual do Prospect &amp; Auditoria:</span>
                <button
                  type="button"
                  onClick={() => handleCopy(reportDraft, 'Resumo', 'report')}
                  className="px-3 py-1 bg-amber-500/20 text-amber-300 rounded-lg border border-amber-500/30 font-bold flex items-center gap-1 cursor-pointer"
                >
                  {copied === 'Resumo' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied === 'Resumo' ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
              <textarea
                rows={10}
                value={reportDraft}
                onChange={(e) => setReportDraft(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3.5 text-xs text-amber-100 font-mono leading-relaxed outline-none resize-y"
              />
            </div>
          )}

          {/* Manual Confirmation & Save Draft Bar */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-[11px] text-slate-300">
              {channelOpened
                ? `Canal "${channelOpened}" foi aberto. Só mova para "Contato Realizado" após confirmar envio ou chamada.`
                : 'Salve alterações no rascunho ou confirme quando enviar manualmente:'}
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              {onSaveDraft && (
                <button
                  type="button"
                  onClick={() => {
                    const currentBody =
                      activeChannel === 'sms'
                        ? smsDraft
                        : activeChannel === 'whatsapp'
                        ? whatsappDraft
                        : activeChannel === 'email'
                        ? emailBodyDraft
                        : activeChannel === 'call'
                        ? callScriptDraft
                        : reportDraft;
                    onSaveDraft(lead.id, {
                      channel: activeChannel,
                      language,
                      subject: activeChannel === 'email' ? emailSubjectDraft : undefined,
                      body: currentBody,
                    });
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-bold border border-slate-700 cursor-pointer"
                >
                  Salvar Rascunho
                </button>
              )}
              <button
                type="button"
                onClick={handleManualConfirmContact}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Confirmar Contato Realizado</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex items-center justify-between gap-3 text-xs text-slate-400">
          <span>
            Telefone listado na fonte: <strong className="text-white font-mono">{lead.phone || 'Não informado'}</strong>
          </span>
          <div className="flex items-center gap-2">
            {lead.auditResult && (
              <button
                type="button"
                onClick={() => {
                  const auditHtml = generateAuditReportHTML(lead, lead.auditResult, lead.generatedLandingPages);
                  const blob = new Blob([auditHtml], { type: 'text/html;charset=utf-8' });
                  const url = URL.createObjectURL(blob);
                  window.open(url, '_blank');
                }}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 rounded-lg font-semibold border border-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Laudo HTML</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg font-medium cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
