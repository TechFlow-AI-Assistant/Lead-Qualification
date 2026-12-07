import { Lead, SearchRound } from '../types';
import { analyzePhoneNumber } from '../utils/phoneValidator';
import { normalizePhoneDigits } from '../utils/deduplication';
import {
  classifyPerformanceBand,
  getAuditStatusLabel,
  isAuditFailureStatus,
  suggestServiceTruthfully,
} from '../utils/auditQueue';
import {
  computeTransparentFitScore,
  createDefaultFinancials,
  getDefaultCurrencyForLead,
  getStageMeta,
  getWebsiteDisplayInfo,
  normalizePipelineStage,
} from '../utils/qualification';

export interface CsvExportOptions {
  mode?: 'round' | 'selected' | 'consolidated';
  round?: SearchRound | null;
  filename?: string;
}

/**
 * Neutralizes spreadsheet formula injection (leading =, +, -, @, \t, \r after optional whitespace)
 * while preserving international phone numbers cleanly as text in Excel (leading apostrophe ').
 */
export function sanitizeCsvCellValue(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  const str = String(raw);
  if (!str) return '';
  if (/^[\s]*[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function escapeCsvCell(raw: unknown): string {
  const safe = sanitizeCsvCellValue(raw);
  const doubledQuotes = safe.replace(/"/g, '""');
  return `"${doubledQuotes}"`;
}

function slugifyPart(val: string, fallback: string): string {
  const clean = (val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || fallback;
}

export function buildRoundCsvFilename(round?: SearchRound | null): string {
  const datePart =
    round?.executedAt && !round.isLegacyRound
      ? round.executedAt.slice(0, 10)
      : new Date().toISOString().slice(0, 10);
  if (!round) {
    return `techflow-rodada-${datePart}.csv`;
  }
  const nicho = slugifyPart(round.filters?.category || 'nicho', 'nicho');
  const cidade = slugifyPart(round.filters?.city || 'cidade', 'cidade');
  const batchSlug = slugifyPart(round.batchId, 'rodada');
  return `${nicho}-${cidade}-${datePart}-${batchSlug}.csv`;
}

export function buildConsolidatedCsvFilename(): string {
  const datePart = new Date().toISOString().slice(0, 10);
  return `techflow-base-consolidada-${datePart}.csv`;
}

export function buildSelectedCsvFilename(): string {
  const datePart = new Date().toISOString().slice(0, 10);
  return `techflow-selecionados-${datePart}.csv`;
}

function formatRoundStatusLabel(lead: Lead, round?: SearchRound | null): string {
  const stage = normalizePipelineStage(lead.proposalStatus);
  if (stage === 'nao_contatar') return 'Bloqueado (Não Contatar)';
  if (round && Array.isArray(lead.roundParticipations)) {
    const entry = lead.roundParticipations.find((p) => p.batchId === round.batchId);
    if (entry) {
      switch (entry.statusInRound) {
        case 'new':
          return 'Novo';
        case 'reencountered':
          return 'Reencontrado';
        case 'inconclusive_branch':
          return 'Possível Filial / Revisar';
        case 'blocked_dnc':
          return 'Bloqueado (Não Contatar)';
        case 'legacy':
          return 'Legado';
      }
    }
  }
  if (lead.dedupeStatus === 'reencountered') return 'Reencontrado';
  if (lead.dedupeStatus === 'inconclusive_branch') return 'Possível Filial / Revisar';
  if (lead.sourceBatchId === 'legacy_imported') return 'Legado';
  return 'Novo';
}

function formatRoundParamsSummary(round?: SearchRound | null, lead?: Lead): string {
  if (round) {
    if (round.isLegacyRound) {
      return 'Rodada legada (parâmetros originais não registrados)';
    }
    const filters = round.filters || ({} as SearchRound['filters']);
    const wf = filters.onlyWithoutWebsite
      ? 'Sem website'
      : filters.onlyWithWebsite
      ? 'Com website'
      : 'Todos';
    const loc = `${filters.city || ''}${filters.state ? '/' + filters.state : ''}${
      filters.neighborhood ? ' (' + filters.neighborhood + ')' : ''
    }`;
    const dt = round.executedAt ? round.executedAt.slice(0, 16).replace('T', ' ') : 'Sem data';
    return `${filters.category || ''} | ${loc} | Filtro: ${wf} | ${dt} | Sol:${round.requestedCount ?? '-'} Ret:${round.returnedCount ?? 0}`;
  }
  return lead?.sourceBatchId ? `Rodada: ${lead.sourceBatchId}` : '';
}

function getLastConfirmedContactText(lead: Lead): string {
  const confirmed = (lead.history || []).filter(
    (h) => h.type === 'outreach_confirmed' || h.confirmedSent === true
  );
  if (confirmed.length === 0) return '';
  const latest = confirmed[confirmed.length - 1];
  const datePart = latest.date ? latest.date.slice(0, 16).replace('T', ' ') : '';
  return [datePart, latest.channel || ''].filter(Boolean).join(' | ');
}

export function buildLeadsCsvContent(leads: Lead[], options: CsvExportOptions = {}): string {
  const { mode = 'consolidated', round = null } = options;

  const headers = [
    'ID do Lead',
    'Place ID',
    'Batch ID (Rodada)',
    'Rodadas Associadas',
    'Parâmetros da Rodada',
    'Novo / Reencontrado na Rodada',
    'Empresa',
    'Segmento / Nicho',
    'Endereço',
    'Bairro',
    'Cidade',
    'Estado',
    'País',
    'Website',
    'Status Website',
    'Telefone Original',
    'Telefone Normalizado',
    'Validação Telefone',
    'Email',
    'Fonte do Email',
    'Link Google Maps',
    'Fonte dos Dados',
    'Notas e Observações',
    'Status Auditoria PageSpeed',
    'Erro Auditoria PageSpeed',
    'URL Auditada',
    'URL Final Auditada',
    'Estratégia Auditoria',
    'Data Auditoria',
    'Nota Performance (Lab)',
    'Classificação Técnica',
    'Nota SEO (Lab)',
    'LCP (Lab)',
    'CLS (Lab)',
    'TBT (Lab)',
    'CrUX Dados de Campo',
    'Diagnósticos Principais',
    'Pontuação Comercial (Triagem)',
    'Motivos de Priorização',
    'Serviço Sugerido',
    'Revisão Manual',
    'Etapa do Funil',
    'Último Contato Confirmado',
    'Próxima Ação',
    'Não Contatar',
    'Moeda',
    'Valor Proposto',
    'Valor Recebido',
  ];

  const rows = leads.map((lead) => {
    const pAnalysis = analyzePhoneNumber(lead.phone, lead.country);
    const phoneNormDigits = normalizePhoneDigits(lead.phone);
    const phoneNormText =
      phoneNormDigits.length === 10 ? `+1${phoneNormDigits}` : phoneNormDigits || '';

    const webInfo = getWebsiteDisplayInfo(lead);
    const stage = normalizePipelineStage(lead.proposalStatus);
    const stageMeta = getStageMeta(stage);
    const financials = createDefaultFinancials(lead, getDefaultCurrencyForLead(lead, 'USD'));
    const q = lead.qualification;
    const perfBand = classifyPerformanceBand(lead);
    const commercial = computeTransparentFitScore(lead);

    const hasCompletedAudit = lead.auditStatus === 'completed' && Boolean(lead.auditResult);
    const audit = hasCompletedAudit ? lead.auditResult! : undefined;

    const perfCell =
      hasCompletedAudit && typeof audit?.scores?.performance === 'number'
        ? `${audit.scores.performance}/100`
        : isAuditFailureStatus(lead.auditStatus)
        ? `Falha (${getAuditStatusLabel(lead.auditStatus)})`
        : '';

    const seoCell =
      hasCompletedAudit && typeof audit?.scores?.seo === 'number'
        ? `${audit.scores.seo}/100`
        : '';

    const allRoundIds = Array.from(
      new Set([
        ...(Array.isArray(lead.roundIds) ? lead.roundIds : []),
        ...(lead.sourceBatchId ? [lead.sourceBatchId] : []),
      ])
    ).filter(Boolean);

    const batchIdColumn =
      mode === 'round' && round ? round.batchId : allRoundIds.join(' | ');

    const diagSummary = audit?.diagnostics?.length
      ? audit.diagnostics.slice(0, 3).map((d) => d.title).join(' | ')
      : '';

    const combinedNotes = [lead.notes, lead.dedupeNote, q?.manualReviewNote]
      .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      .join(' | ');

    const prioritizationReasons = [
      typeof q?.priorityJustification === 'string' ? q.priorityJustification : '',
      typeof q?.observedProblem === 'string' ? q.observedProblem : '',
      typeof q?.evidence === 'string' && q.evidence.trim()
        ? `Evidência: ${q.evidence}${q.evidenceDate ? ` (${q.evidenceDate})` : ''}`
        : '',
    ]
      .filter((x) => Boolean(x && x.trim()))
      .join(' | ');

    return [
      lead.id,
      lead.placeId || '',
      batchIdColumn,
      allRoundIds.join(' | '),
      formatRoundParamsSummary(round, lead),
      formatRoundStatusLabel(lead, round),
      lead.title,
      lead.category,
      lead.address,
      lead.neighborhood || '',
      lead.city,
      lead.state || '',
      lead.country || 'USA',
      webInfo.isMissingInSource ? 'Website não informado na fonte' : webInfo.label,
      webInfo.verifiedLabel,
      lead.phone || '',
      phoneNormText,
      lead.phone
        ? pAnalysis.formatValid
          ? `Formato válido | Não confirmado | ${pAnalysis.lineTypeLabel}`
          : 'Formato não padronizado | Não confirmado'
        : 'Não informado',
      lead.email || '',
      lead.email ? lead.emailSource || 'Registrado no cadastro' : '',
      lead.googleMapsUrl || '',
      lead.sourceProvider || 'Google Places API (New)',
      combinedNotes,
      getAuditStatusLabel(lead.auditStatus),
      isAuditFailureStatus(lead.auditStatus) ? lead.auditError || 'Falha sem métrica' : '',
      audit?.url || '',
      audit?.finalUrl || '',
      audit?.strategy || '',
      audit?.analyzedAt || '',
      perfCell,
      perfBand.label,
      seoCell,
      audit?.coreWebVitals?.lcp?.value || '',
      audit?.coreWebVitals?.cls?.value || '',
      audit?.coreWebVitals?.tbt?.value || '',
      audit
        ? audit.fieldData?.available
          ? `Disponível (${audit.fieldData.overallCategory || 'Medido'})`
          : 'Sem dados de campo (CrUX insuficiente)'
        : '',
      diagSummary,
      commercial.score === null ? 'Desconhecido' : `${commercial.score}/100`,
      prioritizationReasons,
      suggestServiceTruthfully(lead),
      q?.manualOverride || q?.problemConfirmedManually ? 'Sim' : 'Não',
      stageMeta.label,
      getLastConfirmedContactText(lead),
      [lead.nextAction, lead.nextActionDate].filter(Boolean).join(' | '),
      stage === 'nao_contatar' ? 'Sim' : 'Não',
      financials.currency,
      String(financials.proposedValue ?? 0),
      String(financials.receivedValue ?? 0),
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export interface ExportedFileResult {
  filename: string;
  content: string;
  rowCount: number;
  blobUrl: string;
}

/**
 * Triggers a browser file download without immediately revoking the Blob URL,
 * preventing Chrome / embedded iframes from aborting the asynchronous download.
 */
export function triggerBrowserFileDownload(
  content: string | Blob,
  filename: string,
  mimeType: string = 'text/csv;charset=utf-8;'
): string {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  window.setTimeout(() => {
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }, 1000);
  window.setTimeout(() => {
    URL.revokeObjectURL(blobUrl);
  }, 60000);
  return blobUrl;
}

export function exportLeadsToCSV(
  leads: Lead[],
  filenameOrOptions?: string | CsvExportOptions
): ExportedFileResult | null {
  if (!leads || leads.length === 0) return null;

  const options: CsvExportOptions =
    typeof filenameOrOptions === 'string'
      ? { filename: filenameOrOptions }
      : filenameOrOptions || {};

  const csvContent = buildLeadsCsvContent(leads, options);
  const resolvedFilename =
    options.filename ||
    (options.mode === 'round'
      ? buildRoundCsvFilename(options.round)
      : options.mode === 'selected'
      ? buildSelectedCsvFilename()
      : buildConsolidatedCsvFilename());

  const finalFilename = resolvedFilename.toLowerCase().endsWith('.csv')
    ? resolvedFilename
    : `${resolvedFilename}.csv`;

  const blobUrl = triggerBrowserFileDownload(csvContent, finalFilename, 'text/csv;charset=utf-8;');
  return {
    filename: finalFilename,
    content: csvContent,
    rowCount: leads.length,
    blobUrl,
  };
}

export function exportLeadsToJSON(leads: Lead[]) {
  if (!leads || leads.length === 0) return;
  const payload = {
    exportedAt: new Date().toISOString(),
    attributionNotice:
      'Dados oriundos da Google Places API (New) / Google PageSpeed Insights API v5 e registros operacionais internos. Respeite os termos de uso, retenção e opt-out (não contatar).',
    total: leads.length,
    leads: leads.map((l) => ({
      ...l,
      normalizedStage: normalizePipelineStage(l.proposalStatus),
    })),
  };
  const jsonStr = JSON.stringify(payload, null, 2);
  triggerBrowserFileDownload(
    jsonStr,
    `techflow_leads_backup_${Date.now()}.json`,
    'application/json;charset=utf-8;'
  );
}
