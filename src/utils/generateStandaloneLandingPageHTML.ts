import { Lead, LandingPageModel } from '../types';

export function generateStandaloneLandingPageHTML(
  model: LandingPageModel,
  lead: Lead,
  modelKey: 'model1' | 'model2' | 'model3' = 'model1',
  customChatSnippet?: string
): string {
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

  const cleanPhone = (lead.phone || '').replace(/[^0-9]/g, '');
  const businessName = lead.title || 'Local Business';
  const city = lead.city || '';
  const rating = Number(lead.rating) || 0;
  const reviewCount = Number(lead.reviewCount) || 0;

  const hasWhatsApp = lead.hasWhatsApp === true;
  const whatsappUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : '#';
  const telUrl = cleanPhone ? `tel:${cleanPhone}` : '#services';
  const contactActionUrl = hasWhatsApp ? whatsappUrl : telUrl;
  const contactIcon = hasWhatsApp ? '💬' : '📞';
  const contactLabel = hasWhatsApp
    ? isJA
      ? 'WhatsAppで相談'
      : isPT
      ? 'Contato WhatsApp'
      : isES
      ? 'Contactar por WhatsApp'
      : 'WhatsApp Contact'
    : cleanPhone
    ? isJA
      ? '電話する'
      : isPT
      ? 'Ligar Agora'
      : isES
      ? 'Llamar Ahora'
      : 'Call Now'
    : isPT
    ? 'Solicitar Contato'
    : 'Contact Us';

  const ui = {
    headerBadge:
      model.uiLabels?.headerBadge ||
      (isPT ? 'Conceito Visual' : isES ? 'Concepto Visual' : isJA ? 'コンセプト案' : 'Visual Concept'),
    scheduleVip:
      model.uiLabels?.scheduleVip ||
      (isPT ? 'Solicitar Orçamento' : isES ? 'Solicitar Presupuesto' : isJA ? 'お問い合わせ' : 'Request Estimate'),
    reviewsLabel:
      model.uiLabels?.reviewsLabel ||
      (isPT ? 'avaliações no Google Maps' : isES ? 'reseñas en Google Maps' : isJA ? '件のレビュー' : 'Google Maps reviews'),
    servicesTitle:
      model.uiLabels?.servicesTitle ||
      (isPT ? 'Serviços Apresentados' : isES ? 'Servicios Presentados' : isJA ? '提供サービス' : 'Services Overview'),
    testimonialsTitle:
      model.uiLabels?.testimonialsTitle ||
      (isPT ? 'Avaliações da Ficha Pública' : isES ? 'Reseñas Públicas' : isJA ? '公開レビュー' : 'Public Listing Reviews'),
    formSuccessDesc:
      model.guarantee?.description ||
      (isPT
        ? `Estrutura editável preparada para apresentar os serviços reais de ${businessName}${city ? ` em ${city}` : ''}.`
        : isES
        ? `Estructura editable preparada para presentar los servicios reales de ${businessName}${city ? ` en ${city}` : ''}.`
        : `Editable section ready for ${businessName}'s verified policies, service hours, and contact options${city ? ` in ${city}` : ''}.`),
    footerRights:
      model.uiLabels?.footerRights ||
      (isPT
        ? '© {year} {name}. Conceito visual editável — revisar informações antes de publicar.'
        : isES
        ? '© {year} {name}. Concepto visual editable — verificar datos antes de publicar.'
        : '© {year} {name}. Editable visual concept — verify business details prior to publishing.'),
    conceptBanner: isPT
      ? 'CONCEITO VISUAL EDITÁVEL — VERIFICAR DADOS ANTES DE PUBLICAR'
      : isES
      ? 'CONCEPTO VISUAL EDITABLE — VERIFICAR DATOS ANTES DE PUBLICAR'
      : 'EDITABLE VISUAL CONCEPT — VERIFY BUSINESS DETAILS PRIOR TO PUBLISHING',
  };

  const heroImg =
    model.hero?.heroImage ||
    (model as any).heroImage ||
    model.extractedImages?.[0] ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80';

  const schemaData: Record<string, any> = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: businessName,
    image: heroImg,
    telephone: lead.phone || undefined,
    url: lead.website || undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: city,
      addressRegion: lead.state || '',
      addressCountry: lead.country || 'USA',
    },
  };

  if (rating > 0 && reviewCount > 0) {
    schemaData.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: rating,
      reviewCount,
      bestRating: '5',
    };
  }
  const schemaJson = JSON.stringify(schemaData, null, 2);

  if (modelKey === 'model1') {
    return generateModel1(model, lead, ui, schemaJson, lang, contactActionUrl, contactIcon, contactLabel, customChatSnippet);
  } else if (modelKey === 'model2') {
    return generateModel2(model, lead, ui, schemaJson, lang, contactActionUrl, contactIcon, contactLabel, customChatSnippet);
  }
  return generateModel3(model, lead, ui, schemaJson, lang, contactActionUrl, contactIcon, contactLabel, customChatSnippet);
}

