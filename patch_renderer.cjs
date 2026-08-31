const fs = require('fs');
let code = fs.readFileSync('src/components/LivePageRenderer.tsx', 'utf8');

// Insert heroImg definition
code = code.replace(
  'const ui = {',
  `const heroImg = model.hero?.heroImage || (model as any).extractedImages?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80";\n\n  const ui = {`
);

// Replace model 1 image
code = code.replace(
  '<img src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80" alt="Hero" className="relative rounded-2xl border uau-border shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />',
  '<img src={heroImg} alt="Hero" className="relative rounded-2xl border uau-border shadow-2xl grayscale opacity-80 hover:grayscale-0 hover:opacity-100 transition-all duration-700 object-cover aspect-[4/5] w-full" />'
);

// Replace model 2 image (if it exists)
// Actually wait, let's just do a regex replace for the hardcoded unsplash links in img src tags if they are the main hero images.
// Or just find all img tags with unsplash and replace if they look like hero images.

// Model 3 image:
code = code.replace(
  '<img src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80"',
  '<img src={heroImg}'
);

fs.writeFileSync('src/components/LivePageRenderer.tsx', code);
console.log('Patched LivePageRenderer');
