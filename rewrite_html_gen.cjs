const fs = require('fs');

const fileTop = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf-8');
const splitPoint = fileTop.indexOf('  return `<!DOCTYPE html>');

let originalHead = fileTop.slice(0, splitPoint);

// Let's add the robust contact logic to the top part before generating HTML
// We find where `const schemaJson` is and add our logic before it.
originalHead = originalHead.replace('const schemaJson = JSON.stringify({', `
  // Contact Logic Fix: Do not assume WhatsApp exists.
  const hasWhatsApp = lead.hasWhatsApp === true;
  const contactActionUrl = hasWhatsApp ? whatsappUrl : telUrl;
  const contactIcon = hasWhatsApp ? '💬' : '📞';
  const contactLabel = hasWhatsApp 
    ? (isJA ? 'WhatsAppで相談' : isPT ? 'Chamar no WhatsApp' : isES ? 'Contactar por WhatsApp' : 'Direct WhatsApp')
    : (isJA ? '電話する' : isPT ? 'Ligar Agora' : isES ? 'Llamar Ahora' : 'Call Now');

  const schemaJson = JSON.stringify({`);

const replacementStr = `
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
  return \`<!DOCTYPE html>
<html lang="\${lang}" class="scroll-smooth bg-stone-950 text-stone-200">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>\${model.seoTags?.title || \`\${lead.title} - Official\`}</title>
  <meta name="description" content="\${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet">
  <script type="application/ld+json">\${schemaJson}</script>
  <style>
    body { font-family: 'Inter', sans-serif; }
    h1, h2, h3, h4, .serif { font-family: 'Playfair Display', serif; }
    .glass { background: rgba(28, 25, 23, 0.6); backdrop-filter: blur(12px); border: 1px solid rgba(255, 255, 255, 0.05); }
    .fade-in { animation: fadeIn 1s ease-out forwards; opacity: 0; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  </style>
</head>
<body class="antialiased overflow-x-hidden selection:bg-amber-900 selection:text-amber-50">
  
  <header class="fixed top-0 w-full z-50 glass border-b border-stone-800/50">
    <div class="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
      <div class="text-xl serif font-semibold tracking-tight text-white">\${lead.title}</div>
      <a href="\${actionUrl}" class="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-stone-100 text-stone-950 text-sm font-medium hover:bg-white transition-colors duration-300">
        \${icon} \${label}
      </a>
    </div>
  </header>

  <main class="pt-32 pb-24 px-6">
    <section class="max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
      <div class="space-y-8 fade-in">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-900/50 bg-amber-950/20 text-amber-500 text-xs tracking-widest uppercase">
          <span class="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
          \${model.trustBadge}
        </div>
        <h1 class="text-5xl lg:text-7xl serif leading-tight text-white">\${model.hero?.headline || 'Exclusive Excellence.'}</h1>
        <p class="text-lg text-stone-400 font-light leading-relaxed max-w-lg">\${model.hero?.subheadline}</p>
        <div class="flex flex-col sm:flex-row gap-4 pt-4">
          <a href="\${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-amber-700 text-white hover:bg-amber-600 transition-all text-sm font-medium tracking-wide">
             \${label}
          </a>
          <a href="#services" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full border border-stone-700 text-stone-300 hover:bg-stone-800 transition-all text-sm font-medium">
            \${ui.exploreServices}
          </a>
        </div>
      </div>
      <div class="relative fade-in" style="animation-delay: 0.2s;">
        <div class="absolute inset-0 bg-gradient-to-tr from-amber-900/20 to-transparent rounded-2xl blur-3xl"></div>
        <img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80" alt="Excellence" class="relative rounded-2xl border border-stone-800 shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />
      </div>
    </section>

    <section id="services" class="max-w-6xl mx-auto mt-40">
      <div class="text-center mb-16 fade-in">
        <h2 class="text-3xl lg:text-5xl serif text-white">\${ui.servicesTitle}</h2>
        <div class="w-12 h-px bg-amber-700 mx-auto mt-6"></div>
      </div>
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        \${(model.services || []).map((s:any, i:number) => \`
          <div class="p-8 rounded-2xl glass border border-stone-800 hover:border-amber-900/50 transition-colors group fade-in" style="animation-delay: \${i * 0.1}s;">
            <div class="text-amber-500 mb-6">\${s.featured ? '✦' : '✧'}</div>
            <h3 class="text-xl serif text-white mb-3">\${s.name}</h3>
            <p class="text-sm text-stone-400 mb-6">\${s.tagline}</p>
            <ul class="space-y-3">
              \${(s.benefits || []).map((b:string) => \`<li class="text-sm text-stone-500 flex gap-2"><span class="text-stone-700">|</span> \${b}</li>\`).join('')}
            </ul>
          </div>
        \`).join('')}
      </div>
    </section>
    
    <section class="max-w-6xl mx-auto mt-40 glass rounded-3xl p-12 border border-stone-800 text-center fade-in">
      <h2 class="text-3xl lg:text-4xl serif text-white mb-6">\${ui.guaranteeTitle || 'Our Commitment'}</h2>
      <p class="text-stone-400 max-w-2xl mx-auto mb-10">\${model.guarantee?.description}</p>
      <a href="\${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-white text-stone-950 hover:bg-stone-200 transition-all text-sm font-medium tracking-wide">
         \${icon} \${label}
      </a>
    </section>
  </main>

  <footer class="border-t border-stone-900 bg-stone-950 py-12">
    <div class="max-w-6xl mx-auto px-6 text-center">
      <div class="text-2xl serif text-white opacity-50 mb-6">\${lead.title}</div>
      <p class="text-xs text-stone-600">\${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>

  \${chatSnippet || ''}
</body>
</html>\`;
}

// ----------------------------------------------------
// MODEL 2: VIBRANT PRODUCT (Mobbin / SaaS inspired)
// ----------------------------------------------------
function generateModel2(model: any, lead: any, ui: any, schemaJson: string, lang: string, actionUrl: string, icon: string, label: string, chatSnippet?: string) {
  return \`<!DOCTYPE html>
<html lang="\${lang}" class="scroll-smooth bg-slate-50 text-slate-900">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>\${model.seoTags?.title || \`\${lead.title} - Official\`}</title>
  <meta name="description" content="\${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <script type="application/ld+json">\${schemaJson}</script>
  <style>
    body { font-family: 'Plus Jakarta Sans', sans-serif; }
    .bento-card { background: #ffffff; border-radius: 24px; box-shadow: 0 4px 24px -10px rgba(0,0,0,0.05); border: 1px solid rgba(0,0,0,0.02); transition: transform 0.2s, box-shadow 0.2s; }
    .bento-card:hover { transform: translateY(-4px); box-shadow: 0 12px 32px -12px rgba(0,0,0,0.1); }
  </style>
</head>
<body class="antialiased overflow-x-hidden selection:bg-indigo-100 selection:text-indigo-900">
  
  <nav class="fixed top-4 left-4 right-4 z-50">
    <div class="max-w-5xl mx-auto bg-white/80 backdrop-blur-md px-6 py-4 rounded-2xl shadow-sm border border-slate-200/50 flex justify-between items-center">
      <div class="font-extrabold text-lg tracking-tight">\${lead.title}</div>
      <a href="\${actionUrl}" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-600/20">
        \${label}
      </a>
    </div>
  </nav>

  <main class="pt-32 pb-24 px-4 sm:px-6">
    <section class="max-w-5xl mx-auto text-center space-y-8 mb-20">
      <div class="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-700 text-sm font-semibold">
        <span class="text-xl">\uD83D\uDE80</span> \${model.trustBadge}
      </div>
      <h1 class="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">\${model.hero?.headline || 'Modern Solutions.'}</h1>
      <p class="text-lg md:text-xl text-slate-500 font-medium max-w-2xl mx-auto">\${model.hero?.subheadline}</p>
      <div class="pt-4">
        <a href="\${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 transition-all text-base font-bold shadow-xl shadow-slate-900/10">
           \${icon} \${ui.scheduleVip || label}
        </a>
      </div>
    </section>

    <!-- Bento Grid -->
    <section class="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
      
      <!-- Highlight stat -->
      <div class="bento-card col-span-1 md:col-span-2 p-8 md:p-12 bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex flex-col justify-center relative overflow-hidden">
        <div class="relative z-10">
          <div class="text-6xl font-black mb-2">\${model.stat1?.value || '100%'}</div>
          <div class="text-xl font-semibold opacity-90">\${model.stat1?.label || 'Satisfaction'}</div>
          <div class="opacity-75 text-sm mt-1">\${model.stat1?.sub}</div>
        </div>
        <div class="absolute -right-20 -bottom-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
      </div>

      <!-- Reviews -->
      <div class="bento-card col-span-1 p-8 flex flex-col justify-center items-center text-center">
        <div class="text-4xl mb-4">⭐️</div>
        <div class="text-3xl font-black text-slate-900">\${model.stat2?.value || lead.rating}</div>
        <div class="text-sm font-semibold text-slate-500 mt-2">\${model.stat2?.label || 'Google Rating'}</div>
        <div class="text-xs text-slate-400 mt-1">\${model.stat2?.sub || \`\${lead.reviewCount} reviews\`}</div>
      </div>

      <!-- Services -->
      \${(model.services || []).map((s:any, i:number) => \`
        <div class="bento-card col-span-1 p-8 \${s.featured ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}">
          <div class="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-2xl mb-6">\${s.featured ? '🔥' : '✨'}</div>
          <h3 class="text-xl font-bold text-slate-900 mb-2">\${s.name}</h3>
          <p class="text-sm text-slate-500 mb-4 font-medium">\${s.tagline}</p>
          <ul class="space-y-2">
            \${(s.benefits || []).map((b:string) => \`<li class="text-sm text-slate-700 flex gap-2 font-medium"><span class="text-indigo-500">✓</span> \${b}</li>\`).join('')}
          </ul>
        </div>
      \`).join('')}
      
    </section>

    <!-- Guarantee CTA -->
    <section class="max-w-5xl mx-auto mt-20 bento-card p-10 md:p-16 text-center bg-slate-900 text-white">
      <h2 class="text-3xl md:text-4xl font-extrabold mb-6">\${model.guarantee?.title || 'Our Guarantee'}</h2>
      <p class="text-slate-400 text-lg max-w-2xl mx-auto font-medium mb-10">\${model.guarantee?.description}</p>
      <a href="\${actionUrl}" class="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-xl bg-indigo-500 text-white hover:bg-indigo-400 transition-all text-base font-bold">
         \${icon} \${label}
      </a>
    </section>

  </main>

  <footer class="bg-white border-t border-slate-100 py-12 mt-12">
    <div class="max-w-5xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-4">
      <div class="font-bold text-slate-900">\${lead.title}</div>
      <p class="text-sm font-medium text-slate-400">\${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>

  \${chatSnippet || ''}
</body>
</html>\`;
}

// ----------------------------------------------------
// MODEL 3: MINIMALIST TRUST (Dribbble/Apple inspired)
// ----------------------------------------------------
function generateModel3(model: any, lead: any, ui: any, schemaJson: string, lang: string, actionUrl: string, icon: string, label: string, chatSnippet?: string) {
  return \`<!DOCTYPE html>
<html lang="\${lang}" class="scroll-smooth bg-white text-gray-900">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>\${model.seoTags?.title || \`\${lead.title} - Official\`}</title>
  <meta name="description" content="\${model.seoTags?.metaDescription || lead.title}" />
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=SF+Pro+Display:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <script type="application/ld+json">\${schemaJson}</script>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; letter-spacing: -0.01em; }
    .fade-up { opacity: 0; transform: translateY(20px); animation: fadeUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    @keyframes fadeUp { to { opacity: 1; transform: translateY(0); } }
  </style>
</head>
<body class="antialiased overflow-x-hidden selection:bg-gray-200 selection:text-gray-900">
  
  <header class="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-lg border-b border-gray-100">
    <div class="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
      <div class="text-xl font-semibold tracking-tight">\${lead.title}</div>
      <a href="\${actionUrl}" class="hidden sm:inline-block px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors">
        \${label}
      </a>
    </div>
  </header>

  <main class="pt-40 pb-24 px-6">
    <section class="max-w-4xl mx-auto text-center mb-32 fade-up">
      <div class="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-6">\${model.trustBadge}</div>
      <h1 class="text-5xl md:text-7xl font-bold tracking-tighter text-gray-900 leading-[1.05] mb-8">\${model.hero?.headline || 'Simply Better.'}</h1>
      <p class="text-xl md:text-2xl text-gray-500 font-light max-w-2xl mx-auto leading-relaxed mb-12">\${model.hero?.subheadline}</p>
      
      <div class="flex flex-col sm:flex-row justify-center items-center gap-4">
        <a href="\${actionUrl}" class="w-full sm:w-auto px-8 py-4 rounded-full bg-gray-900 text-white hover:bg-gray-800 transition-all text-base font-medium">
           \${icon} \${label}
        </a>
      </div>
      
      <div class="mt-20 relative rounded-3xl overflow-hidden bg-gray-50 aspect-video border border-gray-100">
        <img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80" alt="Excellence" class="w-full h-full object-cover opacity-90 mix-blend-multiply" />
      </div>
    </section>

    <!-- Services Section -->
    <section class="max-w-6xl mx-auto py-20 border-t border-gray-100 fade-up" style="animation-delay: 0.1s;">
      <div class="grid md:grid-cols-12 gap-16">
        <div class="md:col-span-4">
          <h2 class="text-3xl font-bold tracking-tight mb-4">\${ui.servicesTitle}</h2>
          <p class="text-gray-500 font-light">\${model.guarantee?.title}</p>
        </div>
        <div class="md:col-span-8 grid sm:grid-cols-2 gap-10">
          \${(model.services || []).map((s:any) => \`
            <div>
              <h3 class="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                \${s.name} \${s.featured ? '<span class="text-[10px] bg-gray-100 px-2 py-1 rounded text-gray-500 uppercase tracking-widest">Top</span>' : ''}
              </h3>
              <p class="text-sm text-gray-500 mb-4">\${s.tagline}</p>
              <ul class="space-y-2">
                \${(s.benefits || []).map((b:string) => \`<li class="text-sm text-gray-600 flex items-start gap-2"><span class="text-gray-300 mt-0.5">•</span> \${b}</li>\`).join('')}
              </ul>
            </div>
          \`).join('')}
        </div>
      </div>
    </section>

    <!-- Metrics -->
    <section class="max-w-6xl mx-auto py-20 border-t border-gray-100 fade-up" style="animation-delay: 0.2s;">
      <div class="grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <div class="text-4xl font-bold tracking-tighter text-gray-900 mb-1">\${model.stat1?.value}</div>
          <div class="text-sm font-medium text-gray-900">\${model.stat1?.label}</div>
          <div class="text-xs text-gray-500 mt-1">\${model.stat1?.sub}</div>
        </div>
        <div>
          <div class="text-4xl font-bold tracking-tighter text-gray-900 mb-1">\${model.stat2?.value || lead.rating}</div>
          <div class="text-sm font-medium text-gray-900">\${model.stat2?.label}</div>
          <div class="text-xs text-gray-500 mt-1">\${model.stat2?.sub}</div>
        </div>
        <div>
          <div class="text-4xl font-bold tracking-tighter text-gray-900 mb-1">\${model.stat3?.value}</div>
          <div class="text-sm font-medium text-gray-900">\${model.stat3?.label}</div>
          <div class="text-xs text-gray-500 mt-1">\${model.stat3?.sub}</div>
        </div>
        <div>
          <div class="text-4xl font-bold tracking-tighter text-gray-900 mb-1">\${lead.reviewCount}</div>
          <div class="text-sm font-medium text-gray-900">\${isPT ? 'Avaliações' : 'Reviews'}</div>
          <div class="text-xs text-gray-500 mt-1">Google Maps</div>
        </div>
      </div>
    </section>
  </main>

  <footer class="bg-gray-50 py-16 border-t border-gray-100 mt-12">
    <div class="max-w-6xl mx-auto px-6 flex flex-col items-center text-center">
      <div class="text-lg font-semibold tracking-tight text-gray-900 mb-4">\${lead.title}</div>
      <p class="text-sm text-gray-500 max-w-md mx-auto mb-8">\${model.guarantee?.description}</p>
      <a href="\${actionUrl}" class="px-6 py-3 rounded-full bg-white border border-gray-200 text-gray-900 text-sm font-medium hover:bg-gray-50 transition-colors">
        \${label}
      </a>
      <div class="w-full h-px bg-gray-200 my-8"></div>
      <p class="text-xs text-gray-400">\${ui.footerRights.replace('{year}', new Date().getFullYear().toString()).replace('{name}', lead.title)}</p>
    </div>
  </footer>

  \${chatSnippet || ''}
</body>
</html>\`;
}
`;

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', originalHead + replacementStr, 'utf-8');
console.log('Successfully rewrote generateStandaloneLandingPageHTML.ts');