function renderRealReviewsHtml(lead: any, ui: any, darkTheme: boolean): string {
  const realReviews = (Array.isArray(lead.reviews) ? lead.reviews : [])
    .map((r: any) => ({
      author: String(r?.author_name || r?.authorAttribution?.displayName || '').trim(),
      text: String(typeof r?.text === 'string' ? r.text : r?.text?.text || r?.originalText?.text || '').trim(),
      stars: Math.max(1, Math.min(5, Math.round(Number(r?.rating) || 5))),
    }))
    .filter((r: any) => Boolean(r.text || r.author))
    .slice(0, 4);
  const ratingNum = Number(lead.rating) || 0;
  const revCount = Number(lead.reviewCount) || 0;
  if (realReviews.length === 0 && ratingNum <= 0) return '';

  const textMain = darkTheme ? 'text-white' : 'text-slate-900';
  const textSub = darkTheme ? 'text-stone-400' : 'text-slate-600';
  const cardCls = darkTheme
    ? 'p-6 rounded-2xl bg-stone-900 border border-stone-800'
    : 'p-6 rounded-2xl bg-white border border-slate-200 shadow-sm';

  return `
    <section class="max-w-6xl mx-auto py-16 border-t ${darkTheme ? 'border-stone-800' : 'border-slate-200'}">
      <div class="text-center mb-10">
        <h2 class="text-3xl font-bold tracking-tight mb-3 ${textMain}">${ui.testimonialsTitle}</h2>
        ${
          ratingNum > 0
            ? `<div class="flex items-center justify-center gap-2">
                 <span class="text-amber-500 text-xl">★</span>
                 <span class="font-semibold ${textMain}">${ratingNum.toFixed(1)}</span>
                 <span class="text-sm ${textSub}">(${revCount} ${ui.reviewsLabel})</span>
               </div>`
            : ''
        }
      </div>
      ${
        realReviews.length > 0
          ? `<div class="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
              ${realReviews
                .map(
                  (rev: any) => `
                  <div class="${cardCls}">
                    <div class="text-amber-500 text-xs mb-3">${'★'.repeat(rev.stars)}</div>
                    <p class="text-sm ${textSub} mb-4 line-clamp-4">${rev.text}</p>
                    <div class="text-xs font-semibold ${textMain}">${rev.author || 'Google Maps'}</div>
                  </div>`
                )
                .join('')}
            </div>`
          : ''
      }
    </section>`;
}

