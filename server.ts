import express, { Request, Response, NextFunction } from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import * as cheerio from "cheerio";
import twilio from "twilio";
import { requireFirebaseAuth, AuthenticatedRequest } from "./serverAuth";
import { Lead, PageSpeedAudit, GeneratedLandingPagesData, PitchProposal, SearchFilters, ModelAuditBenchmark, OutreachLanguage } from "./src/types";
import { analyzePhoneNumber, generateOutreachDrafts } from "./src/utils/phoneValidator";
import {
  detectDetailedTradeSpecialization,
  getCuratedNichePhotos,
  getCuratedValueProps,
  getDeterministicNicheCopy,
  DetectedTrade
} from "./src/utils/nicheIntelligence";

function resolveServerPort(): number {
  for (let i = 0; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === "--port" && process.argv[i + 1]) {
      const parsed = Number(process.argv[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    } else if (arg.startsWith("--port=")) {
      const parsed = Number(arg.slice("--port=".length));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  if (process.env.NODE_ENV !== "production") {
    return 3000;
  }
  return Number(process.env.PORT) || 3000;
}

const app = express();
const PORT = resolveServerPort();

app.use(express.json({ limit: "10mb" }));

// Server-side Twilio client lazy initialization
let twilioClient: any = null;

function getTwilioClient(): any {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!accountSid || !authToken) {
    return null;
  }
  if (!twilioClient) {
    twilioClient = twilio(accountSid, authToken);
  }
  return twilioClient;
}

// Server-side Gemini AI client initialization with rate-limit circuit breaker
let geminiRateLimitCooldownUntil = 0;

function isGeminiRateLimited(): boolean {
  return Date.now() < geminiRateLimitCooldownUntil;
}

function triggerGeminiRateLimitBackoff(seconds: number = 120) {
  geminiRateLimitCooldownUntil = Date.now() + seconds * 1000;
  console.log(`[Gemini API] Quota/Rate limit reached. Fast deterministic engine active for next ${seconds}s.`);
}

function getGeminiClient(): GoogleGenAI | null {
  if (isGeminiRateLimited()) {
    return null;
  }
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isSafePublicHttpUrl(rawUrl: string): { valid: boolean; normalizedUrl: string; reason?: string } {
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl.trim())
      ? rawUrl.trim()
      : `https://${rawUrl.trim()}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { valid: false, normalizedUrl: "", reason: "Somente URLs http:// ou https:// são permitidas." };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return { valid: false, normalizedUrl: "", reason: "Endereços internos/privados não são permitidos." };
    }
    if (!host.includes(".")) {
      return { valid: false, normalizedUrl: "", reason: "Domínio público inválido." };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, normalizedUrl: "", reason: "Formato de URL inválido." };
  }
}

function mapAuditStatus(score: number | null | undefined): 'good' | 'needs-improvement' | 'poor' {
  if (typeof score !== 'number') return 'poor';
  if (score >= 0.9) return 'good';
  if (score >= 0.5) return 'needs-improvement';
  return 'poor';
}

function explainAuditConsequence(id: string): string {
  switch (id) {
    case 'render-blocking-resources':
      return 'Scripts ou folhas de estilo bloqueiam a primeira pintura da página, atrasando a visualização inicial no celular.';
    case 'unused-javascript':
      return 'Código JavaScript não utilizado aumenta o tempo de download e processamento na CPU de aparelhos móveis.';
    case 'unused-css-rules':
      return 'Regras CSS sem uso elevam o volume transferido antes que o layout fique pronto.';
    case 'uses-optimized-images':
    case 'modern-image-formats':
      return 'Imagens pesadas ou em formatos antigos ampliam o carregamento do elemento principal (LCP) em redes móveis.';
    case 'offscreen-images':
      return 'Imagens fora da tela inicial estão sendo carregadas imediatamente, competindo por banda com o conteúdo visível.';
    case 'server-response-time':
      return 'O servidor demorou para responder ao primeiro byte (TTFB), atrasando todo o restante da página.';
    case 'uses-text-compression':
      return 'Recursos de texto estão trafegando sem compressão (Gzip/Brotli), aumentando o tamanho da transferência.';
    case 'uses-long-cache-ttl':
      return 'Política de cache curta obriga visitantes recorrentes a baixarem arquivos estáticos repetidamente.';
    case 'bootup-time':
    case 'mainthread-work-breakdown':
      return 'Execução prolongada na thread principal pode atrasar a resposta a toques e cliques do usuário.';
    case 'dom-size':
      return 'Árvore HTML muito extensa exige mais memória e tempo de renderização no navegador móvel.';
    case 'redirects':
      return 'Múltiplos redirecionamentos adicionam viagens extras de rede antes do carregamento da página.';
    case 'meta-description':
      return 'Ausência de meta description pode prejudicar a exibição resumida da página em mecanismos de busca.';
    case 'document-title':
      return 'Título ausente ou inadequado dificulta indexação e clareza na aba do navegador e nos buscadores.';
    case 'viewport':
      return 'Ausência de tag viewport adequada compromete a adaptação visual em telas móveis.';
    default:
      return 'Item apontado pela auditoria técnica Lighthouse como oportunidade de melhoria mensurável.';
  }
}

class PageSpeedError extends Error {
  statusCode: number;
  errorCode: 'timeout' | 'blocked_403' | 'rate_limited_429' | 'server_5xx' | 'invalid_url' | 'error';

  constructor(
    message: string,
    statusCode: number,
    errorCode: 'timeout' | 'blocked_403' | 'rate_limited_429' | 'server_5xx' | 'invalid_url' | 'error'
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

function parseRetryAfterMs(headerVal: string | null, fallbackMs: number): number {
  if (!headerVal) return fallbackMs;
  const trimmed = headerVal.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.min(15000, Math.max(500, Math.round(seconds * 1000)));
  }
  const dateMs = Date.parse(trimmed);
  if (Number.isFinite(dateMs)) {
    const delta = dateMs - Date.now();
    if (delta > 0) return Math.min(15000, Math.max(500, delta));
  }
  return fallbackMs;
}

async function runPageSpeedAudit(
  targetUrl: string,
  _country: string,
  _language: string,
  strategy: 'mobile' | 'desktop' = 'mobile'
): Promise<PageSpeedAudit> {
  const urlCheck = isSafePublicHttpUrl(targetUrl);
  if (!urlCheck.valid) {
    throw new PageSpeedError(urlCheck.reason || "URL inválida para auditoria PageSpeed.", 400, 'invalid_url');
  }
  const normalizedUrl = urlCheck.normalizedUrl;
  const safeStrategy: 'mobile' | 'desktop' = strategy === 'desktop' ? 'desktop' : 'mobile';

  const apiKey = process.env.GOOGLE_PAGESPEED_API_KEY || process.env.PAGESPEED_API_KEY || "";
  const urlParams = new URLSearchParams({
    url: normalizedUrl,
    strategy: safeStrategy,
  });
  ['performance', 'seo', 'accessibility', 'best-practices'].forEach((cat) => {
    urlParams.append('category', cat);
  });
  if (apiKey) {
    urlParams.set('key', apiKey);
  }

  let res: globalThis.Response | null = null;
  let lastErrText = '';
  let lastStatus = 0;
  const maxAttempts = 3; // initial try + up to 2 bounded retries on 429/5xx

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${urlParams.toString()}`, {
        signal: AbortSignal.timeout(45000),
      });
      lastStatus = res.status;
      if (res.ok) break;
      lastErrText = await res.text().catch(() => '');

      const isTransient = res.status === 429 || res.status >= 500;
      if (!isTransient || attempt === maxAttempts - 1) {
        if (res.status === 429) {
          throw new PageSpeedError(
            `Quota/limite da Google PageSpeed Insights API excedido (HTTP 429). Aguarde antes de reprocessar.`,
            429,
            'rate_limited_429'
          );
        }
        if (res.status === 403) {
          throw new PageSpeedError(
            `Acesso bloqueado (HTTP 403) ao auditar ${normalizedUrl}${lastErrText ? `: ${lastErrText.slice(0, 300)}` : ''}`,
            403,
            'blocked_403'
          );
        }
        if (res.status >= 500) {
          throw new PageSpeedError(
            `Erro do servidor Google PageSpeed (HTTP ${res.status})${lastErrText ? `: ${lastErrText.slice(0, 300)}` : ''}`,
            res.status,
            'server_5xx'
          );
        }
        throw new PageSpeedError(
          `Google PageSpeed Insights API retornou HTTP ${res.status}${lastErrText ? `: ${lastErrText.slice(0, 400)}` : ''}`,
          res.status,
          'error'
        );
      }

      const fallbackDelay = Math.min(8000, 1500 * Math.pow(2, attempt));
      const waitMs = parseRetryAfterMs(res.headers.get('retry-after'), fallbackDelay);
      await new Promise((r) => setTimeout(r, waitMs));
    } catch (fetchErr: any) {
      if (fetchErr instanceof PageSpeedError) throw fetchErr;
      const isTimeout =
        fetchErr?.name === 'TimeoutError' ||
        fetchErr?.name === 'AbortError' ||
        String(fetchErr?.message || '').toLowerCase().includes('timeout');
      if (attempt === maxAttempts - 1) {
        if (isTimeout) {
          throw new PageSpeedError(
            `Timeout após 45s aguardando resposta do Google PageSpeed Insights para ${normalizedUrl}.`,
            504,
            'timeout'
          );
        }
        throw new PageSpeedError(
          fetchErr?.message || `Falha de rede ao consultar Google PageSpeed Insights.`,
          502,
          'error'
        );
      }
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }

  if (!res || !res.ok) {
    throw new PageSpeedError(
      `Falha na Google PageSpeed Insights API (HTTP ${lastStatus || 'desconhecido'})${lastErrText ? `: ${lastErrText.slice(0, 400)}` : ''}`,
      lastStatus >= 400 ? lastStatus : 502,
      lastStatus === 429 ? 'rate_limited_429' : lastStatus === 403 ? 'blocked_403' : lastStatus >= 500 ? 'server_5xx' : 'error'
    );
  }

  const data = await res.json();
  const lighthouse = data?.lighthouseResult;
  if (!lighthouse || !lighthouse.categories) {
    throw new PageSpeedError(
      "A resposta da Google PageSpeed API não retornou resultados válidos do Lighthouse.",
      502,
      'error'
    );
  }

  const perfRaw = lighthouse.categories?.performance?.score;
  const seoRaw = lighthouse.categories?.seo?.score;
  const a11yRaw = lighthouse.categories?.accessibility?.score;
  const bpRaw = lighthouse.categories?.['best-practices']?.score;

  // Never convert omitted scores to 0; keep null when absent
  const performanceScore = typeof perfRaw === 'number' ? Math.round(perfRaw * 100) : null;
  const seoScore = typeof seoRaw === 'number' ? Math.round(seoRaw * 100) : null;
  const accessibilityScore = typeof a11yRaw === 'number' ? Math.round(a11yRaw * 100) : null;
  const bestPracticesScore = typeof bpRaw === 'number' ? Math.round(bpRaw * 100) : null;

  const audits = lighthouse.audits || {};
  const lcpAudit = audits['largest-contentful-paint'];
  const fcpAudit = audits['first-contentful-paint'];
  const clsAudit = audits['cumulative-layout-shift'];
  const tbtAudit = audits['total-blocking-time'];
  const speedIdxAudit = audits['speed-index'];
  const ttfbAudit = audits['server-response-time'];

  const lcpValue = lcpAudit?.displayValue || "N/A";

  // Extract REAL-USER CrUX Field Data if present (and explicitly report absence when insufficient traffic)
  const urlExperience = data?.loadingExperience;
  const originExperience = data?.originLoadingExperience;
  const activeCrUX = urlExperience?.metrics ? urlExperience : (originExperience?.metrics ? originExperience : null);
  const usingOriginFallback = Boolean(!urlExperience?.metrics && originExperience?.metrics);

  const fieldData: PageSpeedAudit['fieldData'] = activeCrUX?.metrics
    ? {
        available: true,
        originFallback: usingOriginFallback,
        overallCategory: activeCrUX.overall_category || null,
        metrics: {
          lcp: activeCrUX.metrics.LARGEST_CONTENTFUL_PAINT_MS
            ? {
                percentile: activeCrUX.metrics.LARGEST_CONTENTFUL_PAINT_MS.percentile ?? null,
                category: activeCrUX.metrics.LARGEST_CONTENTFUL_PAINT_MS.category ?? null,
              }
            : undefined,
          inp: activeCrUX.metrics.INTERACTION_TO_NEXT_PAINT
            ? {
                percentile: activeCrUX.metrics.INTERACTION_TO_NEXT_PAINT.percentile ?? null,
                category: activeCrUX.metrics.INTERACTION_TO_NEXT_PAINT.category ?? null,
              }
            : undefined,
          cls: activeCrUX.metrics.CUMULATIVE_LAYOUT_SHIFT_SCORE
            ? {
                percentile: activeCrUX.metrics.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile ?? null,
                category: activeCrUX.metrics.CUMULATIVE_LAYOUT_SHIFT_SCORE.category ?? null,
              }
            : undefined,
          fcp: activeCrUX.metrics.FIRST_CONTENTFUL_PAINT_MS
            ? {
                percentile: activeCrUX.metrics.FIRST_CONTENTFUL_PAINT_MS.percentile ?? null,
                category: activeCrUX.metrics.FIRST_CONTENTFUL_PAINT_MS.category ?? null,
              }
            : undefined,
          ttfb: activeCrUX.metrics.EXPERIMENTAL_TIME_TO_FIRST_BYTE
            ? {
                percentile: activeCrUX.metrics.EXPERIMENTAL_TIME_TO_FIRST_BYTE.percentile ?? null,
                category: activeCrUX.metrics.EXPERIMENTAL_TIME_TO_FIRST_BYTE.category ?? null,
              }
            : undefined,
        },
      }
    : {
        available: false,
        reasonIfUnavailable:
          'O Chrome User Experience Report (CrUX) não possui volume suficiente de acessos reais recentes para esta URL/origem. Apenas os dados de laboratório (Lighthouse) estão disponíveis.',
      };

  // Extract real failing Lighthouse audits with verifiable evidence + practical consequence
  const candidateAuditIds: Array<{ id: string; category: 'performance' | 'seo' | 'mobile' | 'security' }> = [
    { id: 'render-blocking-resources', category: 'performance' },
    { id: 'unused-javascript', category: 'performance' },
    { id: 'unused-css-rules', category: 'performance' },
    { id: 'uses-optimized-images', category: 'performance' },
    { id: 'modern-image-formats', category: 'performance' },
    { id: 'offscreen-images', category: 'performance' },
    { id: 'unminified-javascript', category: 'performance' },
    { id: 'unminified-css', category: 'performance' },
    { id: 'uses-text-compression', category: 'performance' },
    { id: 'server-response-time', category: 'performance' },
    { id: 'redirects', category: 'performance' },
    { id: 'uses-long-cache-ttl', category: 'performance' },
    { id: 'dom-size', category: 'performance' },
    { id: 'bootup-time', category: 'performance' },
    { id: 'mainthread-work-breakdown', category: 'performance' },
    { id: 'meta-description', category: 'seo' },
    { id: 'document-title', category: 'seo' },
    { id: 'viewport', category: 'mobile' },
  ];

  const diagnostics = candidateAuditIds
    .map(({ id, category }) => ({ id, category, item: audits[id] }))
    .filter(({ item }) => item && typeof item.score === 'number' && item.score < 0.9)
    .sort((a, b) => (a.item.score ?? 1) - (b.item.score ?? 1))
    .slice(0, 8)
    .map(({ id, category, item }) => {
      const savingsMs = item.details?.overallSavingsMs;
      const savingsBytes = item.details?.overallSavingsBytes;
      let savings: string | undefined = undefined;
      if (typeof savingsMs === 'number' && savingsMs > 0) {
        savings = savingsMs >= 1000 ? `${(savingsMs / 1000).toFixed(1)}s` : `${Math.round(savingsMs)}ms`;
      } else if (typeof savingsBytes === 'number' && savingsBytes > 0) {
        savings = `${Math.round(savingsBytes / 1024)}KB`;
      }

      const itemScorePct = Math.round((item.score ?? 0) * 100);
      const evidence = item.displayValue
        ? `Lighthouse (${id}): ${item.displayValue} (pontuação do critério: ${itemScorePct}/100)`
        : `Lighthouse (${id}): falhou na verificação (pontuação do critério: ${itemScorePct}/100)`;

      return {
        id,
        title: item.title || id,
        description: (item.description || '').replace(/\[Learn more\]\([^)]+\)\.?/gi, '').trim(),
        impact: (item.score < 0.5 ? 'critical' : 'high') as 'critical' | 'high',
        category,
        evidence,
        practicalConsequence: explainAuditConsequence(id),
        recommendation: savings
          ? `Otimizar ${item.title || id} (economia estimada pelo Lighthouse: ${savings}).`
          : `Corrigir item apontado em ${item.title || id} conforme diagnóstico do Lighthouse.`,
        savings,
      };
    });

  const viewportPassed = audits['viewport']?.score === 1;

  return {
    url: normalizedUrl,
    requestedUrl: targetUrl,
    normalizedUrl,
    finalUrl: lighthouse.finalUrl || normalizedUrl,
    analyzedAt: lighthouse.fetchTime || new Date().toISOString(),
    strategy: safeStrategy,
    measurementSource: 'Google PageSpeed Insights API v5',
    lighthouseVersion: lighthouse.lighthouseVersion || undefined,
    scores: {
      performance: performanceScore,
      seo: seoScore,
      accessibility: accessibilityScore,
      bestPractices: bestPracticesScore,
    },
    coreWebVitals: {
      lcp: { value: lcpValue, numericValue: lcpAudit?.numericValue, status: mapAuditStatus(lcpAudit?.score) },
      fcp: { value: fcpAudit?.displayValue || "N/A", numericValue: fcpAudit?.numericValue, status: mapAuditStatus(fcpAudit?.score) },
      cls: { value: clsAudit?.displayValue || "N/A", numericValue: clsAudit?.numericValue, status: mapAuditStatus(clsAudit?.score) },
      tbt: { value: tbtAudit?.displayValue || "N/A", numericValue: tbtAudit?.numericValue, status: mapAuditStatus(tbtAudit?.score) },
      speedIndex: { value: speedIdxAudit?.displayValue || "N/A", numericValue: speedIdxAudit?.numericValue, status: mapAuditStatus(speedIdxAudit?.score) },
      ttfb: { value: ttfbAudit?.displayValue || "N/A", numericValue: ttfbAudit?.numericValue, status: mapAuditStatus(ttfbAudit?.score) },
    },
    fieldData,
    mobileFriendliness: {
      isMobileFriendly: viewportPassed,
      viewportConfigured: viewportPassed,
      tapTargetsLegible: (audits['tap-targets']?.score ?? 1) >= 0.9,
      issues: viewportPassed ? [] : ['Tag meta viewport ausente ou mal configurada segundo o Lighthouse.'],
    },
    speedComparison: {
      currentLoadTime: lcpValue,
    },
    diagnostics,
  };
}

