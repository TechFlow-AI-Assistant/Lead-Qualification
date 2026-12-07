import { Lead, OutreachLanguage, PageSpeedAudit, PitchProposal } from '../types';

/**
 * Phone Validator & Telecom Capability Transparency Utility (USA / NANP +1 & International)
 *
 * TRANSPARENCY NOTE (Priority 5.9):
 * - A valid digit format does NOT prove the number is active/confirmed in service.
 * - USA/Canada (+1 / NANP) area codes are geographic with full Local Number Portability (LNP);
 *   line type (mobile vs landline vs VoIP) CANNOT be determined from digits alone without a live Carrier Lookup API.
 * - SMS reception capability and WhatsApp account presence CANNOT be deduced from phone formatting alone.
 */

export type PhoneType = 'mobile' | 'landline' | 'toll_free' | 'us_standard' | 'unknown';

export type LineTypeStatus = 'known_toll_free' | 'unknown_nanp' | 'unknown';
export type SmsCapabilityStatus = 'unknown' | 'unlikely_toll_free';
export type WhatsAppPresenceStatus = 'unknown';

export interface PhoneAnalysis {
  raw: string;
  cleanDigits: string;
  e164Phone: string;
  formatValid: boolean;
  numberConfirmed: boolean; // Always false without real carrier lookup
  lineTypeStatus: LineTypeStatus;
  lineTypeLabel: string;
  smsCapability: SmsCapabilityStatus;
  smsCapabilityLabel: string;
  whatsappPresence: WhatsAppPresenceStatus;
  whatsappPresenceLabel: string;
  type: PhoneType;
  isMobile: boolean;
  isLandline: boolean;
  isTollFree: boolean;
  hasWhatsApp: boolean;
  country: 'US' | 'GLOBAL';
  countryCode: string;
  ddd?: string;
  areaCode?: string;
  formatted: string;
  label: string;
  whatsappUrl: string;
  whatsappDirectAppUrl: string;
  smsUrl: string;
  hushedAppUrl: string;
  androidHushedIntent: string;
  explanation: string;
}

export function cleanPhoneNumber(phone: string): string {
  if (!phone) return '';
  return phone.replace(/[^0-9]/g, '');
}

export function copyToClipboardRobust(text: string): boolean {
  if (!text) return false;
  try {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) {
    console.warn('Navigator clipboard failed, using execCommand fallback', e);
  }

  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    textArea.style.top = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (err) {
    console.error('execCommand copy failed:', err);
    return false;
  }
}

