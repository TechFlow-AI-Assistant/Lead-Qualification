const fs = require('fs');

let serverFile = fs.readFileSync('server.ts', 'utf-8');

// The function is: async function runPageSpeedAudit(targetUrl: string, country?: string, language?: string): Promise<PageSpeedAudit> { ... }
// Let's replace the whole function using regex or string replacement.

const funcRegex = /async function runPageSpeedAudit\([\s\S]*?return audit;\n\}/;

const replacement = `async function runPageSpeedAudit(targetUrl: string, country?: string, language?: string): Promise<PageSpeedAudit> {
  let normalizedUrl = targetUrl.trim();
  if (!normalizedUrl.startsWith("http://") && !normalizedUrl.startsWith("https://")) {
    normalizedUrl = \`https://\${normalizedUrl}\`;
  }
  const hostname = new URL(normalizedUrl).hostname;
  let liveScores: any = null;

  const isTier1OrUS = !country || 
    country.toUpperCase() === "USA" || 
    country.toUpperCase() === "EUA" || 
    country.toLowerCase().includes("united states") || 
    country.toLowerCase().includes("canada") || 
    country.toLowerCase().includes("uk") || 
    country.toLowerCase().includes("australia") || 
    language === "en";

  // Try calling Google PageSpeed Insights API
  try {
    const psiApiUrl = \`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=\${encodeURIComponent(normalizedUrl)}&strategy=mobile&category=PERFORMANCE&category=SEO&category=ACCESSIBILITY&category=BEST_PRACTICES\`;
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000); // 12s timeout for real API
    
    const res = await fetch(psiApiUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      const lighthouse = data.lighthouseResult;
      if (lighthouse?.categories) {
        liveScores = {
          performance: Math.round((lighthouse.categories.performance?.score || 0) * 100),
          seo: Math.round((lighthouse.categories.seo?.score || 0) * 100),
          accessibility: Math.round((lighthouse.categories.accessibility?.score || 0) * 100),
          bestPractices: Math.round((lighthouse.categories['best-practices']?.score || 0) * 100),
          audits: lighthouse.audits
        };
      }
    } else {
      const errorText = await res.text();
      throw new Error(\`PageSpeed API responded with \${res.status}: \${errorText}\`);
    }
  } catch (err: any) {
    console.error(\`PageSpeed live API failed for \${hostname}: \`, err.message);
    throw new Error(\`Falha ao obter auditoria real do PageSpeed para \${hostname}. Sem uso de dados fictícios. Tente novamente ou configure uma chave API.\`);
  }

  if (!liveScores) {
    throw new Error(\`Não foi possível extrair pontuações reais do PageSpeed para \${hostname}.\`);
  }

  const perfScore = liveScores.performance;
  const seoScore = liveScores.seo;
  const accScore = liveScores.accessibility;
  const bpScore = liveScores.bestPractices;
  
  // Real Core Web Vitals extraction (if available, otherwise 0/N/A)
  const getMetric = (metricId: string) => {
    const audit = liveScores.audits?.[metricId];
    return {
      value: audit?.displayValue || "N/A",
      numericValue: audit?.numericValue || 0,
      score: audit?.score || 0,
      status: (audit?.score >= 0.9 ? 'good' : (audit?.score >= 0.5 ? 'needs-improvement' : 'poor')) as any
    };
  };

  // Build real diagnostics from failed Lighthouse audits
  const rawDiagnostics = Object.values(liveScores.audits || {})
    .filter((a: any) => a.score !== null && a.score < 0.9 && a.details && (a.details.type === 'opportunity' || a.details.type === 'table'))
    .sort((a: any, b: any) => (a.score || 0) - (b.score || 0))
    .slice(0, 5)
    .map((a: any) => {
       const isPerf = a.id.includes('render') || a.id.includes('image') || a.id.includes('time') || a.id.includes('byte');
       let category = 'performance';
       if (a.id.includes('seo') || a.id.includes('meta')) category = 'seo';
       if (a.id.includes('tap') || a.id.includes('viewport')) category = 'mobile';
       return {
         id: a.id,
         title: a.title || "Audit Warning",
         description: a.description || "Optimization opportunity detected.",
         impact: (a.score < 0.5 ? 'critical' : 'medium') as any,
         category: category as any,
         recommendation: "Review the Lighthouse report for detailed steps.",
         savings: a.details?.overallSavingsMs ? \`\${(a.details.overallSavingsMs / 1000).toFixed(1)}s savings\` : undefined
       };
    });
    
  if (rawDiagnostics.length === 0) {
      rawDiagnostics.push({
         id: "real-audit-passed",
         title: isTier1OrUS ? "Passed Core Audits" : "Passou nas Auditorias Principais",
         description: isTier1OrUS ? "No critical performance bottlenecks detected." : "Nenhum gargalo crítico detectado.",
         impact: 'low',
         category: 'performance',
         recommendation: "Keep monitoring metrics."
      });
  }

  // Calculate real business impact metrics
  const estimatedConversionLossPercent = Math.min(68, Math.max(0, Math.round((100 - perfScore) * 0.72)));
  const estimatedMonthlyRevenueLost = isTier1OrUS
    ? Math.round(estimatedConversionLossPercent * 75)
    : Math.round(estimatedConversionLossPercent * 240);

  const audit: PageSpeedAudit = {
    url: normalizedUrl,
    analyzedAt: new Date().toISOString(),
    strategy: "mobile",
    scores: {
      performance: perfScore,
      seo: seoScore,
      accessibility: accScore,
      bestPractices: bpScore,
    },
    coreWebVitals: {
      fcp: getMetric('first-contentful-paint'),
      lcp: getMetric('largest-contentful-paint'),
      cls: getMetric('cumulative-layout-shift'),
      tbt: getMetric('total-blocking-time'),
      speedIndex: getMetric('speed-index'),
      ttfb: getMetric('server-response-time'),
    },
    diagnostics: rawDiagnostics,
    mobileFriendliness: {
      isMobileFriendly: liveScores.audits?.['viewport']?.score >= 0.9,
      viewportConfigured: liveScores.audits?.['viewport']?.score >= 0.9,
      tapTargetsLegible: liveScores.audits?.['tap-targets']?.score >= 0.9,
    },
    businessImpact: {
      estimatedConversionLossPercent,
      estimatedMonthlyRevenueLost,
      currency: isTier1OrUS ? "USD" : "BRL",
      market: isTier1OrUS ? "US/Tier 1" : "Brazil",
      impactMessage: isTier1OrUS
        ? \`At \${perfScore}/100 performance, \${hostname} is losing an estimated \${estimatedConversionLossPercent}% of mobile ad clicks, costing ~$\${estimatedMonthlyRevenueLost} USD monthly in leaked high-ticket leads.\`
        : \`Com \${perfScore}/100 de performance, \${hostname} perde cerca de \${estimatedConversionLossPercent}% dos cliques de anúncios, vazando ~R$\${estimatedMonthlyRevenueLost} BRL por mês em orçamentos.\`
    }
  };

  return audit;
}`;

if (funcRegex.test(serverFile)) {
  serverFile = serverFile.replace(funcRegex, replacement);
  fs.writeFileSync('server.ts', serverFile, 'utf-8');
  console.log('Successfully updated runPageSpeedAudit');
} else {
  console.log('Could not find runPageSpeedAudit function with regex');
}