function generateModel1(
  model: any,
  lead: any,
  ui: any,
  schemaJson: string,
  lang: string,
  actionUrl: string,
  icon: string,
  label: string,
  chatSnippet?: string
) {
  const heroImg =
    model.hero?.heroImage ||
    (model.extractedImages && model.extractedImages[0]) ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80';

  return `<!DOCTYPE html>
<html lang="${lang}" class="scroll-smooth bg-stone-950 text-stone-200">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${model.seoTags?.title || `${lead.title}`}</title>
  <meta name="description" content="${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
  <script type="application/ld+json">${schemaJson}</script>
  <style>
    body { font-family: 'Inter', sans-serif; }
    h1, h2, h3, h4, .serif { font-family: 'Playfair Display', serif; }
  </style>
</head>
<body class="antialiased overflow-x-hidden bg-stone-950 text-stone-200">
  <div class="bg-amber-950 border-b border-amber-800 px-4 py-1.5 text-center text-[11px] font-semibold tracking-wider text-amber-200">
    ${ui.conceptBanner}
  </div>

  <header class="sticky top-0 w-full z-50 bg-stone-950/90 backdrop-blur-md border-b border-stone-800">
    <div class="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
      <div class="text-xl serif font-semibold tracking-tight text-white">${lead.title}</div>
      <a href="${actionUrl}" class="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-600 text-white text-sm font-medium hover:bg-amber-500 transition-colors">
        ${icon} ${model.ctaPrimary || label}
      </a>
    </div>
  </header>

  <main class="pt-20 pb-20 px-6">
    <section class="max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
      <div class="space-y-7">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-900/60 bg-amber-950/30 text-amber-300 text-xs tracking-widest uppercase">
          ${model.trustBadge || ui.headerBadge}
        </div>
        <h1 class="text-4xl lg:text-6xl serif leading-tight text-white">${model.hero?.headline || lead.title}</h1>
        <p class="text-lg text-stone-300 font-light leading-relaxed max-w-lg">${model.hero?.subheadline || ''}</p>
        <div class="flex flex-col sm:flex-row gap-4 pt-2">
          <a href="${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-amber-700 text-white hover:bg-amber-600 transition-all text-sm font-medium tracking-wide">
            ${icon} ${model.ctaPrimary || label}
          </a>
          <a href="#services" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full border border-stone-700 text-stone-300 hover:bg-stone-800 transition-all text-sm font-medium">
            ${model.ctaSecondary || 'Services'}
          </a>
        </div>
      </div>
      <div>
        <img src="${heroImg}" alt="${lead.title}" referrerpolicy="no-referrer" class="rounded-2xl border border-stone-800 shadow-2xl object-cover w-full h-[380px] lg:h-[520px]" />
      </div>
    </section>

    <section id="services" class="max-w-6xl mx-auto mt-28">
      <div class="text-center mb-14">
        <h2 class="text-3xl lg:text-4xl serif text-white">${ui.servicesTitle}</h2>
        <div class="w-12 h-px bg-amber-700 mx-auto mt-5"></div>
      </div>
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        ${(model.services || [])
          .map(
            (s: any) => `
          <div class="p-7 rounded-2xl bg-stone-900/90 border border-stone-800">
            <h3 class="text-xl serif text-white mb-2">${s.name}</h3>
            <p class="text-sm text-stone-400 mb-5">${s.tagline}</p>
            <ul class="space-y-2.5">
              ${(s.benefits || []).map((b: string) => `<li class="text-sm text-stone-300 flex gap-2"><span class="text-amber-500">|</span> ${b}</li>`).join('')}
            </ul>
          </div>`
          )
          .join('')}
      </div>
    </section>

    ${renderRealReviewsHtml(lead, ui, true)}

    <section class="max-w-6xl mx-auto mt-24 bg-stone-900 rounded-3xl p-10 border border-stone-800 text-center">
      <h2 class="text-2xl lg:text-3xl serif text-white mb-4">${model.guarantee?.title || lead.title}</h2>
      <p class="text-stone-400 max-w-2xl mx-auto mb-8">${ui.formSuccessDesc}</p>
      <a href="${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-white text-stone-950 hover:bg-stone-200 transition-all text-sm font-medium tracking-wide">
        ${icon} ${model.ctaPrimary || label}
      </a>
    </section>
  </main>

  <footer class="border-t border-stone-900 bg-stone-950 py-10">
    <div class="max-w-6xl mx-auto px-6 text-center">
      <div class="text-xl serif text-white/70 mb-3">${lead.title}</div>
      <p class="text-xs text-stone-500">${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>
  ${chatSnippet || ''}
</body>
</html>`;
}

