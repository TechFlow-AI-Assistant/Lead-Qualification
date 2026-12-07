export type CurrencyCode = 'USD' | 'BRL';

export type OutreachLanguage = 'en' | 'pt' | 'es';

export type PipelineStage =
  | 'encontrado'
  | 'qualificado'
  | 'contato_realizado'
  | 'respondeu'
  | 'demonstracao_solicitada'
  | 'proposta_enviada'
  | 'ganhou'
  | 'perdeu'
  | 'nao_contatar';

// Legacy statuses kept compatible on migration/read
export type LegacyProposalStatus = 'not_contacted' | 'analyzed' | 'pitch_ready' | 'contacted' | 'closed';
export type AnyLeadStatus = PipelineStage | LegacyProposalStatus;

export type FieldProvenance =
  | 'source_places_api'
  | 'website_confirmed'
  | 'ai_inference'
  | 'unverified';

export type DedupeStatus = 'new' | 'reencountered' | 'duplicate' | 'inconclusive_branch';

export type AuditStatus =
  | 'pending'
  | 'scanning'
  | 'completed'
  | 'no_website'
  | 'timeout'
  | 'blocked_403'
  | 'rate_limited_429'
  | 'server_5xx'
  | 'error';

export type RoundExecutionStatus = 'completed' | 'partial' | 'empty' | 'error' | 'legacy';

export interface RoundParticipation {
  batchId: string;
  statusInRound: 'new' | 'reencountered' | 'inconclusive_branch' | 'blocked_dnc' | 'legacy';
  seenAt: string;
}

export interface SearchBatchMetadata {
  batchId: string;
  executedAt: string; // empty string if legacy round with unknown original execution time
  isLegacyRound?: boolean;
  sourceProvider: string;
  filters: SearchFilters;
  requestedCount: number | null;
  returnedCount: number;
  rawFetchedCount: number;
  executionStatus: RoundExecutionStatus;
  executionMessage?: string | null;
  leadIds?: string[];
  newLeadIds?: string[];
  reencounteredLeadIds?: string[];
  inconclusiveLeadIds?: string[];
  blockedLeadIds?: string[];
  dedupeStats: {
    newCount: number;
    reencounteredCount?: number;
    duplicateCount: number;
    inconclusiveCount: number;
    doNotContactCount: number;
  };
}

export type SearchRound = SearchBatchMetadata;

export interface LeadQualification {
  techflowFit: 'indefinido' | 'adequado' | 'parcial' | 'nao_adequado';
  websiteVerifiedStatus: 'not_informed' | 'pending_check' | 'verified_working' | 'verified_unreachable' | 'social_only';
  verifiedWebsiteUrl?: string;
  websiteCheckedAt?: string;
  observedProblem: string;
  evidence: string;
  evidenceDate: string;
  recommendedService: 'indefinido' | 'landing_page' | 'website_completo' | 'chatbot_techflow' | 'pacote_recorrente';
  commercialContactAvailable: string;
  decisionMakerAccess:
    | 'desconhecido'
    | 'nao_identificado'
    | 'gatekeeper'
    | 'decisor_identificado'
    | 'contato_direto_decisor';
  decisionMakerName?: string;
  commercialPriority: 'alta' | 'media' | 'baixa' | 'descartado';
  priorityJustification: string;
  manualOverride?: boolean;
  manualFitScore?: number | null;
  problemConfirmedManually?: boolean;
  manualReviewNote?: string;
  manualReviewedAt?: string;
  updatedAt?: string;
}

export interface QualificationCriterion {
  id: string;
  label: string;
  weight: number;
  enabled: boolean;
}

export interface LeadHistoryEntry {
  id: string;
  date: string;
  type:
    | 'status'
    | 'qualification'
    | 'audit'
    | 'demo'
    | 'outreach_opened'
    | 'outreach_copied'
    | 'outreach_confirmed'
    | 'reply'
    | 'financial'
    | 'note';
  channel?: 'whatsapp' | 'sms' | 'twilio_sms' | 'hushed' | 'email' | 'call';
  summary: string;
  confirmedSent?: boolean;
}

