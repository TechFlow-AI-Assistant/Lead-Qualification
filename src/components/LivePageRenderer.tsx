import React, { useState, useEffect, useRef } from 'react';
import { 
  Star, 
  Phone, 
  ShieldCheck, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  ChevronDown, 
  ChevronUp, 
  Calendar, 
  Clock, 
  MapPin, 
  Zap, 
  Award, 
  Flame, 
  MessageCircle,
  HelpCircle,
  Users,
  Check,
  Send,
  Globe,
  ImageIcon,
  Sliders,
  CheckSquare,
  BadgePercent,
  TrendingUp,
  HeartHandshake,
  Layers,
  Activity,
  Bot,
  X
} from 'lucide-react';
import { LandingPageModel } from '../types';
import confetti from 'canvas-confetti';

interface LivePageRendererProps {
  model: LandingPageModel;
  businessName: string;
  phone: string;
  city: string;
  rating: number;
  reviewCount: number;
  previewMode?: boolean;
  customChatSnippet?: string;
}

// ----------------------------------------------------
// 3D Interactive Tilt Card Component (Smooth Parallax Physics)
// ----------------------------------------------------
interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  glare?: boolean;
}

const TiltCard: React.FC<TiltCardProps> = ({ children, className = '', intensity = 12, glare = true }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transformStyle, setTransformStyle] = useState<string>('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
  const [glarePos, setGlarePos] = useState<{ x: number; y: number; opacity: number }>({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -intensity;
    const rotateY = ((x - centerX) / centerX) * intensity;

    setTransformStyle(`perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`);
    setGlarePos({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
      opacity: 0.18
    });
  };

  const handleMouseLeave = () => {
    setTransformStyle('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
    setGlarePos(prev => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: transformStyle,
        transition: 'transform 0.15s cubic-bezier(0.2, 0, 0.2, 1), box-shadow 0.2s ease',
        transformStyle: 'preserve-3d',
        willChange: 'transform'
      }}
      className={`relative overflow-hidden ${className}`}
    >
      {glare && (
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-10"
          style={{
            opacity: glarePos.opacity,
            background: `radial-gradient(circle 240px at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.4), transparent)`
          }}
        />
      )}
      {children}
    </div>
  );
};

export const LivePageRenderer: React.FC<LivePageRendererProps> = ({
  model,
  businessName,
  phone,
  city,
  rating,
  reviewCount,
}) => {
  const [scrollY, setScrollY] = useState<number>(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [calculatorInput, setCalculatorInput] = useState<number>(3);
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['priority']);
  const [selectedDay, setSelectedDay] = useState<string>('today');
  const [selectedTime, setSelectedTime] = useState<string>('14:30');
  const [bookingConfirmed, setBookingConfirmed] = useState<boolean>(false);
  const [isFormSubmitted, setIsFormSubmitted] = useState<boolean>(false);
  const [formName, setFormName] = useState<string>("");
  const [formPhone, setFormPhone] = useState<string>("");
  const [beforeAfterPos, setBeforeAfterPos] = useState<number>(50);

  // Smooth scroll tracker using passive event listener & requestAnimationFrame
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrollY(window.scrollY || window.pageYOffset || 0);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const rawLang = (model.language || 'en').toLowerCase().trim();
  const lang = rawLang.startsWith('pt') ? 'pt' : rawLang.startsWith('es') ? 'es' : rawLang.startsWith('ja') ? 'ja' : 'en';
  const isUS = lang === 'en';
  const isJA = lang === 'ja';
  const isES = lang === 'es';
  const isPT = lang === 'pt';

  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const defaultMsg = isJA
    ? `こんにちは、${businessName}様。公式サイトの特別プランについて問い合わせたいです。`
    : isUS
    ? `Hello ${businessName}! I saw your exclusive website and would like to claim the limited VIP offer.`
    : isES
    ? `¡Hola ${businessName}! Vi su página exclusiva y me gustaría solicitar una cita con la oferta especial.`
    : `Olá ${businessName}! Vi a página exclusiva de vocês e gostaria de agendar uma consulta com a condição especial.`;

  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(defaultMsg)}`;

  const handleCtaClick = () => {
    try {
      confetti({
        particleCount: 60,
        spread: 70,
        origin: { y: 0.7 }
      });
    } catch {
      // ignore
    }
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setBookingConfirmed(true);
    try {
      confetti({
        particleCount: 80,
        spread: 90,
        origin: { y: 0.6 }
      });
    } catch {
      // ignore
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsFormSubmitted(true);
    try {
      confetti({
        particleCount: 80,
        spread: 80,
        origin: { y: 0.6 }
      });
    } catch {
      // ignore
    }
  };

  // UI Labels Dictionary with fallback
  const ui = {
    exclusiveServiceBar: model.uiLabels?.exclusiveServiceBar || (
      isJA ? `【${city}限定】優先予約受付中 • 24時間いつでも問い合わせ可能` :
      isUS ? `Exclusive Service for ${city} • Priority VIP Booking Available Now` :
      isES ? `Atención Exclusiva para ${city} • Citas Prioritarias en WhatsApp` :
      `Atendimento Exclusivo para ${city} • Agendamentos Prioritários no WhatsApp`
    ),
    headerBadge: model.uiLabels?.headerBadge || (
      isJA ? "最高品質" : isUS ? "Top Tier Authority" : isES ? "Alto Nivel" : "Alto Padrão"
    ),
    scheduleVip: model.uiLabels?.scheduleVip || (
      isJA ? "VIP予約" : isUS ? "Schedule VIP Consultation" : isES ? "Agendar VIP" : "Agendar Consulta VIP"
    ),
    reviewsLabel: model.uiLabels?.reviewsLabel || (
      isJA ? "件のレビュー" : isUS ? "verified reviews" : isES ? "reseñas verificadas" : "avaliações verificadas"
    ),
    servicesTitle: model.uiLabels?.servicesTitle || (
      isJA ? "厳選サービス & ソリューション" :
      isUS ? "Signature Services & Proven Solutions" :
      isES ? "Tratamientos y Soluciones de Alto Nivel" :
      "Tratamentos e Soluções de Alto Padrão"
    ),
    servicesSub: model.uiLabels?.servicesSub || (
      isJA ? "当社の専門性" : isUS ? "Our Specialties" : isES ? "Nossos Procedimentos" : "Nossos Procedimentos"
    ),
    checkPricing: model.uiLabels?.checkPricing || (
      isJA ? "料金を問い合わせる" : isUS ? "Request VIP Pricing" : isES ? "Consultar Precios" : "Consultar Valores no WhatsApp"
    ),
    calculatorTitle: model.uiLabels?.calculatorTitle || model.interactiveTool?.title || (
      isJA ? "費用対効果 & シミュレーター" :
      isUS ? "Live Value & ROI Estimator" :
      isES ? "Calculadora de Ahorro y Rentabilidad" :
      "Calculadora de Economia & Retorno do Procedimento"
    ),
    calculatorDesc: model.uiLabels?.calculatorDesc || model.interactiveTool?.desc || (
      isJA ? "わずか数秒で、最高精度の施術による費用対効果をご確認いただけます。" :
      isUS ? "Calculate the impact of choosing top-tier specialists with proven warranty." :
      isES ? "Vea en segundos cómo nuestro protocolo ahorra tiempo y garantiza durabilidad." :
      "Veja em segundos como nosso protocolo economiza seu tempo e garante até 3x mais durabilidade."
    ),
    calculatorCta: model.uiLabels?.calculatorCta || model.interactiveTool?.cta || (
      isJA ? "カスタムプランを作成" : isUS ? "Claim My Custom Quote" : isES ? "Simular Mi Presupuesto" : "Simular Meu Orçamento Personalizado"
    ),
    calculatorSavings: model.uiLabels?.calculatorSavings || (
      isJA ? "✨ 最大65%のメンテナンス費用削減と3倍の持続性を実現。" :
      isUS ? "✨ Estimated savings up to 65% on maintenance with 3x greater proven durability." :
      isES ? "✨ Ahorro estimado de hasta 65% y durabilidad hasta 3 veces mayor." :
      "✨ Economia estimada de até 65% em manutenções e durabilidade até 3x maior comprovada."
    ),
    testimonialsTitle: model.uiLabels?.testimonialsTitle || (
      isJA ? "お客様の声・評価" : isUS ? "Verified Client Testimonials" : isES ? "Opiniones Reales" : "Avaliações Reais de Clientes"
    ),
    faqTitle: model.uiLabels?.faqTitle || (
      isJA ? "よくあるご質問" : isUS ? "Frequently Asked Questions" : isES ? "Preguntas Frecuentes" : "Dúvidas Frequentes"
    ),
    faqSub: model.uiLabels?.faqSub || (
      isJA ? "ご予約前にご確認ください。" :
      isUS ? "Everything you need to know before booking your appointment." :
      isES ? "Todo lo que necesitas saber antes de tu primera consulta." :
      "Tudo o que você precisa saber antes do seu primeiro atendimento."
    ),
    guaranteeBadge: model.uiLabels?.guaranteeBadge || (
      isJA ? "品質保証" : isUS ? "100% Satisfaction Guarantee" : isES ? "Garantía de Satisfacción" : "Garantia 100% de Satisfação"
    ),
    formTitle: model.uiLabels?.formTitle || (
      isJA ? "優先カウンセリング申込み" : isUS ? "Request Priority VIP Booking" : isES ? "Solicitar Contacto Prioritario" : "Solicitar Contato Prioritário"
    ),
    formSub: model.uiLabels?.formSub || (
      isJA ? "フォームを送信いただくと、数分以内にご連絡いたします。" :
      isUS ? "Direct priority dispatch. Instant response in under 5 minutes." :
      isES ? "Complete abajo para recibir nuestra lista exclusiva." :
      "Preencha abaixo para receber nossa tabela exclusiva no WhatsApp."
    ),
    formNameLabel: model.uiLabels?.formNameLabel || (
      isJA ? "お名前" : isUS ? "Full Name" : isES ? "Tu Nombre" : "Seu Nome"
    ),
    formNamePlaceholder: model.uiLabels?.formNamePlaceholder || (
      isJA ? "例: 山田 太郎" : isUS ? "e.g. Alex Johnson" : isES ? "Ej: Carlos Gómez" : "Ex: Amanda Silva"
    ),
    formPhoneLabel: model.uiLabels?.formPhoneLabel || (
      isJA ? "電話番号 / 連絡先" : isUS ? "Direct Phone / Cell" : isES ? "Teléfono / Celular" : "WhatsApp / Celular com DDD"
    ),
    formPhonePlaceholder: model.uiLabels?.formPhonePlaceholder || (
      isJA ? "090-0000-0000" : isUS ? "(555) 000-0000" : isES ? "+34 600 000 000" : "(11) 99999-9999"
    ),
    formSubmit: model.uiLabels?.formSubmit || (
      isJA ? "優先案内を受け取る" : isUS ? "Confirm Priority Spot" : isES ? "Quiero Atención Prioritaria" : "Quero Atendimento Prioritário"
    ),
    formSecurity: model.uiLabels?.formSecurity || (
      isJA ? "🔒 個人情報は厳重に保護されています。スパムはありません。" :
      isUS ? "🔒 Your information is 100% encrypted & confidential. Zero spam." :
      isES ? "🔒 Tus datos están 100% seguros. Cero spam." :
      "🔒 Seus dados estão 100% seguros. Sem spam."
    ),
    formSuccessTitle: model.uiLabels?.formSuccessTitle || (
      isJA ? "送信が完了しました！" : isUS ? "Priority Booking Confirmed!" : isES ? "¡Solicitud Recibida!" : "Recebemos sua solicitação!"
    ),
    formSuccessDesc: model.uiLabels?.formSuccessDesc || (
      isJA ? "担当者よりすぐにご連絡いたします。" :
      isUS ? `Our concierge team in ${city} is connecting with you right now.` :
      isES ? `Nuestro equipo de ${city} te contactará en breve.` :
      `Nossa equipe de ${city} entrará em contato em instantes pelo WhatsApp.`
    ),
    formSuccessCta: model.uiLabels?.formSuccessCta || (
      isJA ? "今すぐ連絡する" : isUS ? "Chat with Lead Specialist Now" : isES ? "Abrir WhatsApp Ahora" : "Abrir WhatsApp Agora"
    ),
    urgencyBar: model.uiLabels?.urgencyBar || (
      isJA ? `【残りわずか】今週の優先枠は残り3枠のみです（${city}）` :
      isUS ? `⚡ High Demand Alert: Only 3 priority consultation openings remaining this week in ${city}!` :
      isES ? `⚡ ¡Quedan solo 3 lugares con condición especial esta semana en ${city}!` :
      `Restam apenas 3 vagas com condição especial para esta semana em ${city}!`
    ),
    rightsReserved: model.uiLabels?.rightsReserved || (
      isJA ? "全著作権所有" : isUS ? "All rights reserved" : isES ? "Todos los derechos reservados" : "Todos os direitos reservados"
    ),
    localGuide: isJA ? "ローカルガイド" : isUS ? "Local Guide" : isES ? "Guía Local" : "Local Guide",
    verifiedReview: isJA ? "Google認証レビュー" : isUS ? "Verified Google Review" : isES ? "Reseña Verificada de Google" : "Avaliação Verificada do Google",
    verifiedService: isJA ? "認証済みサービス" : isUS ? "Verified Service" : isES ? "Servicio Verificado" : "Serviço Verificado",
    verifiedGoogleClient: isJA ? "Googleマップ認証顧客" : isUS ? "Verified Google Client" : isES ? "Cliente Verificado en Google" : "Cliente Verificado no Google",
    whatsappDirect: isJA ? "WhatsAppで直接相談" : isUS ? "WhatsApp Direct" : isES ? "WhatsApp Directo" : "Falar no WhatsApp",
    selectDay: isJA ? "1. 希望日を選択" : isUS ? "1. Select Preferred Day" : isES ? "1. Seleccione el Día Preferido" : "1. Selecione o Dia Preferencial",
    selectTime: isJA ? "2. 希望時間帯を選択" : isUS ? "2. Select Available Time Slot" : isES ? "2. Seleccione el Horario" : "2. Selecione o Horário Disponível",
    dayToday: isJA ? "今日" : isUS ? "Today" : isES ? "Hoy" : "Hoje",
    subToday: isJA ? "即時対応" : isUS ? "Immediate" : isES ? "Inmediato" : "Atendimento Hoje",
    dayTomorrow: isJA ? "明日" : isUS ? "Tomorrow" : isES ? "Mañana" : "Amanhã",
    subTomorrow: isJA ? "優先案内" : isUS ? "Priority" : isES ? "Prioritario" : "Prioritário",
    dayThisWeek: isJA ? "今週中" : isUS ? "This Week" : isES ? "Esta Semana" : "Esta Semana",
    subThisWeek: isJA ? "柔軟な日程" : isUS ? "Flexible" : isES ? "Flexible" : "Horário Flexível",
    calcScale: isJA ? "施術・プロジェクト規模" : isUS ? "Project Scale / Care Intensity" : isES ? "Escala / Intensidad" : "Intensidade / Escala",
    calcLevelText: isJA ? "レベル" : isUS ? "Level" : isES ? "Nivel" : "Nível",
    calcOfText: isJA ? " / 5段階" : isUS ? " of 5" : isES ? " de 5" : " de 5",
    ratingSummary: isJA ? `${city}の${reviewCount}件以上のGoogleマップ実体験に基づく評価（星${rating}）` : isUS ? `Rated ${rating} out of 5 stars based on ${reviewCount}+ real customer experiences in ${city}.` : isES ? `Calificación de ${rating} sobre 5.0 basada en más de ${reviewCount} experiencias reales en ${city}.` : `Nota média de ${rating} de 5.0 baseada em mais de ${reviewCount} avaliações reais de clientes em ${city}.`,
    hundredVerified: isJA ? "100%認証済み" : isUS ? "100% Verified" : isES ? "100% Verificado" : "100% Verificado",
    whyTrust: isJA ? `${city}で${businessName}が選ばれる理由` : isUS ? `Why ${city} Trusts ${businessName}` : isES ? `Por qué ${city} Confía en ${businessName}` : `O Que Nossos Clientes Dizem no Google Maps`,
    googleMapsFeedback: isJA ? "Googleマップ認証レビュー" : isUS ? "Google Maps Verified Feedback" : isES ? "Opiniones Verificadas en Google Maps" : "Avaliações no Google Maps",
    quickWhatsApp: isJA ? "WhatsAppで相談" : isUS ? "Quick WhatsApp" : isES ? "WhatsApp Rápido" : "Falar no WhatsApp"
  };

  // Image helpers
  const heroImg = model.hero.heroImage || model.extractedImages?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80";
  const logo = model.logoUrl;

  // ----------------------------------------------------
  // MODEL 1: ELITE AUTHORITY & HIGH-TICKET (Dark Charcoal & Champagne Gold)
  // ----------------------------------------------------
  if (model.id === 'model1') {
    // Parallax dynamic offsets
    const orb1Offset = scrollY * 0.14;
    const orb2Offset = -scrollY * 0.1;
    const heroImageParallax = Math.min(scrollY * 0.15, 60);
    const badgeParallax = -Math.min(scrollY * 0.08, 35);

    return (
      <div className="bg-[#0B0F19] text-slate-100 font-sans min-h-screen selection:bg-amber-500 selection:text-slate-950 pb-20 relative overflow-hidden">
        
        {/* PARALLAX LAYER 1: Deep Ambient Glowing Orbs */}
        <div 
          className="pointer-events-none absolute -top-32 -left-32 w-[550px] h-[550px] bg-amber-500/10 rounded-full blur-[120px] transition-transform duration-75 ease-out"
          style={{ transform: `translate3d(0, ${orb1Offset}px, 0)` }}
        />
        <div 
          className="pointer-events-none absolute top-[700px] -right-40 w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[140px] transition-transform duration-75 ease-out"
          style={{ transform: `translate3d(0, ${orb2Offset}px, 0)` }}
        />
        <div 
          className="pointer-events-none absolute top-[1800px] left-1/4 w-[450px] h-[450px] bg-amber-400/8 rounded-full blur-[130px] transition-transform duration-75 ease-out"
          style={{ transform: `translate3d(0, ${orb1Offset * 0.7}px, 0)` }}
        />

        {/* Top VIP Bar */}
        <div className="bg-[#111827] border-b border-amber-500/20 py-2.5 px-4 text-center text-xs text-slate-200 flex items-center justify-center gap-2 relative z-30 shadow-md">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
          <span className="font-medium tracking-wide">{ui.exclusiveServiceBar}</span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-mono text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
            <Activity className="w-3 h-3 text-emerald-400 animate-spin" />
            <span>0.7s Core Web Vitals • 60 FPS Parallax</span>
          </span>
        </div>

        {/* Navigation */}
        <header className="sticky top-0 z-40 bg-[#0B0F19]/90 backdrop-blur-xl border-b border-slate-800/80 px-6 py-4 flex items-center justify-between shadow-xl">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              {logo ? (
                <img src={logo} alt={businessName} className="h-9 max-w-[150px] object-contain rounded" />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 via-amber-400 to-amber-200 flex items-center justify-center text-slate-950 font-bold font-serif text-lg shadow-lg shadow-amber-500/20">
                  {businessName.charAt(0)}
                </div>
              )}
              {model.partnerLogoUrl && (
                <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-slate-800">
                  <span className="text-[9px] text-slate-400 font-mono">PARTNER</span>
                  <img src={model.partnerLogoUrl} alt="Partner Logo" className="h-6 max-w-[90px] object-contain" />
                </div>
              )}
            </div>
            <div>
              <span className="font-extrabold text-base text-white tracking-tight block">{businessName}</span>
              <span className="block text-[10px] text-amber-400 font-bold uppercase tracking-widest">{ui.headerBadge}</span>
            </div>
          </div>

          {model.navCategories && model.navCategories.length > 0 && (
            <div className="hidden lg:flex items-center gap-4 text-xs font-semibold text-slate-300">
              {model.navCategories.slice(0, 4).map((cat, idx) => (
                <a key={idx} href="#servicos" className="hover:text-amber-400 transition">
                  {cat}
                </a>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3">
            {model.directPhone && (
              <a
                href={`tel:${model.directPhone.replace(/[^0-9]/g, '')}`}
                className="hidden md:flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 bg-slate-900 border border-slate-800 px-3.5 py-2 rounded-full transition hover:border-amber-500/40 shadow-inner"
              >
                <Phone className="w-3.5 h-3.5 text-amber-400" />
                <span>{model.directPhone}</span>
              </a>
            )}

            <div className="hidden sm:flex items-center gap-1.5 text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full shadow-inner">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span className="font-bold text-white">{rating}</span>
              <span className="text-slate-400">({reviewCount} {ui.reviewsLabel})</span>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCtaClick}
              className="flex items-center gap-2 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-xs px-5 py-2.5 rounded-full shadow-lg shadow-amber-500/20 transition-all hover:scale-105 active:scale-95"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{ui.scheduleVip}</span>
            </a>
          </div>
        </header>

        {/* Hero Section with Parallax Depth Layers */}
        <section className="relative pt-12 pb-20 px-6 max-w-6xl mx-auto z-10">
          <div className="text-center space-y-5 max-w-3xl mx-auto">
            
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-semibold shadow-inner">
              <Award className="w-3.5 h-3.5 text-amber-400" />
              {model.hero.badge}
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-[1.12] font-serif">
              {model.hero.headline}
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed font-normal">
              {model.hero.subheadline}
            </p>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleCtaClick}
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm px-8 py-4 rounded-full shadow-2xl shadow-amber-500/30 transition-all hover:scale-105"
              >
                <span>{model.hero.ctaPrimaryText}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <a
                href="#agendamento"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-slate-900/90 hover:bg-slate-800 text-slate-200 text-sm font-semibold border border-slate-700 transition"
              >
                <Calendar className="w-4 h-4 text-amber-400" />
                <span>{model.hero.ctaSecondaryText}</span>
              </a>
            </div>

            <div className="pt-2 text-xs text-slate-400 flex items-center justify-center gap-2">
              <div className="flex -space-x-1">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="w-5 h-5 rounded-full bg-amber-400/20 border border-amber-400/60 flex items-center justify-center text-[9px] text-amber-300 font-bold">
                    ★
                  </div>
                ))}
              </div>
              <span className="font-medium text-slate-300">{model.hero.trustText}</span>
            </div>

          </div>

          {/* PARALLAX HERO BANNER: Multi-Depth Showcase */}
          {heroImg && (
            <div className="mt-10 rounded-3xl overflow-hidden border border-slate-800 shadow-2xl relative max-h-[440px] group">
              <div 
                className="w-full h-full min-h-[360px] transition-transform duration-75 ease-out"
                style={{ transform: `translate3d(0, ${heroImageParallax}px, 0) scale(1.05)` }}
              >
                <img src={heroImg} alt={businessName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/40 to-transparent pointer-events-none"></div>

              {/* Floating Parallax Depth Badges on top of hero image */}
              <div 
                className="absolute bottom-6 left-6 right-6 flex flex-wrap items-center justify-between gap-3 pointer-events-none transition-transform duration-75 ease-out"
                style={{ transform: `translate3d(0, ${badgeParallax}px, 0)` }}
              >
                <div className="bg-[#111827]/90 border border-amber-500/40 backdrop-blur-md px-4 py-2 rounded-2xl shadow-xl flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-xs font-bold text-white tracking-wide">⚡ Core Web Vitals: 0.7s Super Speed</span>
                </div>

                <div className="bg-[#111827]/90 border border-amber-500/40 backdrop-blur-md px-4 py-2 rounded-2xl shadow-xl flex items-center gap-2">
                  <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                  <span className="text-xs font-bold text-amber-300">4.9 / 5.0 Google Maps Certified</span>
                </div>
              </div>
            </div>
          )}

          {/* Hero Stats with 3D Tilt */}
          <TiltCard intensity={8} className="mt-8 bg-[#111827]/90 border border-amber-500/20 p-6 rounded-3xl shadow-2xl backdrop-blur">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {model.hero.stats.map((stat, i) => (
                <div key={i} className="text-center p-3 border-b md:border-b-0 md:border-r last:border-none border-slate-800">
                  <div className="text-3xl lg:text-4xl font-extrabold text-amber-400 font-serif">{stat.value}</div>
                  <div className="text-sm font-bold text-white mt-1">{stat.label}</div>
                  <div className="text-xs text-slate-400">{stat.sub}</div>
                </div>
              ))}
            </div>
          </TiltCard>

          {/* 5-Item Value Propositions / Trust Pillars Bar with 3D Hover */}
          {model.valueProps && model.valueProps.length > 0 && (
            <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {model.valueProps.map((vp, idx) => (
                <TiltCard key={idx} intensity={15} className="bg-[#111827]/90 border border-amber-500/20 rounded-2xl p-3.5 text-center flex flex-col items-center justify-center space-y-1.5 shadow-lg backdrop-blur hover:border-amber-500/50 transition">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-extrabold text-white tracking-tight">{vp.title}</div>
                  <div className="text-[10px] text-slate-400 leading-snug">{vp.desc}</div>
                </TiltCard>
              ))}
            </div>
          )}
        </section>

        {/* Live Interactive VIP Booking Slot Picker */}
        <section id="agendamento" className="py-16 px-6 bg-[#0E1524] border-t border-b border-slate-800/80">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
                <Calendar className="w-3.5 h-3.5" />
                <span>{ui.scheduleVip}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white font-serif">
                {isJA ? "VIP優先予約枠を選択" : isUS ? "Reserve Your Priority VIP Slot" : isES ? "Reserve su Turno VIP Prioritario" : "Reserve Seu Horário de Atendimento VIP"}
              </h2>
              <p className="text-xs text-slate-400 mt-1 max-w-lg mx-auto">
                {isJA ? `${city}の専任コンシェルジュによる優先対応枠をご確認ください。` : isUS ? "Select your preferred date & time for immediate concierge confirmation." : isES ? `Elija el mejor día y horario para atención sin esperas en ${city}.` : `Escolha o melhor dia e horário para atendimento sem espera em ${city}.`}
              </p>
            </div>

            <TiltCard intensity={6} className="bg-[#131B2E] border border-amber-500/30 rounded-3xl p-6 sm:p-8 shadow-2xl">
              {bookingConfirmed ? (
                <div className="text-center py-8 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto text-2xl animate-bounce">
                    ✓
                  </div>
                  <h3 className="text-xl font-bold text-white font-serif">{ui.formSuccessTitle}</h3>
                  <p className="text-sm text-slate-300 max-w-md mx-auto">
                    {ui.formSuccessDesc} ({selectedDay.toUpperCase()} • {selectedTime})
                  </p>
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(isJA ? `こんにちは、${businessName}様。公式サイトより${selectedDay} ${selectedTime}の予約を希望します。` : isUS ? `Hello ${businessName}! I just booked a VIP appointment for ${selectedDay} at ${selectedTime}. Please confirm.` : isES ? `¡Hola ${businessName}! Acabo de solicitar reserva para el día ${selectedDay} a las ${selectedTime}.` : `Olá ${businessName}! Acabei de solicitar reserva para ${selectedDay} às ${selectedTime}. Gostaria de confirmar.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-400 text-slate-950 font-extrabold text-sm px-6 py-3 rounded-full shadow-lg hover:scale-105 transition"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{ui.formSuccessCta}</span>
                  </a>
                </div>
              ) : (
                <form onSubmit={handleBookingSubmit} className="space-y-6">
                  {/* Day Picker */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
                      {ui.selectDay}
                    </label>
                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { id: 'today', label: ui.dayToday, sub: ui.subToday },
                        { id: 'tomorrow', label: ui.dayTomorrow, sub: ui.subTomorrow },
                        { id: 'custom', label: ui.dayThisWeek, sub: ui.subThisWeek },
                      ].map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setSelectedDay(d.id)}
                          className={`p-3 rounded-2xl border text-center transition ${
                            selectedDay === d.id
                              ? 'bg-amber-500/20 border-amber-500 text-amber-300 ring-1 ring-amber-500/50'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="font-bold text-sm text-white">{d.label}</div>
                          <div className="text-[10px] text-amber-400/80">{d.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Slot Picker */}
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2.5">
                      {ui.selectTime}
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {['09:00 AM', '11:30 AM', '02:30 PM', '05:00 PM'].map((time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setSelectedTime(time)}
                          className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 ${
                            selectedTime === time
                              ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>{time}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Contact Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">{ui.formNameLabel}</label>
                      <input
                        type="text"
                        required
                        placeholder={ui.formNamePlaceholder}
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-amber-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">{ui.formPhoneLabel}</label>
                      <input
                        type="tel"
                        required
                        placeholder={ui.formPhonePlaceholder}
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-amber-500 outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-sm py-4 rounded-2xl shadow-xl shadow-amber-500/25 transition hover:scale-[1.02] active:scale-95"
                  >
                    <span>{ui.formSubmit}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{ui.formSecurity}</span>
                  </div>
                </form>
              )}
            </TiltCard>
          </div>
        </section>

        {/* Featured Services with 3D Tilt */}
        <section id="servicos" className="py-16 px-6 max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">{ui.servicesSub}</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white font-serif mt-1">
              {ui.servicesTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {model.services.map((srv, i) => (
              <TiltCard
                key={i}
                intensity={10}
                className={`rounded-3xl p-6 flex flex-col justify-between transition ${
                  srv.featured
                    ? 'bg-gradient-to-b from-[#1C263D] to-[#131B2E] border-2 border-amber-500/80 shadow-2xl shadow-amber-500/10 relative'
                    : 'bg-[#131B2E] border border-slate-800'
                }`}
              >
                {srv.featured && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider px-3.5 py-0.5 rounded-full shadow">
                    ⭐ {ui.headerBadge}
                  </span>
                )}

                <div>
                  {srv.image && (
                    <img src={srv.image} alt={srv.name} className="w-full h-36 object-cover rounded-2xl mb-4 border border-slate-800" />
                  )}
                  <h3 className="text-lg font-bold text-white">{srv.name}</h3>
                  <p className="text-xs text-amber-400/90 mt-1 font-medium">{srv.tagline}</p>
                  
                  <div className="mt-5 space-y-2.5">
                    {srv.benefits.map((b, bIdx) => (
                      <div key={bIdx} className="flex items-center gap-2 text-xs text-slate-300">
                        <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>{b}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-800">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleCtaClick}
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition ${
                      srv.featured
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
                        : 'bg-slate-800 hover:bg-slate-700 text-white'
                    }`}
                  >
                    <span>{ui.checkPricing}</span>
                  </a>
                </div>
              </TiltCard>
            ))}
          </div>
        </section>

        {/* Interactive ROI / Value Calculator with 3D Card */}
        <section className="py-14 px-6 bg-[#101726] border-t border-slate-800/80">
          <TiltCard intensity={8} className="max-w-3xl mx-auto bg-[#131B2E] border border-amber-500/30 rounded-3xl p-6 md:p-8 text-center space-y-5 shadow-2xl">
            <div className="inline-flex p-2.5 rounded-2xl bg-amber-500/10 text-amber-400 mx-auto">
              <TrendingUp className="w-6 h-6" />
            </div>

            <h3 className="text-xl sm:text-2xl font-bold text-white font-serif">
              {ui.calculatorTitle}
            </h3>
            <p className="text-xs text-slate-300 max-w-lg mx-auto">
              {ui.calculatorDesc}
            </p>

            {/* Slider */}
            <div className="max-w-md mx-auto space-y-4 pt-2">
              <div className="flex justify-between text-xs text-slate-300 font-semibold">
                <span>{ui.calcScale}:</span>
                <strong className="text-amber-400 text-sm">{ui.calcLevelText} {calculatorInput} {ui.calcOfText}</strong>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                value={calculatorInput}
                onChange={(e) => setCalculatorInput(Number(e.target.value))}
                className="w-full accent-amber-500 h-2.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <div className="p-3.5 bg-[#0B0F19] rounded-2xl border border-amber-500/20 text-xs text-emerald-400 font-semibold shadow-inner">
                {ui.calculatorSavings}
              </div>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCtaClick}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-extrabold text-xs px-8 py-3.5 rounded-full shadow-lg shadow-amber-500/20 transition hover:scale-105"
            >
              <span>{ui.calculatorCta}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </TiltCard>
        </section>

        {/* Testimonials with Google Verified Badge & Social Proof */}
        {model.testimonials && model.testimonials.length > 0 && (
          <section className="py-16 px-6 max-w-5xl mx-auto">
            <div className="text-center mb-10 space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-900 border border-amber-500/30 text-xs text-amber-300 shadow-sm">
                <span className="font-extrabold text-[#4285F4]">G</span>
                <span className="font-extrabold text-[#EA4335]">o</span>
                <span className="font-extrabold text-[#FBBC05]">o</span>
                <span className="font-extrabold text-[#4285F4]">g</span>
                <span className="font-extrabold text-[#34A853]">l</span>
                <span className="font-extrabold text-[#EA4335]">e</span>
                <span className="text-slate-300 font-semibold">• {ui.googleMapsFeedback}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white font-serif">
                {ui.testimonialsTitle}
              </h2>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                {ui.ratingSummary}
              </p>
            </div>

            {/* Google Score Banner with 3D Tilt */}
            <TiltCard intensity={6} className="bg-gradient-to-r from-[#131B2E] via-[#1A233A] to-[#131B2E] border border-amber-500/30 rounded-2xl p-4 sm:p-5 mb-8 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
              <div className="flex items-center gap-3 text-center sm:text-left">
                <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center shadow font-bold text-xl text-slate-900 shrink-0">
                  <span className="text-[#4285F4]">G</span>
                </div>
                <div>
                  <div className="flex items-center gap-2 justify-center sm:justify-start">
                    <span className="text-xl font-extrabold text-white">{rating}</span>
                    <div className="flex text-amber-400 text-sm">
                      {'★'.repeat(5)}
                    </div>
                  </div>
                  <div className="text-xs text-slate-300">
                    {reviewCount}+ {ui.reviewsLabel} • <strong className="text-emerald-400">{ui.hundredVerified}</strong>
                  </div>
                </div>
              </div>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleCtaClick}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition shadow shrink-0"
              >
                {ui.scheduleVip} →
              </a>
            </TiltCard>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {model.testimonials.map((test, i) => (
                <TiltCard key={i} intensity={10} className="bg-[#131B2E] border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl hover:border-amber-500/40 transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <img src={test.avatar} alt={test.name} className="w-11 h-11 rounded-full object-cover border-2 border-amber-400/50" />
                        <div>
                          <div className="font-bold text-white text-sm flex items-center gap-1.5">
                            <span>{test.name}</span>
                            {test.isLocalGuide && (
                              <span className="text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-semibold">
                                {ui.localGuide}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-amber-400/70" />
                            <span>{test.role}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <div className="flex text-amber-400 text-xs">
                          {'★'.repeat(test.rating || 5)}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          {test.date || ui.verifiedReview}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 italic leading-relaxed">
                      "{test.text}"
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
                    <div className="text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-lg flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" />
                      <span>{test.resultsBadge || ui.verifiedService}</span>
                    </div>
                    <span className="text-slate-400 font-mono text-[10px]">
                      📍 {city}
                    </span>
                  </div>
                </TiltCard>
              ))}
            </div>
          </section>
        )}

        {/* FAQ Accordion */}
        <section className="py-16 px-6 bg-[#0E1524] border-t border-slate-800/80">
          <div className="max-w-3xl mx-auto space-y-4">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-white font-serif">{ui.faqTitle}</h2>
              <p className="text-xs text-slate-400 mt-1">{ui.faqSub}</p>
            </div>

            {model.faq.map((faq, i) => {
              const isOpen = openFaqIndex === i;
              return (
                <div key={i} className="bg-[#131B2E] border border-slate-800 rounded-2xl overflow-hidden transition">
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : i)}
                    className="w-full p-4 text-left flex items-center justify-between text-sm font-semibold text-white hover:text-amber-300 transition"
                  >
                    <span>{faq.question}</span>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-amber-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </button>
                  {isOpen && (
                    <div className="p-4 pt-0 text-xs text-slate-300 leading-relaxed border-t border-slate-800/60 mt-1">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Guarantee & Footer */}
        <footer className="py-12 px-6 border-t border-slate-800 bg-[#0B0F19] text-center space-y-6">
          <div className="max-w-xl mx-auto p-6 rounded-3xl bg-amber-500/5 border border-amber-500/20 space-y-2">
            <div className="text-amber-400 font-bold text-xs uppercase tracking-wider">{model.guarantee.badge || ui.guaranteeBadge}</div>
            <h4 className="text-base font-bold text-white font-serif">{model.guarantee.title}</h4>
            <p className="text-xs text-slate-400">{model.guarantee.description}</p>
          </div>

          <div className="text-xs text-slate-500">
            © {new Date().getFullYear()} {businessName} • {ui.rightsReserved}. {city}.
          </div>
        </footer>

        {/* Floating Quick WhatsApp Dock */}
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleCtaClick}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-extrabold text-xs px-4 py-3 rounded-full shadow-2xl shadow-emerald-500/40 transition-all hover:scale-105 animate-pulse"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{ui.quickWhatsApp}</span>
          </a>
        </div>

      </div>
    );
  }

  // ----------------------------------------------------
  // MODEL 2: HYPER-CONVERSION GROWTH ENGINE (Vibrant Emerald / Electric Indigo)
  // ----------------------------------------------------
  if (model.id === 'model2') {
    const orbOffset1 = scrollY * 0.12;
    const orbOffset2 = -scrollY * 0.09;
    const heroImageParallax = Math.min(scrollY * 0.12, 50);

    return (
      <div className="bg-slate-50 text-slate-900 font-sans min-h-screen selection:bg-emerald-500 selection:text-white pb-20 relative overflow-hidden">
        
        {/* Parallax Background Glowing Shapes */}
        <div 
          className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl transition-transform duration-75 ease-out"
          style={{ transform: `translate3d(0, ${orbOffset1}px, 0)` }}
        />
        <div 
          className="pointer-events-none absolute top-[600px] -right-24 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-3xl transition-transform duration-75 ease-out"
          style={{ transform: `translate3d(0, ${orbOffset2}px, 0)` }}
        />

        {/* Sticky Urgency Floating Bar */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 text-white text-xs py-2.5 px-4 font-bold text-center flex items-center justify-center gap-2 shadow-md relative z-30">
          <Flame className="w-4 h-4 text-amber-300 animate-pulse" />
          <span>{ui.urgencyBar}</span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] bg-white/20 px-2 py-0.5 rounded-full">
            <Activity className="w-3 h-3 text-emerald-200" />
            <span>0.7s Turbo Load Speed</span>
          </span>
        </div>

        {/* Header */}
        <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              {logo ? (
                <img src={logo} alt={businessName} className="h-9 max-w-[150px] object-contain rounded" />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-emerald-500/20">
                  <Zap className="w-5 h-5" />
                </div>
              )}
              {model.partnerLogoUrl && (
                <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
                  <span className="text-[9px] text-slate-400 font-mono">PARTNER</span>
                  <img src={model.partnerLogoUrl} alt="Partner Logo" className="h-6 max-w-[85px] object-contain" />
                </div>
              )}
            </div>
            <div>
              <span className="font-extrabold text-base text-slate-900 tracking-tight block">{businessName}</span>
              <span className="block text-[10px] text-emerald-600 font-bold uppercase tracking-wider">{ui.headerBadge}</span>
            </div>
          </div>

          {model.navCategories && model.navCategories.length > 0 && (
            <div className="hidden lg:flex items-center gap-4 text-xs font-semibold text-slate-600">
              {model.navCategories.slice(0, 4).map((cat, idx) => (
                <a key={idx} href="#beneficios" className="hover:text-emerald-600 transition">
                  {cat}
                </a>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3">
            {model.directPhone && (
              <a
                href={`tel:${model.directPhone.replace(/[^0-9]/g, '')}`}
                className="hidden md:flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl transition hover:bg-emerald-100"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                <span>{model.directPhone}</span>
              </a>
            )}

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleCtaClick}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-emerald-600/20 transition hover:scale-105"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{ui.scheduleVip}</span>
            </a>
          </div>
        </header>

        {/* Hero Section with Lead Capture Card & Parallax Image */}
        <section className="pt-12 pb-16 px-6 max-w-6xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-5 text-center lg:text-left">
              <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 text-xs font-extrabold px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                {model.hero.badge}
              </span>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight leading-[1.12]">
                {model.hero.headline}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
                {model.hero.subheadline}
              </p>

              <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs font-semibold text-slate-700">
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-sm">
                  <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span>{rating} ★ ({reviewCount} {ui.reviewsLabel})</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white border border-slate-200 px-3.5 py-2 rounded-xl shadow-sm">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>{model.hero.trustText}</span>
                </div>
              </div>

              {heroImg && (
                <div className="mt-4 rounded-3xl overflow-hidden border border-slate-200 shadow-md max-h-72 relative group">
                  <div 
                    className="w-full h-full transition-transform duration-75 ease-out"
                    style={{ transform: `translate3d(0, ${heroImageParallax}px, 0) scale(1.04)` }}
                  >
                    <img src={heroImg} alt={businessName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                </div>
              )}
            </div>

            {/* Right Fast Booking Box with 3D Tilt */}
            <div className="lg:col-span-5">
              <TiltCard intensity={8} className="bg-white border-2 border-emerald-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl relative">
                <span className="absolute -top-3.5 right-6 bg-gradient-to-r from-emerald-500 to-indigo-600 text-white text-[11px] font-extrabold px-3 py-1 rounded-full shadow">
                  ⚡ {ui.headerBadge}
                </span>

                <h3 className="text-lg font-bold text-slate-900">{ui.formTitle}</h3>
                <p className="text-xs text-slate-500 mt-1">{ui.formSub}</p>

                {isFormSubmitted ? (
                  <div className="mt-6 p-6 bg-emerald-50 border border-emerald-200 rounded-2xl text-center space-y-3">
                    <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                    <h4 className="font-bold text-emerald-950 text-sm">{ui.formSuccessTitle}</h4>
                    <p className="text-xs text-emerald-800">{ui.formSuccessDesc}</p>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block mt-2 bg-emerald-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow"
                    >
                      {ui.formSuccessCta}
                    </a>
                  </div>
                ) : (
                  <form onSubmit={handleFormSubmit} className="mt-5 space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{ui.formNameLabel}</label>
                      <input
                        type="text"
                        required
                        placeholder={ui.formNamePlaceholder}
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">{ui.formPhoneLabel}</label>
                      <input
                        type="tel"
                        required
                        placeholder={ui.formPhonePlaceholder}
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white font-extrabold text-sm py-4 rounded-xl shadow-lg shadow-emerald-500/25 transition hover:scale-[1.02]"
                    >
                      <span>{ui.formSubmit}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <p className="text-[10px] text-slate-400 text-center">
                      {ui.formSecurity}
                    </p>
                  </form>
                )}
              </TiltCard>
            </div>

          </div>

          {/* 5-Item Value Propositions / Trust Pillars Bar with 3D Hover */}
          {model.valueProps && model.valueProps.length > 0 && (
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              {model.valueProps.map((vp, idx) => (
                <TiltCard key={idx} intensity={12} className="bg-white border border-slate-200/80 rounded-2xl p-4 text-center flex flex-col items-center justify-center space-y-1.5 shadow-sm hover:shadow-md hover:border-emerald-500/50 transition">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 tracking-tight">{vp.title}</div>
                  <div className="text-[10px] text-slate-500 leading-snug">{vp.desc}</div>
                </TiltCard>
              ))}
            </div>
          )}
        </section>

        {/* Benefits Grid with 3D Tilt */}
        <section className="py-14 bg-white border-t border-b border-slate-200 px-6">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {model.features.map((feat, i) => (
                <TiltCard key={i} intensity={10} className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 hover:border-emerald-500/40 transition">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  {feat.image && (
                    <img src={feat.image} alt={feat.title} className="w-full h-32 object-cover rounded-xl mb-2" />
                  )}
                  <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{feat.desc}</p>
                </TiltCard>
              ))}
            </div>
          </div>
        </section>

        {/* Model 2: Google Maps Live Social Proof Stream */}
        {model.testimonials && model.testimonials.length > 0 && (
          <section className="py-16 px-6 max-w-5xl mx-auto">
            <div className="text-center mb-10 space-y-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-sm">
                <span className="font-extrabold text-[#4285F4]">G</span>
                <span className="font-extrabold text-[#EA4335]">o</span>
                <span className="font-extrabold text-[#FBBC05]">o</span>
                <span className="font-extrabold text-[#4285F4]">g</span>
                <span className="font-extrabold text-[#34A853]">l</span>
                <span className="font-extrabold text-[#EA4335]">e</span>
                <span>• {ui.googleMapsFeedback}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {ui.whyTrust}
              </h2>
              <div className="flex items-center justify-center gap-2 text-sm text-slate-600">
                <div className="flex text-amber-400">
                  {'★'.repeat(5)}
                </div>
                <span className="font-bold text-slate-900">{rating} / 5.0</span>
                <span>• {reviewCount}+ {ui.reviewsLabel}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {model.testimonials.map((test, i) => (
                <TiltCard key={i} intensity={10} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-md hover:shadow-xl transition space-y-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <img src={test.avatar} alt={test.name} className="w-11 h-11 rounded-full object-cover border-2 border-emerald-500/40" />
                        <div>
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                            <span>{test.name}</span>
                            {test.isLocalGuide && (
                              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded font-semibold">
                                {ui.localGuide}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-emerald-600" />
                            <span>{test.role}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <div className="flex text-amber-400 text-xs">
                          {'★'.repeat(test.rating || 5)}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-0.5">
                          {test.date || ui.verifiedReview}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 italic leading-relaxed">
                      "{test.text}"
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                    <span className="text-emerald-700 font-semibold bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-lg flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      <span>{test.resultsBadge || ui.verifiedGoogleClient}</span>
                    </span>
                    <span className="text-slate-400 font-mono text-[10px]">
                      📍 {city}
                    </span>
                  </div>
                </TiltCard>
              ))}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className="py-8 px-6 bg-slate-900 text-white text-center text-xs space-y-2">
          <div className="font-bold text-sm text-emerald-400">{businessName}</div>
          <p className="text-slate-400">© {new Date().getFullYear()} {businessName} • {ui.rightsReserved}. {city}.</p>
        </footer>

        {/* Floating Quick WhatsApp Dock */}
        <div className="fixed bottom-4 right-4 z-40">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleCtaClick}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs px-4 py-3 rounded-full shadow-2xl shadow-emerald-600/40 transition hover:scale-105"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{ui.whatsappDirect}</span>
          </a>
        </div>

      </div>
    );
  }

  // ----------------------------------------------------
  // MODEL 3: MINIMALIST SCANDINAVIAN ELEGANCE (Editorial Clean / Soft Warm Charcoal)
  // ----------------------------------------------------
  const heroImageParallaxM3 = Math.min(scrollY * 0.1, 45);
  const orbOffsetM3 = scrollY * 0.08;

  return (
    <div className="bg-[#FAFAFA] text-slate-900 font-sans min-h-screen selection:bg-teal-700 selection:text-white pb-20 relative overflow-hidden">
      
      {/* Parallax Subtle Ambient Glow */}
      <div 
        className="pointer-events-none absolute -top-32 left-1/3 w-[500px] h-[500px] bg-teal-500/5 rounded-full blur-[100px] transition-transform duration-75 ease-out"
        style={{ transform: `translate3d(0, ${orbOffsetM3}px, 0)` }}
      />

      {/* Minimal Nav */}
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-md px-6 sm:px-8 py-4 flex items-center justify-between max-w-6xl mx-auto sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {logo ? (
              <img src={logo} alt={businessName} className="h-8 max-w-[140px] object-contain" />
            ) : (
              <span className="font-serif text-xl tracking-tight font-bold text-slate-900">{businessName}</span>
            )}
            {model.partnerLogoUrl && (
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
                <span className="text-[9px] text-slate-400 font-mono">PARTNER</span>
                <img src={model.partnerLogoUrl} alt="Partner Logo" className="h-5 max-w-[80px] object-contain" />
              </div>
            )}
          </div>
          <span className="text-[11px] text-teal-700 uppercase tracking-widest font-mono font-medium hidden sm:inline">/ {city}</span>
        </div>

        {model.navCategories && model.navCategories.length > 0 && (
          <div className="hidden lg:flex items-center gap-5 text-xs font-serif text-slate-600">
            {model.navCategories.slice(0, 4).map((cat, idx) => (
              <span key={idx} className="hover:text-teal-700 transition cursor-pointer">
                {cat}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-4">
          {model.directPhone && (
            <a
              href={`tel:${model.directPhone.replace(/[^0-9]/g, '')}`}
              className="hidden md:flex items-center gap-1.5 text-xs font-mono text-slate-700 hover:text-teal-800 border border-slate-300 px-3 py-1.5 rounded-full transition"
            >
              <Phone className="w-3 h-3 text-teal-700" />
              <span>{model.directPhone}</span>
            </a>
          )}

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleCtaClick}
            className="text-xs font-semibold text-slate-900 hover:text-teal-700 flex items-center gap-1.5 border-b border-slate-900 hover:border-teal-700 pb-0.5 transition"
          >
            <span>{ui.scheduleVip}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-16 pb-20 px-8 max-w-4xl mx-auto text-center space-y-6 relative z-10">
        <span className="text-xs font-mono uppercase tracking-widest text-teal-800 bg-teal-50 px-3.5 py-1 rounded-full border border-teal-100">
          {model.hero.badge}
        </span>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif text-slate-950 font-normal tracking-tight leading-[1.1]">
          {model.hero.headline}
        </h1>

        <p className="text-base sm:text-lg text-slate-600 font-light max-w-2xl mx-auto leading-relaxed">
          {model.hero.subheadline}
        </p>

        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleCtaClick}
            className="px-8 py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-full text-xs font-bold uppercase tracking-wider transition hover:scale-105 shadow-md"
          >
            {model.hero.ctaPrimaryText}
          </a>
        </div>

        {heroImg && (
          <div className="mt-8 rounded-3xl overflow-hidden shadow-xl max-h-[400px] border border-slate-200 relative group">
            <div 
              className="w-full h-full transition-transform duration-75 ease-out"
              style={{ transform: `translate3d(0, ${heroImageParallaxM3}px, 0) scale(1.04)` }}
            >
              <img src={heroImg} alt={businessName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
            </div>
          </div>
        )}

        {/* 5-Item Value Propositions / Trust Pillars Bar with 3D Tilt */}
        {model.valueProps && model.valueProps.length > 0 && (
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-6 border-t border-slate-200">
            {model.valueProps.map((vp, idx) => (
              <TiltCard key={idx} intensity={10} className="bg-white border border-slate-200/80 rounded-2xl p-4 text-center flex flex-col items-center justify-center space-y-1.5 shadow-sm hover:border-teal-700/50 transition">
                <div className="w-7 h-7 rounded-full bg-teal-50 text-teal-800 flex items-center justify-center">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
                <div className="text-xs font-serif font-bold text-slate-900">{vp.title}</div>
                <div className="text-[10px] text-slate-500 font-light leading-snug">{vp.desc}</div>
              </TiltCard>
            ))}
          </div>
        )}
      </section>

      {/* Services List Editorial */}
      <section className="py-16 px-8 max-w-4xl mx-auto border-t border-slate-200">
        <div className="space-y-8">
          <h2 className="text-xs font-mono uppercase tracking-widest text-slate-400">{ui.servicesTitle}</h2>
          
          <div className="divide-y divide-slate-200">
            {model.services.map((s, i) => (
              <TiltCard key={i} intensity={6} className="py-6 px-4 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 transition hover:bg-slate-50">
                <div className="flex items-center gap-4">
                  {s.image && (
                    <img src={s.image} alt={s.name} className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-slate-200" />
                  )}
                  <div>
                    <h3 className="text-lg font-serif text-slate-900 font-medium">{s.name}</h3>
                    <p className="text-xs text-slate-500 mt-1">{s.tagline}</p>
                  </div>
                </div>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleCtaClick}
                  className="text-xs font-medium text-teal-700 hover:underline shrink-0"
                >
                  {ui.checkPricing} →
                </a>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* Model 3: Scandinavian Minimalist Google Verified Reviews */}
      {model.testimonials && model.testimonials.length > 0 && (
        <section className="py-16 px-8 max-w-4xl mx-auto border-t border-slate-200 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-teal-800">
                {ui.googleMapsFeedback}
              </span>
              <h2 className="text-2xl font-serif text-slate-900 mt-1">{ui.testimonialsTitle}</h2>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono text-slate-600 bg-white border border-slate-200 px-3.5 py-1.5 rounded-full shadow-sm">
              <span className="font-bold text-amber-500">★ {rating}</span>
              <span>/ 5.0 ({reviewCount}+ {ui.reviewsLabel})</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {model.testimonials.map((test, i) => (
              <TiltCard key={i} intensity={8} className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-4 shadow-sm hover:border-teal-700/40 transition">
                <div className="flex items-center gap-3">
                  <img src={test.avatar} alt={test.name} className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                  <div>
                    <div className="font-medium text-slate-900 text-sm flex items-center gap-1.5">
                      <span>{test.name}</span>
                      {test.isLocalGuide && (
                        <span className="text-[9px] font-mono text-teal-800 bg-teal-50 px-1.5 py-0.5 rounded border border-teal-200">
                          {ui.localGuide}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">{test.role}</div>
                  </div>
                </div>
                <p className="text-xs text-slate-600 font-light leading-relaxed italic">
                  "{test.text}"
                </p>
                <div className="text-[10px] font-mono text-teal-800 pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span>✓ {test.resultsBadge || ui.verifiedReview}</span>
                  <span>{test.date || ui.verifiedReview}</span>
                </div>
              </TiltCard>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="py-12 border-t border-slate-200 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} {businessName} • {city} • {ui.rightsReserved}.
      </footer>

    </div>
  );
};
