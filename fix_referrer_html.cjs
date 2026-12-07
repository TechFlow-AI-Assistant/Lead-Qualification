const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

code = code.replace(
  'alt="Excellence" class="relative rounded-2xl border',
  'alt="Excellence" referrerpolicy="no-referrer" class="relative rounded-2xl border'
);

code = code.replace(
  'alt="Excellence" class="w-full h-full object-cover',
  'alt="Excellence" referrerpolicy="no-referrer" class="w-full h-full object-cover'
);

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Fixed HTML Generator Referrer');
