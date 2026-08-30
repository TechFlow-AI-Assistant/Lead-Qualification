/**
 * Phone Validator & Carrier / Line Type Utility
 * 
 * NOTA TÉCNICA E TRANSPARÊNCIA:
 * - BRASIL (+55): É possível identificar o formato da linha (Celular de 11 dígitos com '9' vs Fixo de 10 dígitos)
 *   graças ao plano de numeração da ANATEL. Contudo, a existência de WhatsApp ativo depende de o dono ter conta cadastrada.
 * - EUA / CANADÁ (+1 / NANP) & GLOBAL: Os códigos de área (ex: 305 Miami, 702 Las Vegas, 212 NY) são geográficos.
 *   O sistema NANP NÃO diferencia celular de fixo por dígitos e permite portabilidade total (LNP).
 *   Portanto, SEM uma API paga de Carrier Lookup (ex: Twilio Lookup / Numverify / Z-API), É IMPOSSÍVEL
 *   afirmar localmente se um número dos EUA é celular ou fixo, ou se tem WhatsApp ativo.
 */

export type PhoneType = 'mobile' | 'landline' | 'toll_free' | 'us_standard' | 'unknown';

export interface PhoneAnalysis {
  raw: string;
  cleanDigits: string;
  e164Phone: string; // Ex: 5511987654321 ou 17023419160 (sem '+', pronto para API e WhatsApp)
  type: PhoneType;
  isMobile: boolean;
  isLandline: boolean;
  isTollFree: boolean;
  hasWhatsApp: boolean;
  country: 'BR' | 'US' | 'GLOBAL';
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

/**
 * Remove todos os caracteres não numéricos
 */
export function cleanPhoneNumber(phone: string): string {
  if (!phone) return '';
  return phone.replace(/[^0-9]/g, '');
}

/**
 * Helper de cópia robusto com fallback para execCommand (garante funcionamento em celulares)
 */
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

/**
 * Analisa e classifica o tipo de telefone (Celular vs Fixo vs 0800)
 * Garante formatação E.164 com DDI para evitar falhas no WhatsApp e no SMS.
 */
export function analyzePhoneNumber(phone: string, countryHint?: string): PhoneAnalysis {
  if (!phone || typeof phone !== 'string') {
    return {
      raw: '',
      cleanDigits: '',
      e164Phone: '',
      type: 'unknown',
      isMobile: false,
      isLandline: false,
      isTollFree: false,
      hasWhatsApp: false,
      country: 'GLOBAL',
      countryCode: '',
      formatted: 'Não informado',
      label: 'Desconhecido',
      whatsappUrl: '',
      whatsappDirectAppUrl: '',
      smsUrl: '',
      hushedAppUrl: 'hushed://',
      androidHushedIntent: 'intent:#Intent;package=com.hushed.release;end;',
      explanation: 'Número de telefone vazio ou inválido.'
    };
  }

  const raw = phone.trim();
  const digits = cleanPhoneNumber(raw);

  const isExplicitUS = (countryHint && (
    countryHint.toUpperCase() === 'USA' ||
    countryHint.toUpperCase() === 'US' ||
    countryHint.toUpperCase() === 'EUA' ||
    countryHint.toLowerCase().includes('united') ||
    countryHint.toLowerCase().includes('states')
  )) || raw.startsWith('+1');

  const isExplicitBR = (countryHint && (
    countryHint.toUpperCase() === 'BRASIL' ||
    countryHint.toUpperCase() === 'BRAZIL' ||
    countryHint.toUpperCase() === 'BR'
  )) || raw.startsWith('+55') || (digits.length >= 10 && digits.length <= 11 && !isExplicitUS);

  // ----------------------------------------------------
  // 1. ANÁLISE BRASIL (+55) - Regras ANATEL
  // ----------------------------------------------------
  if (isExplicitBR || (!isExplicitUS && digits.startsWith('55'))) {
    let localDigits = digits;
    if (localDigits.startsWith('55') && (localDigits.length === 12 || localDigits.length === 13)) {
      localDigits = localDigits.substring(2); // Remove o DDI 55 temporariamente para análise do DDD
    }

    // 0800 / 0300 / 4003 / 4004
    if (localDigits.startsWith('0800') || localDigits.startsWith('0300') || localDigits.startsWith('4003') || localDigits.startsWith('4004') || localDigits.startsWith('3003')) {
      const formatted = localDigits.startsWith('0800')
        ? `0800 ${localDigits.substring(4, 7)} ${localDigits.substring(7)}`
        : localDigits;
      const e164Phone = `55${localDigits}`;
      return {
        raw,
        cleanDigits: digits,
        e164Phone,
        type: 'toll_free',
        isMobile: false,
        isLandline: false,
        isTollFree: true,
        hasWhatsApp: false,
        country: 'BR',
        countryCode: '55',
        formatted,
        label: 'Toll-Free / 0800',
        whatsappUrl: `https://api.whatsapp.com/send?phone=${e164Phone}`,
        whatsappDirectAppUrl: `whatsapp://send?phone=${e164Phone}`,
        smsUrl: `sms:+${e164Phone}`,
        hushedAppUrl: 'hushed://',
        androidHushedIntent: 'intent:#Intent;package=com.hushed.release;end;',
        explanation: 'Número gratuito ou central de atendimento corporativa (0800/4003).'
      };
    }

    // Padrão Celular com DDD (11 dígitos): DDD (2) + 9 (1) + 8 dígitos
    if (localDigits.length === 11) {
      const ddd = localDigits.substring(0, 2);
      const firstDigit = localDigits.charAt(2);
      const secondDigit = localDigits.charAt(3);

      // Celular no Brasil tem 11 dígitos e o primeiro dígito do número é 9
      if (firstDigit === '9') {
        const e164Phone = `55${localDigits}`;
        const formatted = `+55 (${ddd}) ${localDigits.substring(2, 7)}-${localDigits.substring(7)}`;
        return {
          raw,
          cleanDigits: digits,
          e164Phone,
          type: 'mobile',
          isMobile: true,
          isLandline: false,
          isTollFree: false,
          hasWhatsApp: true,
          country: 'BR',
          countryCode: '55',
          ddd,
          formatted,
          label: '📱 Celular BR (ANATEL)',
          whatsappUrl: `https://api.whatsapp.com/send?phone=${e164Phone}`,
          whatsappDirectAppUrl: `whatsapp://send?phone=${e164Phone}`,
          smsUrl: `sms:+${e164Phone}`,
          hushedAppUrl: 'hushed://',
          androidHushedIntent: 'intent:#Intent;package=com.hushed.release;end;',
          explanation: `Celular no padrão ANATEL (DDD ${ddd}, 9º dígito '${firstDigit}${secondDigit}'). Formato compatível com WhatsApp.`
        };
      }
    }

    // Padrão Fixo com DDD (10 dígitos): DDD (2) + 8 dígitos iniciando em 2, 3, 4 ou 5
    if (localDigits.length === 10) {
      const ddd = localDigits.substring(0, 2);
      const firstDigit = localDigits.charAt(2);

      // Telefones fixos no Brasil começam com 2, 3, 4 ou 5
      if (['2', '3', '4', '5'].includes(firstDigit)) {
        const e164Phone = `55${localDigits}`;
        const formatted = `+55 (${ddd}) ${localDigits.substring(2, 6)}-${localDigits.substring(6)}`;
        return {
          raw,
          cleanDigits: digits,
          e164Phone,
          type: 'landline',
          isMobile: false,
          isLandline: true,
          isTollFree: false,
          hasWhatsApp: false,
          country: 'BR',
          countryCode: '55',
          ddd,
          formatted,
          label: '☎️ Fixo BR',
          whatsappUrl: `https://api.whatsapp.com/send?phone=${e164Phone}`,
          whatsappDirectAppUrl: `whatsapp://send?phone=${e164Phone}`,
          smsUrl: `sms:+${e164Phone}`,
          hushedAppUrl: 'hushed://',
          androidHushedIntent: 'intent:#Intent;package=com.hushed.release;end;',
          explanation: `Telefone Fixo / Recepção (DDD ${ddd}, prefixo fixo '${firstDigit}'). Indicado para ligações diretas.`
        };
      } else if (firstDigit === '9' || firstDigit === '8' || firstDigit === '7') {
        // Formato legado de 10 dígitos (anterior ao 9º dígito): converte automaticamente adicionando o 9
        const adjustedDigits = `${ddd}9${localDigits.substring(2)}`;
        const e164Phone = `55${adjustedDigits}`;
        const formatted = `+55 (${ddd}) 9${localDigits.substring(2, 6)}-${localDigits.substring(6)}`;
        return {
          raw,
          cleanDigits: digits,
          e164Phone,
          type: 'mobile',
          isMobile: true,
          isLandline: false,
          isTollFree: false,
          hasWhatsApp: true,
          country: 'BR',
          countryCode: '55',
          ddd,
          formatted,
          label: '📱 Celular BR (ANATEL)',
          whatsappUrl: `https://api.whatsapp.com/send?phone=${e164Phone}`,
          whatsappDirectAppUrl: `whatsapp://send?phone=${e164Phone}`,
          smsUrl: `sms:+${e164Phone}`,
          hushedAppUrl: 'hushed://',
          androidHushedIntent: 'intent:#Intent;package=com.hushed.release;end;',
          explanation: `Celular formatado com 9º dígito obrigatório (DDD ${ddd}). Formato compatível com WhatsApp.`
        };
      }
    }
  }

  // ----------------------------------------------------
  // 2. ANÁLISE USA / CANADA (+1 / NANP)
  // ----------------------------------------------------
  if (isExplicitUS || digits.startsWith('1') || digits.length === 10) {
    let localDigits = digits;
    if (localDigits.startsWith('1') && localDigits.length === 11) {
      localDigits = localDigits.substring(1); // Remove o 1
    }

    if (localDigits.length === 10) {
      const areaCode = localDigits.substring(0, 3);
      const prefix = localDigits.substring(3, 6);
      const lineNum = localDigits.substring(6);

      const e164Phone = `1${localDigits}`;
      const androidHushedIntent = `intent:#Intent;package=com.hushed.release;action=android.intent.action.VIEW;category=android.intent.category.DEFAULT;end;`;

      // Toll-free US area codes
      const tollFreeCodes = ['800', '888', '877', '866', '855', '844', '833'];
      if (tollFreeCodes.includes(areaCode)) {
        const formatted = `+1 (${areaCode}) ${prefix}-${lineNum}`;
        return {
          raw,
          cleanDigits: digits,
          e164Phone,
          type: 'toll_free',
          isMobile: false,
          isLandline: false,
          isTollFree: true,
          hasWhatsApp: false,
          country: 'US',
          countryCode: '1',
          areaCode,
          formatted,
          label: '📞 Toll-Free (US)',
          whatsappUrl: `https://api.whatsapp.com/send?phone=${e164Phone}`,
          whatsappDirectAppUrl: `whatsapp://send?phone=${e164Phone}`,
          smsUrl: `sms:+${e164Phone}`,
          hushedAppUrl: `hushed://compose?recipient=${localDigits}`,
          androidHushedIntent,
          explanation: `Linha Toll-Free / 0800 dos EUA (${areaCode}). Central corporativa de atendimento.`
        };
      }

      const formatted = `+1 (${areaCode}) ${prefix}-${lineNum}`;

      return {
        raw,
        cleanDigits: digits,
        e164Phone,
        type: 'us_standard',
        isMobile: false, // NOTA: Nos EUA não é possível saber sem Carrier Lookup API paga
        isLandline: false,
        isTollFree: false,
        hasWhatsApp: false,
        country: 'US',
        countryCode: '1',
        areaCode,
        formatted,
        label: '🇺🇸 Telefone EUA',
        whatsappUrl: `https://api.whatsapp.com/send?phone=${e164Phone}`,
        whatsappDirectAppUrl: `whatsapp://send?phone=${e164Phone}`,
        smsUrl: `sms:+${e164Phone}`,
        hushedAppUrl: `hushed://compose?recipient=${localDigits}`,
        androidHushedIntent,
        explanation: `Telefone comercial dos EUA (Código de Área ${areaCode}). O plano dos EUA (NANP) não diferencia fixo de celular por dígitos. Use SMS/Hushed ou ligação para contato.`
      };
    }
  }

  // ----------------------------------------------------
  // 3. FALLBACK / INTERNACIONAL
  // ----------------------------------------------------
  const fallbackE164 = digits.startsWith('55') || digits.startsWith('1') ? digits : `55${digits}`;
  return {
    raw,
    cleanDigits: digits,
    e164Phone: fallbackE164,
    type: 'unknown',
    isMobile: false,
    isLandline: false,
    isTollFree: false,
    hasWhatsApp: false,
    country: 'GLOBAL',
    countryCode: '',
    formatted: raw,
    label: '📞 Telefone',
    whatsappUrl: `https://api.whatsapp.com/send?phone=${fallbackE164}`,
    whatsappDirectAppUrl: `whatsapp://send?phone=${fallbackE164}`,
    smsUrl: `sms:+${fallbackE164}`,
    hushedAppUrl: 'hushed://',
    androidHushedIntent: 'intent:#Intent;package=com.hushed.release;end;',
    explanation: 'Telefone internacional. A validação de linha móvel ou WhatsApp ativo requer consulta externa ou envio de mensagem.'
  };
}

/**
 * Gera mensagem formatada e personalizada para WhatsApp com abordagem de vendas
 */
export function generateWhatsAppPitchMessage(lead: {
  title: string;
  city: string;
  category: string;
  website?: string | null;
  perfScore?: number;
  sampleLandingPageUrl?: string;
}): string {
  const businessName = lead.title || 'sua empresa';
  const city = lead.city || 'sua cidade';

  if (!lead.website) {
    return (
      `Olá, tudo bem? Notei que a *${businessName}* em ${city} tem excelentes avaliações no Google Maps, mas ainda não possui um site moderno otimizado para celulares.\n\n` +
      `Preparei gratuitamente uma prévia visual exclusiva de Landing Page de Alta Conversão com Chat IA para vocês analisarem.\n\n` +
      `Posso te enviar o link para dar uma olhada sem compromisso?`
    );
  }

  const scoreText = lead.perfScore ? `score de ${lead.perfScore}/100 no Google PageSpeed` : `oportunidades críticas de velocidade no celular`;

  return (
    `Olá, tudo bem? Analisei a presença digital da *${businessName}* em ${city} e notei que a página atual tem ${scoreText}, o que faz vocês perderem clientes para concorrentes locais.\n\n` +
    `Recriamos uma versão ultra rápida (sub-segundo) com design premium e integração de Chatbot IA para demonstração.\n\n` +
    `Gostaria de ver o comparativo de desempenho e a nova versão em 2 minutos?`
  );
}

/**
 * Utilitário para abrir o aplicativo Hushed no celular ou copiar número com feedback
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
  const cleanDigits = analysis.cleanDigits.startsWith('1') ? analysis.cleanDigits.substring(1) : analysis.cleanDigits;
  const formatted = analysis.formatted || phone;

  const copiedPhone = formatted;
  const copiedPitch = pitchText || `Hi team at the business, noticed your Google Maps listing has great reviews, but your mobile website speed is losing potential customers. Can I text you our fast preview?`;

  // Copia o telefone formatado para a área de transferência
  copyToClipboardRobust(copiedPhone);

  // Esquemas de chamada para Android e iOS
  // Android Intent que lança o pacote com.hushed.release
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
    smsScheme
  };
}
