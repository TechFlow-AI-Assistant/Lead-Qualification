import { DetectedTrade, NichePhotoPack } from './nicheIntelligence';

export interface DeterministicNicheCopyResult {
  uiLabels: Record<string, string>;
  model1: Record<string, any>;
  model2: Record<string, any>;
  model3: Record<string, any>;
}

interface TradeDescriptor {
  enLabel: string;
  ptLabel: string;
  servicesEn: Array<{ name: string; tagline: string; benefits: string[]; featured?: boolean }>;
  servicesPt: Array<{ name: string; tagline: string; benefits: string[]; featured?: boolean }>;
  valuePropsEn: Array<{ title: string; desc: string; icon: string }>;
  valuePropsPt: Array<{ title: string; desc: string; icon: string }>;
  faqEn: Array<{ question: string; answer: string }>;
  faqPt: Array<{ question: string; answer: string }>;
}

const DEFAULT_TRADE_DESCRIPTOR: TradeDescriptor = {
  enLabel: 'Local Service Solutions',
  ptLabel: 'Serviços Especializados Locais',
  servicesEn: [
    {
      name: 'Primary Assessment & Estimate',
      tagline: 'Structured scope evaluation',
      benefits: ['Clear scope definition before work begins', 'Direct scheduling with local team'],
      featured: true,
    },
    {
      name: 'Scheduled Maintenance & Support',
      tagline: 'Ongoing service reliability',
      benefits: ['Planned inspection checkpoints', 'Written service documentation'],
    },
    {
      name: 'Project Execution & Follow-up',
      tagline: 'End-to-end delivery',
      benefits: ['Dedicated point of contact', 'Post-service confirmation'],
    },
  ],
  servicesPt: [
    {
      name: 'Avaliação Técnica & Orçamento',
      tagline: 'Levantamento claro de escopo',
      benefits: ['Definição objetiva antes do início', 'Agendamento direto com a equipe'],
      featured: true,
    },
    {
      name: 'Manutenção Programada',
      tagline: 'Continuidade operacional',
      benefits: ['Acompanhamento periódico', 'Registro técnico do atendimento'],
    },
    {
      name: 'Execução & Acompanhamento',
      tagline: 'Entrega estruturada',
      benefits: ['Canal direto de atendimento', 'Conferência ao final do serviço'],
    },
  ],
  valuePropsEn: [
    { title: 'Direct Local Contact', desc: 'Clear communication channel for quotes and scheduling.', icon: 'Phone' },
    { title: 'Structured Scope', desc: 'Project details and service options presented clearly.', icon: 'ShieldCheck' },
    { title: 'Public Profile Reference', desc: 'Built using verified business details from public listings.', icon: 'MapPin' },
  ],
  valuePropsPt: [
    { title: 'Contato Direto Local', desc: 'Canal objetivo para pedidos de orçamento e agenda.', icon: 'Phone' },
    { title: 'Escopo Estruturado', desc: 'Serviços apresentados de forma clara para o cliente final.', icon: 'ShieldCheck' },
    { title: 'Dados da Ficha Pública', desc: 'Estrutura inicial montada a partir das informações públicas.', icon: 'MapPin' },
  ],
  faqEn: [
    {
      question: 'How can I request a quote or service appointment?',
      answer: 'Use the direct phone or inquiry section on this page to confirm availability and pricing with our team.',
    },
    {
      question: 'Which areas do you serve?',
      answer: 'Availability depends on project scope and scheduling. Contact us directly to confirm coverage in your neighborhood.',
    },
  ],
  faqPt: [
    {
      question: 'Como solicitar um orçamento ou agendamento?',
      answer: 'Utilize o botão de contato direto nesta página para confirmar disponibilidade e valores com a equipe.',
    },
    {
      question: 'Qual região é atendida?',
      answer: 'A cobertura varia conforme o tipo de serviço e agenda. Entre em contato para confirmar atendimento no seu endereço.',
    },
  ],
};

