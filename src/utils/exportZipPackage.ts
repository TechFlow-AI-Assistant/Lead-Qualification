import JSZip from 'jszip';
import { Lead, GeneratedLandingPagesData, LandingPageModel } from '../types';
import { generateStandaloneLandingPageHTML } from './generateStandaloneLandingPageHTML';
import { generateAuditReportHTML } from './generateAuditReportHTML';
import { generateOutreachDrafts } from './phoneValidator';
import { triggerBrowserFileDownload } from '../lib/csvExport';

async function inlineLocalAssetAsDataUri(url: string): Promise<string> {
  if (!url || !url.startsWith('/assets/') || typeof fetch === 'undefined') {
    return url;
  }
  try {
    const response = await fetch(url);
    if (!response.ok) return url;
    const blob = await response.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
          resolve(reader.result);
        } else {
          resolve(url);
        }
      };
      reader.onerror = () => resolve(url);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

async function prepareModelForExport(model: LandingPageModel): Promise<LandingPageModel> {
  const heroImage = model.hero?.heroImage
    ? await inlineLocalAssetAsDataUri(model.hero.heroImage)
    : model.hero?.heroImage;

  const extractedImages = model.extractedImages && model.extractedImages.length > 0
    ? await Promise.all(model.extractedImages.map((img) => inlineLocalAssetAsDataUri(img)))
    : model.extractedImages;

  return {
    ...model,
    hero: {
      ...model.hero,
      heroImage,
    },
    extractedImages,
  };
}

export async function exportFullZipPackage(
  lead: Lead,
  generatedPages: GeneratedLandingPagesData,
  activeModelKey: 'model1' | 'model2' | 'model3' = 'model1',
  customChatSnippet?: string
): Promise<void> {
  const ZipConstructor = typeof JSZip === 'function' ? JSZip : (JSZip as any).default || JSZip;
  const zip = new ZipConstructor();
  const leadSlug = lead.title.trim().replace(/[^a-zA-Z0-9_-]/g, '_');

  const [preparedModel1, preparedModel2, preparedModel3] = await Promise.all([
    generatedPages.models.model1 ? prepareModelForExport(generatedPages.models.model1) : Promise.resolve(undefined),
    generatedPages.models.model2 ? prepareModelForExport(generatedPages.models.model2) : Promise.resolve(undefined),
    generatedPages.models.model3 ? prepareModelForExport(generatedPages.models.model3) : Promise.resolve(undefined),
  ]);

  if (preparedModel1) {
    zip.file('01_Model_1_Dark_Luxury.html', generateStandaloneLandingPageHTML(preparedModel1, lead, 'model1', customChatSnippet));
  }
  if (preparedModel2) {
    zip.file('02_Model_2_Hyper_Conversion.html', generateStandaloneLandingPageHTML(preparedModel2, lead, 'model2', customChatSnippet));
  }
  if (preparedModel3) {
    zip.file('03_Model_3_Scandinavian_Minimalist.html', generateStandaloneLandingPageHTML(preparedModel3, lead, 'model3', customChatSnippet));
  }

  const preparedMap = { model1: preparedModel1, model2: preparedModel2, model3: preparedModel3 };
  const defaultModel = preparedMap[activeModelKey] || preparedModel1 || preparedModel2 || preparedModel3;
  if (defaultModel) {
    zip.file('index.html', generateStandaloneLandingPageHTML(defaultModel, lead, defaultModel.id || activeModelKey, customChatSnippet));
  }

  zip.file('Audit_Report_Executive_Proof.html', generateAuditReportHTML(lead, lead.auditResult, generatedPages));

  const drafts = generateOutreachDrafts({
    lead,
    audit: lead.auditResult || null,
    language: 'en',
    publishedDemoUrl: lead.publishedDemoUrl,
  });

  const scriptsContent = `========================================================================
EDITABLE OUTREACH DRAFTS — TECHFLOW (SUMMIT DIGITAL HOLDINGS LLC)
Notice: Drafts only. Review & edit before sending. Never auto-sent.
Target Company: ${lead.title}
Phone (source): ${lead.phone || 'Not informed'}
City/State: ${lead.city}${lead.state ? `, ${lead.state}` : ''} (${lead.country || 'USA'})
Website (source): ${lead.website || 'Website not informed in source'}
Source: ${lead.sourceProvider || 'Google Places API (New)'}
Evidence Level: ${drafts.evidenceLevel}
========================================================================

--- 1. SMS / WHATSAPP EDITABLE DRAFT ---
${drafts.whatsappPitch}

--- 2. PHONE CALL SCRIPT DRAFT ---
${drafts.phoneCallScript}

--- 3. EMAIL EDITABLE DRAFT ---
Subject: ${drafts.emailPitch.subject}

${drafts.emailPitch.body}
`;
  zip.file('Commercial_Outreach_Drafts.txt', scriptsContent);

  const demoMeasurement = lead.demoMeasurements?.[activeModelKey];
  const readmeContent = `# ${lead.title} — Static Landing Page Package (TechFlow)

## Status & Transparency
- Lifecycle stage at export: ${generatedPages.lifecycleStage || 'pagina_gerada'}
- Published demo URL: ${lead.publishedDemoUrl || 'Not published yet'}
- Speed measurement: ${demoMeasurement ? `Measured (${demoMeasurement.scores?.performance}/100 via ${demoMeasurement.measurementSource})` : 'Ainda não medido'}

## Included Files
${preparedModel1 ? '- `01_Model_1_Dark_Luxury.html`\n' : ''}${preparedModel2 ? '- `02_Model_2_Hyper_Conversion.html`\n' : ''}${preparedModel3 ? '- `03_Model_3_Scandinavian_Minimalist.html`\n' : ''}- \`index.html\`
- \`Audit_Report_Executive_Proof.html\`
- \`Commercial_Outreach_Drafts.txt\`

## Source Data Attribution
Public listing attributes originate from ${lead.sourceProvider || 'Google Places API (New)'} and remain subject to provider terms.
`;
  zip.file('README_DEPLOY.md', readmeContent);

  const content = await zip.generateAsync({ type: 'blob' });
  triggerBrowserFileDownload(content, `${leadSlug}_TechFlow_Package.zip`, 'application/zip');
}
