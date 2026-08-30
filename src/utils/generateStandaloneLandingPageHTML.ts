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
    rightsReserved: model.uiLabels?.rightsReserved || (
      isJA ? "全著作権所有" : isEN ? "All rights reserved" : isES ? "Todos los derechos reservados" : "Todos os direitos reservados"
    )
  };

  const heroImg = model.hero.heroImage || model.extractedImages?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80";
  const logo = model.logoUrl;
  const galleryImages = (model.extractedImages && model.extractedImages.length > 0)
    ? model.extractedImages
    : [heroImg, "https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80", "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=800&q=80"];

  // Colors & theme classes based on model type
  const isModel1 = model.id === 'model1';
  const isModel2 = model.id === 'model2';
  const isModel3 = model.id === 'model3';

  // Schema.org JSON-LD LocalBusiness object for 100% SEO Score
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
  return `<!DOCTYPE html>
<html lang="${lang}" class="scroll-smooth">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${model.seoTags?.title || `${businessName} - Official Website in ${city}`}</title>
  <meta name="description" content="${model.seoTags?.metaDescription || `Schedule your appointment with ${businessName} in ${city}. Over ${reviewCount} 5-star reviews.`}" />
  
  <!-- OpenGraph / Social Meta Tags -->
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${businessName} - ${model.hero.headline}" />
  <meta property="og:description" content="${model.hero.subheadline}" />
  <meta property="og:image" content="${heroImg}" />

  <!-- Tailwind CSS CDN -->
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          fontFamily: {
            sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
            serif: ['Playfair Display', 'Georgia', 'serif'],
            editorial: ['Playfair Display', 'serif']
          },
          colors: {
            gold: {
              400: '#F59E0B',
              500: '#D4AF37',
              600: '#B8860B'
            }
          }
        }
      }
    }
  </script>

  <!-- Google Fonts Preconnect & Styles -->
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;0,800;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">

  <!-- Schema.org Structured Data for 100% SEO Score -->
  <script type="application/ld+json">
${schemaJson}
  </script>

  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; overflow-x: hidden; }
    h1, h2, .font-serif { font-family: 'Playfair Display', serif; }
    .gold-gradient { background: linear-gradient(135deg, #F59E0B 0%, #D4AF37 50%, #FBBF24 100%); }
    .gold-text { background: linear-gradient(135deg, #F59E0B 0%, #D4AF37 50%, #FDE68A 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
    .gold-border { border-color: rgba(212, 175, 55, 0.3); }
    .parallax-orb { transition: transform 0.1s ease-out; will-change: transform; }
    .tilt-card { transition: transform 0.2s cubic-bezier(0.25, 1, 0.5, 1), box-shadow 0.2s ease; transform-style: preserve-3d; }
  </style>
</head>
<body class="${isModel1 ? 'bg-[#0B0F19] text-slate-100' : isModel2 ? 'bg-[#F8FAFC] text-slate-900' : 'bg-[#FAFAF9] text-stone-900'} antialiased selection:bg-amber-500 selection:text-slate-950 relative">

  <!-- PARALLAX GLOWING BACKGROUND ORBS -->
  <div id="orb-1" class="parallax-orb pointer-events-none absolute -top-32 -left-32 w-[550px] h-[550px] ${isModel1 ? 'bg-amber-500/10' : isModel2 ? 'bg-emerald-500/10' : 'bg-teal-500/5'} rounded-full blur-[120px] -z-10"></div>
  <div id="orb-2" class="parallax-orb pointer-events-none absolute top-[700px] -right-40 w-[600px] h-[600px] ${isModel1 ? 'bg-indigo-600/10' : isModel2 ? 'bg-indigo-500/10' : 'bg-stone-400/10'} rounded-full blur-[140px] -z-10"></div>

  <!-- TOP VIP NOTIFICATION BAR -->
  <aside aria-label="Announcement" class="${isModel1 ? 'bg-[#111827] border-b border-amber-500/20 text-slate-200' : isModel2 ? 'bg-gradient-to-r from-emerald-600 to-indigo-600 text-white' : 'bg-stone-900 text-stone-200'} py-2 px-4 text-center text-xs font-medium tracking-wide flex items-center justify-center gap-2">
    <span>✨</span>
    <span>${isModel2 ? ui.urgencyBar : ui.exclusiveServiceBar}</span>
  </aside>

  <!-- STICKY NAVBAR -->
  <header class="sticky top-0 z-40 ${isModel1 ? 'bg-[#0B0F19]/95 border-b border-slate-800/80 text-white' : isModel2 ? 'bg-white/95 border-b border-slate-200 text-slate-900' : 'bg-[#FAFAF9]/95 border-b border-stone-200 text-stone-900'} backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-sm">
    <div class="flex items-center gap-3">
      <div class="flex items-center gap-2">
        ${logo ? `
          <img src="${logo}" alt="${businessName}" class="h-9 max-w-[160px] object-contain rounded" />
        ` : `
          <div class="w-10 h-10 rounded-xl ${isModel1 ? 'bg-gradient-to-tr from-amber-500 to-amber-300 text-slate-950 font-serif font-extrabold text-lg' : isModel2 ? 'bg-emerald-500 text-white font-bold text-lg' : 'bg-stone-900 text-white font-serif text-lg'} flex items-center justify-center shadow">
            ${businessName.charAt(0)}
          </div>
        `}
        ${model.partnerLogoUrl ? `
          <div class="hidden sm:flex items-center gap-2 pl-2.5 border-l ${isModel1 ? 'border-slate-800' : 'border-slate-300'}">
            <span class="text-[9px] ${isModel1 ? 'text-slate-400' : 'text-slate-500'} font-mono">PARTNER</span>
            <img src="${model.partnerLogoUrl}" alt="Partner Logo" class="h-6 max-w-[90px] object-contain" />
          </div>
        ` : ''}
      </div>
      <div>
        <span class="font-extrabold text-base tracking-tight block leading-none">${businessName}</span>
        <span class="text-[10px] ${isModel1 ? 'text-amber-400' : isModel2 ? 'text-emerald-600' : 'text-stone-500'} font-bold uppercase tracking-widest block mt-0.5">${ui.headerBadge}</span>
      </div>
    </div>

    <!-- Nav Links (Desktop) -->
    ${model.navCategories && model.navCategories.length > 0 ? `
      <nav class="hidden lg:flex items-center gap-5 text-xs font-semibold ${isModel1 ? 'text-slate-300' : 'text-slate-600'}">
        ${model.navCategories.slice(0, 4).map(c => `<a href="#services" class="hover:${isModel1 ? 'text-amber-400' : 'text-emerald-600'} transition">${c}</a>`).join('')}
      </nav>
    ` : `
      <nav class="hidden lg:flex items-center gap-6 text-xs font-semibold ${isModel1 ? 'text-slate-300' : 'text-slate-600'}">
        <a href="#services" class="hover:${isModel1 ? 'text-amber-400' : 'text-emerald-600'} transition">${isJA ? 'サービス' : (isEN ? 'Services' : (isES ? 'Servicios' : 'Serviços'))}</a>
        <a href="#gallery" class="hover:${isModel1 ? 'text-amber-400' : 'text-emerald-600'} transition">${isJA ? '写真' : (isEN ? 'Photos' : (isES ? 'Fotos' : 'Fotos'))}</a>
        <a href="#calculator" class="hover:${isModel1 ? 'text-amber-400' : 'text-emerald-600'} transition">${isJA ? '見積り' : (isEN ? 'Calculator' : (isES ? 'Calculadora' : 'Calculadora'))}</a>
        <a href="#reviews" class="hover:${isModel1 ? 'text-amber-400' : 'text-emerald-600'} transition">${isJA ? '評価' : (isEN ? 'Reviews' : (isES ? 'Reseñas' : 'Avaliações'))}</a>
        <a href="#faq" class="hover:${isModel1 ? 'text-amber-400' : 'text-emerald-600'} transition">FAQ</a>
      </nav>
    `}

    <div class="flex items-center gap-3">
      ${model.directPhone ? `
        <a href="tel:${model.directPhone.replace(/[^0-9]/g, '')}" class="hidden md:inline-flex items-center gap-1.5 text-xs font-bold ${isModel1 ? 'text-amber-400 bg-slate-900 border-slate-800' : isModel2 ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-stone-800 bg-stone-100 border-stone-200'} border px-3.5 py-1.5 rounded-full">
          <span>📞</span>
          <span>${model.directPhone}</span>
        </a>
      ` : ''}

      <!-- Google Rating Badge -->
      <div class="hidden sm:flex items-center gap-1.5 text-xs ${isModel1 ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-100 border-slate-200 text-slate-800'} border px-3 py-1.5 rounded-full font-bold">
        <span class="text-amber-400">★</span>
        <span>${rating}</span>
        <span class="${isModel1 ? 'text-slate-400' : 'text-slate-500'} font-normal">(${reviewCount})</span>
      </div>

      <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="${isModel1 ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-extrabold hover:from-amber-400 hover:to-amber-300 shadow-amber-500/20' : isModel2 ? 'bg-emerald-500 text-white font-extrabold hover:bg-emerald-400 shadow-emerald-500/20' : 'bg-stone-900 text-white font-bold hover:bg-stone-800'} px-4 sm:px-5 py-2.5 rounded-full text-xs shadow-lg transition-all transform hover:scale-105 inline-flex items-center gap-1.5">
        <span>${ui.scheduleVip}</span>
        <span>→</span>
      </a>
    </div>
  </header>

  <!-- HERO SECTION -->
  <section class="relative pt-12 sm:pt-16 pb-16 px-4 sm:px-8 max-w-6xl mx-auto overflow-hidden">
    <div class="text-center space-y-5 max-w-3xl mx-auto">
      
      <!-- Trust Badge -->
      <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full ${isModel1 ? 'bg-amber-500/10 border border-amber-500/30 text-amber-300' : isModel2 ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 font-bold' : 'bg-stone-200/70 border border-stone-300 text-stone-800'} text-xs font-semibold">
        <span>🏆</span>
        <span>${model.hero.badge}</span>
      </div>

      <!-- Headline -->
      <h1 class="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12] ${isModel1 ? 'text-white font-serif' : isModel2 ? 'text-slate-900' : 'text-stone-900 font-serif'}">
        ${model.hero.headline}
      </h1>

      <!-- Subheadline -->
      <p class="text-sm sm:text-base ${isModel1 ? 'text-slate-300' : 'text-slate-600'} max-w-2xl mx-auto leading-relaxed">
        ${model.hero.subheadline}
      </p>

      <!-- CTAs & Proof -->
      <div class="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
        <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="${isModel1 ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-extrabold shadow-amber-500/20' : isModel2 ? 'bg-emerald-500 hover:bg-emerald-400 text-white font-extrabold shadow-emerald-500/30' : 'bg-stone-900 hover:bg-stone-800 text-white font-bold'} w-full sm:w-auto px-8 py-4 rounded-full text-sm shadow-xl transition-all transform hover:scale-105 inline-flex items-center justify-center gap-2">
          <span>💬</span>
          <span>${model.hero.ctaPrimaryText}</span>
        </a>

        <a href="#services" class="${isModel1 ? 'bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-slate-700' : isModel2 ? 'bg-white hover:bg-slate-50 text-slate-800 border-slate-300' : 'bg-transparent hover:bg-stone-200 text-stone-800 border-stone-300'} border w-full sm:w-auto px-6 py-4 rounded-full text-sm font-semibold transition inline-flex items-center justify-center gap-2">
          <span>${model.hero.ctaSecondaryText || (isJA ? 'サービス一覧を見る' : (isEN ? 'Explore Services' : (isES ? 'Explorar Servicios' : 'Conhecer Nossos Serviços')))}</span>
          <span>↓</span>
        </a>
      </div>

      <!-- Trust rating pill -->
      <div class="flex items-center justify-center gap-2 text-xs ${isModel1 ? 'text-slate-400' : 'text-slate-500'} pt-1">
        <span class="text-amber-400">★★★★★</span>
        <span>${model.hero.trustText}</span>
      </div>
    </div>

    <!-- Hero Image Showcase -->
    <div class="mt-12 relative max-w-4xl mx-auto rounded-3xl overflow-hidden shadow-2xl border ${isModel1 ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'}">
      <img src="${heroImg}" alt="${businessName}" class="w-full h-[320px] sm:h-[460px] object-cover" />
      <div class="absolute inset-0 bg-gradient-to-t ${isModel1 ? 'from-[#0B0F19] via-transparent to-transparent' : 'from-black/60 via-transparent to-transparent'}"></div>

      <!-- Floating Stat Cards Overlay -->
      <div class="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 grid grid-cols-3 gap-2 sm:gap-4 text-center">
        ${(model.hero.stats || []).map(st => `
          <div class="${isModel1 ? 'bg-slate-950/85 border border-slate-800' : 'bg-white/95 border border-white'} backdrop-blur-md p-3 sm:p-4 rounded-2xl shadow-lg">
            <div class="${isModel1 ? 'text-amber-400' : 'text-emerald-600'} font-extrabold text-base sm:text-2xl font-mono">${st.value}</div>
            <div class="text-[11px] sm:text-xs font-bold ${isModel1 ? 'text-white' : 'text-slate-800'} mt-0.5 truncate">${st.label}</div>
            <div class="text-[9px] sm:text-[10px] ${isModel1 ? 'text-slate-400' : 'text-slate-500'} truncate">${st.sub}</div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- 5-Item Value Propositions / Trust Pillars Bar -->
    ${model.valueProps && model.valueProps.length > 0 ? `
      <div class="mt-8 max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        ${model.valueProps.map(vp => `
          <div class="rounded-2xl p-4 text-center border ${isModel1 ? 'bg-slate-900/90 border-amber-500/20 text-white' : isModel2 ? 'bg-white border-slate-200 text-slate-900 shadow-sm' : 'bg-white border-stone-200 text-stone-900'} space-y-1.5">
            <div class="w-7 h-7 rounded-xl ${isModel1 ? 'bg-amber-500/10 text-amber-400' : isModel2 ? 'bg-emerald-50 text-emerald-600' : 'bg-teal-50 text-teal-800'} mx-auto flex items-center justify-center font-bold text-xs">✓</div>
            <div class="text-xs font-extrabold tracking-tight">${vp.title}</div>
            <div class="text-[10px] ${isModel1 ? 'text-slate-400' : 'text-slate-500'} leading-snug">${vp.desc}</div>
          </div>
        `).join('')}
      </div>
    ` : ''}
  </section>

  <!-- SPEED & GOOGLE 100/100 AUDIT PROOF BANNER -->
  <section class="border-y ${isModel1 ? 'border-slate-800 bg-slate-950/80' : 'border-slate-200 bg-slate-100'} py-4 px-4">
    <div class="max-w-6xl mx-auto flex flex-wrap items-center justify-around gap-4 text-center text-xs">
      <div class="flex items-center gap-2">
        <span class="text-emerald-500 font-bold">⚡ 0.7s Load Time</span>
        <span class="${isModel1 ? 'text-slate-400' : 'text-slate-500'}">(7.7x Faster than regular sites)</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-emerald-500 font-bold">🛡️ 100/100 Google PageSpeed</span>
        <span class="${isModel1 ? 'text-slate-400' : 'text-slate-500'}">(Zero CLS Shift)</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-amber-500 font-bold">📍 100% Local SEO Ready</span>
        <span class="${isModel1 ? 'text-slate-400' : 'text-slate-500'}">(Top 3 Google Maps Pack)</span>
      </div>
    </div>
  </section>

  <!-- PAIN POINTS VS GUARANTEED SOLUTIONS -->
  ${model.painPoints && model.painPoints.length > 0 ? `
  <section class="py-16 px-4 sm:px-8 max-w-6xl mx-auto">
    <div class="text-center max-w-2xl mx-auto mb-12">
      <h2 class="text-2xl sm:text-4xl font-extrabold tracking-tight ${isModel1 ? 'text-white' : 'text-slate-900'}">
        ${ui.whyChooseTitle}
      </h2>
      <p class="text-xs sm:text-sm ${isModel1 ? 'text-slate-400' : 'text-slate-600'} mt-2">
        ${ui.whyChooseSub}
      </p>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${model.painPoints.map(p => `
        <div class="rounded-2xl p-6 border ${isModel1 ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200 shadow-sm'} space-y-3">
          <div class="flex items-start gap-3">
            <span class="text-rose-500 text-lg">✕</span>
            <div>
              <strong class="text-sm font-bold ${isModel1 ? 'text-rose-300' : 'text-rose-600'}">${p.title}</strong>
              <p class="text-xs ${isModel1 ? 'text-slate-400' : 'text-slate-600'} mt-0.5">${p.desc}</p>
            </div>
          </div>
          <div class="pt-3 border-t ${isModel1 ? 'border-slate-800' : 'border-slate-100'} flex items-start gap-3">
            <span class="text-emerald-500 text-lg">✓</span>
            <div>
              <strong class="text-xs font-bold ${isModel1 ? 'text-emerald-400' : 'text-emerald-700'}">${ui.ourSolutionLabel}</strong>
              <p class="text-xs ${isModel1 ? 'text-slate-200' : 'text-slate-800'} mt-0.5">${p.solution}</p>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  </section>
  ` : ''}

  <!-- SIGNATURE SERVICES & SOLUTIONS GRID -->
  <section id="services" class="py-16 px-4 sm:px-8 max-w-6xl mx-auto ${isModel1 ? 'bg-[#0E1526]/50' : isModel2 ? 'bg-slate-50/70' : 'bg-stone-50/70'} rounded-3xl border ${isModel1 ? 'border-slate-800' : 'border-slate-200'}">
    <div class="text-center max-w-2xl mx-auto mb-12">
      <span class="text-xs font-bold uppercase tracking-widest ${isModel1 ? 'text-amber-400' : isModel2 ? 'text-emerald-600' : 'text-stone-600'}">${ui.servicesSub}</span>
      <h2 class="text-2xl sm:text-4xl font-extrabold tracking-tight mt-1 ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">
        ${ui.servicesTitle}
      </h2>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      ${(model.services || []).map((srv, idx) => `
        <div class="rounded-2xl overflow-hidden border ${isModel1 ? 'bg-slate-900 border-slate-800 hover:border-amber-500/40' : isModel2 ? 'bg-white border-slate-200 hover:border-emerald-500/40 shadow-sm' : 'bg-white border-stone-200 hover:border-stone-400 shadow-sm'} transition-all transform hover:-translate-y-1 flex flex-col justify-between">
          <div>
            ${srv.image ? `
              <div class="h-48 overflow-hidden relative">
                <img src="${srv.image}" alt="${srv.name}" class="w-full h-full object-cover transition duration-300 hover:scale-105" />
                ${srv.featured ? `<span class="absolute top-3 right-3 text-[10px] font-extrabold px-2.5 py-1 rounded-full ${isModel1 ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-white'} shadow">★ VIP Choice</span>` : ''}
              </div>
            ` : ''}
            <div class="p-5 space-y-3">
              <h3 class="font-extrabold text-base ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">${srv.name}</h3>
              <p class="text-xs ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-600' : 'text-stone-600'} leading-relaxed">${srv.tagline}</p>
              
              ${srv.benefits && srv.benefits.length > 0 ? `
                <ul class="space-y-1.5 pt-2 text-xs ${isModel1 ? 'text-slate-300' : isModel2 ? 'text-slate-700' : 'text-stone-700'}">
                  ${srv.benefits.map(b => `
                    <li class="flex items-center gap-2">
                      <span class="text-emerald-500 font-bold">✓</span>
                      <span>${b}</span>
                    </li>
                  `).join('')}
                </ul>
              ` : ''}
            </div>
          </div>

          <div class="p-5 pt-0">
            <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="w-full text-center py-2.5 px-4 rounded-xl text-xs font-bold block ${isModel1 ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700' : isModel2 ? 'bg-slate-100 hover:bg-emerald-50 text-emerald-700 border border-slate-200' : 'bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-200'} transition">
              ${ui.checkPricing} →
            </a>
          </div>
        </div>
      `).join('')}
    </div>
  </section>

  <!-- REAL PHOTOS / GALLERY FROM ORIGINAL SITE -->
  <section id="gallery" class="py-16 px-4 sm:px-8 max-w-6xl mx-auto">
    <div class="text-center max-w-2xl mx-auto mb-10">
      <span class="text-xs font-bold uppercase tracking-widest ${isModel1 ? 'text-amber-400' : isModel2 ? 'text-emerald-600' : 'text-stone-600'}">
        ${ui.gallerySub}
      </span>
      <h2 class="text-2xl sm:text-4xl font-extrabold tracking-tight mt-1 ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">
        ${ui.galleryTitle}
      </h2>
      <p class="text-xs sm:text-sm ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-600' : 'text-stone-600'} mt-1">
        ${ui.galleryDesc}
      </p>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
      ${galleryImages.slice(0, 8).map((img, i) => `
        <div class="rounded-2xl overflow-hidden border ${isModel1 ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'} shadow h-40 sm:h-52 group relative">
          <img src="${img}" alt="${businessName} Photo ${i+1}" class="w-full h-full object-cover transition duration-300 group-hover:scale-110" />
          <div class="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-bold">
            🔍 ${businessName}
          </div>
        </div>
      `).join('')}
    </div>
  </section>

  <!-- INTERACTIVE ROI / VALUE CALCULATOR -->
  <section id="calculator" class="py-16 px-4 sm:px-8 max-w-4xl mx-auto">
    <div class="rounded-3xl p-6 sm:p-10 border ${isModel1 ? 'bg-gradient-to-b from-slate-900 to-slate-950 border-amber-500/30 shadow-2xl' : 'bg-white border-slate-200 shadow-xl'} space-y-6 text-center">
      <div>
        <span class="text-xs font-bold uppercase tracking-wider ${isModel1 ? 'text-amber-400' : isModel2 ? 'text-emerald-600' : 'text-stone-600'}">${isJA ? 'シミュレーター' : (isEN ? 'Interactive Estimator' : (isES ? 'Estimador Interactivo' : 'Estimador Interativo'))}</span>
        <h2 class="text-2xl sm:text-3xl font-extrabold mt-1 ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">${ui.calculatorTitle}</h2>
        <p class="text-xs sm:text-sm ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-600' : 'text-stone-600'} max-w-xl mx-auto mt-2">${ui.calculatorDesc}</p>
      </div>

      <!-- Slider Component -->
      <div class="max-w-md mx-auto space-y-4 pt-4 text-left">
        <label class="block text-xs font-bold ${isModel1 ? 'text-slate-300' : isModel2 ? 'text-slate-700' : 'text-stone-700'} flex justify-between">
          <span>${ui.sliderLabel}</span>
          <span id="slider-val" class="font-mono text-amber-400 font-bold text-sm">3</span>
        </label>
        <input type="range" id="roi-slider" min="1" max="10" value="3" class="w-full accent-amber-500 cursor-pointer" oninput="updateCalculator(this.value)" />

        <div class="grid grid-cols-2 gap-3 pt-4">
          <div class="${isModel1 ? 'bg-slate-950 border-slate-800' : isModel2 ? 'bg-slate-50 border-slate-200' : 'bg-stone-50 border-stone-200'} border p-3.5 rounded-xl text-center">
            <span class="text-[10px] ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-500' : 'text-stone-500'} block">${ui.calcSavingsLabel}</span>
            <strong id="calc-savings" class="text-base sm:text-lg font-mono text-emerald-400 font-bold">$1,200</strong>
          </div>
          <div class="${isModel1 ? 'bg-slate-950 border-slate-800' : isModel2 ? 'bg-slate-50 border-slate-200' : 'bg-stone-50 border-stone-200'} border p-3.5 rounded-xl text-center">
            <span class="text-[10px] ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-500' : 'text-stone-500'} block">${ui.calcTimeLabel}</span>
            <strong id="calc-time" class="text-base sm:text-lg font-mono text-amber-400 font-bold">14 hrs</strong>
          </div>
        </div>

        <p class="text-[11px] text-center ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-500' : 'text-stone-500'} pt-2">${ui.calculatorSavings}</p>

        <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="w-full py-3.5 px-6 rounded-full text-center text-xs font-bold ${isModel1 ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950' : isModel2 ? 'bg-emerald-500 text-white' : 'bg-stone-900 text-white'} block shadow-lg transition transform hover:scale-[1.02]">
          ${ui.calculatorCta} →
        </a>
      </div>
    </div>
  </section>

  <!-- GOOGLE MAPS REVIEWS & SOCIAL PROOF -->
  ${(model.testimonials && model.testimonials.length > 0) ? `
  <section id="reviews" class="py-16 px-4 sm:px-8 max-w-6xl mx-auto">
    <div class="text-center max-w-2xl mx-auto mb-10 space-y-2">
      <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${isModel1 ? 'bg-slate-900 border border-amber-500/30 text-amber-300' : isModel2 ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-stone-100 border border-stone-200 text-stone-800'}">
        <span class="text-[#4285F4] font-black">G</span><span class="text-[#EA4335] font-black">o</span><span class="text-[#FBBC05] font-black">o</span><span class="text-[#4285F4] font-black">g</span><span class="text-[#34A853] font-black">l</span><span class="text-[#EA4335] font-black">e</span>
        <span>• ${ui.verifiedOnGoogle}</span>
      </div>
      <h2 class="text-2xl sm:text-4xl font-extrabold tracking-tight ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">${ui.testimonialsTitle}</h2>
      <div class="flex items-center justify-center gap-2 text-amber-400 text-sm mt-1">
        <span>★★★★★</span>
        <span class="font-bold text-xs ${isModel1 ? 'text-slate-200' : isModel2 ? 'text-slate-800' : 'text-stone-800'}">${rating} / 5.0 (${reviewCount}+ ${ui.reviewsLabel})</span>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      ${model.testimonials.map(t => `
        <div class="p-6 rounded-2xl border ${isModel1 ? 'bg-slate-900/90 border-slate-800 hover:border-amber-500/40' : isModel2 ? 'bg-white border-slate-200 shadow-sm hover:shadow-md' : 'bg-white border-stone-200 shadow-sm hover:shadow-md'} transition space-y-4 flex flex-col justify-between">
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1 text-amber-400 text-xs">
                ${'★'.repeat(t.rating || 5)}
              </div>
              <span class="text-[10px] text-slate-400">
                ${t.date || (isPT ? 'Avaliação verificada no Google' : (isEN ? 'Verified Google Review' : (isJA ? '確認済みのクチコミ' : 'Reseña Verificada')))}
              </span>
            </div>
            <p class="text-xs sm:text-sm ${isModel1 ? 'text-slate-300' : isModel2 ? 'text-slate-700' : 'text-stone-700'} italic leading-relaxed">"${t.text}"</p>
          </div>

          <div class="flex items-center justify-between pt-3 border-t ${isModel1 ? 'border-slate-800' : isModel2 ? 'border-slate-100' : 'border-stone-100'}">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full bg-slate-700 overflow-hidden flex-shrink-0 border ${isModel1 ? 'border-amber-400/40' : isModel2 ? 'border-emerald-500/30' : 'border-stone-300'}">
                <img src="${t.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}" alt="${t.name}" class="w-full h-full object-cover" />
              </div>
              <div>
                <div class="flex items-center gap-1.5">
                  <strong class="text-xs font-bold block ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">${t.name}</strong>
                  ${t.isLocalGuide ? `<span class="text-[9px] ${isModel1 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : isModel2 ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-800'} px-1.5 py-0.2 rounded font-bold">Local Guide</span>` : ''}
                </div>
                <span class="text-[10px] ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-500' : 'text-stone-500'} block">${t.role}</span>
              </div>
            </div>

            <span class="text-[10px] ${isModel1 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : isModel2 ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-stone-100 text-stone-800 border border-stone-200'} px-2 py-0.5 rounded-lg font-bold">
              ✓ ${t.resultsBadge || ui.verifiedBadgeDefault}
            </span>
          </div>
        </div>
      `).join('')}
    </div>
  </section>
  ` : ''}

  <!-- 100% SATISFACTION GUARANTEE -->
  ${model.guarantee ? `
  <section class="py-12 px-4 sm:px-8 max-w-4xl mx-auto">
    <div class="p-6 sm:p-8 rounded-3xl border ${isModel1 ? 'bg-slate-950 border-amber-500/30' : isModel2 ? 'bg-amber-50 border-amber-200' : 'bg-stone-100 border-stone-200'} flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
      <div class="text-4xl sm:text-5xl">🛡️</div>
      <div class="space-y-1 flex-1">
        <span class="text-[11px] font-bold uppercase tracking-widest ${isModel1 ? 'text-amber-400' : isModel2 ? 'text-amber-800' : 'text-stone-700'}">${ui.guaranteeBadge}</span>
        <h3 class="text-lg sm:text-xl font-extrabold ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">${model.guarantee.title}</h3>
        <p class="text-xs ${isModel1 ? 'text-slate-300' : isModel2 ? 'text-slate-700' : 'text-stone-700'} leading-relaxed">${model.guarantee.description}</p>
      </div>
    </div>
  </section>
  ` : ''}

  <!-- PRIORITY VIP BOOKING & CONTACT FORM -->
  <section id="booking" class="py-16 px-4 sm:px-8 max-w-xl mx-auto">
    <div class="rounded-3xl p-6 sm:p-8 border ${isModel1 ? 'bg-slate-900 border-slate-800' : isModel2 ? 'bg-white border-slate-200 shadow-xl' : 'bg-white border-stone-200 shadow-xl'} space-y-5">
      <div class="text-center space-y-1">
        <h2 class="text-xl sm:text-2xl font-extrabold ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">${ui.formTitle}</h2>
        <p class="text-xs ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-600' : 'text-stone-600'}">${ui.formSub}</p>
      </div>

      <form id="vip-form" onsubmit="handleFormSubmit(event)" class="space-y-4">
        <div>
          <label class="block text-xs font-bold ${isModel1 ? 'text-slate-300' : isModel2 ? 'text-slate-700' : 'text-stone-700'} mb-1">${ui.formNameLabel}</label>
          <input type="text" required id="form-name" placeholder="${ui.formNamePlaceholder}" class="w-full px-4 py-3 rounded-xl text-xs border ${isModel1 ? 'bg-slate-950 border-slate-800 text-white' : isModel2 ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-stone-50 border-stone-300 text-stone-900'} focus:outline-none focus:ring-2 focus:ring-amber-500" />
        </div>

        <div>
          <label class="block text-xs font-bold ${isModel1 ? 'text-slate-300' : isModel2 ? 'text-slate-700' : 'text-stone-700'} mb-1">${ui.formPhoneLabel}</label>
          <input type="tel" required id="form-phone" placeholder="${ui.formPhonePlaceholder}" class="w-full px-4 py-3 rounded-xl text-xs border ${isModel1 ? 'bg-slate-950 border-slate-800 text-white' : isModel2 ? 'bg-slate-50 border-slate-300 text-slate-900' : 'bg-stone-50 border-stone-300 text-stone-900'} focus:outline-none focus:ring-2 focus:ring-amber-500" />
        </div>

        <button type="submit" class="w-full py-4 rounded-xl text-xs font-extrabold ${isModel1 ? 'bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 shadow-amber-500/20' : isModel2 ? 'bg-emerald-500 text-white shadow-emerald-500/30' : 'bg-stone-900 text-white hover:bg-stone-800'} shadow-lg transition transform hover:scale-[1.02] cursor-pointer">
          ${ui.formSubmit} →
        </button>

        <p class="text-[10px] text-center ${isModel1 ? 'text-slate-500' : 'text-slate-400'}">${ui.formSecurity}</p>
      </form>

      <div id="form-success-box" class="hidden p-4 rounded-xl ${isModel1 ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-200' : 'bg-emerald-50 border border-emerald-200 text-emerald-900'} text-center space-y-2">
        <div class="text-2xl">🎉</div>
        <strong class="text-xs font-bold block">${ui.formSuccessTitle}</strong>
        <p class="text-[11px]">${ui.formSuccessDesc}</p>
        <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="inline-block mt-2 px-4 py-2 bg-emerald-500 text-slate-950 text-xs font-bold rounded-lg">
          ${ui.formSuccessCta}
        </a>
      </div>
    </div>
  </section>

  <!-- FAQ ACCORDION -->
  <section id="faq" class="py-16 px-4 sm:px-8 max-w-4xl mx-auto">
    <div class="text-center max-w-2xl mx-auto mb-10">
      <span class="text-xs font-bold uppercase tracking-widest ${isModel1 ? 'text-amber-400' : isModel2 ? 'text-emerald-600' : 'text-stone-600'}">FAQ</span>
      <h2 class="text-2xl sm:text-4xl font-extrabold tracking-tight mt-1 ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'}">${ui.faqTitle}</h2>
      <p class="text-xs sm:text-sm ${isModel1 ? 'text-slate-400' : isModel2 ? 'text-slate-600' : 'text-stone-600'} mt-1">${ui.faqSub}</p>
    </div>

    <div class="space-y-3">
      ${(model.faq || []).map((f, i) => `
        <div class="rounded-2xl border ${isModel1 ? 'bg-slate-900/70 border-slate-800' : 'bg-white border-slate-200'} overflow-hidden">
          <button onclick="toggleFaq(${i})" class="w-full p-4 sm:p-5 text-left flex items-center justify-between font-bold text-xs sm:text-sm ${isModel1 ? 'text-white' : isModel2 ? 'text-slate-900' : 'text-stone-900'} cursor-pointer">
            <span>${f.question}</span>
            <span id="faq-icon-${i}" class="text-lg transform transition-transform duration-200">▾</span>
          </button>
          <div id="faq-answer-${i}" class="${i === 0 ? 'block' : 'hidden'} px-4 sm:px-5 pb-4 text-xs ${isModel1 ? 'text-slate-300' : isModel2 ? 'text-slate-600' : 'text-stone-600'} leading-relaxed border-t ${isModel1 ? 'border-slate-800/60' : 'border-slate-100'} pt-3">
            ${f.answer}
          </div>
        </div>
      `).join('')}
    </div>
  </section>

  <!-- FOOTER & LOCAL DETAILS -->
  <footer class="border-t ${isModel1 ? 'border-slate-800 bg-[#070A12] text-slate-400' : isModel2 ? 'border-slate-200 bg-slate-900 text-slate-300' : 'border-stone-200 bg-stone-900 text-stone-300'} py-12 px-4 sm:px-8">
    <div class="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
      <div class="space-y-2">
        <strong class="text-sm font-bold text-white block">${businessName}</strong>
        <p class="leading-relaxed">${niche} - ${city}.</p>
        <div class="flex items-center gap-1 text-amber-400 pt-1">
          <span>★</span>
          <span>${rating} / 5.0 Google Maps Certified</span>
        </div>
      </div>

      <div class="space-y-2">
        <strong class="text-sm font-bold text-white block">${ui.directContactTitle}</strong>
        <p>📞 Phone: <a href="${telUrl}" class="hover:text-white underline">${lead.phone}</a></p>
        <p>💬 WhatsApp: <a href="${whatsappUrl}" target="_blank" class="hover:text-white underline">${lead.phone}</a></p>
        <p>📍 Location: ${city}, ${lead.state || ''} ${lead.country || ''}</p>
      </div>

      <div class="space-y-2">
        <strong class="text-sm font-bold text-white block">${ui.certifiedStandardsTitle}</strong>
        <p>✓ 100% Schema.org LocalBusiness SEO</p>
        <p>✓ Fast 0.7s Core Web Vitals</p>
        <p>✓ Encrypted &amp; Direct Booking</p>
      </div>
    </div>

    <div class="max-w-6xl mx-auto mt-8 pt-8 border-t ${isModel1 ? 'border-slate-800/80' : 'border-slate-800'} text-center text-[11px] text-slate-500">
      © ${new Date().getFullYear()} ${businessName}. ${ui.rightsReserved}.
    </div>
  </footer>

  <!-- FLOATING MOBILE QUICK ACTIONS -->
  <aside aria-label="Quick Actions" class="fixed bottom-3 left-3 right-3 sm:hidden z-50 flex items-center gap-2">
    <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="flex-1 py-3 px-4 rounded-2xl bg-emerald-500 text-slate-950 font-extrabold text-xs text-center shadow-2xl flex items-center justify-center gap-1.5">
      <span>💬</span>
      <span>${isJA ? 'WhatsAppで相談' : (isEN ? 'Direct WhatsApp' : (isES ? 'WhatsApp Directo' : 'WhatsApp Direto'))}</span>
    </a>
    <a href="${telUrl}" class="py-3 px-4 rounded-2xl ${isModel1 ? 'bg-slate-800 text-white' : 'bg-slate-900 text-white'} font-bold text-xs shadow-xl flex items-center justify-center">
      <span>📞</span>
    </a>
  </aside>

  <!-- VANILLA JAVASCRIPT FOR FULL STANDALONE INTERACTIVITY -->
  <script>
    function toggleFaq(index) {
      var ans = document.getElementById('faq-answer-' + index);
      var icon = document.getElementById('faq-icon-' + index);
      if (ans.classList.contains('hidden')) {
        ans.classList.remove('hidden');
        ans.classList.add('block');
        if (icon) icon.style.transform = 'rotate(180deg)';
      } else {
        ans.classList.remove('block');
        ans.classList.add('hidden');
        if (icon) icon.style.transform = 'rotate(0deg)';
      }
    }

    function updateCalculator(val) {
      var sliderVal = document.getElementById('slider-val');
      var savings = document.getElementById('calc-savings');
      var time = document.getElementById('calc-time');
      if (sliderVal) sliderVal.innerText = val;
      if (savings) savings.innerText = '$' + (parseInt(val) * 400).toLocaleString();
      if (time) time.innerText = (parseInt(val) * 4.5).toFixed(0) + ' hrs';
    }

    function handleFormSubmit(e) {
      e.preventDefault();
      var form = document.getElementById('vip-form');
      var successBox = document.getElementById('form-success-box');
      var name = document.getElementById('form-name').value;
      var phone = document.getElementById('form-phone').value;
      if (form) form.classList.add('hidden');
      if (successBox) successBox.classList.remove('hidden');
      
      // Also trigger direct WhatsApp dispatch after 1 second
      setTimeout(function() {
        var msg = encodeURIComponent("Hello! My name is " + name + " (" + phone + "). I just requested priority booking on your website.");
        window.open("${whatsappUrl}&text=" + msg, '_blank');
      }, 1200);
    }

    // 60FPS High-Performance Parallax Engine
    var orb1 = document.getElementById('orb-1');
    var orb2 = document.getElementById('orb-2');
    var isTicking = false;

    window.addEventListener('scroll', function() {
      if (!isTicking) {
        window.requestAnimationFrame(function() {
          var y = window.scrollY || window.pageYOffset;
          if (orb1) orb1.style.transform = 'translate3d(0,' + (y * 0.12) + 'px,0)';
          if (orb2) orb2.style.transform = 'translate3d(0,' + (-y * 0.09) + 'px,0)';
          isTicking = false;
        });
        isTicking = true;
      }
    }, { passive: true });
  </script>

  <!-- ================================================================= -->
  <!-- TECHFLOW.CLOUD AI CHAT ATTENDANT INTEGRATION                      -->
  <!-- ================================================================= -->
  <!-- <<começa aqui>> -->
  ${customChatSnippet && customChatSnippet.trim() ? customChatSnippet.trim() : `<!-- SCRIPT TECHFLOW.CLOUD AI CHAT VEM AQUI -->
  <!-- Substitua ou insira aqui o snippet do seu chat da https://techflow.cloud -->
  <script>
    /* TechFlow.cloud AI Agent Integration */
    /* Exemplo: <script src="https://techflow.cloud/chat-widget.js" data-agent-id="AGENT_ID" defer></script> */
    console.log("[TechFlow.cloud] AI Attendant Slot Ready for ${businessName.replace(/"/g, '\\"')}");
  </script>`}
  <!-- <<termina aqui>> -->
</body>
</html>`;
}
