const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

code = code.replace(
  /\$\{ui\.testimonialsTitle \|\| '8 Reasons to Smile with Us'\}/g,
  "${ui.testimonialsTitle}"
);

code = code.replace(
  /O melhor atendimento de Miami\. A clínica parece um hotel e os profissionais são muito gentis\./g,
  "${isPT ? 'O melhor atendimento. A clínica parece um hotel e os profissionais são muito gentis.' : 'The best care. The clinic feels like a hotel and the professionals are very kind.'}"
);

code = code.replace(
  /Trabalho impecável, devolveram a minha auto-estima\. Muito obrigado à toda equipe!/g,
  "${isPT ? 'Trabalho impecável, devolveram a minha auto-estima. Muito obrigado à toda equipe!' : 'Flawless work, they restored my self-esteem. Thank you to the whole team!'}"
);

code = code.replace(
  /Recomendo de olhos fechados\. Equipamentos de ponta e não senti dor nenhuma\./g,
  "${isPT ? 'Recomendo de olhos fechados. Equipamentos de ponta e não senti dor nenhuma.' : 'I highly recommend them. State-of-the-art equipment and I felt absolutely no pain.'}"
);

code = code.replace(
  /Experiência muito acima da média\. O resultado superou as minhas expectativas\./g,
  "${isPT ? 'Experiência muito acima da média. O resultado superou as minhas expectativas.' : 'An experience way above average. The result exceeded my expectations.'}"
);

code = code.replace(
  /Cliente Verificado/g,
  "${isPT ? 'Cliente Verificado' : 'Verified Customer'}"
);

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Language patch applied');