export function analyzePhoneNumber(phone: string, _countryHint?: string): PhoneAnalysis {
  if (!phone || typeof phone !== 'string' || !phone.trim()) {
    return {
      raw: '',
      cleanDigits: '',
      e164Phone: '',
      formatValid: false,
      numberConfirmed: false,
      lineTypeStatus: 'unknown',
      lineTypeLabel: 'Desconhecido (não informado)',
      smsCapability: 'unknown',
      smsCapabilityLabel: 'Desconhecida',
      whatsappPresence: 'unknown',
      whatsappPresenceLabel: 'Desconhecida',
      type: 'unknown',
      isMobile: false,
      isLandline: false,
      isTollFree: false,
      hasWhatsApp: false,
      country: 'US',
      countryCode: '1',
      formatted: 'Não informado',
      label: 'Telefone não informado',
      whatsappUrl: '',
      whatsappDirectAppUrl: '',
      smsUrl: '',
      hushedAppUrl: 'hushed://',
      androidHushedIntent: 'intent:#Intent;package=com.hushed.release;end;',
      explanation: 'Nenhum número de telefone foi informado na fonte.',
    };
  }

  const raw = phone.trim();
  const digits = cleanPhoneNumber(raw);

  let localDigits = digits;
  if (localDigits.startsWith('1') && localDigits.length === 11) {
    localDigits = localDigits.substring(1);
  }

  if (localDigits.length === 10) {
    const areaCode = localDigits.substring(0, 3);
    const prefix = localDigits.substring(3, 6);
    const lineNum = localDigits.substring(6);

    const e164Phone = `1${localDigits}`;
    const androidHushedIntent = `intent:#Intent;package=com.hushed.release;action=android.intent.action.VIEW;category=android.intent.category.DEFAULT;end;`;
    const formatted = `+1 (${areaCode}) ${prefix}-${lineNum}`;

    const tollFreeCodes = ['800', '888', '877', '866', '855', '844', '833'];
    if (tollFreeCodes.includes(areaCode)) {
      return {
        raw,
        cleanDigits: digits,
        e164Phone,
        formatValid: true,
        numberConfirmed: false,
        lineTypeStatus: 'known_toll_free',
        lineTypeLabel: `Conhecido: Toll-Free (${areaCode})`,
        smsCapability: 'unlikely_toll_free',
        smsCapabilityLabel: 'Desconhecida / improvável em Toll-Free (depende de habilitação da operadora)',
        whatsappPresence: 'unknown',
        whatsappPresenceLabel: 'Desconhecida (formato não comprova conta no WhatsApp)',
        type: 'toll_free',
        isMobile: false,
        isLandline: false,
        isTollFree: true,
        hasWhatsApp: false,
        country: 'US',
        countryCode: '1',
        areaCode,
        formatted,
        label: 'Linha Toll-Free (EUA)',
        whatsappUrl: `https://api.whatsapp.com/send?phone=${e164Phone}`,
        whatsappDirectAppUrl: `whatsapp://send?phone=${e164Phone}`,
        smsUrl: `sms:+${e164Phone}`,
        hushedAppUrl: `hushed://compose?recipient=${localDigits}`,
        androidHushedIntent,
        explanation:
          `Formato NANP (+1) válido para código Toll-Free (${areaCode}). A existência ativa do número, suporte a SMS e presença no WhatsApp NÃO são confirmados sem consulta de operadora ou teste real.`,
      };
    }

    return {
      raw,
      cleanDigits: digits,
      e164Phone,
      formatValid: true,
      numberConfirmed: false,
      lineTypeStatus: 'unknown_nanp',
      lineTypeLabel: `Desconhecido (NANP +1 / código de área ${areaCode} não distingue móvel de fixo)`,
      smsCapability: 'unknown',
      smsCapabilityLabel: 'Desconhecida (requer consulta de operadora / Carrier Lookup)',
      whatsappPresence: 'unknown',
      whatsappPresenceLabel: 'Desconhecida (requer verificação direta no WhatsApp)',
      type: 'us_standard',
      isMobile: false,
      isLandline: false,
      isTollFree: false,
      hasWhatsApp: false,
      country: 'US',
      countryCode: '1',
      areaCode,
      formatted,
      label: 'Linha Comercial EUA (tipo desconhecido)',
      whatsappUrl: `https://api.whatsapp.com/send?phone=${e164Phone}`,
      whatsappDirectAppUrl: `whatsapp://send?phone=${e164Phone}`,
      smsUrl: `sms:+${e164Phone}`,
      hushedAppUrl: `hushed://compose?recipient=${localDigits}`,
      androidHushedIntent,
      explanation:
        `Formato NANP (+1) válido. Contudo, nos EUA/Canadá dígitos não identificam móvel vs fixo, nem confirmam que a linha está ativa, recebe SMS ou possui WhatsApp.`,
    };
  }

  const fallbackE164 = digits.startsWith('1') ? digits : `1${digits}`;
  return {
    raw,
    cleanDigits: digits,
    e164Phone: fallbackE164,
    formatValid: false,
    numberConfirmed: false,
    lineTypeStatus: 'unknown',
    lineTypeLabel: 'Desconhecido (formato fora do padrão NANP 10 dígitos)',
    smsCapability: 'unknown',
    smsCapabilityLabel: 'Desconhecida',
    whatsappPresence: 'unknown',
    whatsappPresenceLabel: 'Desconhecida',
    type: 'unknown',
    isMobile: false,
    isLandline: false,
    isTollFree: false,
    hasWhatsApp: false,
    country: 'US',
    countryCode: '1',
    formatted: raw,
    label: 'Formato não padronizado',
    whatsappUrl: digits ? `https://api.whatsapp.com/send?phone=${fallbackE164}` : '',
    whatsappDirectAppUrl: digits ? `whatsapp://send?phone=${fallbackE164}` : '',
    smsUrl: digits ? `sms:+${fallbackE164}` : '',
    hushedAppUrl: 'hushed://',
    androidHushedIntent: 'intent:#Intent;package=com.hushed.release;end;',
    explanation:
      'Formato fora do padrão US NANP (+1 + 10 dígitos). Número não confirmado, tipo de linha, SMS e WhatsApp desconhecidos.',
  };
}

