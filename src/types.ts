export interface Lead {
  id: string;
  title: string;
  category: string;
  address: string;
  city: string;
  neighborhood?: string;
  state?: string;
  country?: string;
  phone: string;
  phoneType?: 'mobile' | 'landline' | 'toll_free' | 'us_standard' | 'unknown';
  isMobile?: boolean;
  hasWhatsApp?: boolean;
  whatsappUrl?: string;
  phoneFormatted?: string;
  phoneExplanation?: string;
  website: string | null;
  hasWebsite: boolean;
  rating: number;
  reviewCount: number;
  googleMapsUrl: string;
  placeId: string;
  status: 'open_now' | 'closed' | 'unknown';
  priceLevel?: string;
  photos?: string[];
  searchDate: string;
  auditStatus: 'pending' | 'scanning' | 'completed' | 'no_website' | 'error';
  auditResult?: PageSpeedAudit;
  generatedLandingPages?: GeneratedLandingPagesData;
  proposalStatus: 'not_contacted' | 'analyzed' | 'pitch_ready' | 'contacted' | 'closed';
  reviews?: any[];
  notes?: string;
}

export interface PageSpeedAudit {
  url: string;
  analyzedAt: string;
  strategy: 'mobile' | 'desktop';
  scores: {
    performance: number; // 0-100
    seo: number; // 0-100
    accessibility: number; // 0-100
    bestPractices: number; // 0-100
  };
  coreWebVitals: {
    fcp: { value: string; numericValue: number; score: number; status: 'good' | 'needs-improvement' | 'poor' };
    lcp: { value: string; numericValue: number; score: number; status: 'good' | 'needs-improvement' | 'poor' };
    cls: { value: string; numericValue: number; score: number; status: 'good' | 'needs-improvement' | 'poor' };
    tbt: { value: string; numericValue: number; score: number; status: 'good' | 'needs-improvement' | 'poor' };
    speedIndex: { value: string; numericValue: number; score: number; status: 'good' | 'needs-improvement' | 'poor' };
    ttfb: { value: string; numericValue: number; score: number; status: 'good' | 'needs-improvement' | 'poor' };
  };
  diagnostics: Array<{
    id: string;
    title: string;
    description: string;
    impact: 'critical' | 'high' | 'medium' | 'low';
    category: 'performance' | 'seo' | 'mobile' | 'security';
    recommendation: string;
    savings?: string;
  }>;
  mobileFriendliness: {
    isMobileFriendly: boolean;
    viewportConfigured: boolean;
    tapTargetsLegible: boolean;
    issues: string[];
  };
  estimatedConversionLossPercent: number;
  estimatedMonthlyRevenueLost: number;
  speedComparison: {
    currentLoadTime: string;
    potentialLoadTime: string;
    speedBoostMultiplier: string;
  };
}

export interface LandingPageModel {
  id: 'model1' | 'model2' | 'model3';
  name: string;
  styleTagline: string;
  themeType: 'dark-luxury' | 'vibrant-growth' | 'minimalist-clean';
  language?: string;
  detectedLanguageName?: string;
  logoUrl?: string;
  extractedImages?: string[];
  uiLabels?: Record<string, string>;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    bg: string;
    surface: string;
    text: string;
    textMuted: string;
  };
  hero: {
    badge: string;
    headline: string;
    subheadline: string;
    ctaPrimaryText: string;
    ctaSecondaryText: string;
    trustText: string;
    heroImage: string;
    logoUrl?: string;
    stats: Array<{ label: string; value: string; sub: string }>;
  };
  directPhone?: string;
  partnerLogoUrl?: string;
  navCategories?: string[];
  valueProps?: Array<{
    title: string;
    desc?: string;
    icon?: string;
  }>;
  painPoints: Array<{
    title: string;
    desc: string;
    solution: string;
    icon: string;
  }>;
  features: Array<{
    title: string;
    desc: string;
    highlight: string;
    icon: string;
    image?: string;
  }>;
  services: Array<{
    name: string;
    tagline: string;
    price?: string;
    benefits: string[];
    featured?: boolean;
    icon: string;
    image?: string;
  }>;
  interactiveTool: {
    type: 'roi_calculator' | 'quote_configurator' | 'quiz_diagnostic' | 'instant_scheduler';
    title: string;
    desc: string;
    cta: string;
  };
  testimonials: Array<{
    name: string;
    role: string;
    rating: number;
    text: string;
    avatar: string;
    resultsBadge: string;
    verified: boolean;
    date?: string;
    source?: 'Google Maps' | 'Website' | 'Verified Client';
    isLocalGuide?: boolean;
  }>;
  faq: Array<{
    question: string;
    answer: string;
  }>;
  guarantee: {
    title: string;
    description: string;
    badge: string;
  };
  seoTags: {
    title: string;
    metaDescription: string;
    keywords: string[];
    schemaType: string;
  };
}

export interface ModelAuditBenchmark {
  modelId: 'model1' | 'model2' | 'model3';
  modelName: string;
  loadTime: string; // e.g. "0.7s"
  performanceScore: number; // e.g. 99
  seoScore: number; // e.g. 100
  accessibilityScore: number; // e.g. 98
  bestPracticesScore: number; // e.g. 100
  fcp: string; // "0.5s"
  lcp: string; // "0.7s"
  cls: string; // "0.00"
  tbt: string; // "0ms"
  speedBoostVsOriginal: string; // "7.7x mais rápido"
  seoFeatures: string[]; // ["JSON-LD Schema LocalBusiness", "OpenGraph Meta Tags", "Semantic HTML5", "Responsive WebP/AVIF Ready"]
}

export interface GeneratedLandingPagesData {
  generatedAt: string;
  businessName: string;
  niche: string;
  city: string;
  phone: string;
  website: string | null;
  detectedLanguage?: string;
  detectedLanguageName?: string;
  extractedImagesCount?: number;
  extractedImages?: string[];
  logoUrl?: string;
  targetAudience: string;
  uniqueValueProposition: string;
  models: {
    model1: LandingPageModel;
    model2: LandingPageModel;
    model3: LandingPageModel;
  };
  benchmarks?: {
    model1: ModelAuditBenchmark;
    model2: ModelAuditBenchmark;
    model3: ModelAuditBenchmark;
  };
}

export interface PitchProposal {
  leadId: string;
  businessName: string;
  contactPerson?: string;
  language?: string;
  whatsappPitch: string;
  smsPitch?: string;
  phoneCallScript?: string;
  emailPitch: {
    subject: string;
    body: string;
  };
  auditSummaryBullets: string[];
  actionHook: string;
  detailedAuditReport?: string;
  performanceProofComparison?: {
    originalUrl?: string;
    originalLoadTime: string;
    originalPerformance: number;
    originalSeo: number;
    newPrototypesAverageLoad: string;
    newPrototypesAveragePerf: number;
    newPrototypesAverageSeo: number;
    speedMultiplier: string;
  };
}

export interface SearchFilters {
  country: string; // 'USA' | 'Brasil' | 'Canada' | 'UK' | 'Portugal' | 'Australia' | string
  category: string;
  city: string;
  state: string;
  neighborhood: string;
  query: string;
  onlyWithWebsite: boolean;
  onlyWithoutWebsite: boolean;
  minRating: number;
  minReviews: number;
  radiusKm: number;
  phoneTypeFilter?: 'all' | 'mobile_only' | 'landline_only';
  language?: 'en' | 'pt' | 'es';
}

export type AppTab = 'miner' | 'pagespeed' | 'landing_pages' | 'proposals';

