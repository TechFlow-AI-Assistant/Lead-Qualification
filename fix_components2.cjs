const fs = require('fs');

// Fix BeforeAfterComparison.tsx
let bac = fs.readFileSync('src/components/BeforeAfterComparison.tsx', 'utf-8');
bac = bac.replace(/<LivePageRenderer[\s\S]*?model={model}[\s\S]*?businessName={lead\.title}[\s\S]*?phone={lead\.phone}[\s\S]*?city={lead\.city}[\s\S]*?rating={lead\.rating}[\s\S]*?reviewCount={lead\.reviewCount}/g, '<LivePageRenderer\n                model={model}\n                lead={lead}');
fs.writeFileSync('src/components/BeforeAfterComparison.tsx', bac, 'utf-8');

// Fix StandaloneMobilePreview.tsx
let smp = fs.readFileSync('src/components/StandaloneMobilePreview.tsx', 'utf-8');
smp = smp.replace(/<LivePageRenderer[\s\S]*?model={currentModel}[\s\S]*?businessName={lead\.title}[\s\S]*?phone={lead\.phone}[\s\S]*?city={lead\.city}[\s\S]*?rating={lead\.rating}[\s\S]*?reviewCount={lead\.reviewCount}/g, '<LivePageRenderer\n          model={currentModel}\n          lead={lead}');
fs.writeFileSync('src/components/StandaloneMobilePreview.tsx', smp, 'utf-8');

console.log('Fixed components 2!');
