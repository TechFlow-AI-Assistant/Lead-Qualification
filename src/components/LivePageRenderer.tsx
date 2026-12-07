import React, { useState, useEffect } from 'react';
import {
  Star,
  Phone,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Check,
  Zap,
  Flame,
} from 'lucide-react';
import { LandingPageModel } from '../types';

export function LivePageRenderer({
  model,
  lead,
  customChatSnippet: _customChatSnippet,
}: {
  model: LandingPageModel;
  lead: any;
  customChatSnippet?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  const rawLang = (model.language || 'en').toLowerCase().trim();
  const lang = rawLang.startsWith('pt')
    ? 'pt'
    : rawLang.startsWith('es')
    ? 'es'
    : rawLang.startsWith('ja')
    ? 'ja'
    : 'en';

  const isPT = lang === 'pt';

  const cleanPhone = (lead.phone || '').replace(/[^0-9]/g, '');
  const businessName = lead.title || 'Local Business';
  const city = lead.city || '';
  const state = lead.state ? `, ${lead.state}` : '';
  const rating = Number(lead.rating) || 0;
  const reviewCount = Number(lead.reviewCount) || 0;

  const hasWhatsApp = lead.hasWhatsApp === true;
  const whatsappUrl = cleanPhone ? `https://wa.me/${cleanPhone}` : '#';
  const telUrl = cleanPhone ? `tel:${cleanPhone}` : '#services';
  const contactUrl = hasWhatsApp ? whatsappUrl : telUrl;
  const ContactIcon = hasWhatsApp ? MessageCircle : Phone;

  const heroImg =
    model.hero?.heroImage ||
    (model as any).extractedImages?.[0] ||
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';

  useEffect(() => {
    setImgFailed(false);
  }, [heroImg]);

  const realReviews = (Array.isArray(lead.reviews) ? lead.reviews : [])
    .map((r: any) => ({
      author: String(r?.author_name || r?.authorAttribution?.displayName || '').trim(),
      text: String(typeof r?.text === 'string' ? r.text : r?.text?.text || r?.originalText?.text || '').trim(),
      stars: Math.max(1, Math.min(5, Math.round(Number(r?.rating) || 5))),
    }))
    .filter((r: any) => Boolean(r.text || r.author))
    .slice(0, 4);

  const ui = {
    headerBadge: (model as any).trustBadge || (isPT ? 'Conceito Visual' : 'Visual Concept'),
    contactAction: hasWhatsApp
      ? isPT
        ? 'Contato WhatsApp'
        : 'WhatsApp Contact'
      : cleanPhone
      ? isPT
        ? 'Ligar Agora'
        : 'Call Now'
      : isPT
      ? 'Solicitar Contato'
      : 'Contact Team',
    exploreServices: (model as any).ctaSecondary || (isPT ? 'Ver Serviços' : 'View Services'),
    guaranteeTitle: model.guarantee?.title || (isPT ? 'Fale com a Equipe' : 'Connect With Us'),
    guaranteeDesc:
      model.guarantee?.description ||
      (isPT
        ? 'Estrutura editável pronta para inclusão das condições reais da empresa.'
        : 'Editable section ready for verified company terms and scheduling.'),
    reviewsLabel: isPT ? 'Avaliações Google Maps' : 'Google Maps Reviews',
    conceptBanner: isPT
      ? 'CONCEITO VISUAL EDITÁVEL • Verifique todos os textos antes da publicação'
      : 'EDITABLE VISUAL CONCEPT • Verify business copy before publishing',
  };

  const cssVars = {
    '--t-primary': model.colors?.primary || '#D4AF37',
    '--t-bg': model.colors?.bg || '#0B0F19',
    '--t-surface': model.colors?.surface || '#131B2E',
    '--t-text': model.colors?.text || '#F8FAFC',
    '--t-text-muted': model.colors?.textMuted || '#94A3B8',
  } as React.CSSProperties;

  if (model.id === 'model1') {
    return (
      <div
        style={{ ...cssVars, backgroundColor: 'var(--t-bg)', color: 'var(--t-text)' }}
        className="min-h-full font-sans selection:bg-black selection:text-white"
      >
        <div className="bg-amber-950/80 border-b border-amber-700/40 px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider text-amber-200 uppercase">
          {ui.conceptBanner}
        </div>

        <header
          className="sticky top-0 w-full z-40 backdrop-blur-md border-b border-white/10"
          style={{ backgroundColor: 'var(--t-bg)' }}
        >
          <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
            <div className="text-xl font-serif font-semibold tracking-tight text-white">{businessName}</div>
            <a
              href={contactUrl}
              target={hasWhatsApp ? '_blank' : undefined}
              rel={hasWhatsApp ? 'noopener noreferrer' : undefined}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-amber-600 text-white text-sm font-medium hover:bg-amber-500 transition-colors duration-300"
            >
              <ContactIcon className="w-4 h-4" /> {(model as any).ctaPrimary || ui.contactAction}
            </a>
          </div>
        </header>

        <main className="pt-20 pb-20 px-6">
          <section className="max-w-6xl mx-auto grid lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-amber-900/50 bg-amber-950/20 text-amber-300 text-xs tracking-widest uppercase">
                <MapPin className="w-3.5 h-3.5" />
                {ui.headerBadge}
              </div>
              <h1 className="text-4xl lg:text-6xl font-serif leading-tight text-white">
                {model.hero?.headline || businessName}
              </h1>
              <p className="text-lg text-stone-300 font-light leading-relaxed max-w-lg">{model.hero?.subheadline}</p>
              <div className="flex flex-col sm:flex-row gap-4 pt-2">
                <a
                  href={contactUrl}
                  className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-amber-700 text-white hover:bg-amber-600 transition-all text-sm font-medium tracking-wide"
                >
                  <ContactIcon className="w-4 h-4" /> {(model as any).ctaPrimary || ui.contactAction}
                </a>
                <a
                  href="#services"
                  className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full border border-stone-700 text-stone-300 hover:bg-stone-800 transition-all text-sm font-medium"
                >
                  {ui.exploreServices}
                </a>
              </div>
            </div>

            <div className="relative">
              {!imgFailed ? (
                <img
                  src={heroImg}
                  alt={`${businessName} - ${lead.category || 'Local Service'}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="relative rounded-2xl border border-stone-800 shadow-2xl object-cover w-full h-[360px] lg:h-[520px]"
                />
              ) : (
                <div className="relative rounded-2xl border border-stone-800 shadow-2xl bg-gradient-to-br from-stone-900 via-stone-950 to-amber-950/40 w-full h-[360px] lg:h-[520px] flex flex-col items-center justify-center p-8 text-center">
                  <div className="w-16 h-16 rounded-2xl border border-amber-700/40 bg-amber-950/40 flex items-center justify-center mb-5">
                    <ShieldCheck className="w-8 h-8 text-amber-400" />
                  </div>
                  <div className="text-2xl font-serif text-white mb-2">{businessName}</div>
                  <div className="text-xs uppercase tracking-widest text-amber-400">{lead.category || 'Local Service'}</div>
                </div>
              )}
            </div>
          </section>

          <section id="services" className="max-w-6xl mx-auto mt-28">
            <div className="text-center mb-14">
              <h2 className="text-3xl lg:text-4xl font-serif text-white">
                {model.uiLabels?.servicesTitle || (isPT ? 'Serviços Apresentados' : 'Services Overview')}
              </h2>
              <div className="w-12 h-px bg-amber-700 mx-auto mt-5"></div>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {(model.services || []).map((s: any, i: number) => (
                <div
                  key={i}
                  className="p-7 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-900/50 transition-colors"
                >
                  <div className="text-amber-400 mb-5">
                    {s.featured ? <Sparkles className="w-6 h-6" /> : <Star className="w-6 h-6" />}
                  </div>
                  <h3 className="text-xl font-serif text-white mb-2">{s.name}</h3>
                  <p className="text-sm text-stone-400 mb-5">{s.tagline}</p>
                  <ul className="space-y-2.5">
                    {(s.benefits || []).map((b: string, j: number) => (
                      <li key={j} className="text-sm text-slate-300 flex gap-2">
                        <span className="text-amber-500">|</span> {b}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {(rating > 0 || realReviews.length > 0) && (
            <section className="max-w-6xl mx-auto mt-24 pt-14 border-t border-stone-800">
              <div className="text-center mb-10">
                <h2 className="text-2xl font-serif text-white">{ui.reviewsLabel}</h2>
                {rating > 0 && (
                  <p className="text-sm text-amber-300 mt-2">
                    {rating.toFixed(1)} ★ ({reviewCount} reviews on Google Maps)
                  </p>
                )}
              </div>
              {realReviews.length > 0 && (
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {realReviews.map((rev: any, idx: number) => (
                    <div key={idx} className="p-5 rounded-2xl bg-stone-900 border border-stone-800">
                      <div className="text-amber-400 text-xs mb-2">{'★'.repeat(rev.stars)}</div>
                      <p className="text-xs text-stone-300 line-clamp-4 mb-3">{rev.text}</p>
                      <div className="text-[11px] font-semibold text-stone-400">{rev.author || 'Google Maps'}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="max-w-6xl mx-auto mt-24 bg-slate-900/90 rounded-3xl p-10 border border-slate-800 text-center">
            <h2 className="text-2xl lg:text-3xl font-serif text-white mb-4">{ui.guaranteeTitle}</h2>
            <p className="text-stone-400 max-w-2xl mx-auto mb-8">{ui.guaranteeDesc}</p>
            <a
              href={contactUrl}
              className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-full bg-white text-stone-950 hover:bg-stone-200 transition-all text-sm font-medium tracking-wide"
            >
              <ContactIcon className="w-4 h-4" /> {(model as any).ctaPrimary || ui.contactAction}
            </a>
          </section>
        </main>
      </div>
    );
  }

  if (model.id === 'model2') {
    return (
      <div className="min-h-full bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100">
        <div className="bg-indigo-950 text-indigo-100 px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider uppercase">
          {ui.conceptBanner}
        </div>

        <nav className="sticky top-2 left-4 right-4 z-40 px-4">
          <div className="max-w-5xl mx-auto bg-white/90 backdrop-blur-md px-6 py-4 rounded-2xl shadow-sm border border-slate-200 flex justify-between items-center">
            <div className="font-extrabold text-lg tracking-tight">{businessName}</div>
            <a
              href={contactUrl}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-colors shadow"
            >
              {(model as any).ctaPrimary || ui.contactAction}
            </a>
          </div>
        </nav>

        <main className="pt-16 pb-20 px-4 sm:px-6">
          <section className="max-w-5xl mx-auto text-center space-y-6 mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-50 text-indigo-700 text-sm font-semibold border border-indigo-100">
              <Zap className="w-4 h-4" /> {ui.headerBadge}
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              {model.hero?.headline || businessName}
            </h1>
            <p className="text-lg md:text-xl text-slate-600 font-medium max-w-2xl mx-auto">{model.hero?.subheadline}</p>
            <div className="pt-2">
              <a
                href={contactUrl}
                className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 transition-all text-base font-bold shadow-xl"
              >
                <ContactIcon className="w-5 h-5" /> {(model as any).ctaPrimary || ui.contactAction}
              </a>
            </div>
          </section>

          <section className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
            <div className="col-span-1 md:col-span-2 p-8 md:p-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl text-white flex flex-col justify-center">
              <div className="text-xs uppercase tracking-widest opacity-80 mb-2">
                {isPT ? 'Área de Atendimento' : 'Service Area'}
              </div>
              <div className="text-3xl md:text-4xl font-black mb-2">
                {city || 'Local Market'}
                {state}
              </div>
              <div className="text-sm opacity-90">{lead.address || (isPT ? 'Consulte disponibilidade' : 'Contact for availability')}</div>
            </div>

            <div className="col-span-1 p-8 rounded-3xl bg-white border border-slate-200 flex flex-col justify-center items-center text-center shadow-sm">
              <Star className="w-9 h-9 text-yellow-400 fill-yellow-400 mb-3" />
              <div className="text-3xl font-black text-slate-900">{rating > 0 ? rating.toFixed(1) : '—'}</div>
              <div className="text-sm font-semibold text-slate-600 mt-1">
                {isPT ? 'Avaliação Pública (Google)' : 'Public Google Rating'}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {reviewCount > 0 ? `${reviewCount} reviews` : isPT ? 'Sem avaliações registradas' : 'No review count listed'}
              </div>
            </div>

            {(model.services || []).map((s: any, i: number) => (
              <div
                key={i}
                className={`col-span-1 p-7 h-full flex flex-col rounded-3xl bg-white border border-slate-200 shadow-sm ${
                  s.featured ? 'ring-2 ring-blue-500 ring-offset-2' : ''
                }`}
              >
                <div className="w-11 h-11 bg-slate-100 rounded-xl flex items-center justify-center mb-5">
                  {s.featured ? <Flame className="w-5 h-5 text-blue-600" /> : <CheckCircle2 className="w-5 h-5 text-slate-600" />}
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{s.name}</h3>
                <p className="text-sm text-slate-500 mb-4">{s.tagline}</p>
                <ul className="space-y-2 mt-auto">
                  {(s.benefits || []).map((b: string, j: number) => (
                    <li key={j} className="text-sm text-slate-700 flex gap-2">
                      <Check className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" /> {b}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          <section className="max-w-5xl mx-auto mt-16 p-10 rounded-3xl text-center bg-slate-900 text-white shadow-xl">
            <h2 className="text-2xl md:text-3xl font-extrabold mb-4">{ui.guaranteeTitle}</h2>
            <p className="text-slate-300 text-base max-w-2xl mx-auto mb-8">{ui.guaranteeDesc}</p>
            <a
              href={contactUrl}
              className="inline-flex justify-center items-center gap-2 px-8 py-4 rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-all text-base font-bold"
            >
              <ContactIcon className="w-5 h-5" /> {(model as any).ctaPrimary || ui.contactAction}
            </a>
          </section>
        </main>
      </div>
    );
  }

  // Model 3: Minimalist
  return (
    <div className="min-h-full bg-white text-gray-900 font-sans selection:bg-gray-200">
      <div className="bg-gray-900 text-gray-100 px-4 py-1.5 text-center text-[10px] font-semibold tracking-wider uppercase">
        {ui.conceptBanner}
      </div>

      <header className="sticky top-0 w-full z-40 bg-white/90 backdrop-blur-lg border-b border-gray-100">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between items-center">
          <div className="text-xl font-semibold tracking-tight">{businessName}</div>
          <a
            href={contactUrl}
            className="hidden sm:inline-block px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-medium hover:bg-gray-800 transition-colors"
          >
            {(model as any).ctaPrimary || ui.contactAction}
          </a>
        </div>
      </header>

      <main className="pt-20 pb-20 px-6">
        <section className="max-w-4xl mx-auto text-center mb-24">
          <div className="text-xs font-semibold tracking-widest text-gray-500 uppercase mb-5">{ui.headerBadge}</div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter text-gray-900 leading-[1.08] mb-6">
            {model.hero?.headline || businessName}
          </h1>
          <p className="text-lg md:text-xl text-gray-600 font-light max-w-2xl mx-auto leading-relaxed mb-10">
            {model.hero?.subheadline}
          </p>

          <div className="flex flex-col sm:flex-row justify-center items-center gap-4">
            <a
              href={contactUrl}
              className="w-full sm:w-auto px-8 py-4 rounded-full bg-gray-900 text-white hover:bg-gray-800 transition-all text-base font-medium flex items-center justify-center gap-2"
            >
              <ContactIcon className="w-5 h-5" /> {(model as any).ctaPrimary || ui.contactAction}
            </a>
          </div>

          <div className="mt-14 relative rounded-3xl overflow-hidden bg-gray-50 aspect-video border border-gray-200">
            {!imgFailed ? (
              <img
                src={heroImg}
                alt={`${businessName} - ${lead.category || 'Local Service'}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-gray-100 via-slate-50 to-gray-200 flex flex-col items-center justify-center p-8 text-center">
                <div className="w-14 h-14 rounded-2xl bg-white border border-gray-200 shadow-sm flex items-center justify-center mb-4">
                  <ShieldCheck className="w-7 h-7 text-gray-800" />
                </div>
                <div className="text-xl font-bold tracking-tight text-gray-900">{businessName}</div>
                <div className="text-xs font-medium uppercase tracking-widest text-gray-500 mt-1">{lead.category || 'Local Service'}</div>
              </div>
            )}
          </div>
        </section>

        <section className="max-w-6xl mx-auto py-16 border-t border-gray-100">
          <div className="grid md:grid-cols-12 gap-12">
            <div className="md:col-span-4">
              <h2 className="text-2xl font-bold tracking-tight mb-3">
                {model.uiLabels?.servicesTitle || (isPT ? 'Escopo de Serviços' : 'Service Scope')}
              </h2>
              <p className="text-gray-500 font-light">{ui.guaranteeTitle}</p>
            </div>
            <div className="md:col-span-8 grid sm:grid-cols-2 gap-8">
              {(model.services || []).map((s: any, i: number) => (
                <div key={i}>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                    {s.name}
                    {s.featured && (
                      <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-600 uppercase tracking-widest">
                        Core
                      </span>
                    )}
                  </h3>
                  <p className="text-sm text-gray-500 mb-3">{s.tagline}</p>
                  <ul className="space-y-1.5">
                    {(s.benefits || []).map((b: string, j: number) => (
                      <li key={j} className="text-sm text-gray-600 flex items-start gap-2">
                        <span className="text-gray-400 mt-0.5">•</span> {b}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto py-14 border-t border-gray-100">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div>
              <div className="text-2xl font-bold tracking-tighter text-gray-900 mb-1">{city || '—'}</div>
              <div className="text-sm font-medium text-gray-900">{isPT ? 'Cidade' : 'City'}</div>
              <div className="text-xs text-gray-500 mt-1">{lead.state || 'USA'}</div>
            </div>
            <div>
              <div className="text-3xl font-bold tracking-tighter text-gray-900 mb-1">
                {rating > 0 ? rating.toFixed(1) : '—'}
              </div>
              <div className="text-sm font-medium text-gray-900">{isPT ? 'Nota Google' : 'Google Rating'}</div>
              <div className="text-xs text-gray-500 mt-1">Google Maps</div>
            </div>
            <div>
              <div className="text-3xl font-bold tracking-tighter text-gray-900 mb-1">
                {reviewCount > 0 ? reviewCount : '—'}
              </div>
              <div className="text-sm font-medium text-gray-900">{ui.reviewsLabel}</div>
              <div className="text-xs text-gray-500 mt-1">Google Maps</div>
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-gray-900 mb-1 truncate">
                {lead.phoneFormatted || lead.phone || '—'}
              </div>
              <div className="text-sm font-medium text-gray-900">{isPT ? 'Telefone' : 'Phone'}</div>
              <div className="text-xs text-gray-500 mt-1">{isPT ? 'Fonte pública' : 'Public listing'}</div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-gray-50 py-14 border-t border-gray-100 mt-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col items-center text-center">
          <div className="text-lg font-semibold tracking-tight text-gray-900 mb-3">{businessName}</div>
          <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">{ui.guaranteeDesc}</p>
          <a
            href={contactUrl}
            className="px-6 py-3 rounded-full bg-white border border-gray-200 text-gray-900 text-sm font-medium hover:bg-gray-100 transition-colors flex items-center gap-2"
          >
            <ContactIcon className="w-4 h-4" /> {(model as any).ctaPrimary || ui.contactAction}
          </a>
        </div>
      </footer>
    </div>
  );
}