function generateModel2(
  model: any,
  lead: any,
  ui: any,
  schemaJson: string,
  lang: string,
  actionUrl: string,
  icon: string,
  label: string,
  chatSnippet?: string
) {
  const rating = Number(lead.rating) || 0;
  const reviewCount = Number(lead.reviewCount) || 0;
  const isPT = lang === 'pt';

  return `<!DOCTYPE html>
<html lang="${lang}" class="scroll-smooth bg-slate-50 text-slate-900">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${model.seoTags?.title || `${lead.title}`}</title>
  <meta name="description" content="${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <script type="application/ld+json">${schemaJson}</script>
  <style>body { font-family: 'Plus Jakarta Sans', sans-serif; }</style>
</head>
<body class="antialiased overflow-x-hidden bg-slate-50 text-slate-900">
  <div class="bg-indigo-950 text-indigo-100 px-4 py-1.5 text-center text-[11px] font-semibold tracking-wider">
    ${ui.conceptBanner}
  </div>

  <nav class="sticky top-2 left-4 right-4 z-50 px-4">
    <div class="max-w-5xl mx-auto bg-white/90 backdrop-blur-md px-6 py-4 rounded-2xl shadow-sm border border-slate-200 flex justify-between items-center">
      <div class="font-extrabold text-lg tracking-tight">${lead.title}</div>
      <a href="${actionUrl}" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors shadow">
        ${model.ctaPrimary || label}
      </a>
    </div>
  </nav>

  <main class="pt-16 pb-20 px-4 sm:px-6">
    <section class="max-w-5xl mx-auto text-center space-y-6 mb-16">
      <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-700 text-sm font-semibold border border-indigo-100">
        ${model.trustBadge || ui.headerBadge}
      </div>
      <h1 class="text-4xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">${model.hero?.headline || lead.title}</h1>
      <p class="text-lg md:text-xl text-slate-600 font-medium max-w-2xl mx-auto">${model.hero?.subheadline || ''}</p>
      <div class="pt-2">
        <a href="${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 transition-all text-base font-bold shadow-xl">
          ${icon} ${model.ctaPrimary || ui.scheduleVip}
        </a>
      </div>
    </section>

    <section class="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
      <div class="col-span-1 md:col-span-2 p-8 md:p-10 rounded-3xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex flex-col justify-center">
        <div class="text-xs uppercase tracking-widest opacity-80 mb-2">${isPT ? 'Área de Atendimento' : 'Service Area'}</div>
        <div class="text-3xl md:text-4xl font-black mb-2">${lead.city || 'Local'}${lead.state ? `, ${lead.state}` : ''}</div>
        <div class="text-sm opacity-90">${lead.address || ''}</div>
      </div>

      <div class="col-span-1 p-8 rounded-3xl bg-white border border-slate-200 flex flex-col justify-center items-center text-center shadow-sm">
        <div class="text-3xl mb-3">★</div>
        <div class="text-3xl font-black text-slate-900">${rating > 0 ? rating.toFixed(1) : '—'}</div>
        <div class="text-sm font-semibold text-slate-600 mt-1">${isPT ? 'Nota Pública Google' : 'Google Rating'}</div>
        <div class="text-xs text-slate-500 mt-1">${reviewCount > 0 ? `${reviewCount} ${ui.reviewsLabel}` : '—'}</div>
      </div>

      ${(model.services || [])
        .map(
          (s: any) => `
        <div class="col-span-1 p-7 rounded-3xl bg-white border border-slate-200 h-full flex flex-col ${s.featured ? 'ring-2 ring-blue-500 ring-offset-2' : ''}">
          <h3 class="text-lg font-bold text-slate-900 mb-2">${s.name}</h3>
          <p class="text-sm text-slate-500 mb-4">${s.tagline}</p>
          <ul class="space-y-2 mt-auto">
            ${(s.benefits || []).map((b: string) => `<li class="text-sm text-slate-700 flex gap-2"><span class="text-blue-600">✓</span> ${b}</li>`).join('')}
          </ul>
        </div>`
        )
        .join('')}
    </section>

    ${renderRealReviewsHtml(lead, ui, false)}

    <section class="max-w-5xl mx-auto mt-16 p-10 rounded-3xl text-center bg-slate-900 text-white shadow-xl">
      <h2 class="text-2xl md:text-3xl font-extrabold mb-4">${model.guarantee?.title || lead.title}</h2>
      <p class="text-slate-300 text-base max-w-2xl mx-auto mb-8">${ui.formSuccessDesc}</p>
      <a href="${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-all text-base font-bold">
        ${icon} ${model.ctaPrimary || label}
      </a>
    </section>
  </main>

  <footer class="bg-white border-t border-slate-200 py-10 mt-10">
    <div class="max-w-5xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
      <div class="font-bold text-slate-900">${lead.title}</div>
      <p class="text-xs text-slate-500">${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>
  ${chatSnippet || ''}
</body>
</html>`;
}

