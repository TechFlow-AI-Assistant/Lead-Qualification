const fs = require('fs');

// 1. Fix LivePageRenderer.tsx
let liveCode = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf8');

// Replace CTA and Badges in Model 1
liveCode = liveCode.replace(
  /\{\(model as any\)\.trustBadge\}/g,
  `{(model as any).trustBadge || ui.headerBadge}`
);
liveCode = liveCode.replace(
  /> \{ui\.contactAction\}\s*<\/a>/g,
  `> {(model as any).ctaPrimary || ui.contactAction}</a>`
);
liveCode = liveCode.replace(
  />\s*\{ui\.exploreServices\}\s*<\/a>/g,
  `> {(model as any).ctaSecondary || ui.exploreServices}</a>`
);
liveCode = liveCode.replace(
  /\{model\.guarantee\?\.title \|\| 'Our Guarantee'\}/g,
  `{(model as any).guarantee?.title || ui.guaranteeTitle}`
);
liveCode = liveCode.replace(
  /\{model\.guarantee\?\.description \|\| 'Excellence guaranteed\.'\}/g,
  `{(model as any).guarantee?.description || ui.guaranteeDesc}`
);
// Also for Model 3 contact action
liveCode = liveCode.replace(
  /> \{ui\.contactAction\}\s*<\/a>/g,
  `> {(model as any).ctaPrimary || ui.contactAction}</a>` // if it didn't match the first time
);

fs.writeFileSync('src/components/LivePageRenderer.tsx', liveCode);
console.log('Fixed LivePageRenderer.tsx');

// 2. Fix generateStandaloneLandingPageHTML.ts
let htmlCode = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

// Replace contactAction / exploreServices in Model 1, 2, 3
htmlCode = htmlCode.replace(
  /\$\{label\}/g,
  `\${model.ctaPrimary || label}`
);
htmlCode = htmlCode.replace(
  /\$\{ui\.exploreServices\}/g,
  `\${model.ctaSecondary || ui.exploreServices || 'Explore Services'}`
);
htmlCode = htmlCode.replace(
  /\$\{ui\.headerBadge\}/g,
  `\${model.trustBadge || ui.headerBadge}`
);
htmlCode = htmlCode.replace(
  /\$\{ui\.guaranteeTitle \|\| 'Our Commitment'\}/g,
  `\${model.guarantee?.title || ui.guaranteeTitle || 'Our Commitment'}`
);

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', htmlCode);
console.log('Fixed generateStandaloneLandingPageHTML.ts');
