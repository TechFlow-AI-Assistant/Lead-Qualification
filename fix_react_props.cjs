const fs = require('fs');

let reactCode = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf-8');

// Change export function LivePageRenderer({ model, lead }: { model: LandingPageModel; lead: Lead })
// to accept the old props

reactCode = reactCode.replace(
  'export function LivePageRenderer({ model, lead }: { model: LandingPageModel; lead: Lead }) {',
  `export function LivePageRenderer({ model, businessName, phone, city, rating, reviewCount, customChatSnippet }: { 
    model: LandingPageModel; 
    businessName: string;
    phone: string;
    city: string;
    rating: number;
    reviewCount: number;
    customChatSnippet?: string;
  }) {
  const lead = { title: businessName, phone, city, rating, reviewCount, hasWhatsApp: true } as any;
`
);

fs.writeFileSync('src/components/LivePageRenderer.tsx', reactCode, 'utf-8');
console.log('Fixed props for LivePageRenderer');