const TRADE_OVERRIDES: Partial<Record<DetectedTrade, Partial<TradeDescriptor>>> = {
  roofing: {
    enLabel: 'Roofing & Exterior Services',
    ptLabel: 'Telhados & Coberturas',
    servicesEn: [
      { name: 'Roof Inspection & Leak Diagnostics', tagline: 'Visual and structural evaluation', benefits: ['Identify damaged shingles or flashing', 'Written repair options'], featured: true },
      { name: 'Roof Repair & Maintenance', tagline: 'Targeted restoration work', benefits: ['Seal vulnerable areas', 'Preventive upkeep recommendations'] },
      { name: 'Full Roof Replacement', tagline: 'Residential and commercial systems', benefits: ['Material specification review', 'Timeline planning before start'] },
    ],
  },
  hvac: {
    enLabel: 'Heating, Cooling & Air Quality',
    ptLabel: 'Climatização & HVAC',
    servicesEn: [
      { name: 'AC & Heating Diagnostics', tagline: 'System inspection and troubleshooting', benefits: ['Clear fault diagnosis', 'Upfront scope explanation'], featured: true },
      { name: 'Seasonal Preventive Tune-Up', tagline: 'Routine system care', benefits: ['Filter and airflow checks', 'Component inspection checklist'] },
      { name: 'System Installation & Replacement', tagline: 'Equipment sizing and setup', benefits: ['Load requirement assessment', 'Post-install operational check'] },
    ],
  },
  plumbing: {
    enLabel: 'Plumbing & Drain Services',
    ptLabel: 'Hidráulica & Encanamento',
    servicesEn: [
      { name: 'Leak Detection & Pipe Repair', tagline: 'Targeted plumbing diagnostics', benefits: ['Locate source of water loss', 'Clear repair options'], featured: true },
      { name: 'Drain Cleaning & Clearing', tagline: 'Restore proper flow', benefits: ['Inspection of affected lines', 'Preventive care notes'] },
      { name: 'Water Heater & Fixture Service', tagline: 'Repair or replacement', benefits: ['Verify equipment compatibility', 'Code-aligned installation notes'] },
    ],
  },
  electrical: {
    enLabel: 'Electrical Services',
    ptLabel: 'Serviços Elétricos',
    servicesEn: [
      { name: 'Electrical Diagnostics & Troubleshooting', tagline: 'Circuit and panel checks', benefits: ['Safety-focused inspection', 'Clear explanation of findings'], featured: true },
      { name: 'Panel Upgrades & Breakers', tagline: 'Capacity and reliability', benefits: ['Load review before modifications', 'Labeled circuit organization'] },
      { name: 'Lighting, Outlets & EV Setup', tagline: 'Interior and exterior work', benefits: ['Clean installation plan', 'Testing upon completion'] },
    ],
  },
  'pool-service': {
    enLabel: 'Pool Maintenance & Repair',
    ptLabel: 'Manutenção de Piscinas',
    servicesEn: [
      { name: 'Routine Pool Cleaning & Chemistry', tagline: 'Scheduled water care', benefits: ['Water balance testing', 'Skimming and filter check'], featured: true },
      { name: 'Pump, Heater & Filter Repair', tagline: 'Equipment troubleshooting', benefits: ['Inspect circulation system', 'Parts replacement options'] },
    ],
  },
  painting: {
    enLabel: 'Interior & Exterior Painting',
    ptLabel: 'Pintura Residencial e Comercial',
    servicesEn: [
      { name: 'Interior Painting & Surface Prep', tagline: 'Walls, ceilings, and trim', benefits: ['Detailed patching and masking', 'Clean workspace protection'], featured: true },
      { name: 'Exterior Painting & Coating', tagline: 'Weather-ready finishes', benefits: ['Surface washing and prep notes', 'Material selection guidance'] },
    ],
  },
  landscaping: {
    enLabel: 'Landscaping & Grounds Care',
    ptLabel: 'Paisagismo & Jardinagem',
    servicesEn: [
      { name: 'Lawn Care & Property Maintenance', tagline: 'Scheduled grounds upkeep', benefits: ['Mowing, edging, and cleanup', 'Consistent service cadence'], featured: true },
      { name: 'Landscape Design & Hardscaping', tagline: 'Outdoor functional spaces', benefits: ['Site layout planning', 'Material and plant review'] },
    ],
  },
  'tile-flooring': {
    enLabel: 'Tile & Flooring Installation',
    ptLabel: 'Pisos & Revestimentos',
    servicesEn: [
      { name: 'Tile & Hardwood Installation', tagline: 'Precision layout and finish', benefits: ['Subfloor preparation check', 'Material transition detailing'], featured: true },
      { name: 'Floor Repair & Regrouting', tagline: 'Restore existing surfaces', benefits: ['Replace cracked tiles or boards', 'Clean finish matching'] },
    ],
  },
  'general-contractor': {
    enLabel: 'Remodeling & General Contracting',
    ptLabel: 'Reformas & Construção',
    servicesEn: [
      { name: 'Kitchen & Bath Remodeling', tagline: 'Planned interior renovations', benefits: ['Structured project milestones', 'Trade coordination'], featured: true },
      { name: 'Additions & Structural Projects', tagline: 'End-to-end execution', benefits: ['Scope and permit alignment', 'Regular progress updates'] },
    ],
  },
  'pressure-washing': {
    enLabel: 'Exterior Pressure & Soft Washing',
    ptLabel: 'Lavagem de Fachadas e Pisos',
    servicesEn: [
      { name: 'Driveway, Patio & Sidewalk Cleaning', tagline: 'Surface grime removal', benefits: ['Appropriate pressure per surface', 'Uniform finish'], featured: true },
      { name: 'House & Roof Soft Washing', tagline: 'Low-pressure exterior care', benefits: ['Protect siding and trim', 'Targeted stain treatment'] },
    ],
  },
  'pest-control': {
    enLabel: 'Pest Inspection & Control',
    ptLabel: 'Controle de Pragas',
    servicesEn: [
      { name: 'Property Pest Inspection', tagline: 'Identify activity and entry points', benefits: ['Targeted treatment plan', 'Clear follow-up notes'], featured: true },
      { name: 'Preventive Perimeter Service', tagline: 'Ongoing barrier maintenance', benefits: ['Scheduled exterior checks', 'Safety guidance for occupants'] },
    ],
  },
  'appliance-repair': {
    enLabel: 'Appliance Diagnostics & Repair',
    ptLabel: 'Conserto de Eletrodomésticos',
    servicesEn: [
      { name: 'Major Appliance Troubleshooting', tagline: 'Refrigerators, washers, ovens & HVAC appliances', benefits: ['Component-level inspection', 'Clear repair vs. replace guidance'], featured: true },
    ],
  },
  handyman: {
    enLabel: 'Handyman & Home Repairs',
    ptLabel: 'Reparos Residenciais',
    servicesEn: [
      { name: 'Multi-Task Home Repair Visits', tagline: 'Carpentry, fixtures, drywall & hardware', benefits: ['Consolidated punch-list handling', 'Direct scheduling'], featured: true },
    ],
  },
};

