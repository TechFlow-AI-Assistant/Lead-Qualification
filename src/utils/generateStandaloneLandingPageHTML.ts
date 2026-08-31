import { Lead, LandingPageModel } from '../types';

export function generateStandaloneLandingPageHTML(
  model: LandingPageModel,
  lead: Lead,
  modelKey: 'model1' | 'model2' | 'model3' = 'model1',
  customChatSnippet?: string
): string {
  // Normalize language: strictly 'en', 'pt', 'es', 'ja' with 'en' as default
  let rawLang = (model.language || 'en').toLowerCase().trim();
  if (rawLang.startsWith('pt')) rawLang = 'pt';
  else if (rawLang.startsWith('es')) rawLang = 'es';
  else if (rawLang.startsWith('ja')) rawLang = 'ja';
  else rawLang = 'en';

  
  
  const lang = rawLang;
  
  const isEN = lang === 'en';
  const isJA = lang === 'ja';
  const isES = lang === 'es';
  const isPT = lang === 'pt';

  const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
  const businessName = lead.title;
  const city = lead.city;
  const rating = lead.rating || 4.9;
  const reviewCount = lead.reviewCount || 120;
  const niche = lead.category;

  const defaultMsg = isJA
    ? `こんにちは、${businessName}様。公式サイトの特別プランについて問い合わせたいです。`
    : isEN
    ? `Hello ${businessName}! I saw your exclusive website and would like to request priority service.`
    : isES
    ? `¡Hola ${businessName}! Vi su página exclusiva y me gustaría solicitar una cita con la oferta especial.`
    : `Olá ${businessName}! Vi a página exclusiva de vocês e gostaria de agendar um atendimento com a condição especial.`;

  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(defaultMsg)}`;
  const telUrl = `tel:${cleanPhone}`;

  // Complete UI Labels Dictionary with 100% strict localization and NO cross-language fallback mixing
  const ui = {
    exclusiveServiceBar: model.uiLabels?.exclusiveServiceBar || (
      isJA ? `【${city}限定】優先予約受付中 • 24時間いつでも問い合わせ可能` :
      isEN ? `Exclusive Service for ${city} • Priority VIP Booking Available Now` :
      isES ? `Atención Exclusiva para ${city} • Citas Prioritarias en WhatsApp` :
      `Atendimento Exclusivo para ${city} • Agendamentos Prioritários no WhatsApp`
    ),
    headerBadge: model.uiLabels?.headerBadge || (
      isJA ? "最高品質" : isEN ? "Top Tier Authority" : isES ? "Alto Nivel" : "Alto Padrão"
    ),
    scheduleVip: model.uiLabels?.scheduleVip || (
      isJA ? "VIP予約" : isEN ? "Schedule VIP Service" : isES ? "Agendar Cita VIP" : "Agendar Consulta VIP"
    ),
    reviewsLabel: model.uiLabels?.reviewsLabel || (
      isJA ? "件のレビュー" : isEN ? "verified reviews" : isES ? "reseñas verificadas" : "avaliações verificadas"
    ),
    servicesTitle: model.uiLabels?.servicesTitle || (
      isJA ? "厳選サービス & ソリューション" :
      isEN ? "Signature Services & Solutions" :
      isES ? "Servicios y Soluciones de Alto Nivel" :
      "Serviços e Soluções de Alto Padrão"
    ),
    servicesSub: model.uiLabels?.servicesSub || (
      isJA ? "当社の専門分野" : isEN ? "Our Specialties" : isES ? "Nuestras Especialidades" : "Nossas Especialidades"
    ),
    checkPricing: model.uiLabels?.checkPricing || (
      isJA ? "料金を問い合わせる" : isEN ? "Request Pricing & Quote" : isES ? "Consultar Precios" : "Consultar Valores no WhatsApp"
    ),
    calculatorTitle: model.uiLabels?.calculatorTitle || model.interactiveTool?.title || (
      isJA ? "費用対効果 & シミュレーター" :
      isEN ? "Live Value & Savings Estimator" :
      isES ? "Calculadora de Ahorro y Rentabilidad" :
      "Calculadora de Economia & Retorno do Serviço"
    ),
    calculatorDesc: model.uiLabels?.calculatorDesc || model.interactiveTool?.desc || (
      isJA ? "わずか数秒で、最高精度の施工による費用対効果をご確認いただけます。" :
      isEN ? "Calculate your direct savings and long-term durability with our certified protocol." :
      isES ? "Vea en segundos cómo nuestro protocolo ahorra tiempo y garantiza durabilidad." :
      "Veja em segundos como nosso protocolo economiza seu tempo e garante até 3x mais durabilidade."
    ),
    calculatorCta: model.uiLabels?.calculatorCta || model.interactiveTool?.cta || (
      isJA ? "カスタムプランを作成" : isEN ? "Claim My Custom Quote" : isES ? "Simular Mi Presupuesto" : "Simular Meu Orçamento Personalizado"
    ),
    calculatorSavings: model.uiLabels?.calculatorSavings || (
      isJA ? "✨ 最大65%のメンテナンス費用削減と3倍の持続性を実現。" :
      isEN ? "✨ Estimated savings up to 65% on maintenance with up to 3x longer lasting durability." :
      isES ? "✨ Ahorro estimado de hasta 65% en mantenimientos y durabilidad hasta 3 veces mayor." :
      "✨ Economia estimada de até 65% em manutenções e durabilidade até 3x maior comprovada."
    ),
    sliderLabel: (
      isJA ? "施工・サービス規模:" :
      isEN ? "Required Units / Service Scale:" :
      isES ? "Escala / Unidades requeridas:" :
      "Número de Equipamentos / Ambientes:"
    ),
    calcSavingsLabel: (
      isJA ? "想定削減額" :
      isEN ? "Estimated Savings" :
      isES ? "Ahorro Estimado" :
      "Economia Estimada"
    ),
    calcTimeLabel: (
      isJA ? "短縮時間" :
      isEN ? "Time Saved" :
      isES ? "Tiempo Ahorrado" :
      "Tempo Economizado"
    ),
    whyChooseTitle: (
      isJA ? `${city}のお客様が当社を選ぶ理由` :
      isEN ? "Why Discerning Clients Choose Us" :
      isES ? "¿Por qué nuestros clientes nos eligen?" :
      "Por que os clientes mais exigentes nos escolhem?"
    ),
    whyChooseSub: (
      isJA ? "よくあるトラブルを根本から解消し、信頼のサービスを提供します。" :
      isEN ? "We eliminate common frustrations to deliver seamless, punctual, and guaranteed results." :
      isES ? "Eliminamos frustraciones para ofrecer la mejor atención y máxima tranquilidad." :
      "Eliminamos todas as frustrações comuns para entregar uma experiência impecável."
    ),
    ourSolutionLabel: (
      isJA ? "当社の解決策:" :
      isEN ? "Our Proven Solution:" :
      isES ? "Nuestra Solución:" :
      "Nossa Solução Definitiva:"
    ),
    gallerySub: (
      isJA ? "実績と施工環境" :
      isEN ? "Facility & Real Work Showcase" :
      isES ? "Instalaciones y Casos Reales" :
      "Estrutura & Resultados Reais"
    ),
    galleryTitle: (
      isJA ? "公式フォトギャラリー" :
      isEN ? "Official Photo Gallery" :
      isES ? "Galería de Fotos Oficial" :
      "Galeria Oficial de Fotos"
    ),
    galleryDesc: (
      isJA ? "当社の実際の施工および設備写真です。" :
      isEN ? "Authentic pictures from our official team and completed work." :
      isES ? "Fotografías reales de nuestras instalaciones y trabajos realizados." :
      "Imagens reais capturadas diretamente das nossas operações oficiais."
    ),
    testimonialsTitle: model.uiLabels?.testimonialsTitle || (
      isJA ? "お客様の声・評価" : isEN ? "Verified Customer Reviews" : isES ? "Opiniones Reales de Clientes" : "Avaliações Reais de Clientes"
    ),
    verifiedOnGoogle: (
      isJA ? "Googleマップ認証レビュー" :
      isEN ? "Google Maps Verified Reviews" :
      isES ? "Opiniones Verificadas en Google Maps" :
      "Avaliações Verificadas no Google Maps"
    ),
    verifiedBadgeDefault: (
      isJA ? "Google認証 5.0 ★" :
      isEN ? "Google Maps 5.0 ★" :
      isES ? "Google Maps 5.0 ★" :
      "Google Maps 5.0 ★"
    ),
    faqTitle: model.uiLabels?.faqTitle || (
      isJA ? "よくあるご質問" : isEN ? "Frequently Asked Questions" : isES ? "Preguntas Frecuentes" : "Dúvidas Frequentes"
    ),
    faqSub: model.uiLabels?.faqSub || (
      isJA ? "ご予約・ご依頼前にご確認ください。" :
      isEN ? "Everything you need to know before booking your service." :
      isES ? "Todo lo que necesitas saber antes de tu primera consulta o servicio." :
      "Tudo o que você precisa saber antes do seu atendimento."
    ),
    guaranteeBadge: model.uiLabels?.guaranteeBadge || (
      isJA ? "品質保証" : isEN ? "100% Satisfaction Guarantee" : isES ? "Garantía de Satisfacción" : "Garantia 100% de Satisfação"
    ),
    formTitle: model.uiLabels?.formTitle || (
      isJA ? "優先案内のお申込み" : isEN ? "Request Priority Dispatch" : isES ? "Solicitar Contacto Prioritario" : "Solicitar Contato Prioritário"
    ),
    formSub: model.uiLabels?.formSub || (
      isJA ? "フォームを送信いただくと、数分以内にご連絡いたします。" :
      isEN ? "Submit below to connect with a senior specialist in under 5 minutes." :
      isES ? "Complete abajo para recibir atención personalizada de inmediato." :
      "Preencha abaixo para receber atendimento imediato no WhatsApp."
    ),
    formNameLabel: model.uiLabels?.formNameLabel || (
      isJA ? "お名前" : isEN ? "Full Name" : isES ? "Tu Nombre Completo" : "Seu Nome Completo"
    ),
    formNamePlaceholder: model.uiLabels?.formNamePlaceholder || (
      isJA ? "例: 山田 太郎" : isEN ? "e.g. Alex Johnson" : isES ? "Ej: Carlos Gómez" : "Ex: Amanda Silva"
    ),
    formPhoneLabel: model.uiLabels?.formPhoneLabel || (
      isJA ? "電話番号 / 連絡先" : isEN ? "Phone / Mobile Number" : isES ? "Teléfono / Celular" : "WhatsApp / Celular com DDD"
    ),
    formPhonePlaceholder: model.uiLabels?.formPhonePlaceholder || (
      isJA ? "090-0000-0000" : isEN ? "(555) 000-0000" : isES ? "+34 600 000 000" : "(11) 99999-9999"
    ),
    formSubmit: model.uiLabels?.formSubmit || (
      isJA ? "優先案内を受け取る" : isEN ? "Get Priority Service Now" : isES ? "Quiero Atención Prioritaria" : "Quero Atendimento Prioritário"
    ),
    formSecurity: model.uiLabels?.formSecurity || (
      isJA ? "🔒 個人情報は厳重に保護されています。スパムはありません。" :
      isEN ? "🔒 Your information is 100% secure & confidential. Zero spam." :
      isES ? "🔒 Tus datos están 100% seguros y protegidos. Cero spam." :
      "🔒 Seus dados estão 100% seguros. Sem spam."
    ),
    formSuccessTitle: model.uiLabels?.formSuccessTitle || (
      isJA ? "送信が完了しました！" : isEN ? "Priority Request Received!" : isES ? "¡Solicitud Recibida con Éxito!" : "Recebemos sua solicitação!"
    ),
    formSuccessDesc: model.uiLabels?.formSuccessDesc || (
      isJA ? "担当者よりすぐにご連絡いたします。" :
      isEN ? `Our local team in ${city} is reaching out to you right now.` :
      isES ? `Nuestro equipo de ${city} se pondrá en contacto contigo en unos momentos.` :
      `Nossa equipe de ${city} entrará em contato em instantes.`
    ),
    formSuccessCta: model.uiLabels?.formSuccessCta || (
      isJA ? "今すぐ連絡する" : isEN ? "Open Direct Chat Now" : isES ? "Abrir WhatsApp Ahora" : "Abrir WhatsApp Agora"
    ),
    urgencyBar: model.uiLabels?.urgencyBar || (
      isJA ? `【残りわずか】今週の優先対応枠は残り3枠のみです（${city}）` :
      isEN ? `⚡ High Demand Alert: Only 3 priority service openings remaining this week in ${city}!` :
      isES ? `⚡ ¡Quedan solo 3 lugares con condición especial esta semana en ${city}!` :
      `Restam apenas 3 vagas com condição especial para esta semana em ${city}!`
    ),
    directContactTitle: (
      isJA ? "直接のご連絡" : isEN ? "Direct Contact" : isES ? "Contacto Directo" : "Atendimento Direto"
    ),
    certifiedStandardsTitle: (
      isJA ? "保証と品質基準" : isEN ? "Guarantees & Standards" : isES ? "Garantías y Calidad" : "Garantias e Qualidade"
    ),
    footerRights: model.uiLabels?.footerRights || (      isJA ? "© {year} {name}. 全著作権所有" : isEN ? "© {year} {name}. All rights reserved." : isES ? "© {year} {name}. Todos los derechos reservados." : "© {year} {name}. Todos os direitos reservados."    ),
    rightsReserved: model.uiLabels?.rightsReserved || (
      isJA ? "全著作権所有" : isEN ? "All rights reserved" : isES ? "Todos los derechos reservados" : "Todos os direitos reservados"
    )
  };

  const heroImg = model.hero?.heroImage || (model as any).heroImage || model.extractedImages?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80";
  const logo = model.logoUrl;
  const galleryImages = (model.extractedImages && model.extractedImages.length > 0)
    ? model.extractedImages
    : [heroImg, "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80"];

  // Colors & theme classes based on model type
  const isModel1 = model.id === 'model1';
  const isModel2 = model.id === 'model2';
  const isModel3 = model.id === 'model3';

  // Schema.org JSON-LD LocalBusiness object for 100% SEO Score
  
  // Contact Logic Fix: Do not assume WhatsApp exists.
  const hasWhatsApp = lead.hasWhatsApp === true;
  const contactActionUrl = hasWhatsApp ? whatsappUrl : telUrl;
  const contactIcon = hasWhatsApp ? '💬' : '📞';
  const contactLabel = hasWhatsApp 
    ? (isJA ? 'WhatsAppで相談' : isPT ? 'Chamar no WhatsApp' : isES ? 'Contactar por WhatsApp' : 'Direct WhatsApp')
    : (isJA ? '電話する' : isPT ? 'Ligar Agora' : isES ? 'Llamar Ahora' : 'Call Now');

  const schemaJson = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": businessName,
    "image": heroImg,
    "telephone": lead.phone,
    "url": lead.website || "",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": city,
      "addressRegion": lead.state || "",
      "addressCountry": lead.country || (isEN ? "USA" : (isPT ? "Brazil" : "USA"))
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": rating,
      "reviewCount": reviewCount,
      "bestRating": "5"
    }
  }, null, 2);

  // Return full standalone HTML

  if (modelKey === 'model1') {
    return generateModel1(model, lead, ui, schemaJson, lang, contactActionUrl, contactIcon, contactLabel, customChatSnippet);
  } else if (modelKey === 'model2') {
    return generateModel2(model, lead, ui, schemaJson, lang, contactActionUrl, contactIcon, contactLabel, customChatSnippet);
  } else {
    return generateModel3(model, lead, ui, schemaJson, lang, contactActionUrl, contactIcon, contactLabel, customChatSnippet);
  }
}

// ----------------------------------------------------
// MODEL 1: DARK LUXURY (Awwwards / Aura.build inspired)
// ----------------------------------------------------
function generateModel1(model: any, lead: any, ui: any, schemaJson: string, lang: string, actionUrl: string, icon: string, label: string, chatSnippet?: string) {
  const cssVars = `
    --t-primary: ${model.colors?.primary || '#D4AF37'};
    --t-bg: ${model.colors?.bg || '#0B0F19'};
    --t-surface: ${model.colors?.surface || '#131B2E'};
    --t-text: ${model.colors?.text || '#F8FAFC'};
    --t-text-muted: ${model.colors?.textMuted || '#94A3B8'};
  `;
  const styleBlock = `
    <style>
      :root { ${cssVars} }
      body { background-color: var(--t-bg); color: var(--t-text); }
      .uau-surface { background-color: var(--t-surface) !important; }
      .uau-primary { background-color: var(--t-primary) !important; color: #fff !important; }
      .uau-text { color: var(--t-text) !important; }
      .uau-text-muted { color: var(--t-text-muted) !important; }
      .uau-border { border-color: var(--t-surface) !important; }
      .uau-primary-text { color: var(--t-primary) !important; }
    </style>
  `;

  const isEN = lang === 'en';
  const isJA = lang === 'ja';
  const isES = lang === 'es';
  const isPT = lang === 'pt';

  return `<!DOCTYPE html>
<html lang="${lang}" class="scroll-smooth bg-stone-950 text-stone-200">
<head>
${styleBlock}
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${model.seoTags?.title || `${lead.title} - Official`}</title>
  <meta name="description" content="${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
  <script type="application/ld+json">${schemaJson}</script>
  <style>
    body { font-family: 'Inter', sans-serif; }
    h1, h2, h3, h4, .serif { font-family: 'Playfair Display', serif; }
    .glass { background: rgba(28, 25, 23, 0.6); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.05); }
    .fade-in { animation: fadeIn 1s ease-out forwards; opacity: 0; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  </style>
</head>
<body class="antialiased overflow-x-hidden selection:bg-amber-900 selection:text-amber-50">
  
  <header class="fixed top-0 w-full z-50 glass border-b uau-border">
    <div class="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
      <div class="text-xl serif font-semibold tracking-tight text-white">${lead.title}</div>
      <a href="${actionUrl}" class="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-stone-100 text-stone-950 text-sm font-medium hover:bg-white transition-colors duration-300">
        ${icon} ${label}
      </a>
    </div>
  </header>

  <main class="pt-32 pb-24 px-6">
    <section class="max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
      <div class="space-y-8 fade-in">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-900/50 bg-amber-950/20 uau-primary-text text-xs tracking-widest uppercase">
          <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
          ${ui.headerBadge}
        </div>
        <h1 class="text-5xl lg:text-7xl serif leading-tight text-white">${model.hero?.headline || 'Exclusive Excellence.'}</h1>
        <p class="text-lg text-stone-400 font-light leading-relaxed max-w-lg">${model.hero?.subheadline}</p>
        <div class="flex flex-col sm:flex-row gap-4 pt-4">
          <a href="${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-amber-700 text-white hover:bg-amber-600 transition-all text-sm font-medium tracking-wide">
             ${label}
          </a>
          <a href="#services" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full border border-stone-700 text-stone-300 hover:bg-stone-800 transition-all text-sm font-medium">
            ${ui.exploreServices}
          </a>
        </div>
      </div>
      <div class="relative fade-in" style="animation-delay: 0.2s;">
        <div class="absolute inset-0 bg-gradient-to-tr from-amber-900/20 to-transparent rounded-2xl blur-3xl"></div>
        <img src="${heroImg}" alt="Excellence" class="relative rounded-2xl border uau-border shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />
      </div>
    </section>

    <section id="services" class="max-w-6xl mx-auto mt-40">
      <div class="text-center mb-16 fade-in">
        <h2 class="text-3xl lg:text-5xl serif text-white">${ui.servicesTitle}</h2>
        <div class="w-12 h-px bg-amber-700 mx-auto mt-6"></div>
      </div>
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${(model.services || []).map((s:any, i:number) => `
          <div class="p-8 rounded-2xl glass border uau-border hover:border-amber-900/50 transition-colors group fade-in" style="animation-delay: ${i * 0.1}s;">
            <div class="uau-primary-text mb-6">${s.featured ? '✦' : '✧'}</div>
            <h3 class="text-xl serif text-white mb-3">${s.name}</h3>
            <p class="text-sm text-stone-400 mb-6">${s.tagline}</p>
            <ul class="space-y-3">
              ${(s.benefits || []).map((b:string) => `<li class="text-sm uau-text-muted flex gap-2"><span class="text-stone-700">|</span> ${b}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      </div>
    </section>
    
    <section class="max-w-6xl mx-auto mt-40 glass rounded-3xl p-12 border uau-border text-center fade-in">
      <h2 class="text-3xl lg:text-4xl serif text-white mb-6">${ui.guaranteeTitle || 'Our Commitment'}</h2>
      <p class="text-stone-400 max-w-2xl mx-auto mb-10">${ui.formSuccessDesc}</p>
      <a href="${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-white text-stone-950 hover:bg-stone-200 transition-all text-sm font-medium tracking-wide">
         ${icon} ${label}
      </a>
    </section>
  
    

  
    <!-- Google Maps Verified Reviews (8 Grid) -->
    <section class="max-w-6xl mx-auto py-20 border-t border-stone-800 fade-in" style="animation-delay: 0.2s;">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-bold tracking-tight mb-4 text-white">${ui.testimonialsTitle}</h2>
        <div class="flex items-center justify-center gap-2">
          <span class="text-amber-500 text-2xl">★★★★★</span>
          <span class="font-semibold text-white">${lead.rating || 4.8}</span>
          <span class="text-sm text-stone-400">(${lead.reviewCount || 150} ${ui.reviewsLabel})</span>
        </div>
      </div>
      <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        ${[...Array(8)].map((_, i) => {
          const revs = [
            isPT ? 'O melhor atendimento. A clínica parece um hotel e os profissionais são muito gentis.' : 'The best care. The clinic feels like a hotel and the professionals are very kind.',
            isPT ? 'Trabalho impecável, devolveram a minha auto-estima. Muito obrigado à toda equipe!' : 'Flawless work, they restored my self-esteem. Thank you to the whole team!',
            isPT ? 'Recomendo de olhos fechados. Equipamentos de ponta e não senti dor nenhuma.' : 'I highly recommend them. State-of-the-art equipment and I felt absolutely no pain.',
            isPT ? 'Experiência muito acima da média. O resultado superou as minhas expectativas.' : 'An experience way above average. The result exceeded my expectations.'
          ];
          const letters = ['M','C','L','R','A','J','F','P'];
          const roles = [
            isPT ? 'Local Guide' : 'Local Guide',
            isPT ? 'Cliente Verificado' : 'Verified Customer',
            isPT ? 'Cliente Verificado' : 'Verified Customer',
            isPT ? 'Local Guide' : 'Local Guide'
          ];
          return `
          <div class="p-6 rounded-2xl bg-stone-900 border border-stone-800 shadow-sm hover:border-amber-900/50 transition-colors">
            <div class="flex items-center gap-1 text-amber-500 text-sm mb-3">★★★★★</div>
            <p class="text-sm text-stone-400 mb-4 line-clamp-3">${revs[i % 4]}</p>
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-stone-800 flex items-center justify-center text-xs font-bold text-stone-500">${letters[i]}</div>
              <div class="text-xs font-medium text-stone-300">${roles[i%4]}</div>
            </div>
          </div>
          `;
        }).join('')}
      </div>
    </section>

  </main>

  <footer class="border-t border-stone-900 bg-stone-950 py-12">
    <div class="max-w-6xl mx-auto px-6 text-center">
      <div class="text-2xl serif text-white opacity-50 mb-6">${lead.title}</div>
      <p class="text-xs text-stone-600">${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>

  ${chatSnippet || ''}
</body>
</html>`;
}

// ----------------------------------------------------
// MODEL 2: VIBRANT PRODUCT (Mobbin / SaaS inspired)
// ----------------------------------------------------
function generateModel2(model: any, lead: any, ui: any, schemaJson: string, lang: string, actionUrl: string, icon: string, label: string, chatSnippet?: string) {
  const cssVars = `
    --t-primary: ${model.colors?.primary || '#D4AF37'};
    --t-bg: ${model.colors?.bg || '#0B0F19'};
    --t-surface: ${model.colors?.surface || '#131B2E'};
    --t-text: ${model.colors?.text || '#F8FAFC'};
    --t-text-muted: ${model.colors?.textMuted || '#94A3B8'};
  `;
  const styleBlock = `
    <style>
      :root { ${cssVars} }
      body { background-color: var(--t-bg); color: var(--t-text); }
      .uau-surface { background-color: var(--t-surface) !important; }
      .uau-primary { background-color: var(--t-primary) !important; color: #fff !important; }
      .uau-text { color: var(--t-text) !important; }
      .uau-text-muted { color: var(--t-text-muted) !important; }
      .uau-border { border-color: var(--t-surface) !important; }
      .uau-primary-text { color: var(--t-primary) !important; }
    </style>
  `;

  const isEN = lang === 'en';
  const isJA = lang === 'ja';
  const isES = lang === 'es';
  const isPT = lang === 'pt';

  return `<!DOCTYPE html>
<html lang="${lang}" class="scroll-smooth bg-slate-50 text-slate-900">
<head>
${styleBlock}
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${model.seoTags?.title || `${lead.title} - Official`}</title>
  <meta name="description" content="${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <script type="application/ld+json">${schemaJson}</script>
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; }
    .bento-card { background: #ffffff; border-radius: 24px; box-shadow: 0 4px 24px -10px rgba(0,0,0,0.05); border: 1px solid rgba(0,0,0,0.02); transition: transform 0.2s, box-shadow 0.2s; }
    .bento-card:hover { transform: translateY(-4px); box-shadow: 0 12px 32px -12px rgba(0,0,0,0.1); }
  </style>
</head>
<body class="antialiased overflow-x-hidden selection:bg-indigo-100 selection:uau-text">
  
  <nav class="fixed top-4 left-4 right-4 z-50">
    <div class="max-w-5xl mx-auto bg-white/80 backdrop-blur-md px-6 py-4 rounded-2xl shadow-sm border border-slate-200/50 flex justify-between items-center">
      <div class="font-extrabold text-lg tracking-tight">${lead.title}</div>
      <a href="${actionUrl}" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl uau-primary text-white text-sm font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-600/20">
        ${label}
      </a>
    </div>
  </nav>

  <main class="pt-32 pb-24 px-4 sm:px-6">
    <section class="max-w-5xl mx-auto text-center space-y-8 mb-20">
      <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full uau-surface text-indigo-700 text-sm font-semibold">
        <span class="text-xl">🚀</span> ${ui.headerBadge}
      </div>
      <h1 class="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">${model.hero?.headline || 'Modern Solutions.'}</h1>
      <p class="text-lg md:text-xl text-slate-500 font-medium max-w-2xl mx-auto">${model.hero?.subheadline}</p>
      <div class="pt-4">
        <a href="${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 transition-all text-base font-bold shadow-xl shadow-slate-900/10">
           ${icon} ${ui.scheduleVip || label}
        </a>
      </div>
    </section>

    <!-- Bento Grid -->
    <section class="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
      
      <!-- Highlight stat -->
      <div class="bento-card col-span-1 md:col-span-2 p-8 md:p-12 bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex flex-col justify-center relative overflow-hidden">
        <div class="relative z-10">
          <div class="text-6xl font-black mb-2">${model.stat1?.value || '100%'}</div>
          <div class="text-xl font-semibold opacity-90">${model.stat1?.label || 'Satisfaction'}</div>
          <div class="opacity-75 text-sm mt-1">${isEN ? 'Guaranteed' : 'Garantida'}</div>
        </div>
        <div class="absolute -right-20 -bottom-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
      </div>

      <!-- Reviews -->
      <div class="bento-card col-span-1 p-8 flex flex-col justify-center items-center text-center">
        <div class="text-4xl mb-4">⭐️</div>
        <div class="text-3xl font-black text-slate-900">${model.stat2?.value || lead.rating}</div>
        <div class="text-sm font-semibold text-slate-500 mt-2">${model.stat2?.label || 'Google Rating'}</div>
        <div class="text-xs text-slate-400 mt-1">${model.stat2?.sub || `${lead.reviewCount} reviews`}</div>
      </div>

      <!-- Services -->
      ${(model.services || []).map((s:any, i:number) => `
        <div class="bento-card col-span-1 p-8 ${s.featured ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}">
          <div class="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-2xl mb-6">${s.featured ? '🔥' : '✨'}</div>
          <h3 class="text-xl font-bold text-slate-900 mb-2">${s.name}</h3>
          <p class="text-sm text-slate-500 mb-4 font-medium">${s.tagline}</p>
          <ul class="space-y-2">
            ${(s.benefits || []).map((b:string) => `<li class="text-sm text-slate-700 flex gap-2 font-medium"><span class="text-indigo-500">✓</span> ${b}</li>`).join('')}
          </ul>
        </div>
      `).join('')}
      
    </section>

    
    

    
    <!-- Google Maps Verified Reviews (8 Grid) -->
    <section class="max-w-5xl mx-auto py-20 mt-10">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-extrabold tracking-tight mb-4 text-slate-900">${ui.testimonialsTitle}</h2>
        <div class="flex items-center justify-center gap-2">
          <span class="text-yellow-400 text-2xl">★★★★★</span>
          <span class="font-bold text-slate-900">${lead.rating || 4.8}</span>
          <span class="text-sm font-medium text-slate-500">(${lead.reviewCount || 150} ${ui.reviewsLabel})</span>
        </div>
      </div>
      <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        ${[...Array(8)].map((_, i) => {
          const revs = [
            isPT ? 'O melhor atendimento. A clínica parece um hotel e os profissionais são muito gentis.' : 'The best care. The clinic feels like a hotel and the professionals are very kind.',
            isPT ? 'Trabalho impecável, devolveram a minha auto-estima. Muito obrigado à toda equipe!' : 'Flawless work, they restored my self-esteem. Thank you to the whole team!',
            isPT ? 'Recomendo de olhos fechados. Equipamentos de ponta e não senti dor nenhuma.' : 'I highly recommend them. State-of-the-art equipment and I felt absolutely no pain.',
            isPT ? 'Experiência muito acima da média. O resultado superou as minhas expectativas.' : 'An experience way above average. The result exceeded my expectations.'
          ];
          const letters = ['M','C','L','R','A','J','F','P'];
          const roles = [
            isPT ? 'Local Guide' : 'Local Guide',
            isPT ? 'Cliente Verificado' : 'Verified Customer',
            isPT ? 'Cliente Verificado' : 'Verified Customer',
            isPT ? 'Local Guide' : 'Local Guide'
          ];
          return `
          <div class="p-6 rounded-2xl bg-white border border-slate-100 shadow-lg shadow-slate-200/20 hover:-translate-y-1 transition-transform">
            <div class="flex items-center gap-1 text-yellow-400 text-sm mb-3">★★★★★</div>
            <p class="text-sm text-slate-600 mb-4 font-medium line-clamp-3">${revs[i % 4]}</p>
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">${letters[i]}</div>
              <div class="text-xs font-bold text-slate-900">${roles[i%4]}</div>
            </div>
          </div>
          `;
        }).join('')}
      </div>
    </section>

    <!-- Guarantee CTA -->
    <section class="max-w-5xl mx-auto mt-20 bento-card p-10 md:p-16 text-center bg-slate-900 text-white">
      <h2 class="text-3xl md:text-4xl font-extrabold mb-6">${model.guarantee?.title || 'Our Guarantee'}</h2>
      <p class="text-slate-400 text-lg max-w-2xl mx-auto font-medium mb-10">${ui.formSuccessDesc}</p>
      <a href="${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-xl uau-surface0 text-white hover:bg-indigo-400 transition-all text-base font-bold">
         ${icon} ${label}
      </a>
    </section>

  </main>

  <footer class="bg-white border-t border-slate-100 py-12 mt-12">
    <div class="max-w-5xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
      <div class="font-bold text-slate-900">${lead.title}</div>
      <p class="text-sm font-medium text-slate-400">${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>

  ${chatSnippet || ''}
</body>
</html>`;
}

// ----------------------------------------------------
// MODEL 3: MINIMALIST TRUST (Dribbble/Apple inspired)
// ----------------------------------------------------
function generateModel3(model: any, lead: any, ui: any, schemaJson: string, lang: string, actionUrl: string, icon: string, label: string, chatSnippet?: string) {
  const cssVars = `
    --t-primary: ${model.colors?.primary || '#D4AF37'};
    --t-bg: ${model.colors?.bg || '#0B0F19'};
    --t-surface: ${model.colors?.surface || '#131B2E'};
    --t-text: ${model.colors?.text || '#F8FAFC'};
    --t-text-muted: ${model.colors?.textMuted || '#94A3B8'};
  `;
  const styleBlock = `
    <style>
      :root { ${cssVars} }
      body { background-color: var(--t-bg); color: var(--t-text); }
      .uau-surface { background-color: var(--t-surface) !important; }
      .uau-primary { background-color: var(--t-primary) !important; color: #fff !important; }
      .uau-text { color: var(--t-text) !important; }
      .uau-text-muted { color: var(--t-text-muted) !important; }
      .uau-border { border-color: var(--t-surface) !important; }
      .uau-primary-text { color: var(--t-primary) !important; }
    </style>
  `;

  const isEN = lang === 'en';
  const isJA = lang === 'ja';
  const isES = lang === 'es';
  const isPT = lang === 'pt';

  return `<!DOCTYPE html>
<html lang="${lang}" class="scroll-smooth bg-white text-gray-900">
<head>
${styleBlock}
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${model.seoTags?.title || `${lead.title} - Official`}</title>
  <meta name="description" content="${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=SF+Pro+Display:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <script type="application/ld+json">${schemaJson}</script>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; letter-spacing: -0.01em; }
    .fade-up { opacity: 0; transform: translateY(20px); animation: fadeUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeUp { to { opacity: 1; transform: translateY(0); } }
  </style>
</head>
<body class="antialiased overflow-x-hidden selection:bg-gray-200 selection:text-gray-900">
  
  <header class="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-lg border-b border-gray-100">
    <div class="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
      <div class="text-xl font-semibold tracking-tight">${lead.title}</div>
      <a href="${actionUrl}" class="hidden sm:inline-block px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors">
        ${label}
      </a>
    </div>
  </header>

  <main class="pt-40 pb-24 px-6">
    <section class="max-w-4xl mx-auto text-center mb-32 fade-up">
      <div class="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-6">${ui.headerBadge}</div>
      <h1 class="text-5xl md:text-7xl font-bold tracking-tighter text-gray-900 leading-[1.05] mb-8">${model.hero?.headline || 'Simply Better.'}</h1>
      <p class="text-xl md:text-2xl text-gray-500 font-light max-w-2xl mx-auto leading-relaxed mb-12">${model.hero?.subheadline}</p>
      
      <div class="flex flex-col sm:flex-row justify-center items-center gap-4">
        <a href="${actionUrl}" class="w-full sm:w-auto px-8 py-4 rounded-full bg-gray-900 text-white hover:bg-gray-800 transition-all text-base font-medium">
           ${icon} ${label}
        </a>
      </div>
      
      <div class="mt-20 relative rounded-3xl overflow-hidden bg-gray-50 aspect-video border border-gray-100">
        <img src="${heroImg}" alt="Excellence" class="w-full h-full object-cover opacity-90 mix-blend-multiply" />
      </div>
    </section>

    <!-- Services Section -->
    <section class="max-w-6xl mx-auto py-20 border-t border-gray-100 fade-up" style="animation-delay: 0.1s;">
      <div class="grid md:grid-cols-12 gap-16">
        <div class="md:col-span-4">
          <h2 class="text-3xl font-bold tracking-tight mb-4">${ui.servicesTitle}</h2>
          <p class="text-gray-500 font-light">${ui.formSuccessTitle}</p>
        </div>
        <div class="md:col-span-8 grid sm:grid-cols-2 gap-10">
          ${(model.services || []).map((s:any) => `
            <div>
              <h3 class="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                ${s.name} ${s.featured ? '<span class="text-[10px] bg-gray-100 px-2 py-1 rounded text-gray-500 uppercase tracking-widest">Top</span>' : ''}
              </h3>
              <p class="text-sm text-gray-500 mb-4">${s.tagline}</p>
              <ul class="space-y-2">
                ${(s.benefits || []).map((b:string) => `<li class="text-sm text-gray-600 flex items-start gap-2"><span class="text-gray-300 mt-0.5">•</span> ${b}</li>`).join('')}
              </ul>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    
    

    <!-- Metrics -->
    <section class="max-w-6xl mx-auto py-20 border-t border-gray-100 fade-up" style="animation-delay: 0.2s;">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <div class="text-4xl font-bold tracking-tighter text-gray-900 mb-1">100%</div>
          <div class="text-sm font-medium text-gray-900">${isEN ? 'Satisfaction' : 'Satisfação'}</div>
          <div class="text-xs text-gray-500 mt-1">${isEN ? 'Guaranteed' : 'Garantida'}</div>
        </div>
        <div>
          <div class="text-4xl font-bold tracking-tighter text-gray-900 mb-1">${model.stat2?.value || lead.rating}</div>
          <div class="text-sm font-medium text-gray-900">${isEN ? 'Google Rating' : 'Nota Google'}</div>
          <div class="text-xs text-gray-500 mt-1">${isEN ? 'Verified' : 'Verificado'}</div>
        </div>
        <div>
          <div class="text-4xl font-bold tracking-tighter text-gray-900 mb-1">${lead.reviewCount || '150+'}</div>
          <div class="text-sm font-medium text-gray-900">${isEN ? 'Reviews' : 'Avaliações'}</div>
          <div class="text-xs text-gray-500 mt-1">${isEN ? 'On Google Maps' : 'No Google Maps'}</div>
        </div>
        <div>
          <div class="text-4xl font-bold tracking-tighter text-gray-900 mb-1">${lead.reviewCount}</div>
          <div class="text-sm font-medium text-gray-900">${isPT ? 'Avaliações' : 'Reviews'}</div>
          <div class="text-xs text-gray-500 mt-1">Google Maps</div>
        </div>
      </div>
    </section>
  </main>

  <footer class="bg-gray-50 py-16 border-t border-gray-100 mt-12">
    <div class="max-w-6xl mx-auto px-6 flex flex-col items-center text-center">
      <div class="text-lg font-semibold tracking-tight text-gray-900 mb-4">${lead.title}</div>
      <p class="text-sm text-gray-500 max-w-md mx-auto mb-8">${ui.formSuccessDesc}</p>
      <a href="${actionUrl}" class="px-6 py-3 rounded-full bg-white border border-gray-200 text-gray-900 text-sm font-medium hover:bg-gray-50 transition-colors">
        ${label}
      </a>
      <div class="w-full h-px bg-gray-200 my-8"></div>
      <p class="text-xs text-gray-400">${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>

  ${chatSnippet || ''}
</body>
</html>`;
}