export interface LeadFinancials {
  currency: CurrencyCode;
  setupFee: number; // Implantação
  monthlyFee: number; // Mensalidade recorrente
  addonsFee: number; // Adicionais
  proposedValue: number; // Receita prevista / valor proposto
  receivedValue: number; // Receita efetivamente recebida
  updatedAt?: string;
}

export interface CostRecord {
  id: string;
  date: string;
  category: 'api_maps' | 'api_pagespeed' | 'api_gemini' | 'telefonia_twilio' | 'ferramentas' | 'outro';
  description: string;
  amount: number;
  currency: CurrencyCode;
  batchId?: string;
  segment?: string;
  region?: string;
  origin?: string;
}

export interface DoNotContactEntry {
  key: string;
  placeId?: string;
  title: string;
  address: string;
  markedAt: string;
  reason?: string;
}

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
  email?: string | null;
  emailSource?: string | null;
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
  lastSeenAt?: string;
  sourceProvider?: string;
  sourceBatchId?: string;
  lastBatchId?: string;
  roundIds?: string[];
  roundParticipations?: RoundParticipation[];
  dedupeStatus?: DedupeStatus;
  dedupeNote?: string;
  fieldProvenance?: {
    listing?: FieldProvenance;
    website?: FieldProvenance;
    specialization?: FieldProvenance;
    decisionMaker?: FieldProvenance;
    telecom?: FieldProvenance;
  };
  auditStatus: AuditStatus;
  auditError?: string | null;
  auditErrorCode?: string | null;
  auditResult?: PageSpeedAudit;
  auditHistory?: PageSpeedAudit[];
  generatedLandingPages?: GeneratedLandingPagesData;
  publishedDemoUrl?: string;
  demoMeasurements?: Partial<Record<'model1' | 'model2' | 'model3', PageSpeedAudit>>;
  proposalStatus: AnyLeadStatus;
  qualification?: LeadQualification;
  nextAction?: string;
  nextActionDate?: string;
  objections?: string;
  lossReason?: string;
  history?: LeadHistoryEntry[];
  financials?: LeadFinancials;
  reviews?: any[];
  notes?: string;
}

export interface PageSpeedFieldMetric {
  percentile?: number | null;
  category?: string | null;
}

export interface PageSpeedAudit {
  url: string;
  requestedUrl?: string;
  normalizedUrl?: string;
  finalUrl?: string;
  analyzedAt: string;
  strategy: 'mobile' | 'desktop';
  measurementSource: string; // e.g. 'Google PageSpeed Insights API v5'
  lighthouseVersion?: string;
  reusedFromCache?: boolean;
  scores: {
    performance: number | null; // 0-100 or null when omitted
    seo: number | null; // 0-100 or null when omitted
    accessibility: number | null; // 0-100 or null when omitted
    bestPractices: number | null; // 0-100 or null when omitted
  };
  coreWebVitals: {
    fcp: { value: string; numericValue?: number; score?: number; status: 'good' | 'needs-improvement' | 'poor' };
    lcp: { value: string; numericValue?: number; score?: number; status: 'good' | 'needs-improvement' | 'poor' };
    cls: { value: string; numericValue?: number; score?: number; status: 'good' | 'needs-improvement' | 'poor' };
    tbt: { value: string; numericValue?: number; score?: number; status: 'good' | 'needs-improvement' | 'poor' };
    speedIndex: { value: string; numericValue?: number; score?: number; status: 'good' | 'needs-improvement' | 'poor' };
    ttfb: { value: string; numericValue?: number; score?: number; status: 'good' | 'needs-improvement' | 'poor' };
  };
  fieldData?: {
    available: boolean;
    originFallback?: boolean;
    overallCategory?: string | null;
    reasonIfUnavailable?: string;
    metrics?: {
      lcp?: PageSpeedFieldMetric;
      inp?: PageSpeedFieldMetric;
      cls?: PageSpeedFieldMetric;
      fcp?: PageSpeedFieldMetric;
      ttfb?: PageSpeedFieldMetric;
    };
  };
  diagnostics: Array<{
    id: string;
    title: string;
    description: string;
    impact: 'critical' | 'high' | 'medium' | 'low';
    category: 'performance' | 'seo' | 'mobile' | 'security';
    evidence: string;
    practicalConsequence: string;
    recommendation: string;
    savings?: string;
  }>;
  mobileFriendliness?: {
    isMobileFriendly: boolean;
    viewportConfigured: boolean;
    tapTargetsLegible: boolean;
    issues: string[];
  };
  estimatedConversionLossPercent?: number;
  estimatedMonthlyRevenueLost?: number;
  speedComparison?: {
    currentLoadTime: string;
    potentialLoadTime?: string;
    speedBoostMultiplier?: string;
  };
}

