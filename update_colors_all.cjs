const fs = require('fs');

function applyDynamicClasses(code) {
  code = code.replace(/bg-stone-900\/50/g, 'uau-surface');
  code = code.replace(/bg-stone-900/g, 'uau-surface');
  code = code.replace(/text-amber-400/g, 'uau-primary-text');
  code = code.replace(/text-amber-500/g, 'uau-primary-text');
  code = code.replace(/border-stone-800\/50/g, 'uau-border');
  code = code.replace(/border-stone-800/g, 'uau-border');
  
  code = code.replace(/text-indigo-600/g, 'uau-primary-text');
  code = code.replace(/bg-indigo-600/g, 'uau-primary');
  code = code.replace(/text-indigo-900/g, 'uau-text');
  code = code.replace(/bg-indigo-50/g, 'uau-surface');

  code = code.replace(/bg-stone-50/g, 'uau-surface');
  code = code.replace(/text-stone-900/g, 'uau-text');
  code = code.replace(/border-stone-200/g, 'uau-border');
  code = code.replace(/text-stone-500/g, 'uau-text-muted');
  
  return code;
}

let reactCode = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf-8');
reactCode = applyDynamicClasses(reactCode);
fs.writeFileSync('src/components/LivePageRenderer.tsx', reactCode, 'utf-8');

let htmlCode = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf-8');

htmlCode = htmlCode.replace(
  'const lang = rawLang;',
  `
  const cssVars = \`
    --t-primary: \${model.colors?.primary || '#D4AF37'};
    --t-bg: \${model.colors?.bg || '#0B0F19'};
    --t-surface: \${model.colors?.surface || '#131B2E'};
    --t-text: \${model.colors?.text || '#F8FAFC'};
    --t-text-muted: \${model.colors?.textMuted || '#94A3B8'};
  \`;
  const styleBlock = \`
    <style>
      :root { \${cssVars} }
      body { background-color: var(--t-bg); color: var(--t-text); }
      .uau-surface { background-color: var(--t-surface) !important; }
      .uau-primary { background-color: var(--t-primary) !important; color: #fff !important; }
      .uau-text { color: var(--t-text) !important; }
      .uau-text-muted { color: var(--t-text-muted) !important; }
      .uau-border { border-color: var(--t-surface) !important; }
      .uau-primary-text { color: var(--t-primary) !important; }
    </style>
  \`;
  \` + styleBlock + \`
  const lang = rawLang;
  `
);
htmlCode = htmlCode.replace(/<head>/g, '<head>\\n\' + styleBlock + \'');
htmlCode = applyDynamicClasses(htmlCode);
fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', htmlCode, 'utf-8');

console.log('Applied dynamic classes everywhere');
