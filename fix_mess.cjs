const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

code = code.replace(/''\}/g, "''");

// Re-add the closing brace for the ternary condition in 547
code = code.replace(
  /<div class="bento-card col-span-1 p-8 \$\{s\.featured \? 'ring-2 ring-indigo-500 ring-offset-2' : ''\">/g, 
  '<div class="bento-card col-span-1 p-8 ${s.featured ? \'ring-2 ring-indigo-500 ring-offset-2\' : \'\'}">'
);

// Re-add the closing brace for the ternary condition in 710
code = code.replace(
  /\$\{s\.name\} \$\{s\.featured \? '<span class="text-\[10px\] bg-gray-100 px-2 py-1 rounded text-gray-500 uppercase tracking-widest">Top<\/span>' : ''/g,
  '${s.name} ${s.featured ? \'<span class="text-[10px] bg-gray-100 px-2 py-1 rounded text-gray-500 uppercase tracking-widest">Top</span>\' : \'\'}'
);

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Fixed mess');