function getDescriptor(trade: DetectedTrade): TradeDescriptor {
  const override = TRADE_OVERRIDES[trade] || {};
  return {
    ...DEFAULT_TRADE_DESCRIPTOR,
    ...override,
  };
}

export function buildCuratedValueProps(
  trade: DetectedTrade,
  targetLang: string,
  scrapedProps?: { title: string; desc?: string; icon?: string }[]
): { title: string; desc: string; icon?: string }[] {
  if (scrapedProps && scrapedProps.length >= 3) {
    return scrapedProps.slice(0, 5).map((p) => ({
      title: p.title,
      desc: p.desc || '',
      icon: p.icon || 'ShieldCheck',
    }));
  }
  const desc = getDescriptor(trade);
  return targetLang === 'pt' ? desc.valuePropsPt : desc.valuePropsEn;
}

/**
 * Generates strictly honest visual-concept landing page copy without fabricated warranties,
 * certifications, discounts, fake customer counts, or unmeasured speed/conversion claims.
 */
export function buildDeterministicNicheCopy(params: {
  businessName: string;
  trade: DetectedTrade;
  city: string;
  neighborhood: string;
  rating: number;
  reviewCount: number;
  nichePhotos: NichePhotoPack;
  targetLang: string;
}): DeterministicNicheCopyResult {
  const { businessName, trade, city, neighborhood, rating, reviewCount, targetLang } = params;
  const isPT = targetLang === 'pt';
  const descriptor = getDescriptor(trade);
  const tradeLabel = isPT ? descriptor.ptLabel : descriptor.enLabel;
  const locationLabel = neighborhood && neighborhood !== city ? `${neighborhood}, ${city}` : city || 'Local Area';
  const hasRealRating = typeof rating === 'number' && rating > 0;
  const hasRealReviews = typeof reviewCount === 'number' && reviewCount > 0;

  const ratingSummaryEn = hasRealRating
    ? `Public Google listing shows ${rating.toFixed(1)}★${hasRealReviews ? ` (${reviewCount} reviews)` : ''}.`
    : `Serving ${locationLabel} with direct estimate and scheduling contact.`;

  const ratingSummaryPt = hasRealRating
    ? `Perfil público no Google indica ${rating.toFixed(1)}★${hasRealReviews ? ` (${reviewCount} avaliações)` : ''}.`
    : `Atendimento em ${locationLabel} com canal direto para orçamento e agenda.`;

  const services = isPT ? descriptor.servicesPt : descriptor.servicesEn;
  const faq = isPT ? descriptor.faqPt : descriptor.faqEn;

  const uiLabels: Record<string, string> = {
    headerBadge: isPT ? `Conceito Visual • ${tradeLabel}` : `Visual Concept • ${tradeLabel}`,
    scheduleVip: isPT ? 'Solicitar Contato' : 'Request Service / Quote',
    reviewsLabel: isPT ? 'avaliações no Google Maps' : 'Google Maps reviews',
    servicesTitle: isPT ? 'Serviços Apresentados (Editável)' : 'Featured Services (Editable)',
    servicesSub: tradeLabel,
    checkPricing: isPT ? 'Solicitar Orçamento' : 'Request Quote',
    whyChooseTitle: isPT ? `Atendimento ${businessName}` : `Working with ${businessName}`,
    whyChooseSub: isPT
      ? 'Estrutura focada em clareza de escopo e contato direto (conteúdo editável pela empresa).'
      : 'Clean structure focused on scope clarity and direct contact (editable copy before launch).',
    testimonialsTitle: isPT ? 'Avaliações da Ficha Pública' : 'Public Listing Reviews',
    faqTitle: isPT ? 'Perguntas Frequentes (Modelo Editável)' : 'Frequently Asked Questions (Editable)',
    faqSub: isPT ? 'Ajuste as respostas conforme a operação real da empresa.' : 'Customize answers to match actual business policies.',
    guaranteeBadge: isPT ? 'Conceito Visual Editável' : 'Editable Visual Concept',
    directContactTitle: isPT ? 'Contato Direto' : 'Direct Contact',
    footerRights: isPT
      ? `© {year} {name}. Prévia de conceito visual — revisar dados antes da publicação.`
      : `© {year} {name}. Visual website concept — verify business details prior to publishing.`,
  };

  return {
    uiLabels,
    model1: {
      headline: isPT ? `${businessName} — ${tradeLabel}` : `${businessName} — ${tradeLabel}`,
      subheadline: isPT
        ? `Prévia editorial para ${locationLabel}. ${ratingSummaryPt}`
        : `Editorial web concept tailored for ${locationLabel}. ${ratingSummaryEn}`,
      ctaPrimary: isPT ? 'Solicitar Orçamento' : 'Request Estimate',
      ctaSecondary: isPT ? 'Ver Serviços' : 'View Services',
      trustBadge: isPT ? `${locationLabel} • Conceito Visual` : `${locationLabel} • Visual Concept`,
      painPoints: [
        {
          title: isPT ? 'Informação clara desde o primeiro acesso' : 'Clear information from the first click',
          desc: isPT
            ? 'Visitantes encontram telefone, área atendida e serviços sem precisar navegar em múltiplas abas.'
            : 'Visitors can see phone contact, service area, and core offerings without hunting through cluttered menus.',
          solution: isPT ? 'Layout direto orientado a contato.' : 'Direct contact-focused layout.',
        },
      ],
      services,
      faq,
      guarantee: {
        title: isPT ? `Fale com ${businessName}` : `Connect with ${businessName}`,
        description: isPT
          ? `Estrutura editável preparada para apresentar os serviços reais de ${businessName} em ${locationLabel}.`
          : `Editable section ready for ${businessName}'s verified policies, service hours, and contact options in ${locationLabel}.`,
      },
    },
    model2: {
      headline: isPT ? `${tradeLabel} em ${city || locationLabel}` : `${tradeLabel} in ${city || locationLabel}`,
      subheadline: isPT
        ? `${businessName}: canal objetivo para dúvidas, disponibilidade e orçamento. ${ratingSummaryPt}`
        : `${businessName}: clear path for service inquiries, availability, and estimates. ${ratingSummaryEn}`,
      ctaPrimary: isPT ? 'Entrar em Contato' : 'Contact Team',
      ctaSecondary: isPT ? 'Conhecer Serviços' : 'See Services',
      trustBadge: isPT ? `Estrutura Modular • ${city || 'Local'}` : `Modular Layout • ${city || 'Local'}`,
      painPoints: [
        {
          title: isPT ? 'Acesso rápido no celular' : 'Clear mobile reading flow',
          desc: isPT
            ? 'Blocos organizados para leitura rápida e botão direto de ligação ou mensagem.'
            : 'Scannable service blocks with direct call or inquiry triggers.',
          solution: isPT ? 'Organização em blocos objetivos.' : 'Structured card layout.',
        },
      ],
      services,
      faq,
      guarantee: {
        title: isPT ? 'Solicitar Informações' : 'Request Service Details',
        description: isPT
          ? 'Texto ilustrativo editável conforme termos, prazos e garantias reais da empresa.'
          : 'Editable placeholder section — update with the company’s actual service terms and hours.',
      },
    },
    model3: {
      headline: isPT ? `${businessName}` : `${businessName}`,
      subheadline: isPT
        ? `Apresentação minimalista para ${tradeLabel} em ${locationLabel}. ${ratingSummaryPt}`
        : `Minimalist presentation for ${tradeLabel} in ${locationLabel}. ${ratingSummaryEn}`,
      ctaPrimary: isPT ? 'Falar com a Equipe' : 'Contact Us',
      ctaSecondary: isPT ? 'Lista de Serviços' : 'Service Scope',
      trustBadge: isPT ? `${locationLabel}` : `${locationLabel}`,
      painPoints: [
        {
          title: isPT ? 'Navegação limpa sem distrações' : 'Clean, distraction-free navigation',
          desc: isPT
            ? 'Destaque exclusivo para serviços, avaliações públicas reais e contato.'
            : 'Focused solely on services, real public listing reviews, and contact details.',
          solution: isPT ? 'Design minimalista editável.' : 'Editable minimalist layout.',
        },
      ],
      services,
      faq,
      guarantee: {
        title: isPT ? 'Atendimento Local' : 'Local Service Overview',
        description: isPT
          ? `Conceito visual gerado para revisão com a equipe da ${businessName}.`
          : `Visual concept prepared for review with the ${businessName} team.`,
      },
    },
  };
}
