const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

// 1. Fix Model 1 Image (Remove aspect-[4/5] and add max-h)
code = code.replace(
  'object-cover aspect-[4/5] w-full',
  'object-cover w-full h-[400px] lg:h-[600px]'
);

// 2. Fix Model 2 Bento Cards Alignment
code = code.replace(
  '<div class="bento-card col-span-1 p-8 ${s.featured ? \'ring-2 ring-indigo-500 ring-offset-2\' : \'\'}">',
  '<div class="bento-card col-span-1 p-8 h-full flex flex-col ${s.featured ? \'ring-2 ring-indigo-500 ring-offset-2\' : \'\'}">'
);
code = code.replace(
  '<ul class="space-y-2">',
  '<ul class="space-y-2 mt-auto">'
);

// 3. Fix Reviews injection in Model 1 and 2
// Replace the mapping function content
code = code.replace(
  /const revs = \[\s*isPT \? 'O melhor atendimento[^\]]*\];/g,
  `const realReview = (lead.reviews && lead.reviews.length > 0) ? lead.reviews[i % lead.reviews.length] : null;
          const revs = [
            isPT ? 'O melhor atendimento. A clínica parece um hotel e os profissionais são muito gentis.' : 'The best care. The clinic feels like a hotel and the professionals are very kind.',
            isPT ? 'Trabalho impecável, devolveram a minha auto-estima. Muito obrigado à toda equipe!' : 'Flawless work, they restored my self-esteem. Thank you to the whole team!',
            isPT ? 'Recomendo de olhos fechados. Equipamentos de ponta e não senti dor nenhuma.' : 'I highly recommend them. State-of-the-art equipment and I felt absolutely no pain.',
            isPT ? 'Experiência muito acima da média. O resultado superou as minhas expectativas.' : 'An experience way above average. The result exceeded my expectations.'
          ];`
);

code = code.replace(
  /\$\{revs\[i % 4\]\}/g,
  `\${realReview?.text || revs[i % 4]}`
);

// We need to inject names
code = code.replace(
  /\$\{letters\[i\]\}/g,
  `\${realReview?.author_name ? realReview.author_name.charAt(0).toUpperCase() : letters[i]}`
);

code = code.replace(
  /\$\{roles\[i%4\]\}/g,
  `\${realReview?.author_name || roles[i%4]}`
);

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Fixed HTML issues');
