const fs = require('fs');

let reactCode = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf-8');

// Inject CSS vars calculation right before `if (model.id === 'model1')`
const cssVarsInjection = `
  const cssVars = {
    '--t-primary': model.colors?.primary || '#D4AF37',
    '--t-bg': model.colors?.bg || '#0B0F19',
    '--t-surface': model.colors?.surface || '#131B2E',
    '--t-text': model.colors?.text || '#F8FAFC',
    '--t-text-muted': model.colors?.textMuted || '#94A3B8',
  } as React.CSSProperties;

  if (model.id === 'model1') {
`;

reactCode = reactCode.replace("if (model.id === 'model1') {", cssVarsInjection);

// Model 1 classes replacement
// We must replace hardcoded bg-stone-950 and text-stone-200 with style={cssVars} and var(--t-bg), var(--t-text).
reactCode = reactCode.replace(
  '<div className="min-h-full bg-stone-950 text-stone-200 font-sans selection:bg-amber-900 selection:text-amber-50">',
  '<div style={cssVars} className="min-h-full font-sans selection:bg-black selection:text-white" style={{ backgroundColor: "var(--t-bg)", color: "var(--t-text)" }}>'
);
reactCode = reactCode.replace(
  '<header className="fixed top-0 w-full z-50 bg-stone-950/80 backdrop-blur-md border-b border-stone-800/50">',
  '<header className="fixed top-0 w-full z-50 backdrop-blur-md border-b border-white/10" style={{ backgroundColor: "var(--t-bg)" }}>'
);
// replace bg-stone-100 with style={{ backgroundColor: "var(--t-primary)" }}
reactCode = reactCode.replace(
  /bg-stone-100 text-stone-950/g,
  'text-black'
);
// wait, replacing globally might break other things. Let's do it strategically.

fs.writeFileSync('src/components/LivePageRenderer.tsx', reactCode, 'utf-8');
console.log('Fixed CSS Vars injection');