async function generateUAULandingPages(
  lead: any,
  _audit: any,
  requestedModels: Array<'model1' | 'model2' | 'model3'> = ['model1']
): Promise<GeneratedLandingPagesData> {
  const validModels: Array<'model1' | 'model2' | 'model3'> = ['model1', 'model2', 'model3'];
  const targetModelKeys = requestedModels.filter((m): m is 'model1' | 'model2' | 'model3' =>
    validModels.includes(m)
  );
  const selectedKeys: Array<'model1' | 'model2' | 'model3'> =
    targetModelKeys.length > 0 ? targetModelKeys : ['model1'];

  const lang = 'en';
  const trade = detectDetailedTradeSpecialization(lead.title, lead.category, [], []);
  const nichePhotos = getCuratedNichePhotos(trade);

  // Try to scrape actual images from the lead's website ONLY if public HTTP(S) URL
  let extractedImages: string[] = [];
  let websiteFetchCalls = 0;
  if (lead.website) {
    const safeSite = isSafePublicHttpUrl(lead.website);
    if (safeSite.valid) {
      websiteFetchCalls = 1;
      try {
        const response = await fetch(safeSite.normalizedUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }).catch(() => null);
        if (response && response.ok) {
          const html = await response.text();
          const $ = cheerio.load(html);
          $('img').each((_i, el) => {
            let src = $(el).attr('src') || $(el).attr('data-src');
            if (src && !src.startsWith('data:') && src.length > 10) {
              if (src.startsWith('//')) src = 'https:' + src;
              else if (src.startsWith('/')) src = new URL(src, safeSite.normalizedUrl).href;

              if (!src.includes('pixel') && !src.includes('tracker') && !src.toLowerCase().endsWith('.svg')) {
                extractedImages.push(src);
              }
            }
          });
        }
      } catch (e: any) {
        console.log('Error scraping lead images:', e?.message);
      }
    }
  }

  extractedImages = [...new Set(extractedImages)].slice(0, 8);
  if (extractedImages.length > 0) {
    nichePhotos.gallery = extractedImages;
    nichePhotos.heroLuxury = extractedImages[0] || nichePhotos.heroLuxury;
    nichePhotos.heroVibrant = extractedImages[0] || nichePhotos.heroVibrant;
    nichePhotos.heroMinimalist = extractedImages[0] || nichePhotos.heroMinimalist;
  }

  const ui = getDeterministicNicheCopy({
    businessName: lead.title,
    trade,
    city: lead.city || "",
    neighborhood: lead.neighborhood || lead.city || "",
    rating: lead.rating ?? 0,
    reviewCount: lead.reviewCount ?? 0,
    nichePhotos,
    targetLang: lang,
  });

  const models: GeneratedLandingPagesData['models'] = {};
  const benchmarks: NonNullable<GeneratedLandingPagesData['benchmarks']> = {};

  if (selectedKeys.includes('model1')) {
    models.model1 = {
      id: "model1",
      name: "Elite Authority & High-Ticket",
      styleTagline: "Luxury Dark Canvas",
      language: lang,
      colors: { primary: "#D4AF37", secondary: "#B45309", accent: "#F59E0B", bg: "#0B0F19", surface: "#131B2E", text: "#F8FAFC", textMuted: "#94A3B8" },
      hero: { headline: ui.model1.headline, subheadline: ui.model1.subheadline, heroImage: nichePhotos.heroLuxury },
      ...(ui.model1 as any),
      extractedImages: nichePhotos.gallery,
      uiLabels: ui.uiLabels,
    };
    benchmarks.model1 = {
      modelId: "model1",
      modelName: "Elite Authority & High-Ticket",
      measured: false,
      loadTime: "Ainda não medido",
      performanceScore: null,
      seoScore: null,
    };
  }

  if (selectedKeys.includes('model2')) {
    models.model2 = {
      id: "model2",
      name: "Hyper-Conversion Engine",
      styleTagline: "Vibrant Growth Design",
      language: lang,
      colors: { primary: "#2563EB", secondary: "#1E40AF", accent: "#3B82F6", bg: "#ffffff", surface: "#f8fafc", text: "#0f172a", textMuted: "#64748b" },
      hero: { headline: ui.model2.headline, subheadline: ui.model2.subheadline, heroImage: nichePhotos.heroVibrant },
      ...(ui.model2 as any),
      extractedImages: nichePhotos.gallery,
      uiLabels: ui.uiLabels,
    };
    benchmarks.model2 = {
      modelId: "model2",
      modelName: "Hyper-Conversion Engine",
      measured: false,
      loadTime: "Ainda não medido",
      performanceScore: null,
      seoScore: null,
    };
  }

  if (selectedKeys.includes('model3')) {
    models.model3 = {
      id: "model3",
      name: "Minimalist Scandinavian Elegance",
      styleTagline: "Editorial Minimalism",
      language: lang,
      colors: { primary: "#333333", secondary: "#111111", accent: "#555555", bg: "#ffffff", surface: "#f5f5f5", text: "#111111", textMuted: "#777777" },
      hero: { headline: ui.model3.headline, subheadline: ui.model3.subheadline, heroImage: nichePhotos.heroMinimalist },
      ...(ui.model3 as any),
      extractedImages: nichePhotos.gallery,
      uiLabels: ui.uiLabels,
    };
    benchmarks.model3 = {
      modelId: "model3",
      modelName: "Minimalist Scandinavian Elegance",
      measured: false,
      loadTime: "Ainda não medido",
      performanceScore: null,
      seoScore: null,
    };
  }

  return {
    generatedAt: new Date().toISOString(),
    businessName: lead.title,
    niche: lead.category,
    city: lead.city,
    phone: lead.phone,
    website: lead.website || null,
    detectedLanguage: lang,
    extractedImagesCount: extractedImages.length,
    extractedImages: nichePhotos.gallery,
    lifecycleStage: 'pagina_gerada',
    costDisclosure: {
      producedDescription: `Gerado(s) ${selectedKeys.length} modelo(s) de conceito/página estática (${selectedKeys.join(', ')}) sem publicação em servidor externo e sem medição PageSpeed prévia.`,
      requestedModelKeys: selectedKeys,
      websiteFetchCalls,
      aiCallsCount: 0,
      costEstimateLabel: '$0.00 USD em API de IA (motor determinístico local; 0 chamadas pagas ao Gemini)',
      generatedWithAI: false,
    },
    models,
    benchmarks,
  };
}

