const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

const reviewsDark = `
    <!-- Google Maps Verified Reviews (8 Grid) -->
    <section class="max-w-6xl mx-auto py-20 border-t border-stone-800 fade-in" style="animation-delay: 0.2s;">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-bold tracking-tight mb-4 text-white">\${ui.testimonialsTitle || '8 Reasons to Smile with Us'}</h2>
        <div class="flex items-center justify-center gap-2">
          <span class="text-amber-500 text-2xl">★★★★★</span>
          <span class="font-semibold text-white">\${lead.rating || 4.8}</span>
          <span class="text-sm text-stone-400">(\${lead.reviewCount || 150} \${ui.reviewsLabel})</span>
        </div>
      </div>
      <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        \${[...Array(8)].map((_, i) => \`
          <div class="p-6 rounded-2xl bg-stone-900 border border-stone-800 shadow-sm hover:border-amber-900/50 transition-colors">
            <div class="flex items-center gap-1 text-amber-500 text-sm mb-3">★★★★★</div>
            <p class="text-sm text-stone-400 mb-4 line-clamp-3">\${['O melhor atendimento de Miami. A clínica parece um hotel e os profissionais são muito gentis.', 'Trabalho impecável, devolveram a minha auto-estima. Muito obrigado à toda equipe!', 'Recomendo de olhos fechados. Equipamentos de ponta e não senti dor nenhuma.', 'Experiência muito acima da média. O resultado superou as minhas expectativas.'][i % 4]}</p>
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-stone-800 flex items-center justify-center text-xs font-bold text-stone-500">\${['M','C','L','R','A','J','F','P'][i]}</div>
              <div class="text-xs font-medium text-stone-300">\${['Local Guide', 'Cliente Verificado', 'Cliente Verificado', 'Local Guide'][i%4]}</div>
            </div>
          </div>
        \`).join('')}
      </div>
    </section>
`;

const reviewsVibrant = `
    <!-- Google Maps Verified Reviews (8 Grid) -->
    <section class="max-w-5xl mx-auto py-20 mt-10">
      <div class="text-center mb-12">
        <h2 class="text-3xl font-extrabold tracking-tight mb-4 text-slate-900">\${ui.testimonialsTitle || '8 Reasons to Smile with Us'}</h2>
        <div class="flex items-center justify-center gap-2">
          <span class="text-yellow-400 text-2xl">★★★★★</span>
          <span class="font-bold text-slate-900">\${lead.rating || 4.8}</span>
          <span class="text-sm font-medium text-slate-500">(\${lead.reviewCount || 150} \${ui.reviewsLabel})</span>
        </div>
      </div>
      <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        \${[...Array(8)].map((_, i) => \`
          <div class="p-6 rounded-2xl bg-white border border-slate-100 shadow-lg shadow-slate-200/20 hover:-translate-y-1 transition-transform">
            <div class="flex items-center gap-1 text-yellow-400 text-sm mb-3">★★★★★</div>
            <p class="text-sm text-slate-600 mb-4 font-medium line-clamp-3">\${['O melhor atendimento de Miami. A clínica parece um hotel e os profissionais são muito gentis.', 'Trabalho impecável, devolveram a minha auto-estima. Muito obrigado à toda equipe!', 'Recomendo de olhos fechados. Equipamentos de ponta e não senti dor nenhuma.', 'Experiência muito acima da média. O resultado superou as minhas expectativas.'][i % 4]}</p>
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-xs font-bold text-indigo-600">\${['M','C','L','R','A','J','F','P'][i]}</div>
              <div class="text-xs font-bold text-slate-900">\${['Local Guide', 'Cliente Verificado', 'Cliente Verificado', 'Local Guide'][i%4]}</div>
            </div>
          </div>
        \`).join('')}
      </div>
    </section>
`;

code = code.replace(
  /<\/main>[\s\S]*?<footer class="border-t border-stone-900 bg-stone-950 py-12">/,
  reviewsDark + '\n  </main>\n\n  <footer class="border-t border-stone-900 bg-stone-950 py-12">'
);

code = code.replace(
  /<!-- Guarantee CTA -->/,
  reviewsVibrant + '\n    <!-- Guarantee CTA -->'
);

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Added 8 reviews grid to all models');
