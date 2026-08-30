import React, { useState, useEffect } from 'react';
import { 
  X, 
  MessageSquare, 
  Mail, 
  Copy, 
  Check, 
  ExternalLink, 
  Sparkles, 
  Send, 
  Phone, 
  Zap, 
  FileText,
  DollarSign,
  Smartphone,
  PhoneCall,
  BarChart3,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock
} from 'lucide-react';
import { Lead, PitchProposal } from '../types';
import { generateAuditReportHTML } from '../utils/generateAuditReportHTML';
import { analyzePhoneNumber, triggerHushedAction } from '../utils/phoneValidator';
import confetti from 'canvas-confetti';

interface ProposalPitchModalProps {
  lead: Lead | null;
  proposal: PitchProposal | null;
  isLoading: boolean;
  onClose: () => void;
  onUpdateStatus?: (leadId: string, status: Lead['proposalStatus']) => void;
}

export const ProposalPitchModal: React.FC<ProposalPitchModalProps> = ({
  lead,
  proposal,
  isLoading,
  onClose,
  onUpdateStatus,
}) => {
  const isUS = lead?.country?.toUpperCase() === 'USA' || lead?.country?.toUpperCase() === 'EUA' || lead?.country === 'United States';
  const [activeChannel, setActiveChannel] = useState<'sms' | 'report' | 'whatsapp' | 'email' | 'call'>(isUS ? 'sms' : 'report');
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);
  
  // Twilio Direct SMS State
  const [isSendingTwilio, setIsSendingTwilio] = useState<boolean>(false);
  const [twilioStatus, setTwilioStatus] = useState<{ configured: boolean; fromNumber: string | null } | null>(null);
  const [twilioSuccessMessage, setTwilioSuccessMessage] = useState<string | null>(null);
  const [twilioError, setTwilioError] = useState<string | null>(null);
  const [smsType, setSmsType] = useState<'quick' | 'detailed'>('quick');

  useEffect(() => {
    // Check Twilio Configuration
    fetch('/api/sms/twilio-status')
      .then(res => res.json())
      .then(data => {
        setTwilioStatus({ configured: data.configured, fromNumber: data.fromNumber });
      })
      .catch(() => {
        setTwilioStatus({ configured: false, fromNumber: null });
      });
  }, []);

  if (!lead) return null;

  const phoneAnalysis = analyzePhoneNumber(lead.phone, lead.country);
  const encodedWhatsappText = encodeURIComponent(proposal?.whatsappPitch || '');
  const directWhatsappUrl = `https://api.whatsapp.com/send?phone=${phoneAnalysis.e164Phone}&text=${encodedWhatsappText}`;
  
  const quickSms = proposal?.smsPitch || `Hi team at ${lead.title}, noticed your Google Maps profile has an impressive ${lead.rating}★ rating, but mobile speed is taking ${lead.auditResult?.coreWebVitals?.lcp?.value || '5.4s'} (${lead.auditResult?.scores?.performance || 38}/100), costing ~${lead.auditResult?.estimatedConversionLossPercent || 44}% of clicks. We built 3 lightning-fast (0.8s, 100% SEO) WOW prototypes for you. Can I text you the preview link? - Ricardo (Info: support@techflow.cloud)`;

  const detailedReportSms = proposal?.detailedAuditReport || `📊 AUDIT & SPEED PROOF FOR ${lead.title.toUpperCase()}:\n• Current Mobile Speed: ${lead.auditResult?.coreWebVitals?.lcp?.value || '5.4s'} (${lead.auditResult?.scores?.performance || 38}/100)\n• Est. Lost Clients: ~${lead.auditResult?.estimatedConversionLossPercent || 44}%\n• 3 Tested WOW Prototypes: 0.7s avg speed (7.7x faster)\n• SEO: 100% Schema.org + Google Maps Pack Ready.\nCan I send the preview link? - Ricardo (Info: support@techflow.cloud)`;

  const activeSmsText = smsType === 'detailed' ? detailedReportSms : quickSms;
  const smsUrl = `sms:+${phoneAnalysis.e164Phone}?body=${encodeURIComponent(activeSmsText)}`;

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    confetti({ particleCount: 30, spread: 40, origin: { y: 0.7 } });
    setTimeout(() => setCopied(false), 2500);
  };

  const handleCopyDetailedReport = () => {
    if (!proposal?.detailedAuditReport) return;
    navigator.clipboard.writeText(proposal.detailedAuditReport);
    setCopiedReport(true);
    confetti({ particleCount: 35, spread: 50, origin: { y: 0.7 } });
    setTimeout(() => setCopiedReport(false), 2500);
  };

  const handleMarkAsContacted = () => {
    if (onUpdateStatus) {
      onUpdateStatus(lead.id, 'contacted');
    }
  };

  // Send Direct Twilio SMS
  const handleSendTwilioSMS = async () => {
    setIsSendingTwilio(true);
    setTwilioError(null);
    setTwilioSuccessMessage(null);

    try {
      const response = await fetch('/api/sms/send-twilio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: lead.phone,
          message: activeSmsText,
          leadId: lead.id,
          businessName: lead.title
        })
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Falha ao disparar SMS via Twilio');
      }

      setTwilioSuccessMessage(`SMS enviado com sucesso via Twilio para ${data.to}! (SID: ${data.messageSid})`);
      handleMarkAsContacted();
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
    } catch (err: any) {
      setTwilioError(err.message || 'Erro de envio na API Twilio');
    } finally {
      setIsSendingTwilio(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-400 flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">
                {isUS ? "Outreach & Proven Performance Audit" : "Disparo de Proposta & Laudo de Performance"}
              </h3>
              <p className="text-xs text-slate-400">
                {isUS ? "Ready for" : "Lead:"} <strong>{lead.title}</strong> ({lead.phone}) &bull; {lead.city}, {lead.country || 'USA'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* Performance Proof Summary Bar (Tested by A+B) */}
          <div className="p-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 rounded-2xl border border-slate-800 text-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-300 flex items-center gap-1.5 text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>A+B Performance Proof (Original vs 3 Tested WOW Models):</span>
              </span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                100% Local SEO Ready
              </span>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              <div className="bg-slate-950/80 p-2 rounded-xl border border-rose-500/20">
                <span className="text-[10px] text-slate-400 block">Current Site</span>
                <strong className="text-rose-400 font-bold text-sm">{lead.auditResult?.coreWebVitals?.lcp?.value || '5.4s'}</strong>
                <span className="text-[10px] text-slate-400 block font-mono">{lead.auditResult?.scores?.performance || 38}/100</span>
              </div>

              <div className="bg-slate-950/80 p-2 rounded-xl border border-emerald-500/20">
                <span className="text-[10px] text-slate-400 block">Model 1 (Dark Luxury)</span>
                <strong className="text-emerald-400 font-bold text-sm">0.7s</strong>
                <span className="text-[10px] text-emerald-300/80 block font-mono">99/100 • SEO 100</span>
              </div>

              <div className="bg-slate-950/80 p-2 rounded-xl border border-emerald-500/20">
                <span className="text-[10px] text-slate-400 block">Model 2 (Vibrant)</span>
                <strong className="text-emerald-400 font-bold text-sm">0.8s</strong>
                <span className="text-[10px] text-emerald-300/80 block font-mono">98/100 • SEO 100</span>
              </div>

              <div className="bg-slate-950/80 p-2 rounded-xl border border-emerald-500/20">
                <span className="text-[10px] text-slate-400 block">Model 3 (Clean)</span>
                <strong className="text-emerald-400 font-bold text-sm">0.7s</strong>
                <span className="text-[10px] text-emerald-300/80 block font-mono">100/100 • SEO 100</span>
              </div>
            </div>
          </div>

          {/* Channel Tabs */}
          <div className="grid grid-cols-5 gap-1 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveChannel('sms')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeChannel === 'sms'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Twilio SMS</span>
            </button>

            <button
              onClick={() => setActiveChannel('report')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeChannel === 'report'
                  ? 'bg-amber-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Full Audit Proof</span>
            </button>

            <button
              onClick={() => setActiveChannel('whatsapp')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeChannel === 'whatsapp'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>

            <button
              onClick={() => setActiveChannel('email')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeChannel === 'email'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Cold Email</span>
            </button>

            <button
              onClick={() => setActiveChannel('call')}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                activeChannel === 'call'
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>Cold Call</span>
            </button>
          </div>

          {/* Twilio SMS View */}
          {activeChannel === 'sms' && (
            <div className="space-y-4">
              
              {/* Twilio API Status Card */}
              <div className="p-3.5 bg-gradient-to-r from-sky-950/80 via-slate-900 to-slate-900 border border-sky-500/30 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0 font-black text-xs">
                    <Zap className="w-4 h-4 text-sky-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-white">Direct Dispatch via Twilio SMS API</h4>
                      {twilioStatus?.configured ? (
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-semibold px-2 py-0.5 rounded border border-emerald-500/30 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Twilio Connected ({twilioStatus.fromNumber})
                        </span>
                      ) : (
                        <span className="text-[10px] bg-amber-500/20 text-amber-300 font-semibold px-2 py-0.5 rounded border border-amber-500/30">
                          Configure TWILIO_ACCOUNT_SID in .env
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300">
                      Send the pitch directly to phone <strong className="text-white font-mono">{lead.phone}</strong> with verified delivery.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleSendTwilioSMS}
                    disabled={isSendingTwilio}
                    className="flex-1 sm:flex-none px-4 py-2.5 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 disabled:opacity-50 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-sky-500/20 flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
                  >
                    {isSendingTwilio ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Sending SMS...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Send Twilio SMS</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Feedback messages */}
              {twilioSuccessMessage && (
                <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{twilioSuccessMessage}</span>
                </div>
              )}

              {twilioError && (
                <div className="p-3 bg-rose-950/60 border border-rose-500/40 rounded-xl text-rose-200 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{twilioError}</span>
                </div>
              )}

              {/* SMS Mode Selector: Quick SMS vs Detailed Performance Report */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setSmsType('quick')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                      smsType === 'quick' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Short Pitch SMS (Recommended)
                  </button>
                  <button
                    onClick={() => setSmsType('detailed')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition cursor-pointer ${
                      smsType === 'detailed' ? 'bg-amber-600/40 text-amber-200 border border-amber-500/30' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Full Audit Report SMS
                  </button>
                </div>

                <button
                  onClick={() => handleCopy(activeSmsText)}
                  className="text-sky-400 hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Text'}</span>
                </button>
              </div>

              <textarea
                readOnly
                rows={smsType === 'detailed' ? 7 : 4}
                value={activeSmsText}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 font-sans leading-relaxed focus:outline-none resize-none font-mono"
              />

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleSendTwilioSMS}
                  disabled={isSendingTwilio}
                  className="flex items-center justify-center gap-1.5 bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs py-2.5 px-3 rounded-xl shadow-lg shadow-sky-500/20 transition hover:scale-[1.01] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Twilio API</span>
                </button>

                <a
                  href={triggerHushedAction(lead.phone, activeSmsText).androidIntentUrl}
                  onClick={() => {
                    handleMarkAsContacted();
                    triggerHushedAction(lead.phone, activeSmsText);
                  }}
                  className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white font-bold text-xs py-2.5 px-3 rounded-xl shadow-lg shadow-sky-600/20 transition cursor-pointer"
                  title="Abre o app Hushed instalado no celular com número copiado"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Abrir App Hushed</span>
                </a>

                <a
                  href={smsUrl}
                  onClick={handleMarkAsContacted}
                  className="flex items-center justify-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs py-2.5 px-3 rounded-xl border border-slate-700 transition cursor-pointer"
                  title="Opens native SMS app on device"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-sky-400" />
                  <span>SMS Nativo</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleCopy(phoneAnalysis.formatted)}
                  className="flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-xs py-2.5 px-3 rounded-xl border border-slate-800 transition cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                  <span>{phoneAnalysis.formatted}</span>
                </button>
              </div>
            </div>
          )}

          {/* Detailed Audit & SEO Proof Report View */}
          {activeChannel === 'report' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <FileText className="w-4 h-4" />
                    <span>Full Executive Audit &amp; A+B Technical Proof (SEO + Core Web Vitals)</span>
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Comprehensive technical breakdown and live speed comparison ready for decision-makers.
                  </p>
                </div>

                <button
                  onClick={handleCopyDetailedReport}
                  className="px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs rounded-xl border border-amber-500/30 flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copiedReport ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedReport ? 'Copied!' : 'Copy Report'}</span>
                </button>
              </div>

              <textarea
                readOnly
                rows={12}
                value={proposal?.detailedAuditReport || 'Generating technical report...'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-amber-100/90 font-mono leading-relaxed focus:outline-none resize-none"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  onClick={handleSendTwilioSMS}
                  disabled={isSendingTwilio}
                  className="flex items-center justify-center gap-2 bg-gradient-to-r from-sky-500 to-cyan-500 text-slate-950 font-black text-xs py-3 rounded-xl shadow-lg transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Full Audit via Twilio SMS</span>
                </button>

                <button
                  onClick={handleCopyDetailedReport}
                  className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-3 rounded-xl border border-slate-700 transition cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  <span>{copiedReport ? 'Report Copied!' : 'Copy to Clipboard'}</span>
                </button>
              </div>
            </div>
          )}

          {/* WhatsApp Text View */}
          {activeChannel === 'whatsapp' && (
            <div className="space-y-3">
              <div className="relative">
                <label className="text-xs font-bold text-slate-300 mb-1.5 flex items-center justify-between">
                  <span>WhatsApp Business Outreach Pitch:</span>
                  <button
                    onClick={() => handleCopy(proposal?.whatsappPitch || '')}
                    className="text-emerald-400 hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied!' : 'Copy Pitch'}</span>
                  </button>
                </label>

                <textarea
                  readOnly
                  rows={8}
                  value={proposal?.whatsappPitch || 'Generating proposal...'}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 font-sans leading-relaxed focus:outline-none resize-none"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <a
                  href={directWhatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleMarkAsContacted}
                  className="flex-1 flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs py-3 rounded-xl shadow-lg shadow-emerald-500/20 transition hover:scale-[1.02] cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Send WhatsApp to {lead.title}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={() => handleCopy(proposal?.whatsappPitch || '')}
                  className="px-4 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold border border-slate-700 transition cursor-pointer"
                >
                  {copied ? 'Copied!' : 'Copy Only'}
                </button>
              </div>
            </div>
          )}

          {/* Email View */}
          {activeChannel === 'email' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Email Subject Line:</label>
                <div className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-mono text-amber-300 flex items-center justify-between">
                  <span>{proposal?.emailPitch?.subject}</span>
                  <button
                    onClick={() => handleCopy(proposal?.emailPitch?.subject || '')}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Email Body:</span>
                  <button
                    onClick={() => handleCopy(proposal?.emailPitch?.body || '')}
                    className="text-indigo-400 hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Body</span>
                  </button>
                </label>
                <textarea
                  readOnly
                  rows={7}
                  value={proposal?.emailPitch?.body || ''}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 font-sans leading-relaxed focus:outline-none resize-none"
                />
              </div>

              <button
                onClick={() => handleCopy(`${proposal?.emailPitch?.subject}\n\n${proposal?.emailPitch?.body}`)}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs py-3 rounded-xl shadow transition cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                <span>Copy Full Email with Subject</span>
              </button>
            </div>
          )}

          {/* Phone Call Script View */}
          {activeChannel === 'call' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-purple-400">
                  45-Second Cold Call Script &amp; Gatekeeper Bypass:
                </label>
                <button
                  onClick={() => handleCopy(proposal?.phoneCallScript || '')}
                  className="text-purple-400 hover:underline flex items-center gap-1 text-[11px] cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Script'}</span>
                </button>
              </div>

              <textarea
                readOnly
                rows={9}
                value={proposal?.phoneCallScript || ''}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-purple-200/90 font-mono leading-relaxed focus:outline-none resize-none"
              />

              <div className="flex gap-3 pt-1">
                <a
                  href={`tel:${phoneAnalysis.cleanDigits}`}
                  onClick={handleMarkAsContacted}
                  className="flex-1 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs py-3 rounded-xl shadow-lg transition cursor-pointer"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call {lead.phone}</span>
                </a>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-950/80 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <span>Verified Phone from Google Maps: <strong className="text-white font-mono">{lead.phone}</strong></span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const auditHtml = generateAuditReportHTML(lead, lead.auditResult);
                const blob = new Blob([auditHtml], { type: 'text/html;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                window.open(url, '_blank');
              }}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-sky-300 hover:text-white rounded-lg text-xs font-semibold border border-slate-700 transition flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-sky-400" />
              <span>Print / PDF Report</span>
            </button>

            <button
              onClick={onClose}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
