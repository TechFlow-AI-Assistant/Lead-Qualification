import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Sliders,
  ShieldCheck,
  Globe,
  UserCheck,
  Briefcase,
  Save,
  RotateCcw,
} from 'lucide-react';
import {
  Lead,
  LeadQualification,
  QualificationCriterion,
} from '../types';
import {
  computeTransparentFitScore,
  createDefaultQualification,
  DEFAULT_QUALIFICATION_CRITERIA,
  getWebsiteDisplayInfo,
} from '../utils/qualification';

interface QualificationModalProps {
  isOpen: boolean;
  lead: Lead | null;
  criteria: QualificationCriterion[];
  onClose: () => void;
  onSaveQualification: (leadId: string, qualification: LeadQualification, updatedCriteria?: QualificationCriterion[]) => void;
}

export const QualificationModal: React.FC<QualificationModalProps> = ({
  isOpen,
  lead,
  criteria,
  onClose,
  onSaveQualification,
}) => {
  const [form, setForm] = useState<LeadQualification | null>(null);
  const [localCriteria, setLocalCriteria] = useState<QualificationCriterion[]>(criteria);
  const [showCriteriaEditor, setShowCriteriaEditor] = useState<boolean>(false);

  useEffect(() => {
    if (lead) {
      setForm(createDefaultQualification(lead));
    }
    setLocalCriteria(criteria.length > 0 ? criteria : DEFAULT_QUALIFICATION_CRITERIA);
  }, [lead, criteria, isOpen]);

  if (!isOpen || !lead || !form) return null;

  const previewLead: Lead = { ...lead, qualification: form };
  const breakdown = computeTransparentFitScore(previewLead, localCriteria);
  const websiteInfo = getWebsiteDisplayInfo(previewLead);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveQualification(
      lead.id,
      {
        ...form,
        updatedAt: new Date().toISOString(),
      },
      localCriteria
    );
    onClose();
  };

  const handleResetCriteria = () => {
    setLocalCriteria(DEFAULT_QUALIFICATION_CRITERIA);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Qualificação Comercial TechFlow — {lead.title}
              </h3>
              <p className="text-xs text-slate-400">
                {lead.category} • {lead.city}{lead.state ? `, ${lead.state}` : ''} • Fonte: {lead.sourceProvider || 'Google Places API'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 overflow-y-auto flex-1 space-y-5 text-xs">
          {/* Website Source Transparency */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-indigo-400" />
                <span>Website na Fonte &amp; Conferência:</span>
              </span>
              <span className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                websiteInfo.isMissingInSource
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
              }`}>
                {websiteInfo.label}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Status atual: <strong className="text-slate-200">{websiteInfo.verifiedLabel}</strong>.
              Empresa sem site informado na fonte <strong>não</strong> é classificada automaticamente como bom cliente, e quantidade de avaliações ({lead.reviewCount} na fonte) <strong>não</strong> comprova faturamento ou orçamento.
            </p>
          </div>

          {/* Qualification Fields Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Adequação ao Público do TechFlow
              </label>
              <select
                value={form.techflowFit}
                onChange={(e) => setForm({ ...form, techflowFit: e.target.value as LeadQualification['techflowFit'] })}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="indefinido">Desconhecido / Ainda não avaliado</option>
                <option value="adequado">Adequado ao público do TechFlow</option>
                <option value="parcial">Parcialmente adequado</option>
                <option value="nao_adequado">Não adequado</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Website Encontrado e Conferido
              </label>
              <select
                value={form.websiteVerifiedStatus}
                onChange={(e) => setForm({ ...form, websiteVerifiedStatus: e.target.value as LeadQualification['websiteVerifiedStatus'] })}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="not_informed">Website não informado na fonte</option>
                <option value="pending_check">Informado na fonte (aguardando conferência)</option>
                <option value="verified_working">Website conferido e ativo</option>
                <option value="verified_unreachable">Website inacessível / fora do ar</option>
                <option value="social_only">Apenas rede social / diretório</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                URL Conferida Independentemente (se aplicável)
              </label>
              <input
                type="text"
                value={form.verifiedWebsiteUrl || ''}
                onChange={(e) => setForm({ ...form, verifiedWebsiteUrl: e.target.value })}
                placeholder="https://..."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Data da Conferência do Website
              </label>
              <input
                type="date"
                value={(form.websiteCheckedAt || '').slice(0, 10)}
                onChange={(e) => setForm({ ...form, websiteCheckedAt: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-slate-300 mb-1">
                Problema Concreto Observado
              </label>
              <input
                type="text"
                value={form.observedProblem}
                onChange={(e) => setForm({ ...form, observedProblem: e.target.value })}
                placeholder="Ex.: Site não abre em HTTPS, LCP de 6.2s no PageSpeed ou ausência confirmada de site oficial..."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Evidência Verificável
              </label>
              <input
                type="text"
                value={form.evidence}
                onChange={(e) => setForm({ ...form, evidence: e.target.value })}
                placeholder="Ex.: PageSpeed mobile 38/100 em URL X, ou verificação manual..."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Data da Evidência
              </label>
              <input
                type="date"
                value={form.evidenceDate}
                onChange={(e) => setForm({ ...form, evidenceDate: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Serviço Potencialmente Adequado
              </label>
              <select
                value={form.recommendedService}
                onChange={(e) => setForm({ ...form, recommendedService: e.target.value as LeadQualification['recommendedService'] })}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="indefinido">Indefinido</option>
                <option value="landing_page">Landing Page</option>
                <option value="website_completo">Website Completo</option>
                <option value="chatbot_techflow">Chatbot / Captação TechFlow</option>
                <option value="pacote_recorrente">Website + Serviço Recorrente</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Contato Comercial Disponível
              </label>
              <input
                type="text"
                value={form.commercialContactAvailable}
                onChange={(e) => setForm({ ...form, commercialContactAvailable: e.target.value })}
                placeholder="Telefone listado, email encontrado no site, formulário..."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>Acesso ao Decisor</span>
              </label>
              <select
                value={form.decisionMakerAccess}
                onChange={(e) => setForm({ ...form, decisionMakerAccess: e.target.value as LeadQualification['decisionMakerAccess'] })}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="desconhecido">Desconhecido</option>
                <option value="nao_identificado">Não identificado</option>
                <option value="gatekeeper">Apenas recepção / gatekeeper</option>
                <option value="decisor_identificado">Decisor identificado</option>
                <option value="contato_direto_decisor">Contato direto com decisor</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Nome do Decisor (quando conhecido)
              </label>
              <input
                type="text"
                value={form.decisionMakerName || ''}
                onChange={(e) => setForm({ ...form, decisionMakerName: e.target.value })}
                placeholder="Deixe vazio se desconhecido"
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Prioridade Comercial
              </label>
              <select
                value={form.commercialPriority}
                onChange={(e) => setForm({ ...form, commercialPriority: e.target.value as LeadQualification['commercialPriority'] })}
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="alta">Alta</option>
                <option value="media">Média</option>
                <option value="baixa">Baixa</option>
                <option value="descartado">Descartado</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Justificativa da Prioridade
              </label>
              <input
                type="text"
                value={form.priorityJustification}
                onChange={(e) => setForm({ ...form, priorityJustification: e.target.value })}
                placeholder="Motivo objetivo da prioridade escolhida..."
                className="w-full bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Transparent Scoring & Manual Override */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Pontuação Transparente de Triagem</span>
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">{breakdown.disclaimer}</p>
              </div>
              <div className="flex items-center gap-2">
                <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-right">
                  <span className="text-[10px] text-slate-400 block">Índice de Triagem</span>
                  <strong className="text-sm font-mono text-amber-300">
                    {breakdown.score === null ? 'Desconhecido' : `${breakdown.score}/100`}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCriteriaEditor(!showCriteriaEditor)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1 cursor-pointer"
                >
                  <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                  <span>{showCriteriaEditor ? 'Ocultar Critérios' : 'Editar Critérios'}</span>
                </button>
              </div>
            </div>

            {/* Criteria Breakdown */}
            <div className="space-y-1.5">
              {breakdown.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900/70 border border-slate-800/70"
                >
                  <div className="flex items-start gap-2">
                    {item.status === 'met' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : item.status === 'not_met' ? (
                      <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                    ) : (
                      <HelpCircle className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-200">{item.label}</div>
                      <div className="text-[11px] text-slate-400">{item.reason}</div>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-300 shrink-0">
                    {item.status === 'unknown' ? 'Desconhecido' : `${item.earned}/${item.weight}`}
                  </span>
                </div>
              ))}
            </div>

            {/* Editable Criteria Weights */}
            {showCriteriaEditor && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-300">Pesos dos Critérios de Triagem (Editável)</span>
                  <button
                    type="button"
                    onClick={handleResetCriteria}
                    className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Restaurar Padrão</span>
                  </button>
                </div>
                {localCriteria.map((c, idx) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 bg-slate-900 p-2 rounded-lg">
                    <label className="flex items-center gap-2 text-slate-200 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={c.enabled}
                        onChange={(e) => {
                          const next = [...localCriteria];
                          next[idx] = { ...c, enabled: e.target.checked };
                          setLocalCriteria(next);
                        }}
                      />
                      <span>{c.label}</span>
                    </label>
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400">Peso:</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={c.weight}
                        onChange={(e) => {
                          const next = [...localCriteria];
                          next[idx] = { ...c, weight: Number(e.target.value) || 0 };
                          setLocalCriteria(next);
                        }}
                        className="w-16 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Manual Review Override */}
            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.manualOverride)}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      manualOverride: e.target.checked,
                      manualFitScore: e.target.checked ? form.manualFitScore ?? breakdown.score ?? 50 : null,
                    })
                  }
                />
                <span>Revisar classificação manualmente (override do índice)</span>
              </label>

              {form.manualOverride && (
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Nota manual (0-100):</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.manualFitScore ?? 50}
                    onChange={(e) => setForm({ ...form, manualFitScore: Number(e.target.value) })}
                    className="w-20 bg-slate-900 border border-amber-500/40 rounded-lg px-2 py-1 text-amber-300 font-mono font-bold"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Qualificação</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
