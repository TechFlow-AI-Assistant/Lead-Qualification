const fs = require('fs');

let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf-8');

// Replace "function generateModelX(... lang: string" with a declaration of isPT etc inside
const funcRegex = /function generateModel\d\([\s\S]*?lang: string[^\)]*\) \{/g;

code = code.replace(funcRegex, (match) => {
  return match + `
  const isEN = lang === 'en';
  const isJA = lang === 'ja';
  const isES = lang === 'es';
  const isPT = lang === 'pt';
`;
});

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code, 'utf-8');
console.log('Fixed lang booleans');
