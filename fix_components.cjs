const fs = require('fs');

// 1. Fix LivePageRenderer back to taking lead
let reactCode = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf-8');
reactCode = reactCode.replace(
  /export function LivePageRenderer[\s\S]*?as any;\n/m,
  'export function LivePageRenderer({ model, lead, customChatSnippet }: { model: LandingPageModel; lead: any; customChatSnippet?: string }) {\n'
);
fs.writeFileSync('src/components/LivePageRenderer.tsx', reactCode, 'utf-8');

// 2. Fix UAULandingPagesSection.tsx
let uau = fs.readFileSync('src/components/UAULandingPagesSection.tsx', 'utf-8');
uau = uau.replace(/<LivePageRenderer[\s\S]*?model={currentModel}[\s\S]*?businessName={selectedLead\.title}[\s\S]*?phone={selectedLead\.phone}[\s\S]*?city={selectedLead\.city}[\s\S]*?rating={selectedLead\.rating}[\s\S]*?reviewCount={selectedLead\.reviewCount}/g, '<LivePageRenderer\n                    model={currentModel}\n                    lead={selectedLead}');
fs.writeFileSync('src/components/UAULandingPagesSection.tsx', uau, 'utf-8');

// 3. Fix BeforeAfterComparison.tsx
let bac = fs.readFileSync('src/components/BeforeAfterComparison.tsx', 'utf-8');
bac = bac.replace(/<LivePageRenderer[\s\S]*?model={mockModel[\s\S]*?businessName={businessName}[\s\S]*?phone={phone}[\s\S]*?city={city}[\s\S]*?rating={rating}[\s\S]*?reviewCount={reviewCount}/g, (match, p1) => {
  return '<LivePageRenderer\n                        model={mockModel}\n                        lead={{ title: businessName, phone, city, rating, reviewCount, hasWhatsApp: true } as any}';
});
fs.writeFileSync('src/components/BeforeAfterComparison.tsx', bac, 'utf-8');

// 4. Fix StandaloneMobilePreview.tsx
let smp = fs.readFileSync('src/components/StandaloneMobilePreview.tsx', 'utf-8');
smp = smp.replace(/<LivePageRenderer[\s\S]*?model={model}[\s\S]*?businessName={lead\.title}[\s\S]*?phone={lead\.phone}[\s\S]*?city={lead\.city}[\s\S]*?rating={lead\.rating}[\s\S]*?reviewCount={lead\.reviewCount}/g, '<LivePageRenderer\n                model={model}\n                lead={lead}');
fs.writeFileSync('src/components/StandaloneMobilePreview.tsx', smp, 'utf-8');

console.log('Fixed components!');
