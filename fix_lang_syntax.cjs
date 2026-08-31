const fs = require('fs');
let code = fs.readFileSync('src/utils/generateStandaloneLandingPageHTML.ts', 'utf8');

code = code.replace(/\$\{isPT \? 'O /g, "isPT ? 'O ");
code = code.replace(/\$\{isPT \? 'Trabalho /g, "isPT ? 'Trabalho ");
code = code.replace(/\$\{isPT \? 'Recomendo /g, "isPT ? 'Recomendo ");
code = code.replace(/\$\{isPT \? 'Experiência /g, "isPT ? 'Experiência ");

code = code.replace(/\.' \}'/g, ".' }");
code = code.replace(/\!' \}'/g, "!' }");
code = code.replace(/\.' \}'/g, ".' }");

code = code.replace(/'\$\{isPT \?/g, "isPT ?");
code = code.replace(/: '.*?'\}/g, match => match.slice(0, -1));

fs.writeFileSync('src/utils/generateStandaloneLandingPageHTML.ts', code);
console.log('Fixed syntax');
