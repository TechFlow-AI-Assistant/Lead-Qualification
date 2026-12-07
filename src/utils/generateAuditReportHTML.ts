import { Lead, PageSpeedAudit, GeneratedLandingPagesData } from '../types';

export function generateAuditReportHTML(
  lead: Lead,
  audit?: PageSpeedAudit,
  generatedLps?: GeneratedLandingPagesData
): string {
  const perfScore = typeof audit?.scores?.performance === 'number' ? audit.scores.performance : null;
  const seoScore = typeof audit?.scores?.seo === 'number' ? audit.scores.seo : null;
  const accessibilityScore = typeof audit?.scores?.accessibility === 'number' ? audit.scores.accessibility : null;
  const bestPracticesScore = typeof audit?.scores?.bestPractices === 'number' ? audit.scores.bestPractices : null;
  const lcp = audit?.coreWebVitals?.lcp?.value ?? 'N/A';
  const fcp = audit?.coreWebVitals?.fcp?.value ?? 'N/A';
  const tbt = audit?.coreWebVitals?.tbt?.value ?? 'N/A';
  const cls = audit?.coreWebVitals?.cls?.value ?? 'N/A';
  const speedIndex = audit?.coreWebVitals?.speedIndex?.value ?? 'N/A';
  const ttfb = audit?.coreWebVitals?.ttfb?.value ?? 'N/A';

  const testedUrl = audit?.url || lead.website || 'Não informado';
  const finalUrl = audit?.finalUrl && audit.finalUrl !== testedUrl ? audit.finalUrl : null;
  const analyzedAt = audit?.analyzedAt
    ? new Date(audit.analyzedAt).toLocaleString('pt-BR')
    : 'Não executado';
  const deviceLabel = audit?.strategy === 'desktop' ? 'Desktop' : 'Mobile';
  const sourceLabel = audit?.measurementSource || 'Google PageSpeed Insights API v5';

  // Check if any published demo URL has a REAL measurement
  const measuredDemo = Object.values(lead.demoMeasurements || {}).find((m) => Boolean(m));
  const publishedUrl = lead.publishedDemoUrl;

  const fieldDataHtml = audit?.fieldData?.available
    ? `
      <div class="field-box">
        <div class="field-title">Dados Reais de Usuários (CrUX — Chrome User Experience Report)</div>
        <p style="font-size: 12px; color: #CBD5E1; margin-bottom: 12px;">
          Origem: ${audit.fieldData.originFallback ? 'Domínio/Origem agregada (tráfego específico da URL insuficiente)' : 'URL exata'} &bull; Classificação geral: <strong>${escapeHtml(audit.fieldData.overallCategory || 'N/A')}</strong>
        </p>
        <div class="field-grid">
          <div><span>LCP (p75):</span> <strong>${audit.fieldData.metrics?.lcp?.percentile != null ? `${(audit.fieldData.metrics.lcp.percentile / 1000).toFixed(2)}s` : 'N/A'}</strong></div>
          <div><span>INP (p75):</span> <strong>${audit.fieldData.metrics?.inp?.percentile != null ? `${audit.fieldData.metrics.inp.percentile}ms` : 'N/A'}</strong></div>
          <div><span>CLS (p75):</span> <strong>${audit.fieldData.metrics?.cls?.percentile != null ? (audit.fieldData.metrics.cls.percentile / 100).toFixed(2) : 'N/A'}</strong></div>
          <div><span>FCP (p75):</span> <strong>${audit.fieldData.metrics?.fcp?.percentile != null ? `${(audit.fieldData.metrics.fcp.percentile / 1000).toFixed(2)}s` : 'N/A'}</strong></div>
        </div>
      </div>`
    : `
      <div class="field-box muted">
        <div class="field-title">Dados Reais de Usuários (CrUX)</div>
        <p style="font-size: 12px; color: #94A3B8;">
          ${escapeHtml(audit?.fieldData?.reasonIfUnavailable || 'Dados de campo reais (CrUX) insuficientes para esta URL. Os indicadores abaixo referem-se exclusivamente a testes de laboratório (Lighthouse).')}
        </p>
      </div>`;

  const diagnosticsHtml =
    audit?.diagnostics && audit.diagnostics.length > 0
      ? `
    <h3 style="font-size: 15px; font-weight: 700; color: #FFFFFF; margin-bottom: 12px;">Achados Mensuráveis (Lighthouse Lab)</h3>
    <div style="display: grid; gap: 12px; margin-bottom: 32px;">
      ${audit.diagnostics
        .map(
          (diag) => `
        <div style="background: #0B0F19; border: 1px solid #1F2937; border-radius: 14px; padding: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 12px;">
            <div>
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 6px;">
                <strong style="font-size: 13px; color: #FFFFFF;">${escapeHtml(diag.title)}</strong>
                <span style="font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 2px 8px; border-radius: 6px; background: ${diag.impact === 'critical' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)'}; color: ${diag.impact === 'critical' ? '#FCA5A5' : '#FCD34D'};">
                  ${escapeHtml(diag.impact)}
                </span>
              </div>
              <p style="font-size: 12px; color: #93C5FD; margin-bottom: 4px;"><strong>Evidência:</strong> ${escapeHtml(diag.evidence || diag.description)}</p>
              ${diag.practicalConsequence ? `<p style="font-size: 12px; color: #CBD5E1; margin-bottom: 4px;"><strong>Consequência prática:</strong> ${escapeHtml(diag.practicalConsequence)}</p>` : ''}
              <p style="font-size: 12px; color: #34D399;"><strong>Recomendação técnica:</strong> ${escapeHtml(diag.recommendation)}</p>
            </div>
            ${
              diag.savings
                ? `
            <div style="background: #111827; border: 1px solid #1F2937; border-radius: 10px; padding: 8px 12px; text-align: right; flex-shrink: 0;">
              <div style="font-size: 9px; color: #64748B; text-transform: uppercase;">Economia Lab</div>
              <div style="font-size: 13px; font-weight: 700; color: #34D399; font-family: monospace;">${escapeHtml(diag.savings)}</div>
            </div>`
                : ''
            }
          </div>
        </div>`
        )
        .join('')}
    </div>`
      : '';

  const demoComparisonHtml = measuredDemo
    ? `
      <div class="solution-card">
        <div class="solution-title">Comparação Medida — Nova Página Publicada vs. Site Atual</div>
        <p style="font-size: 13px; color: #E2E8F0; line-height: 1.6;">
          URL publicada testada: <strong>${escapeHtml(measuredDemo.url)}</strong> (${escapeHtml(measuredDemo.strategy)}, medido em ${escapeHtml(new Date(measuredDemo.analyzedAt).toLocaleString('pt-BR'))} via ${escapeHtml(measuredDemo.measurementSource)}).<br/>
          Performance: <strong>${measuredDemo.scores.performance}/100</strong> &bull; LCP: <strong>${escapeHtml(measuredDemo.coreWebVitals.lcp.value)}</strong> &bull; SEO: <strong>${measuredDemo.scores.seo}/100</strong>.
        </p>
      </div>`
    : `
      <div class="solution-card">
        <div class="solution-title">Status de Demonstração &amp; Nova Página</div>
        <p style="font-size: 13px; color: #E2E8F0; line-height: 1.6;">
          ${publishedUrl ? `URL publicada registrada: <strong>${escapeHtml(publishedUrl)}</strong>. Desempenho da nova página: <strong>Ainda não medido</strong>.` : generatedLps ? 'Conceito visual / página estática gerada localmente (ainda não publicada nem medida no PageSpeed).' : 'Nenhuma página de demonstração foi gerada ou medida para este prospect até o momento.'}
        </p>
      </div>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Relatório Técnico PageSpeed - ${escapeHtml(lead.title)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #0B0F19; color: #E2E8F0; line-height: 1.5; padding: 40px 20px; }
    .container { max-width: 900px; margin: 0 auto; background: #111827; border: 1px solid #1F2937; border-radius: 20px; padding: 36px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1px solid #1F2937; padding-bottom: 20px; margin-bottom: 24px; gap: 16px; }
    .badge { display: inline-block; background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.3); color: #34D399; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 6px; text-transform: uppercase; }
    h1 { font-size: 22px; font-weight: 800; color: #FFFFFF; margin-top: 10px; }
    .lead-info { font-size: 13px; color: #94A3B8; margin-top: 6px; }
    .meta-bar { background: #0B0F19; border: 1px solid #1F2937; border-radius: 12px; padding: 14px 18px; margin-bottom: 24px; font-size: 12px; color: #CBD5E1; display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
    .scores-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-bottom: 24px; }
    .score-card { background: #0B0F19; border: 1px solid #1F2937; border-radius: 14px; padding: 18px 14px; text-align: center; }
    .score-val { font-size: 30px; font-weight: 800; font-family: monospace; margin: 6px 0; }
    .score-val.bad { color: #EF4444; }
    .score-val.warn { color: #F59E0B; }
    .score-val.good { color: #10B981; }
    .score-lbl { font-size: 11px; font-weight: 700; color: #64748B; text-transform: uppercase; }
    .field-box { background: rgba(30, 58, 138, 0.25); border: 1px solid rgba(59, 130, 246, 0.35); border-radius: 14px; padding: 16px 20px; margin-bottom: 24px; }
    .field-box.muted { background: #0B0F19; border-color: #1F2937; }
    .field-title { font-size: 13px; font-weight: 700; color: #93C5FD; margin-bottom: 6px; }
    .field-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; font-size: 12px; }
    .vitals-table { width: 100%; border-collapse: collapse; margin-bottom: 28px; font-size: 13px; }
    .vitals-table th { background: #0B0F19; color: #94A3B8; font-size: 11px; text-transform: uppercase; padding: 12px 14px; text-align: left; border-bottom: 1px solid #1F2937; }
    .vitals-table td { padding: 12px 14px; border-bottom: 1px solid #1F2937; color: #CBD5E1; }
    .solution-card { background: #0B0F19; border: 1px solid #1F2937; border-radius: 14px; padding: 20px; }
    .solution-title { font-size: 15px; font-weight: 700; color: #34D399; margin-bottom: 8px; }
    .btn-print { background: #2563EB; color: white; border: none; padding: 10px 16px; font-size: 12px; font-weight: 700; border-radius: 8px; cursor: pointer; }
    @media print {
      body { background: white; color: #1E293B; padding: 0; }
      .container { border: none; background: white; padding: 0; }
      .btn-print { display: none; }
      .score-card, .meta-bar, .field-box, .solution-card, .vitals-table th { background: #F8FAFC; border-color: #CBD5E1; color: #0F172A; }
      h1 { color: #0F172A; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <span class="badge">Auditoria Técnica Verificável • TechFlow / Summit Digital Holdings LLC</span>
        <h1>Relatório de Desempenho Web</h1>
        <div class="lead-info">
          Empresa: <strong>${escapeHtml(lead.title)}</strong> &bull; ${escapeHtml(lead.city)}${lead.state ? `, ${escapeHtml(lead.state)}` : ''}
        </div>
      </div>
      <button class="btn-print" onclick="window.print()">Imprimir / Salvar PDF</button>
    </div>

    <div class="meta-bar">
      <div><strong>URL Testada:</strong> ${escapeHtml(testedUrl)}${finalUrl ? `<br/><span style="font-size:11px;color:#94A3B8;">URL Final: ${escapeHtml(finalUrl)}</span>` : ''}</div>
      <div><strong>Dispositivo do Teste:</strong> ${escapeHtml(deviceLabel)}</div>
      <div><strong>Data / Hora da Medição:</strong> ${escapeHtml(analyzedAt)}</div>
      <div><strong>Origem da Medição:</strong> ${escapeHtml(sourceLabel)}</div>
    </div>

    <div class="scores-grid">
      <div class="score-card">
        <div class="score-lbl">Performance (Lab)</div>
        <div class="score-val ${perfScore === null ? 'warn' : perfScore < 50 ? 'bad' : perfScore < 90 ? 'warn' : 'good'}">${perfScore === null ? 'N/A' : `${perfScore}/100`}</div>
      </div>
      <div class="score-card">
        <div class="score-lbl">SEO (Lab)</div>
        <div class="score-val ${seoScore === null ? 'warn' : seoScore < 50 ? 'bad' : seoScore < 90 ? 'warn' : 'good'}">${seoScore === null ? 'N/A' : `${seoScore}/100`}</div>
      </div>
      <div class="score-card">
        <div class="score-lbl">Acessibilidade (Lab)</div>
        <div class="score-val ${accessibilityScore === null ? 'warn' : accessibilityScore < 50 ? 'bad' : accessibilityScore < 90 ? 'warn' : 'good'}">${accessibilityScore === null ? 'N/A' : `${accessibilityScore}/100`}</div>
      </div>
      <div class="score-card">
        <div class="score-lbl">Boas Práticas (Lab)</div>
        <div class="score-val ${bestPracticesScore === null ? 'warn' : bestPracticesScore < 50 ? 'bad' : bestPracticesScore < 85 ? 'warn' : 'good'}">${bestPracticesScore === null ? 'N/A' : `${bestPracticesScore}/100`}</div>
      </div>
    </div>

    ${fieldDataHtml}

    <h3 style="font-size: 15px; font-weight: 700; color: #FFFFFF; margin-bottom: 10px;">Métricas de Laboratório (Lighthouse — ${escapeHtml(deviceLabel)})</h3>
    <table class="vitals-table">
      <thead>
        <tr>
          <th>Métrica</th>
          <th>Valor Medido</th>
          <th>Status Lighthouse</th>
        </tr>
      </thead>
      <tbody>
        <tr><td><strong>LCP</strong> (Largest Contentful Paint)</td><td style="font-family: monospace;">${escapeHtml(lcp)}</td><td>${escapeHtml(audit?.coreWebVitals?.lcp?.status || 'N/A')}</td></tr>
        <tr><td><strong>FCP</strong> (First Contentful Paint)</td><td style="font-family: monospace;">${escapeHtml(fcp)}</td><td>${escapeHtml(audit?.coreWebVitals?.fcp?.status || 'N/A')}</td></tr>
        <tr><td><strong>TBT</strong> (Total Blocking Time)</td><td style="font-family: monospace;">${escapeHtml(tbt)}</td><td>${escapeHtml(audit?.coreWebVitals?.tbt?.status || 'N/A')}</td></tr>
        <tr><td><strong>CLS</strong> (Cumulative Layout Shift)</td><td style="font-family: monospace;">${escapeHtml(cls)}</td><td>${escapeHtml(audit?.coreWebVitals?.cls?.status || 'N/A')}</td></tr>
        <tr><td><strong>Speed Index</strong></td><td style="font-family: monospace;">${escapeHtml(speedIndex)}</td><td>${escapeHtml(audit?.coreWebVitals?.speedIndex?.status || 'N/A')}</td></tr>
        <tr><td><strong>TTFB</strong> (Time to First Byte)</td><td style="font-family: monospace;">${escapeHtml(ttfb)}</td><td>${escapeHtml(audit?.coreWebVitals?.ttfb?.status || 'N/A')}</td></tr>
      </tbody>
    </table>

    ${diagnosticsHtml}
    ${demoComparisonHtml}

    <div style="margin-top: 28px; font-size: 11px; color: #64748B; text-align: center; border-top: 1px solid #1F2937; padding-top: 14px;">
      Relatório gerado exclusivamente com métricas retornadas pelo Lighthouse / Google PageSpeed Insights API v5 &bull; Sem projeções financeiras fictícias &bull; ${new Date().toLocaleDateString('pt-BR')}
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