export interface LandingPageModel {
  id: 'model1' | 'model2' | 'model3';
  name: string;
  styleTagline: string;
  themeType?: 'dark-luxury' | 'vibrant-growth' | 'minimalist-clean';
  language?: string;
  detectedLanguageName?: string;
  logoUrl?: string;
  extractedImages?: string[];
  uiLabels?: Record<string, string>;
  colors: {
    primary: string;
    secondary?: string;
    accent?: string;
    bg: string;
    surface: string;
    text: string;
    textMuted: string;
  };
  hero: {
    badge?: string;
    headline: string;
    subheadline: string;
    ctaPrimaryText?: string;
    ctaSecondaryText?: string;
    trustText?: string;
    heroImage: string;
    logoUrl?: string;
    stats?: Array<{ label: string; value: string; sub: string }>;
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
    icon?: string;
  }>;
  features?: Array<{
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
    icon?: string;
    image?: string;
  }>;
  interactiveTool?: {
    type: 'roi_calculator' | 'quote_configurator' | 'quiz_diagnostic' | 'instant_scheduler';
    title: string;
    desc: string;
    cta: string;
  };
  testimonials?: Array<{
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
  guarantee?: {
    title: string;
    description: string;
    badge?: string;
  };
  seoTags?: {
    title: string;
    metaDescription: string;
    keywords: string[];
    schemaType: string;
  };
}

export interface ModelAuditBenchmark {
  modelId: 'model1' | 'model2' | 'model3';
  modelName?: string;
  measured: boolean;
  testedUrl?: string;
  measuredAt?: string;
  device?: 'mobile' | 'desktop';
  measurementSource?: string;
  loadTime: string; // e.g. 'Ainda não medido' until measured
  performanceScore?: number | null;
  seoScore?: number | null;
  accessibilityScore?: number | null;
  bestPracticesScore?: number | null;
  fcp?: string;
  lcp?: string;
  cls?: string;
  tbt?: string;
  speedBoostVsOriginal?: string;
  seoFeatures?: string[];
}

export interface GenerationCostDisclosure {
  producedDescription: string;
  requestedModelKeys: Array<'model1' | 'model2' | 'model3'>;
  websiteFetchCalls: number;
  aiCallsCount: number;
  costEstimateLabel: string;
  generatedWithAI: boolean;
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
  targetAudience?: string;
  uniqueValueProposition?: string;
  lifecycleStage?: 'conceito_visual' | 'pagina_gerada' | 'pagina_publicada' | 'pagina_medida';
  costDisclosure?: GenerationCostDisclosure;
  models: {
    model1?: LandingPageModel;
    model2?: LandingPageModel;
    model3?: LandingPageModel;
  };
  benchmarks?: {
    model1?: ModelAuditBenchmark;
    model2?: ModelAuditBenchmark;
    model3?: ModelAuditBenchmark;
  };
}

export interface PitchProposal {
  leadId?: string;
  businessName?: string;
  contactPerson?: string;
  language?: OutreachLanguage;
  isDraft: boolean;
  evidenceLevel: 'no_audit_intro' | 'with_audit_evidence' | 'with_demo_link';
  whatsappPitch: string;
  smsPitch: string;
  phoneCallScript: string;
  emailPitch: {
    subject: string;
    body: string;
  };
  auditSummaryBullets: string[];
  actionHook: string;
  detailedAuditReport: string;
}

export interface SearchFilters {
  country: string; // 'USA'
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
  language?: 'en';
}

export type AppTab = 'miner' | 'pagespeed' | 'opportunities' | 'landing_pages' | 'proposals';