/**
 * Generates strictly truthful, evidence-backed editable outreach drafts (Priority 1.2 + Priority 5.9).
 * Rules:
 * - Never claim site analysis without completed audit.
 * - Never claim critical issues, lost customers, or money lost without evidence.
 * - Never claim we built a prototype/recreation without an existing published demo URL.
 * - Never claim the new page is faster without measured PageSpeed comparison.
 * - Always return as editable drafts (`isDraft: true`).
 */
export function generateOutreachDrafts(params: {
  lead: Lead;
  audit?: PageSpeedAudit | null;
  language?: OutreachLanguage;
  publishedDemoUrl?: string | null;
}): PitchProposal {
  const { lead } = params;
  const audit = params.audit ?? lead.auditResult ?? null;
  const hasRealAudit = Boolean(audit && lead.auditStatus === 'completed');
  const publishedUrl = (params.publishedDemoUrl ?? lead.publishedDemoUrl ?? '').trim();
  const hasPublishedDemo = Boolean(publishedUrl && /^https?:\/\//i.test(publishedUrl));

  // Default to English for US prospects unless overridden
  const lang: OutreachLanguage = params.language || 'en';

  const businessName = lead.title || 'your team';
  const city = lead.city || 'your area';
  const state = lead.state ? `, ${lead.state}` : '';
  const category = lead.category || 'local service';
  const hasWebsite = Boolean(lead.hasWebsite && lead.website);
  const websiteDisplay = lead.website || '';

  const evidenceLevel: PitchProposal['evidenceLevel'] = hasPublishedDemo
    ? 'with_demo_link'
    : hasRealAudit
    ? 'with_audit_evidence'
    : 'no_audit_intro';

  // Build specific verified observation if audit exists
  let auditFactEn = '';
  let auditFactPt = '';
  let auditFactEs = '';

  if (hasRealAudit && audit) {
    const perf = typeof audit.scores?.performance === 'number' ? `${audit.scores.performance}/100` : 'N/A';
    const lcp = audit.coreWebVitals?.lcp?.value || 'N/A';
    const strategy = audit.strategy || 'mobile';
    const diag = audit.diagnostics?.[0];
    const diagNote = diag ? `${diag.title}${diag.evidence ? ` (${diag.evidence})` : ''}` : '';

    auditFactEn = `When checking ${audit.url} via Google PageSpeed Insights (${strategy}), it returned a ${perf} performance score with ${lcp} Largest Contentful Paint${diagNote ? ` and flagged ${diagNote}` : ''}.`;
    auditFactPt = `Ao testar ${audit.url} no Google PageSpeed Insights (${strategy}), o resultado foi nota ${perf} de desempenho e LCP de ${lcp}${diagNote ? `, apontando ${diagNote}` : ''}.`;
    auditFactEs = `Al revisar ${audit.url} en Google PageSpeed Insights (${strategy}), obtuvo ${perf} en rendimiento y un LCP de ${lcp}${diagNote ? `, señalando ${diagNote}` : ''}.`;
  }

  // Check if a published demo also has a REAL measured PageSpeed result
  const measuredDemo = Object.values(lead.demoMeasurements || {}).find(
    (m) => Boolean(m && m.url === publishedUrl)
  );

  let demoNoteEn = '';
  let demoNotePt = '';
  let demoNoteEs = '';
  if (hasPublishedDemo) {
    const speedCompareEn =
      measuredDemo && hasRealAudit && audit
        ? ` On Google PageSpeed Insights (${measuredDemo.strategy}), the published preview (${publishedUrl}) measured ${measuredDemo.scores.performance}/100 (LCP ${measuredDemo.coreWebVitals.lcp.value}) vs. ${audit.scores.performance}/100 on ${audit.url}.`
        : '';
    const speedComparePt =
      measuredDemo && hasRealAudit && audit
        ? ` No Google PageSpeed Insights (${measuredDemo.strategy}), a prévia publicada (${publishedUrl}) mediu ${measuredDemo.scores.performance}/100 (LCP ${measuredDemo.coreWebVitals.lcp.value}) contra ${audit.scores.performance}/100 em ${audit.url}.`
        : '';
    const speedCompareEs =
      measuredDemo && hasRealAudit && audit
        ? ` En Google PageSpeed Insights (${measuredDemo.strategy}), la vista previa publicada (${publishedUrl}) midió ${measuredDemo.scores.performance}/100 (LCP ${measuredDemo.coreWebVitals.lcp.value}) frente a ${audit.scores.performance}/100 en ${audit.url}.`
        : '';

    demoNoteEn = ` You can review a live example page we published here: ${publishedUrl}.${speedCompareEn}`;
    demoNotePt = ` Você pode conferir um exemplo publicado aqui: ${publishedUrl}.${speedComparePt}`;
    demoNoteEs = ` Puede revisar una página de ejemplo publicada aquí: ${publishedUrl}.${speedCompareEs}`;
  }

  const profileNoteEn = hasWebsite
    ? `I came across ${businessName}'s listing in ${city}${state} and saw your website (${websiteDisplay}).`
    : `I came across ${businessName}'s ${category} listing in ${city}${state} (no website was listed on your public profile).`;

  const profileNotePt = hasWebsite
    ? `Encontrei o perfil da ${businessName} em ${city}${state} com o site ${websiteDisplay}.`
    : `Encontrei o perfil de ${category} da ${businessName} em ${city}${state} (sem website informado na fonte consultada).`;

  const profileNoteEs = hasWebsite
    ? `Encontré la ficha de ${businessName} en ${city}${state} junto con su sitio web (${websiteDisplay}).`
    : `Encontré la ficha de ${category} de ${businessName} en ${city}${state} (sin sitio web informado en el perfil consultado).`;

  let smsPitch = '';
  let whatsappPitch = '';
  let phoneCallScript = '';
  let emailSubject = '';
  let emailBody = '';
  let actionHook = '';

  if (lang === 'en') {
    if (evidenceLevel === 'no_audit_intro') {
      smsPitch =
        `Hi ${businessName} team, this is TechFlow (Summit Digital Holdings LLC). ` +
        `${profileNoteEn} ` +
        `We help ${category} companies with conversion-ready websites and ongoing technical support. Would you be open to a brief conversation this week?`;
      emailSubject = `${businessName} — Introduction from TechFlow`;
      emailBody =
        `Hi ${businessName} team,\n\n` +
        `${profileNoteEn}\n\n` +
        `At TechFlow (Summit Digital Holdings LLC), we build and maintain websites and recurring digital systems for ${category} businesses.\n\n` +
        `If improving lead capture or website reliability is on your roadmap, would you be open to a quick 10-minute intro call? No obligation.\n\n` +
        `Best regards,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Hi, I'm calling from TechFlow (Summit Digital Holdings LLC) for the owner or manager at ${businessName} in ${city}. ` +
        `I found your ${category} listing and wanted to introduce our website and recurring support services. Is now an okay time for a 30-second intro?`;
      actionHook = 'Open to a brief introductory call?';
    } else if (evidenceLevel === 'with_audit_evidence') {
      smsPitch =
        `Hi ${businessName} team, this is TechFlow (Summit Digital Holdings LLC). ` +
        `${auditFactEn} ` +
        `Would it be helpful if I shared the technical breakdown?`;
      emailSubject = `${businessName} — PageSpeed observation for ${audit!.url}`;
      emailBody =
        `Hi ${businessName} team,\n\n` +
        `${profileNoteEn}\n\n` +
        `${auditFactEn}\n\n` +
        `We work with ${category} businesses at TechFlow (Summit Digital Holdings LLC) on website speed, mobile structure, and ongoing maintenance. Would you like me to send over the short checklist of what showed up in the test?\n\n` +
        `Best regards,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Hi, I'm calling from TechFlow (Summit Digital Holdings LLC) for the manager or owner at ${businessName}. ` +
        `${auditFactEn} I'm reaching out to see who handles your website and whether you'd like the test summary.`;
      actionHook = 'Would you like the PageSpeed checklist?';
    } else {
      smsPitch =
        `Hi ${businessName} team, this is TechFlow (Summit Digital Holdings LLC). ` +
        `${hasRealAudit ? auditFactEn : profileNoteEn}${demoNoteEn} Happy to walk through it if useful.`;
      emailSubject = `${businessName} — Live preview link from TechFlow`;
      emailBody =
        `Hi ${businessName} team,\n\n` +
        `${hasRealAudit ? auditFactEn : profileNoteEn}\n\n` +
        `${demoNoteEn.trim()}\n\n` +
        `If you'd like to discuss tailoring this for ${businessName} under a website + support plan, let me know.\n\n` +
        `Best regards,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Hi, calling from TechFlow (Summit Digital Holdings LLC) for ${businessName}. ` +
        `${hasRealAudit ? auditFactEn : profileNoteEn} We put together a live preview at ${publishedUrl}. May I send that link to your email?`;
      actionHook = 'Would you like to review the published preview URL?';
    }
    whatsappPitch = smsPitch;
  } else if (lang === 'pt') {
    if (evidenceLevel === 'no_audit_intro') {
      smsPitch =
        `Olá, equipe da ${businessName}. Aqui é da TechFlow (Summit Digital Holdings LLC). ` +
        `${profileNotePt} Trabalhamos com websites e suporte recorrente para empresas de ${category}. Faz sentido conversarmos rapidamente esta semana?`;
      emailSubject = `${businessName} — Apresentação TechFlow`;
      emailBody =
        `Olá, equipe da ${businessName},\n\n` +
        `${profileNotePt}\n\n` +
        `Na TechFlow (Summit Digital Holdings LLC), desenvolvemos e mantemos websites e serviços digitais recorrentes para empresas de ${category}.\n\n` +
        `Se estiverem avaliando melhorias de captação ou presença digital, podemos agendar uma conversa rápida de apresentação?\n\n` +
        `Atenciosamente,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Olá, falo da TechFlow (Summit Digital Holdings LLC) com o responsável da ${businessName} em ${city}. ` +
        `Encontrei sua empresa na listagem de ${category} e gostaria de me apresentar rapidamente sobre nossos serviços de website e suporte recorrente.`;
      actionHook = 'Podemos fazer uma breve conversa de apresentação?';
    } else if (evidenceLevel === 'with_audit_evidence') {
      smsPitch =
        `Olá, equipe da ${businessName}, aqui é da TechFlow (Summit Digital Holdings LLC). ` +
        `${auditFactPt} Posso enviar os pontos técnicos encontrados?`;
      emailSubject = `${businessName} — Observação técnica do PageSpeed (${audit!.url})`;
      emailBody =
        `Olá, equipe da ${businessName},\n\n` +
        `${profileNotePt}\n\n` +
        `${auditFactPt}\n\n` +
        `Caso queiram, posso compartilhar o detalhamento objetivo desse teste e explicar como atuamos com websites e manutenção na TechFlow (Summit Digital Holdings LLC).\n\n` +
        `Atenciosamente,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Olá, falo da TechFlow (Summit Digital Holdings LLC) para o responsável pela ${businessName}. ` +
        `${auditFactPt} Gostaria de saber quem cuida do site hoje para encaminhar esse resumo técnico.`;
      actionHook = 'Posso enviar o detalhamento técnico medido?';
    } else {
      smsPitch =
        `Olá, equipe da ${businessName}, aqui é da TechFlow (Summit Digital Holdings LLC). ` +
        `${hasRealAudit ? auditFactPt : profileNotePt}${demoNotePt} Se fizer sentido, podemos conversar sobre adaptação para vocês.`;
      emailSubject = `${businessName} — Link de prévia publicada (TechFlow)`;
      emailBody =
        `Olá, equipe da ${businessName},\n\n` +
        `${hasRealAudit ? auditFactPt : profileNotePt}\n\n` +
        `${demoNotePt.trim()}\n\n` +
        `Caso queiram avaliar uma proposta de website e acompanhamento recorrente, fico à disposição.\n\n` +
        `Atenciosamente,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Olá, falo da TechFlow (Summit Digital Holdings LLC) para a ${businessName}. ` +
        `${hasRealAudit ? auditFactPt : profileNotePt} Temos uma prévia publicada em ${publishedUrl}. Posso enviar esse link por e-mail?`;
      actionHook = 'Posso encaminhar o link publicado da prévia?';
    }
    whatsappPitch = smsPitch;
  } else {
    // Spanish ('es')
    if (evidenceLevel === 'no_audit_intro') {
      smsPitch =
        `Hola equipo de ${businessName}, les saluda TechFlow (Summit Digital Holdings LLC). ` +
        `${profileNoteEs} Trabajamos con sitios web y soporte recurrente para empresas de ${category}. ¿Tendrían disponibilidad para una breve presentación esta semana?`;
      emailSubject = `${businessName} — Presentación de TechFlow`;
      emailBody =
        `Hola equipo de ${businessName},\n\n` +
        `${profileNoteEs}\n\n` +
        `En TechFlow (Summit Digital Holdings LLC) desarrollamos y mantenemos sitios web y servicios digitales recurrentes para negocios de ${category}.\n\n` +
        `¿Estarían abiertos a una breve llamada introductoria de 10 minutos?\n\n` +
        `Saludos,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Hola, llamo de TechFlow (Summit Digital Holdings LLC) para el responsable de ${businessName} en ${city}. ` +
        `Vi su ficha de ${category} y quería presentarnos brevemente sobre nuestros servicios web.`;
      actionHook = '¿Podemos agendar una breve presentación?';
    } else if (evidenceLevel === 'with_audit_evidence') {
      smsPitch =
        `Hola equipo de ${businessName}, les saluda TechFlow (Summit Digital Holdings LLC). ` +
        `${auditFactEs} ¿Les gustaría que comparta el resumen técnico?`;
      emailSubject = `${businessName} — Observación de PageSpeed (${audit!.url})`;
      emailBody =
        `Hola equipo de ${businessName},\n\n` +
        `${profileNoteEs}\n\n` +
        `${auditFactEs}\n\n` +
        `Si les resulta útil, puedo enviar el detalle técnico de la prueba.\n\n` +
        `Saludos,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Hola, llamo de TechFlow (Summit Digital Holdings LLC) para ${businessName}. ${auditFactEs} Quisiera saber a quién enviar el resumen técnico.`;
      actionHook = '¿Desean recibir el resumen técnico medido?';
    } else {
      smsPitch =
        `Hola equipo de ${businessName}, les saluda TechFlow (Summit Digital Holdings LLC). ` +
        `${hasRealAudit ? auditFactEs : profileNoteEs}${demoNoteEs}`;
      emailSubject = `${businessName} — Enlace de vista previa de TechFlow`;
      emailBody =
        `Hola equipo de ${businessName},\n\n` +
        `${hasRealAudit ? auditFactEs : profileNoteEs}\n\n` +
        `${demoNoteEs.trim()}\n\n` +
        `Quedamos atentos por si desean evaluarlo.\n\n` +
        `Saludos,\nTechFlow | Summit Digital Holdings LLC`;
      phoneCallScript =
        `Hola, llamo de TechFlow (Summit Digital Holdings LLC) para ${businessName}. Publicamos una vista previa en ${publishedUrl}. ¿A qué correo se la envío?`;
      actionHook = '¿Les envío el enlace publicado?';
    }
    whatsappPitch = smsPitch;
  }

  const detailedAuditReport = [
    `RESUMO VERIFICADO — ${(lead.title || '').toUpperCase()}`,
    `Fonte do cadastro: ${lead.sourceProvider || 'Google Places API (New)'}`,
    `Localização: ${lead.city || ''}${state} (${lead.country || 'USA'})`,
    `Avaliações na fonte: ${lead.rating || 0}★ (${lead.reviewCount || 0} avaliações)`,
    `Website: ${hasWebsite ? lead.website : 'Website não informado na fonte'}`,
    hasRealAudit && audit
      ? `PageSpeed (${audit.measurementSource} | ${audit.strategy} | ${audit.analyzedAt}): Performance ${audit.scores.performance ?? 'N/A'}/100 | SEO ${audit.scores.seo ?? 'N/A'}/100 | Acessibilidade ${audit.scores.accessibility ?? 'N/A'}/100`
      : 'Auditoria PageSpeed: Ainda não executada',
    hasRealAudit && audit
      ? `Core Web Vitals (Lab): LCP ${audit.coreWebVitals.lcp.value} | FCP ${audit.coreWebVitals.fcp.value} | TBT ${audit.coreWebVitals.tbt.value} | CLS ${audit.coreWebVitals.cls.value}`
      : '',
    hasPublishedDemo ? `URL de demonstração publicada: ${publishedUrl}` : 'Demonstração publicada: Não publicada',
  ]
    .filter(Boolean)
    .join('\n');

  const auditSummaryBullets = [
    hasRealAudit && audit
      ? `PageSpeed (${audit.strategy}): Performance ${audit.scores.performance ?? 'N/A'}/100 | LCP ${audit.coreWebVitals.lcp.value} | SEO ${audit.scores.seo ?? 'N/A'}/100`
      : hasWebsite
      ? `Website informado na fonte (${lead.website}) — auditoria PageSpeed ainda não executada`
      : 'Website não informado na fonte (requer confirmação independente)',
    `Fonte: ${lead.sourceProvider || 'Google Places API (New)'} (${lead.rating || 0}★ / ${lead.reviewCount || 0} avaliações)`,
    hasPublishedDemo ? `Prévia publicada disponível: ${publishedUrl}` : 'Sem URL de demonstração publicada',
  ];

  return {
    leadId: lead.id,
    businessName: lead.title,
    language: lang,
    isDraft: true,
    evidenceLevel,
    whatsappPitch,
    smsPitch,
    phoneCallScript,
    emailPitch: {
      subject: emailSubject,
      body: emailBody,
    },
    auditSummaryBullets,
    actionHook,
    detailedAuditReport,
  };
}

/**
 * Legacy helper kept exporting for compatibility, now delegates to strictly truthful draft builder.
 */
export function generateWhatsAppPitchMessage(lead: {
  title: string;
  city: string;
  category: string;
  website?: string | null;
  perfScore?: number;
  sampleLandingPageUrl?: string;
}): string {
  const syntheticLead: Lead = {
    id: 'draft',
    title: lead.title,
    category: lead.category,
    address: lead.city,
    city: lead.city,
    phone: '',
    website: lead.website || null,
    hasWebsite: Boolean(lead.website),
    rating: 0,
    reviewCount: 0,
    googleMapsUrl: '',
    placeId: '',
    status: 'unknown',
    searchDate: new Date().toISOString(),
    auditStatus: typeof lead.perfScore === 'number' ? 'completed' : 'pending',
    proposalStatus: 'encontrado',
    publishedDemoUrl: lead.sampleLandingPageUrl,
  };
  return generateOutreachDrafts({
    lead: syntheticLead,
    language: 'en',
    publishedDemoUrl: lead.sampleLandingPageUrl,
  }).whatsappPitch;
}

/**
 * Utility to prepare Hushed / SMS URI schemes & copy phone/draft cleanly.
 * NOTE: Opening the app does NOT send the message or confirm delivery.
 */
export function triggerHushedAction(phone: string, pitchText?: string): {
  success: boolean;
  copiedPhone: string;
  copiedPitch: string;
  hushedScheme: string;
  androidIntentUrl: string;
  playStoreUrl: string;
  hushedWebUrl: string;
  smsScheme: string;
} {
  const analysis = analyzePhoneNumber(phone, 'USA');
  const cleanDigits = analysis.cleanDigits.startsWith('1')
    ? analysis.cleanDigits.substring(1)
    : analysis.cleanDigits;
  const formatted = analysis.formatted || phone;

  const copiedPhone = formatted;
  const copiedPitch =
    pitchText ||
    `Hi team, this is TechFlow (Summit Digital Holdings LLC). Would you be open to a quick introduction regarding your website and online lead capture?`;

  copyToClipboardRobust(copiedPhone);

  const androidIntentUrl = `intent:#Intent;package=com.hushed.release;action=android.intent.action.VIEW;category=android.intent.category.DEFAULT;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore%2Fapps%2Fdetails%3Fid%3Dcom.hushed.release;end;`;
  const hushedScheme = `hushed://compose?recipient=${cleanDigits}`;
  const playStoreUrl = `https://play.google.com/store/apps/details?id=com.hushed.release`;
  const hushedWebUrl = `https://www.hushed.com/login`;
  const smsScheme = `sms:+1${cleanDigits}?body=${encodeURIComponent(copiedPitch)}`;

  return {
    success: true,
    copiedPhone,
    copiedPitch,
    hushedScheme,
    androidIntentUrl,
    playStoreUrl,
    hushedWebUrl,
    smsScheme,
  };
}
