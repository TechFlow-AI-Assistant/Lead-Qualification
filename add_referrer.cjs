const fs = require('fs');
let code = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf8');

code = code.replace(
  '<img src={heroImg} alt="Hero" className="relative rounded-2xl border uau-border shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />',
  '<img src={heroImg} alt="Hero" referrerPolicy="no-referrer" className="relative rounded-2xl border uau-border shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />'
);

code = code.replace(
  '<img src={heroImg} alt="Excellence" className="w-full h-full object-cover opacity-90 mix-blend-multiply" />',
  '<img src={heroImg} alt="Excellence" referrerPolicy="no-referrer" className="w-full h-full object-cover opacity-90 mix-blend-multiply" />'
);

fs.writeFileSync('src/components/LivePageRenderer.tsx', code);
console.log('Added referrer policy');
