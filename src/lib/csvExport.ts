import { Lead } from '../types';
import { analyzePhoneNumber } from '../utils/phoneValidator';

export function exportLeadsToCSV(leads: Lead[], filename?: string) {
  if (!leads || leads.length === 0) return;

  const headers = [
    'ID',
    'Nome da Empresa',
    'Categoria',
    'Telefone Original',
    'Tipo de Telefone (Celular / Fixo / Toll-Free)',
    'É Celular / WhatsApp',
    'Telefone Formatado',
    'Link Direto WhatsApp (wa.me)',
    'Explicação da Linha',
    'Website',
    'Tem Website',
    'Avaliação Google',
    'Total de Avaliações',
    'Endereço Completo',
    'Bairro',
    'Cidade',
    'Estado',
    'País',
    'Link Google Maps',
    'Status Funcionamento',
    'Nota PageSpeed Performance',
    'Nota PageSpeed SEO',
    'Tempo de Carregamento (LCP)',
    'Perda Estimada de Conversão',
    'Status Proposta',
    'Data da Busca'
  ];

  const rows = leads.map(lead => {
    const perfScore = lead.auditResult?.scores?.performance !== undefined ? `${lead.auditResult?.scores?.performance}/100` : 'Não auditado';
    const seoScore = lead.auditResult?.scores?.seo !== undefined ? `${lead.auditResult?.scores?.seo}/100` : 'Não auditado';
    const loadTime = lead.auditResult?.coreWebVitals?.lcp?.value || 'N/A';
    const loss = lead.auditResult?.estimatedConversionLossPercent !== undefined ? `${lead.auditResult.estimatedConversionLossPercent}%` : 'N/A';

    const pAnalysis = analyzePhoneNumber(lead.phone, lead.country);
    const phoneTypeLabel = pAnalysis.isMobile ? 'Celular / WhatsApp' : (pAnalysis.isLandline ? 'Telefone Fixo' : (pAnalysis.isTollFree ? 'Toll-Free / 0800' : 'Desconhecido'));
    const isMobileText = pAnalysis.isMobile ? 'SIM' : 'NÃO';
    const whatsappDirect = pAnalysis.whatsappUrl || (pAnalysis.isMobile ? `https://wa.me/${pAnalysis.cleanDigits}` : '');

    return [
      lead.id,
      escapeCSV(lead.title),
      escapeCSV(lead.category),
      escapeCSV(lead.phone),
      escapeCSV(phoneTypeLabel),
      isMobileText,
      escapeCSV(pAnalysis.formatted),
      escapeCSV(whatsappDirect),
      escapeCSV(pAnalysis.explanation),
      escapeCSV(lead.website || 'Sem site cadastrado'),
      lead.hasWebsite ? 'SIM' : 'NÃO',
      lead.rating.toFixed(1),
      lead.reviewCount.toString(),
      escapeCSV(lead.address),
      escapeCSV(lead.neighborhood || ''),
      escapeCSV(lead.city),
      escapeCSV(lead.state || ''),
      escapeCSV(lead.country || 'Brasil'),
      escapeCSV(lead.googleMapsUrl),
      lead.status === 'open_now' ? 'Aberto' : (lead.status === 'closed' ? 'Fechado' : 'Desconhecido'),
      perfScore,
      seoScore,
      loadTime,
      loss,
      lead.proposalStatus,
      lead.searchDate
    ];
  });

  const csvContent = [
    headers.join(';'),
    ...rows.map(row => row.join(';'))
  ].join('\r\n');

  // Add UTF-8 BOM so Excel opens accented characters like 'São Paulo' and 'Odontologia' perfectly
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}h${String(now.getMinutes()).padStart(2, '0')}`;
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename || `leads_google_maps_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportLeadsToJSON(leads: Lead[]) {
  if (!leads || leads.length === 0) return;
  const jsonStr = JSON.stringify(leads, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `leads_backup_${Date.now()}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCSV(field: string): string {
  if (!field) return '""';
  const str = String(field).replace(/"/g, '""');
  return `"${str}"`;
}