function generateModel3(
  model: any,
  lead: any,
  ui: any,
  schemaJson: string,
  lang: string,
  actionUrl: string,
  icon: string,
  label: string,
  chatSnippet?: string
) {
  const heroImg =
    model.hero?.heroImage ||
    (model.extractedImages && model.extractedImages[0]) ||
    'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80';
  const rating = Number(lead.rating) || 0;
  const reviewCount = Number(lead.reviewCount) || 0;
  const isPT = lang === 'pt';

  return `<!DOCTYPE html>
<html lang="${lang}" class="scroll-smooth bg-white text-gray-900">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${model.seoTags?.title || `${lead.title}`}</title>
  <meta name="description" content="${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <script type="application/ld+json">${schemaJson}</script>
  <style>body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }</style>
</head>
<body class="antialiased overflow-x-hidden bg-white text-gray-900">
  <div class="bg-gray-900 text-gray-100 px-4 py-1.5 text-center text-[11px] font-semibold tracking-wider">
    ${ui.conceptBanner}
  </div>

  <header class="sticky top-0 w-full z-50 bg-white/90 backdrop-blur-lg border-b border-gray-100">
    <div class="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
      <div class="text-xl font-semibold tracking-tight">${lead.title}</div>
      <a href="${actionUrl}" class="hidden sm:inline-block px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors">
        ${model.ctaPrimary || label}
      </a>
    </div>
  </header>

  <main class="pt-20 pb-20 px-6">
    <section class="max-w-4xl mx-auto text-center mb-24">
      <div class="text-xs font-semibold tracking-widest text-gray-500 uppercase mb-5">${model.trustBadge || ui.headerBadge}</div>
      <h1 class="text-4xl md:text-6xl font-bold tracking-tighter text-gray-900 leading-[1.08] mb-6">${model.hero?.headline || lead.title}</h1>
      <p class="text-lg md:text-xl text-gray-600 font-light max-w-2xl mx-auto leading-relaxed mb-10">${model.hero?.subheadline || ''}</p>
      <div class="flex flex-col sm:flex-row justify-center items-center gap-4">
        <a href="${actionUrl}" class="w-full sm:w-auto px-8 py-4 rounded-full bg-gray-900 text-white hover:bg-gray-800 transition-all text-base font-medium">
          ${icon} ${model.ctaPrimary || label}
        </a>
      </div>
      <div class="mt-14 rounded-3xl overflow-hidden bg-gray-50 aspect-video border border-gray-200">
        <img src="${heroImg}" alt="${lead.title}" referrerpolicy="no-referrer" class="w-full h-full object-cover" />
      </div>
    </section>

    <section class="max-w-6xl mx-auto py-16 border-t border-gray-100">
      <div class="grid md:grid-cols-12 gap-12">
        <div class="md:col-span-4">
          <h2 class="text-2xl font-bold tracking-tight mb-3">${ui.servicesTitle}</h2>
          <p class="text-gray-500 font-light">${model.guarantee?.title || ''}</p>
        </div>
        <div class="md:col-span-8 grid sm:grid-cols-2 gap-8">
          ${(model.services || [])
            .map(
              (s: any) => `
            <div>
              <h3 class="text-lg font-semibold text-gray-900 mb-2">${s.name}</h3>
              <p class="text-sm text-gray-500 mb-3">${s.tagline}</p>
              <ul class="space-y-1.5">
                ${(s.benefits || []).map((b: string) => `<li class="text-sm text-gray-600 flex items-start gap-2"><span class="text-gray-400">•</span> ${b}</li>`).join('')}
              </ul>
            </div>`
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="max-w-6xl mx-auto py-14 border-t border-gray-100">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <div class="text-2xl font-bold tracking-tighter text-gray-900 mb-1">${lead.city || '—'}</div>
          <div class="text-sm font-medium text-gray-900">${isPT ? 'Cidade' : 'City'}</div>
          <div class="text-xs text-gray-500 mt-1">${lead.state || 'USA'}</div>
        </div>
        <div>
          <div class="text-3xl font-bold tracking-tighter text-gray-900 mb-1">${rating > 0 ? rating.toFixed(1) : '—'}</div>
          <div class="text-sm font-medium text-gray-900">${isPT ? 'Nota Google' : 'Google Rating'}</div>
          <div class="text-xs text-gray-500 mt-1">Google Maps</div>
        </div>
        <div>
          <div class="text-3xl font-bold tracking-tighter text-gray-900 mb-1">${reviewCount > 0 ? reviewCount : '—'}</div>
          <div class="text-sm font-medium text-gray-900">${ui.reviewsLabel}</div>
          <div class="text-xs text-gray-500 mt-1">Google Maps</div>
        </div>
        <div>
          <div class="text-lg font-bold tracking-tight text-gray-900 mb-1 truncate">${lead.phoneFormatted || lead.phone || '—'}</div>
          <div class="text-sm font-medium text-gray-900">${isPT ? 'Telefone' : 'Phone'}</div>
          <div class="text-xs text-gray-500 mt-1">${isPT ? 'Fonte pública' : 'Public listing'}</div>
        </div>
      </div>
    </section>

    ${renderRealReviewsHtml(lead, ui, false)}
  </main>

  <footer class="bg-gray-50 py-14 border-t border-gray-100 mt-10">
    <div class="max-w-6xl mx-auto px-6 flex flex-col items-center text-center">
      <div class="text-lg font-semibold tracking-tight text-gray-900 mb-3">${lead.title}</div>
      <p class="text-sm text-gray-500 max-w-md mx-auto mb-6">${ui.formSuccessDesc}</p>
      <a href="${actionUrl}" class="px-6 py-3 rounded-full bg-white border border-gray-200 text-gray-900 text-sm font-medium hover:bg-gray-100 transition-colors">
        ${icon} ${model.ctaPrimary || label}
      </a>
      <div class="w-full h-px bg-gray-200 my-8"></div>
      <p class="text-xs text-gray-400">${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>
  ${chatSnippet || ''}
</body>
</html>`;
}
