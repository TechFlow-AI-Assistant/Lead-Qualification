const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

code = code.replace(
  '<img src="${heroImg}" alt="Excellence" class="relative rounded-2xl border uau-border shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />',
  '<img src="${model.hero?.heroImage || (model.extractedImages && model.extractedImages[0]) || \'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80\'}" alt="Excellence" class="relative rounded-2xl border uau-border shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />'
);

code = code.replace(
  '<img src="${heroImg}" alt="Excellence" class="w-full h-full object-cover opacity-90 mix-blend-multiply" />',
  '<img src="${model.hero?.heroImage || (model.extractedImages && model.extractedImages[0]) || \'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80\'}" alt="Excellence" class="w-full h-full object-cover opacity-90 mix-blend-multiply" />'
);

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Fixed HTML Generator');
