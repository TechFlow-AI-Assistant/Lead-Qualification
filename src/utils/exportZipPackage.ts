import JSZip from 'jszip';
import { Lead, GeneratedLandingPagesData } from '../types';
import { generateStandaloneLandingPageHTML } from './generateStandaloneLandingPageHTML';
import { generateAuditReportHTML } from './generateAuditReportHTML';

export async function exportFullZipPackage(
  lead: Lead, 
  generatedPages: GeneratedLandingPagesData, 
  activeModelKey: 'model1' | 'model2' | 'model3' = 'model1',
  customChatSnippet?: string
): Promise<void> {
  const ZipConstructor = typeof JSZip === "function" ? JSZip : (JSZip as any).default || JSZip;
  const zip = new ZipConstructor();
  const leadSlug = lead.title.trim().replace(/[^a-zA-Z0-9_-]/g, '_');

  // 1. Model 1 HTML
  if (generatedPages.models.model1) {
    const html1 = generateStandaloneLandingPageHTML(generatedPages.models.model1, lead, 'model1', customChatSnippet);
    zip.file('01_Model_1_Dark_Luxury.html', html1);
  }

  // 2. Model 2 HTML
  if (generatedPages.models.model2) {
    const html2 = generateStandaloneLandingPageHTML(generatedPages.models.model2, lead, 'model2', customChatSnippet);
    zip.file('02_Model_2_Hyper_Conversion.html', html2);
  }

  // 3. Model 3 HTML
  if (generatedPages.models.model3) {
    const html3 = generateStandaloneLandingPageHTML(generatedPages.models.model3, lead, 'model3', customChatSnippet);
    zip.file('03_Model_3_Scandinavian_Minimalist.html', html3);
  }

  // 4. Default index.html (Active Model)
  const defaultModel = generatedPages.models[activeModelKey] || generatedPages.models.model1;
  const defaultHtml = generateStandaloneLandingPageHTML(defaultModel, lead, activeModelKey, customChatSnippet);
  zip.file('index.html', defaultHtml);

  // 5. PageSpeed Audit Report HTML
  const auditReportHtml = generateAuditReportHTML(lead, lead.auditResult, generatedPages);
  zip.file('Audit_Report_Executive_Proof.html', auditReportHtml);

  // 6. Commercial Outreach Scripts & Pitches
  const scriptsContent = `========================================================================
COMMERCIAL OUTREACH KIT & HIGH-CONVERTING PITCHES
Target Company: ${lead.title}
Phone: ${lead.phone}
City/State: ${lead.city}, ${lead.state || ''} (${lead.country || 'USA'})
Website: ${lead.website || 'N/A'}
Google Rating: ${lead.rating} ★ (${lead.reviewCount} reviews)
========================================================================

--- 1. TWILIO / SMS OUTREACH (45-Second Hook) ---
Hi team at ${lead.title}, noticed your Google Maps profile has an impressive ${lead.rating}★ rating, but mobile speed is taking ${lead.auditResult?.coreWebVitals?.lcp?.value || '5.4s'} (${lead.auditResult?.scores?.performance || 38}/100), costing ~${lead.auditResult?.estimatedConversionLossPercent || 44}% of clicks. We built 3 lightning-fast (0.8s, 100% SEO) WOW prototypes for you. Can I text you the preview link? - Ricardo (Growth Team)

--- 2. WHATSAPP OUTREACH PITCH ---
Olá equipe da ${lead.title}!
Estava analisando os estabelecimentos com melhor avaliação no Google Maps em ${lead.city} e encontrei o perfil de vocês (${lead.rating}★).

Fizemos uma auditoria técnica de velocidade no site atual de vocês (${lead.website || 'antigo'}) e notamos que ele está perdendo cerca de ${lead.auditResult?.estimatedConversionLossPercent || 44}% dos clientes que chegam pelo celular devido ao tempo de carregamento de ${lead.auditResult?.coreWebVitals?.lcp?.value || '5.4s'}.

Desenvolvemos 3 modelos de Landing Pages exclusivas e ultrarrápidas (0.7s) para a ${lead.title}, já com os depoimentos reais do Google Maps integrados e botão de agendamento instantâneo.

Gostaria de dar uma olhada no link interativo de demonstração? Sem compromisso nenhum!

--- 3. COLD EMAIL OUTREACH ---
Subject: Quick question regarding ${lead.title}'s Google Maps mobile conversion

Hi ${lead.title} team,

While reviewing top-rated businesses in ${lead.city}, we noticed your exceptional ${lead.rating}★ rating on Google Maps. 

However, running a Google PageSpeed telemetry audit on ${lead.website || 'your website'} reveals that mobile pages are taking ${lead.auditResult?.coreWebVitals?.lcp?.value || '5.4s'} to load, creating an estimated ${lead.auditResult?.estimatedConversionLossPercent || 44}% bounce rate before searchers see your phone number.

We designed 3 custom sub-second (0.8s) WOW Landing Page prototypes for ${lead.title} to capture these lost bookings.

Would you be open to reviewing the live interactive demo link?

Best regards,
Commercial Growth Team
`;
  zip.file('Commercial_Outreach_Pitches.txt', scriptsContent);

  // 7. Deployment Instructions (README.md)
  const readmeContent = `# ${lead.title} - High-Converting Landing Page Package

## Included Files:
- **index.html**: Ready-to-deploy primary landing page (Selected: ${activeModelKey.toUpperCase()})
- **01_Model_1_Dark_Luxury.html**: Elite Authority & High-Ticket Model
- **02_Model_2_Hyper_Conversion.html**: Hyper-Conversion Engine with ROI Calculator & Visual Proof
- **03_Model_3_Scandinavian_Minimalist.html**: Clean, Scandinavian High-Trust Model
- **Audit_Report_Executive_Proof.html**: Comprehensive PageSpeed Audit & Performance Report for clients
- **Commercial_Outreach_Pitches.txt**: Ready-to-send SMS, WhatsApp, and Cold Email scripts

## How to Deploy in Under 2 Minutes:

### Option A: Vercel / Netlify / Cloudflare Pages (Free & Instant)
1. Drag and drop this folder or upload the \`index.html\` file to **Vercel**, **Netlify Drop**, or **Cloudflare Pages**.
2. Connect your custom domain in the domain settings (e.g. \`agendamento.${lead.website?.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'empresa.com'}\`).

### Option B: Traditional cPanel / Shared Hosting
1. Log in to your cPanel File Manager.
2. Navigate to \`public_html\`.
3. Upload \`index.html\` (or rename any of the 3 models to \`index.html\`).
4. Done! The landing page loads instantly with zero dependencies.

## 🤖 TechFlow.cloud AI Chatbot Automation:
Every HTML file in this package has a pre-configured AI Chat integration block demarcated by:
\`\`\`html
<!-- <<começa aqui>> -->
<!-- SCRIPT DO SEU CHAT TECHFLOW.CLOUD -->
<!-- <<termina aqui>> -->
\`\`\`
You can easily automate inserting or updating client-specific AI Chatbot snippets using regex or string replacement between \`<<começa aqui>>\` and \`<<termina aqui>>\`.

---
⚡ Engineered with Pure HTML5 + Tailwind CSS + Lucide Icons + Google Maps Verified Schema
`;
  zip.file('README_DEPLOY.md', readmeContent);

  // Generate ZIP Blob and trigger download
  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${leadSlug}_Complete_Landing_Pages_Package.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
