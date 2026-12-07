const fs = require('fs');
let code = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf8');

// 1. Fix Model 1 Image (Remove aspect-[4/5] and add max-h)
code = code.replace(
  'object-cover aspect-[4/5] w-full',
  'object-cover w-full h-[400px] lg:h-[600px]'
);

// 2. Fix Model 2 Bento Cards Alignment
code = code.replace(
  '<div key={i} className={`col-span-1 p-8 rounded-3xl uau-surface border border-slate-100 shadow-sm hover:shadow-xl transition-shadow ${s.featured ? \'ring-2 ring-indigo-500 ring-offset-2\' : \'\'}`}>',
  '<div key={i} className={`col-span-1 p-8 h-full flex flex-col rounded-3xl uau-surface border border-slate-100 shadow-sm hover:shadow-xl transition-shadow ${s.featured ? \'ring-2 ring-indigo-500 ring-offset-2\' : \'\'}`}>'
);
code = code.replace(
  '<ul className="space-y-2">',
  '<ul className="space-y-2 mt-auto">'
);

fs.writeFileSync('src/components/LivePageRenderer.tsx', code);
console.log('Fixed Live issues');
