const fs = require('fs');

let reactCode = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf-8');

reactCode = reactCode.replace(
  '<div style={cssVars} className="min-h-full font-sans selection:bg-black selection:text-white" style={{ backgroundColor: "var(--t-bg)", color: "var(--t-text)" }}>',
  '<div style={{...cssVars, backgroundColor: "var(--t-bg)", color: "var(--t-text)"}} className="min-h-full font-sans selection:bg-black selection:text-white">'
);

// We need to do this for Model 2 and Model 3 as well!
// Find Model 2
reactCode = reactCode.replace(
  '<div className="min-h-full bg-slate-50 text-slate-900 font-sans selection:bg-indigo-500 selection:text-white">',
  '<div style={{...cssVars, backgroundColor: "var(--t-bg)", color: "var(--t-text)"}} className="min-h-full font-sans selection:bg-indigo-500 selection:text-white">'
);

// Find Model 3
reactCode = reactCode.replace(
  '<div className="min-h-full bg-white text-stone-900 font-sans selection:bg-stone-200 selection:text-stone-900">',
  '<div style={{...cssVars, backgroundColor: "var(--t-bg)", color: "var(--t-text)"}} className="min-h-full font-sans">'
);

// Fix buttons and surfaces to use CSS vars.
// Instead of replacing every class, we can inject a `<style>` block at the top of the component!
const styleBlock = `
        <style dangerouslySetInnerHTML={{__html: \`
          .uau-surface { background-color: var(--t-surface); }
          .uau-primary { background-color: var(--t-primary); color: #fff; }
          .uau-text { color: var(--t-text); }
          .uau-text-muted { color: var(--t-text-muted); }
          .uau-border { border-color: var(--t-surface); }
          .uau-primary-text { color: var(--t-primary); }
        \`}} />
`;

reactCode = reactCode.replace(
  '        <header',
  styleBlock + '\n        <header'
);

fs.writeFileSync('src/components/LivePageRenderer.tsx', reactCode, 'utf-8');
console.log('Fixed CSS Vars injection');