async function generatePitchProposal(
  lead: any,
  audit: any,
  language: OutreachLanguage = 'en',
  publishedDemoUrl?: string
): Promise<PitchProposal> {
  return generateOutreachDrafts({
    lead,
    audit,
    language,
    publishedDemoUrl,
  });
}

// ----------------------------------------------------
// API ROUTES

// ----------------------------------------------------

// Health check
app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    integrations: {
      googleMaps: Boolean(process.env.GOOGLE_MAPS_API_KEY),
      pageSpeed: Boolean(process.env.GOOGLE_PAGESPEED_API_KEY || process.env.PAGESPEED_API_KEY),
      twilioSms: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER),
      carrierLookup: false,
      firebaseAuthRequired: true,
      leadSearchSource: "Google Places API (New)",
      landingPageGeneratorSource: "Motor determinístico local (+ fetch opcional no site do prospect)",
    }
  });
});

// Enforce Firebase Auth ID token verification for ALL operational API routes below
app.use("/api", requireFirebaseAuth);

// Search Leads in Google Places API (New) — strict real data & transparent source metadata
app.post("/api/leads/search", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filters: SearchFilters = req.body.filters || {
      country: "USA",
      category: "Roofing",
      city: "Miami",
      state: "FL",
      neighborhood: "",
      query: "",
      onlyWithWebsite: false,
      onlyWithoutWebsite: false,
      minRating: 4.0,
      minReviews: 10,
      radiusKm: 15,
      language: "en"
    };

    const requestedCount = Math.min(100, Math.max(5, Number(req.body.count) || 20));
    const excludedIds = Array.isArray(req.body.excludedIds) ? req.body.excludedIds : [];
    const excludedPlaceIds = Array.isArray(req.body.excludedPlaceIds) ? req.body.excludedPlaceIds : [];

    const countryClean = "USA";
    const languageCode = "en-US";
    const regionCode = "US";
    filters.country = countryClean;
    filters.language = "en";

    const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!googleMapsApiKey) {
      return res.status(400).json({
        success: false,
        error: "A chave GOOGLE_MAPS_API_KEY não está configurada nas variáveis de ambiente do servidor. Configure para consultar a Google Places API (New).",
      });
    }

    const baseCategory = filters.query?.trim()
      ? `${filters.category} ${filters.query.trim()}`
      : filters.category;
    const queryTerm = `${baseCategory} in ${filters.neighborhood ? filters.neighborhood + ', ' : ''}${filters.city} ${filters.state || ''} ${countryClean}`;

    const fieldMask = "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.internationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.businessStatus,places.addressComponents,places.reviews,nextPageToken";

    let rawPlaces: any[] = [];
    let pageToken: string | undefined = undefined;
    // Google Places API (New) returns up to 20 per page; allow up to 5 pages when requesting 100 or filtering by website
    const maxPages = filters.onlyWithoutWebsite || filters.onlyWithWebsite
      ? 5
      : Math.min(5, Math.max(1, Math.ceil(requestedCount / 20)));
    let paginationWarning: string | null = null;
    let pagesFetched = 0;

    for (let page = 0; page < maxPages; page++) {
      const requestBody: Record<string, any> = {
        textQuery: queryTerm,
        languageCode,
        regionCode,
        maxResultCount: 20,
      };
      if (pageToken) {
        requestBody.pageToken = pageToken;
      }

      const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": googleMapsApiKey,
          "X-Goog-FieldMask": fieldMask
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(25000),
      });

      if (!response.ok) {
        const errorData = await response.text();
        if (page === 0) {
          return res.status(response.status >= 400 && response.status < 500 ? response.status : 502).json({
            success: false,
            error: `Google Places API (New) retornou HTTP ${response.status}: ${errorData.slice(0, 500)}`,
          });
        }
        paginationWarning = `Paginação interrompida na página ${page + 1} (HTTP ${response.status}). Resultados anteriores preservados.`;
        break;
      }

      pagesFetched++;
      const data = await response.json();
      if (Array.isArray(data.places) && data.places.length > 0) {
        rawPlaces = rawPlaces.concat(data.places);
      }

      pageToken = data.nextPageToken;
      if (!pageToken) break;

      const currentMatches = rawPlaces.filter((p: any) => {
        if (filters.onlyWithoutWebsite) return !p?.websiteUri;
        if (filters.onlyWithWebsite) return Boolean(p?.websiteUri);
        return true;
      });
      if (currentMatches.length >= requestedCount) break;
    }

    const searchTimestamp = new Date().toISOString();
    let parsedLeads: Lead[] = [];

    if (rawPlaces.length > 0) {
      const seenPlaceIds = new Set<string>();
      const uniqueRawPlaces = rawPlaces.filter((place: any) => {
        const pid = place?.id || `${place?.displayName?.text}_${place?.formattedAddress}`;
        if (seenPlaceIds.has(pid)) return false;
        seenPlaceIds.add(pid);
        return true;
      });

      const mapped = uniqueRawPlaces.map((place: any, idx: number): Lead => {
        const hasWeb = !!place?.websiteUri;
        const placeId = place?.id || '';

        let city = filters.city;
        let state = filters.state;
        let neighborhood = filters.neighborhood;

        if (Array.isArray(place?.addressComponents)) {
          const cityComp = place.addressComponents.find((c: any) =>
            Array.isArray(c?.types) && (c.types.includes("locality") || c.types.includes("administrative_area_level_2"))
          );
          if (cityComp?.longText || cityComp?.shortText) {
            city = cityComp.longText || cityComp.shortText;
          }

          const stateComp = place.addressComponents.find((c: any) =>
            Array.isArray(c?.types) && c.types.includes("administrative_area_level_1")
          );
          if (stateComp?.shortText || stateComp?.longText) {
            state = stateComp.shortText || stateComp.longText;
          }

          const neighborhoodComp = place.addressComponents.find((c: any) =>
            Array.isArray(c?.types) && (c.types.includes("sublocality") || c.types.includes("neighborhood"))
          );
          if (neighborhoodComp?.longText || neighborhoodComp?.shortText) {
            neighborhood = neighborhoodComp.longText || neighborhoodComp.shortText;
          }
        }

        const title = place?.displayName?.text || `${filters.category} Business`;
        const phone = place?.internationalPhoneNumber || place?.nationalPhoneNumber || "";
        const stableId = placeId ? `place_${placeId}` : `gm_${idx}_${Date.now()}`;
        const mapsQuery = encodeURIComponent(`${title}, ${city}, ${state}`);
        const pAnalysis = analyzePhoneNumber(phone, countryClean);

        return {
          id: stableId,
          title,
          category: filters.category,
          address: place?.formattedAddress || `${city}, ${state}`,
          city,
          neighborhood: neighborhood || undefined,
          state,
          country: countryClean,
          phone,
          phoneType: pAnalysis.type,
          isMobile: pAnalysis.isMobile,
          hasWhatsApp: pAnalysis.hasWhatsApp,
          whatsappUrl: pAnalysis.whatsappUrl,
          phoneFormatted: pAnalysis.formatted,
          phoneExplanation: pAnalysis.explanation,
          website: hasWeb ? place.websiteUri : null,
          hasWebsite: hasWeb,
          rating: typeof place?.rating === 'number' ? place.rating : 0,
          reviewCount: typeof place?.userRatingCount === 'number' ? place.userRatingCount : 0,
          googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${mapsQuery}&query_place_id=${placeId}`,
          placeId,
          status: place?.businessStatus === "OPERATIONAL" ? "open_now" : (place?.businessStatus ? "closed" : "unknown"),
          searchDate: searchTimestamp,
          sourceProvider: "Google Places API (New)",
          fieldProvenance: {
            listing: 'source_places_api',
            website: hasWeb ? 'source_places_api' : 'unverified',
            specialization: 'unverified',
            decisionMaker: 'unverified',
            telecom: 'unverified',
          },
          auditStatus: hasWeb ? "pending" : "no_website",
          proposalStatus: "encontrado",
          reviews: Array.isArray(place?.reviews)
            ? place.reviews
                .map((r: any) => ({
                  author_name: r?.authorAttribution?.displayName || '',
                  text: r?.text?.text || r?.originalText?.text || (typeof r?.text === 'string' ? r.text : ''),
                  rating: r?.rating || 5,
                  relativePublishTimeDescription: r?.relativePublishTimeDescription || '',
                  authorUrl: r?.authorAttribution?.uri || ''
                }))
                .filter((r: any) => Boolean(r.text || r.author_name))
            : [],
        };
      });

      let filtered = mapped;
      if (filters.onlyWithoutWebsite) {
        filtered = mapped.filter((l) => !l.hasWebsite);
      } else if (filters.onlyWithWebsite) {
        filtered = mapped.filter((l) => l.hasWebsite);
      }

      // Filter by optional excluded IDs / PlaceIDs, preserve requestedCount cap
      parsedLeads = filtered
        .filter((l) => !excludedIds.includes(l.id) && (!l.placeId || !excludedPlaceIds.includes(l.placeId)))
        .slice(0, requestedCount);
    }

    const executionStatus =
      parsedLeads.length === 0
        ? 'empty'
        : paginationWarning || parsedLeads.length < requestedCount
        ? 'partial'
        : 'completed';

    const executionMessage =
      parsedLeads.length === 0
        ? "A Google Places API (New) não retornou empresas para os filtros aplicados."
        : paginationWarning
        ? paginationWarning
        : parsedLeads.length < requestedCount
        ? `A Google Places API (New) retornou ${parsedLeads.length} empresa(s) após ${pagesFetched} página(s) (solicitado: ${requestedCount}; a API oficial limita por região/paginação).`
        : null;

    // Valid empty/partial result returns HTTP 200 with clear state (never fabricated data or 500)
    res.json({
      success: true,
      total: parsedLeads.length,
      rawFetchedCount: rawPlaces.length,
      requestedCount,
      pagesFetched,
      executedAt: searchTimestamp,
      sourceProvider: "Google Places API (New)",
      executionStatus,
      executionMessage,
      filters,
      leads: parsedLeads,
      emptyReason: parsedLeads.length === 0 ? executionMessage : null,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || "Erro na busca de leads" });
  }
});

// Endpoint para validação e classificação de telefone em tempo real
app.get("/api/validate-phone", (req: Request, res: Response) => {
  try {
    const phone = String(req.query.phone || "");
    const country = String(req.query.country || "");
    const analysis = analyzePhoneNumber(phone, country);
    res.json({ success: true, analysis });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post("/api/validate-phone", (req: Request, res: Response) => {
  try {
    const phone = String(req.body.phone || "");
    const country = String(req.body.country || "");
    const analysis = analyzePhoneNumber(phone, country);
    res.json({ success: true, analysis });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Run PageSpeed Audit for a single lead website or published demo URL
app.post(["/api/pagespeed/audit", "/api/audit/pagespeed"], async (req: Request, res: Response) => {
  try {
    const targetUrl = req.body.url || req.body.targetUrl;
    const country = req.body.country || "USA";
    const language = req.body.language || "en";
    const strategy: 'mobile' | 'desktop' = req.body.strategy === 'desktop' ? 'desktop' : 'mobile';
    if (!targetUrl) {
      return res.status(400).json({ success: false, error: "URL é obrigatória para auditoria", errorCode: 'invalid_url' });
    }
    const urlCheck = isSafePublicHttpUrl(String(targetUrl));
    if (!urlCheck.valid) {
      return res.status(400).json({ success: false, error: urlCheck.reason || "URL pública inválida", errorCode: 'invalid_url' });
    }

    const audit = await runPageSpeedAudit(urlCheck.normalizedUrl, country, language, strategy);
    res.json({ success: true, audit, ...audit });
  } catch (error: any) {
    console.error("PageSpeed audit error:", error);
    if (error instanceof PageSpeedError) {
      return res.status(error.statusCode).json({
        success: false,
        error: error.message,
        errorCode: error.errorCode,
      });
    }
    const status = String(error?.message || '').includes('429') ? 429 : 500;
    res.status(status).json({
      success: false,
      error: error.message || "Erro na auditoria PageSpeed",
      errorCode: status === 429 ? 'rate_limited_429' : 'error',
    });
  }
});

// Batch PageSpeed Audit (low default concurrency=2 + explicit errorCode reporting per site)
app.post(["/api/pagespeed/batch-audit", "/api/audit/batch"], async (req: Request, res: Response) => {
  try {
    const sites: any[] = Array.isArray(req.body.sites) ? req.body.sites : [];
    const defaultStrategy: 'mobile' | 'desktop' = req.body.strategy === 'desktop' ? 'desktop' : 'mobile';
    const concurrency = Math.min(3, Math.max(1, Number(req.body.concurrency) || 2));
    const results: any[] = new Array(sites.length);
    let cursor = 0;

    async function worker() {
      while (cursor < sites.length) {
        const index = cursor++;
        const site = sites[index];
        try {
          const audit = await runPageSpeedAudit(
            site.url,
            site.country || "USA",
            site.language || "en",
            site.strategy === 'desktop' ? 'desktop' : defaultStrategy
          );
          results[index] = {
            leadId: site.leadId || null,
            businessName: site.businessName,
            url: site.url,
            audit,
            error: null,
            errorCode: null,
          };
        } catch (e: any) {
          results[index] = {
            leadId: site.leadId || null,
            businessName: site.businessName,
            url: site.url,
            audit: null,
            error: e?.message || "Falha ao auditar domínio no PageSpeed",
            errorCode: e instanceof PageSpeedError ? e.errorCode : 'error',
          };
        }
      }
    }

    await Promise.all(
      Array.from({ length: Math.min(concurrency, Math.max(1, sites.length)) }, () => worker())
    );

    res.json({ success: true, results });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || "Erro na auditoria em lote" });
  }
});

// Generate 1 preview (default) or up to 3 Landing Page models for a selected lead
app.post(["/api/landing-pages/generate", "/api/landing-page/generate"], async (req: Request, res: Response) => {
  try {
    const lead = req.body.lead;
    const audit = req.body.audit;
    const requestedModels = Array.isArray(req.body.requestedModels) ? req.body.requestedModels : ['model1'];
    if (!lead || !lead.title) {
      return res.status(400).json({ success: false, error: "Dados do lead são obrigatórios" });
    }

    const landingPages = await generateUAULandingPages(lead, audit, requestedModels);
    res.json({ success: true, ...landingPages });
  } catch (error: any) {
    console.error("Landing page generation error:", error);
    res.status(500).json({ success: false, error: error.message || "Erro ao gerar prévias de Landing Page" });
  }
});

// Generate strictly evidence-backed editable outreach drafts
app.post(["/api/proposals/generate-pitch", "/api/proposal/generate", "/api/pitch/generate"], async (req: Request, res: Response) => {
  try {
    const lead = req.body.lead;
    const audit = req.body.audit;
    const language: OutreachLanguage = (req.body.language === 'pt' || req.body.language === 'es') ? req.body.language : 'en';
    const publishedDemoUrl = typeof req.body.publishedDemoUrl === 'string' ? req.body.publishedDemoUrl : undefined;
    if (!lead) {
      return res.status(400).json({ success: false, error: "Dados do lead são obrigatórios" });
    }

    const proposal = await generatePitchProposal(lead, audit, language, publishedDemoUrl);
    res.json({ success: true, proposal, ...proposal });
  } catch (error: any) {
    console.error("Proposal pitch generation error:", error);
    res.status(500).json({ success: false, error: error.message || "Erro ao gerar rascunhos de abordagem" });
  }
});

// Check Twilio Integration Status & Configuration
app.get("/api/sms/twilio-status", (req: Request, res: Response) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromPhone = process.env.TWILIO_PHONE_NUMBER;

  const isConfigured = !!(accountSid && authToken && fromPhone);

  res.json({
    configured: isConfigured,
    hasAccountSid: !!accountSid,
    hasAuthToken: !!authToken,
    fromNumber: fromPhone ? `${fromPhone.substring(0, 4)}***${fromPhone.substring(fromPhone.length - 4)}` : null,
    provider: "Twilio SMS Cloud API",
    carrierLookupSupported: false,
  });
});

// Send Direct SMS via Twilio API
app.post("/api/sms/send-twilio", async (req: Request, res: Response) => {
  try {
    const { to, message, leadId, businessName } = req.body;

    if (!to || !message) {
      return res.status(400).json({ success: false, error: "Destinatário ('to') e texto da mensagem ('message') são obrigatórios." });
    }

    const client = getTwilioClient();
    const fromPhone = process.env.TWILIO_PHONE_NUMBER;

    if (!client || !fromPhone) {
      return res.status(400).json({
        success: false,
        error: "Twilio não configurado no servidor. Por favor, adicione TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN e TWILIO_PHONE_NUMBER nas variáveis de ambiente (.env)."
      });
    }

    // Clean phone number to standard US E.164 format
    let cleanTo = to.trim();
    if (!cleanTo.startsWith('+')) {
      const digitsOnly = cleanTo.replace(/[^0-9]/g, '');
      if (digitsOnly.length === 10) {
        cleanTo = `+1${digitsOnly}`; // Default to US +1
      } else if (digitsOnly.length === 11 && digitsOnly.startsWith('1')) {
        cleanTo = `+${digitsOnly}`;
      } else {
        cleanTo = `+${digitsOnly}`;
      }
    }

    const response = await client.messages.create({
      body: message,
      from: fromPhone,
      to: cleanTo
    });

    console.log(`[Twilio SMS] Mensagem enviada com sucesso para ${cleanTo}. SID: ${response.sid}`);

    res.json({
      success: true,
      messageSid: response.sid,
      status: response.status,
      to: cleanTo,
      from: fromPhone,
      dateCreated: response.dateCreated,
      leadId,
      businessName
    });
  } catch (error: any) {
    console.error("[Twilio Error]", error);
    res.status(500).json({
      success: false,
      error: error.message || "Erro ao enviar SMS via Twilio",
      code: error.code || null
    });
  }
});

// ----------------------------------------------------
// API FALLBACK & ERROR MIDDLEWARE (Always JSON, never HTML)
// ----------------------------------------------------
app.use("/api", (req: Request, res: Response) => {
  res.status(404).json({ success: false, error: `Rota de API não encontrada: ${req.method} ${req.originalUrl}` });
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith("/api")) {
    console.error("[API Middleware Error]", err);
    res.status(err?.status || 500).json({
      success: false,
      error: err?.message || "Erro interno no servidor de API"
    });
    return;
  }
  next(err);
});

// ----------------------------------------------------
// SERVER START & VITE MIDDLEWARE
// ----------------------------------------------------
async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    let viteMiddleware: express.RequestHandler | null = null;
    let viteInitError: Error | null = null;

    const viteReadyPromise = createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : { server: httpServer },
      },
      appType: "spa",
    })
      .then((vite) => {
        viteMiddleware = vite.middlewares;
      })
      .catch((err) => {
        viteInitError = err instanceof Error ? err : new Error(String(err));
        console.error("Failed to initialize Vite dev middleware:", err);
      });

    app.use(async (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith("/api")) {
        return next();
      }
      await viteReadyPromise;
      if (viteInitError) {
        return res.status(500).send("Falha ao inicializar servidor Vite.");
      }
      if (viteMiddleware) {
        return viteMiddleware(req, res, next);
      }
      next();
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 Servidor rodando com sucesso em http://localhost:${PORT}`);
  });
}

startServer();
