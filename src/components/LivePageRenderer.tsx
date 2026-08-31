import React, { useState, useEffect } from 'react';
import { 
  Star, Phone, ShieldCheck, Sparkles, CheckCircle2, ArrowRight, ChevronDown, 
  MapPin, Clock, MessageCircle, Play, Globe, Check, Zap, Flame
} from 'lucide-react';
import { Lead, LandingPageModel } from '../types';

export function LivePageRenderer({ model, lead, customChatSnippet }: { model: LandingPageModel; lead: any; customChatSnippet?: string }) {

  const [scrollY, setScrollY] = useState(0);
  
  useEffect(() => {
    const handleScroll = () => {
      const parent = document.getElementById('preview-scroll-container');
      if (parent) {
        setScrollY(parent.scrollTop);
      }
    };
    const parent = document.getElementById('preview-scroll-container');
    if (parent) {
      parent.addEventListener('scroll', handleScroll, { passive: true });
    }
    return () => {
      if (parent) {
        parent.removeEventListener('scroll', handleScroll);
      }
    };
  }, []);

  const rawLang = (model.language || 'en').toLowerCase().trim();
  const lang = rawLang.startsWith('pt') ? 'pt' : rawLang.startsWith('es') ? 'es' : rawLang.startsWith('ja') ? 'ja' : 'en';
  
  const isUS = lang === 'en';
  const isPT = lang === 'pt';
  const isES = lang === 'es';
  const isJA = lang === 'ja';

  const cleanPhone = (lead.phone || "").replace(/[^0-9]/g, '');
  const businessName = lead.title;
  const city = lead.city;
  const rating = lead.rating || 4.9;
  const reviewCount = lead.reviewCount || 120;
  
  const defaultMsg = isJA
    ? `こんにちは、${businessName}様。公式サイトの特別プランについて問い合わせたいです。`
    : isUS
    ? `Hello ${businessName}! I saw your exclusive website and would like to request priority service.`
    : isES
    ? `¡Hola ${businessName}! Vi su página exclusiva y me gustaría solicitar una cita con la oferta especial.`
    : `Olá ${businessName}! Vi a página exclusiva de vocês e gostaria de agendar um atendimento com a condição especial.`;

  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(defaultMsg)}`;
  
  const hasWhatsApp = lead.hasWhatsApp === true;
  const contactUrl = hasWhatsApp ? whatsappUrl : `tel:${cleanPhone}`;
  const ContactIcon = hasWhatsApp ? MessageCircle : Phone;
  
  const heroImg = model.hero?.heroImage || (model as any).extractedImages?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80";

  const ui = {
    contactAction: hasWhatsApp ? (isPT ? "Chamar no WhatsApp" : "Direct WhatsApp") : (isPT ? "Ligar Agora" : "Call Now"),
    exploreServices: isPT ? "Explorar Serviços" : "Explore Services",
    guaranteeTitle: model.guarantee?.title || (isPT ? "Garantia de Satisfação" : "Satisfaction Guarantee"),
    guaranteeDesc: model.guarantee?.description || (isPT ? "Excelência garantida." : "Excellence guaranteed."),
    reviews: isPT ? "Avaliações" : "Reviews",
  };

  const handleCtaClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    // If inside iframe or simulator, we might want to just let it work or block it
    // For now we let it work natively but target="_blank"
  };

  
  const cssVars = {
    '--t-primary': model.colors?.primary || '#D4AF37',
    '--t-bg': model.colors?.bg || '#0B0F19',
    '--t-surface': model.colors?.surface || '#131B2E',
    '--t-text': model.colors?.text || '#F8FAFC',
    '--t-text-muted': model.colors?.textMuted || '#94A3B8',
  } as React.CSSProperties;

  if (model.id === 'model1') {

    // Awwwards / Aura.build inspired (Dark Luxury)
    return (
      <div style={{...cssVars, backgroundColor: "var(--t-bg)", color: "var(--t-text)"}} className="min-h-full font-sans selection:bg-black selection:text-white">

        <style dangerouslySetInnerHTML={{__html: `
          .uau-surface { background-color: var(--t-surface); }
          .uau-primary { background-color: var(--t-primary); color: #fff; }
          .uau-text { color: var(--t-text); }
          .uau-text-muted { color: var(--t-text-muted); }
          .uau-border { border-color: var(--t-surface); }
          .uau-primary-text { color: var(--t-primary); }
        `}} />

        <header className="sticky top-0 w-full z-50 backdrop-blur-md border-b border-white/10" style={{ backgroundColor: "var(--t-bg)" }}>
          <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
            <div className="text-xl font-serif font-semibold tracking-tight text-white">{businessName}</div>
            <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-black text-sm font-medium hover:uau-surface transition-colors duration-300">
              <ContactIcon className="w-4 h-4" /> {ui.contactAction}
            </a>
          </div>
        </header>

        <main className="pt-32 pb-24 px-6">
          <section className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-900/50 bg-amber-950/20 uau-primary-text text-xs tracking-widest uppercase">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
                {(model as any).trustBadge}
              </div>
              <h1 className="text-5xl lg:text-7xl font-serif leading-tight text-white">
                {model.hero?.headline || 'Exclusive Excellence.'}
              </h1>
              <p className="text-lg text-stone-400 font-light leading-relaxed max-w-lg">
                {model.hero?.subheadline}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-amber-700 text-white hover:bg-amber-600 transition-all text-sm font-medium tracking-wide">
                  <ContactIcon className="w-4 h-4" /> {ui.contactAction}
                </a>
                <a href="#services" className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full border border-stone-700 text-stone-300 hover:bg-stone-800 transition-all text-sm font-medium">
                  {ui.exploreServices}
                </a>
              </div>
            </div>
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-amber-900/20 to-transparent rounded-2xl blur-3xl"></div>
              <img src={heroImg} alt="Hero" className="relative rounded-2xl border uau-border shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />
            </div>
          </section>

          <section id="services" className="max-w-6xl mx-auto mt-40">
            <div className="text-center mb-16">
              <h2 className="text-3xl lg:text-5xl font-serif text-white">Signature Services</h2>
              <div className="w-12 h-px bg-amber-700 mx-auto mt-6"></div>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(model.services || []).map((s: any, i: number) => (
                <div key={i} className="p-8 rounded-2xl uau-surface backdrop-blur-sm border uau-border hover:border-amber-900/50 transition-colors group">
                  <div className="uau-primary-text mb-6">{s.featured ? <Sparkles className="w-6 h-6" /> : <Star className="w-6 h-6" />}</div>
                  <h3 className="text-xl font-serif text-white mb-3">{s.name}</h3>
                  <p className="text-sm text-stone-400 mb-6">{s.tagline}</p>
                  <ul className="space-y-3">
                    {(s.benefits || []).map((b: string, j: number) => (
                      <li key={j} className="text-sm uau-text-muted flex gap-2"><span className="text-stone-700">|</span> {b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="max-w-6xl mx-auto mt-40 uau-surface backdrop-blur-md rounded-3xl p-12 border uau-border text-center">
            <h2 className="text-3xl lg:text-4xl font-serif text-white mb-6">{ui.guaranteeTitle}</h2>
            <p className="text-stone-400 max-w-2xl mx-auto mb-10">{ui.guaranteeDesc}</p>
            <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full uau-surface text-stone-950 hover:bg-stone-200 transition-all text-sm font-medium tracking-wide">
               <ContactIcon className="w-4 h-4" /> {ui.contactAction}
            </a>
          </section>
        </main>
      </div>
    );
  }

  if (model.id === 'model2') {
    // Mobbin / SaaS inspired (Vibrant Bento)
    return (
      <div className="min-h-full bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100 selection:uau-text">
        <nav className="sticky top-4 left-4 right-4 z-50">
          <div className="max-w-5xl mx-auto uau-surface/80 backdrop-blur-md px-6 py-4 rounded-2xl shadow-sm border border-slate-200/50 flex justify-between items-center">
            <div className="font-extrabold text-lg tracking-tight">{businessName}</div>
            <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl uau-primary text-white text-sm font-bold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-600/20">
              {ui.contactAction}
            </a>
          </div>
        </nav>

        <main className="pt-32 pb-24 px-4 sm:px-6">
          <section className="max-w-5xl mx-auto text-center space-y-8 mb-20">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full uau-surface text-indigo-700 text-sm font-semibold">
              <Zap className="w-4 h-4" /> {(model as any).trustBadge}
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              {model.hero?.headline || 'Modern Solutions.'}
            </h1>
            <p className="text-lg md:text-xl text-slate-500 font-medium max-w-2xl mx-auto">
              {model.hero?.subheadline}
            </p>
            <div className="pt-4">
              <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 transition-all text-base font-bold shadow-xl shadow-slate-900/10">
                 <ContactIcon className="w-5 h-5" /> {ui.contactAction}
              </a>
            </div>
          </section>

          {/* Bento Grid */}
          <section className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
            <div className="col-span-1 md:col-span-2 p-8 md:p-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl text-white flex flex-col justify-center relative overflow-hidden shadow-sm hover:shadow-xl transition-shadow">
              <div className="relative z-10">
                <div className="text-6xl font-black mb-2">{(model as any).stat1?.value || '100%'}</div>
                <div className="text-xl font-semibold opacity-90">{(model as any).stat1?.label || 'Satisfaction'}</div>
                <div className="opacity-75 text-sm mt-1">{(model as any).stat1?.sub}</div>
              </div>
              <div className="absolute -right-20 -bottom-20 w-64 h-64 uau-surface/10 rounded-full blur-3xl"></div>
            </div>

            <div className="col-span-1 p-8 rounded-3xl uau-surface border border-slate-100 flex flex-col justify-center items-center text-center shadow-sm hover:shadow-xl transition-shadow">
              <Star className="w-10 h-10 text-yellow-400 fill-yellow-400 mb-4" />
              <div className="text-3xl font-black text-slate-900">{(model as any).stat2?.value || rating}</div>
              <div className="text-sm font-semibold text-slate-500 mt-2">{(model as any).stat2?.label || 'Google Rating'}</div>
              <div className="text-xs text-slate-400 mt-1">{(model as any).stat2?.sub || `${reviewCount} reviews`}</div>
            </div>

            {(model.services || []).map((s: any, i: number) => (
              <div key={i} className={`col-span-1 p-8 rounded-3xl uau-surface border border-slate-100 shadow-sm hover:shadow-xl transition-shadow ${s.featured ? 'ring-2 ring-indigo-500 ring-offset-2' : ''}`}>
                <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-2xl mb-6">
                  {s.featured ? <Flame className="w-6 h-6 uau-primary-text" /> : <CheckCircle2 className="w-6 h-6 text-slate-600" />}
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-2">{s.name}</h3>
                <p className="text-sm text-slate-500 mb-4 font-medium">{s.tagline}</p>
                <ul className="space-y-2">
                  {(s.benefits || []).map((b: string, j: number) => (
                    <li key={j} className="text-sm text-slate-700 flex gap-2 font-medium">
                      <Check className="w-4 h-4 text-indigo-500 flex-shrink-0" /> {b}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section className="max-w-5xl mx-auto mt-20 p-10 md:p-16 rounded-3xl text-center bg-slate-900 text-white shadow-xl">
            <h2 className="text-3xl md:text-4xl font-extrabold mb-6">{ui.guaranteeTitle}</h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto font-medium mb-10">{ui.guaranteeDesc}</p>
            <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-xl uau-surface0 text-white hover:bg-indigo-400 transition-all text-base font-bold">
               <ContactIcon className="w-5 h-5" /> {ui.contactAction}
            </a>
          </section>
        </main>
      </div>
    );
  }

  // Model 3: Minimalist Trust (Dribbble/Apple inspired)
  return (
    <div className="min-h-full uau-surface text-gray-900 font-sans selection:bg-gray-200 selection:text-gray-900">
      <header className="sticky top-0 w-full z-50 uau-surface/80 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
          <div className="text-xl font-semibold tracking-tight">{businessName}</div>
          <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-block px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors">
            {ui.contactAction}
          </a>
        </div>
      </header>

      <main className="pt-40 pb-24 px-6">
        <section className="max-w-4xl mx-auto text-center mb-32">
          <div className="text-xs font-semibold tracking-widest text-gray-400 uppercase mb-6">{(model as any).trustBadge}</div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-gray-900 leading-[1.05] mb-8">
            {model.hero?.headline || 'Simply Better.'}
          </h1>
          <p className="text-xl md:text-2xl text-gray-500 font-light max-w-2xl mx-auto leading-relaxed mb-12">
            {model.hero?.subheadline}
          </p>
          
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto px-8 py-4 rounded-full bg-gray-900 text-white hover:bg-gray-800 transition-all text-base font-medium flex items-center justify-center gap-2">
               <ContactIcon className="w-5 h-5" /> {ui.contactAction}
            </a>
          </div>
          
          <div className="mt-20 relative rounded-3xl overflow-hidden bg-gray-50 aspect-video border border-gray-100">
            <img src={heroImg} alt="Excellence" className="w-full h-full object-cover opacity-90 mix-blend-multiply" />
          </div>
        </section>

        <section className="max-w-6xl mx-auto py-20 border-t border-gray-100">
          <div className="grid md:grid-cols-12 gap-16">
            <div className="md:col-span-4">
              <h2 className="text-3xl font-bold tracking-tight mb-4">Our Methodology</h2>
              <p className="text-gray-500 font-light">{ui.guaranteeTitle}</p>
            </div>
            <div className="md:col-span-8 grid sm:grid-cols-2 gap-10">
              {(model.services || []).map((s: any, i: number) => (
                <div key={i}>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    {s.name} {s.featured && <span className="text-[10px] bg-gray-100 px-2 py-1 rounded text-gray-500 uppercase tracking-widest">Top</span>}
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">{s.tagline}</p>
                  <ul className="space-y-2">
                    {(s.benefits || []).map((b: string, j: number) => (
                      <li key={j} className="text-sm text-gray-600 flex items-start gap-2">
                        <span className="text-gray-300 mt-0.5">•</span> {b}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto py-20 border-t border-gray-100">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="text-4xl font-bold tracking-tighter text-gray-900 mb-1">{(model as any).stat1?.value}</div>
              <div className="text-sm font-medium text-gray-900">{(model as any).stat1?.label}</div>
              <div className="text-xs text-gray-500 mt-1">{(model as any).stat1?.sub}</div>
            </div>
            <div>
              <div className="text-4xl font-bold tracking-tighter text-gray-900 mb-1">{(model as any).stat2?.value || rating}</div>
              <div className="text-sm font-medium text-gray-900">{(model as any).stat2?.label}</div>
              <div className="text-xs text-gray-500 mt-1">{(model as any).stat2?.sub}</div>
            </div>
            <div>
              <div className="text-4xl font-bold tracking-tighter text-gray-900 mb-1">{(model as any).stat3?.value}</div>
              <div className="text-sm font-medium text-gray-900">{(model as any).stat3?.label}</div>
              <div className="text-xs text-gray-500 mt-1">{(model as any).stat3?.sub}</div>
            </div>
            <div>
              <div className="text-4xl font-bold tracking-tighter text-gray-900 mb-1">{reviewCount}</div>
              <div className="text-sm font-medium text-gray-900">{ui.reviews}</div>
              <div className="text-xs text-gray-500 mt-1">Google Maps</div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-gray-50 py-16 border-t border-gray-100 mt-12">
        <div className="max-w-6xl mx-auto px-6 flex flex-col items-center text-center">
          <div className="text-lg font-semibold tracking-tight text-gray-900 mb-4">{businessName}</div>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-8">{ui.guaranteeDesc}</p>
          <a href={contactUrl} target="_blank" rel="noopener noreferrer" className="px-6 py-3 rounded-full uau-surface border border-gray-200 text-gray-900 text-sm font-medium hover:bg-gray-50 transition-colors flex items-center gap-2">
            <ContactIcon className="w-4 h-4" /> {ui.contactAction}
          </a>
        </div>
      </footer>
    </div>
  );
}
